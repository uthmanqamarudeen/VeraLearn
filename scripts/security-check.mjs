#!/usr/bin/env node
/**
 * Automated Pre-Push Security Gate for VeraLearn (`npm run security:check`)
 * Fails closed (exit 1) if any security invariant is violated.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const errors = [];

function fail(message) {
  errors.push(message);
}

function readText(relPath) {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function listFiles(relDir, exts) {
  const absDir = path.join(ROOT, relDir);
  if (!fs.existsSync(absDir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(absDir, { withFileTypes: true })) {
    const rel = path.join(relDir, entry.name);
    if (entry.isDirectory()) {
      if (['node_modules', '.next', 'venv', '__pycache__', '.git'].includes(entry.name)) continue;
      results.push(...listFiles(rel, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(rel);
    }
  }
  return results;
}

// 1. Verify FastAPI route policy matrix & auth dependencies
function checkRouteAuthPolicies() {
  const securityPy = readText('backend/app/core/security.py');
  const policyMatch = securityPy.match(/ENDPOINT_ACCESS_POLICY[^=]*=\s*\{([\s\S]*?)\n\}/);
  if (!policyMatch) {
    fail('Missing ENDPOINT_ACCESS_POLICY in backend/app/core/security.py');
    return;
  }

  const policyMap = new Map();
  const entryRe = /\(\s*["']([A-Z]+)["']\s*,\s*["']([^"']+)["']\s*\)\s*:\s*["'](PUBLIC|AUTH|ADMIN)["']/g;
  let m;
  while ((m = entryRe.exec(policyMatch[1])) !== null) {
    policyMap.set(`${m[1]} ${m[2]}`, m[3]);
  }

  const routeFiles = [
    ...listFiles('backend/app/api', ['.py']),
    'backend/app/main.py',
  ];

  let discoveredCount = 0;
  for (const relFile of routeFiles) {
    const content = readText(relFile);
    const prefixMatch = content.match(/APIRouter\([^)]*prefix\s*=\s*["']([^"']+)["']/);
    const fullPrefix = prefixMatch ? `/api/v1${prefixMatch[1]}` : '';

    const routeRe = /@(router|app)\.(get|post|put|patch|delete)\(\s*["']([^"']+)["']([\s\S]*?)\ndef\s+\w+\(([\s\S]*?)\):|@(router|app)\.(get|post|put|patch|delete)\(\s*["']([^"']+)["']([\s\S]*?)\nasync\s+def\s+\w+\(([\s\S]*?)\):/g;
    let rm;
    while ((rm = routeRe.exec(content)) !== null) {
      const method = (rm[2] || rm[7]).toUpperCase();
      const routePath = rm[3] || rm[8];
      const fnParams = rm[5] || rm[10] || '';
      const fullPath = `${fullPrefix}${routePath}`;
      const key = `${method} ${fullPath}`;
      discoveredCount += 1;

      if (!policyMap.has(key)) {
        fail(`Route "${key}" (${relFile}) is missing from ENDPOINT_ACCESS_POLICY`);
        continue;
      }

      const level = policyMap.get(key);
      if (level !== 'PUBLIC') {
        const hasAuthDep =
          fnParams.includes('Depends(require_auth)') ||
          fnParams.includes('Depends(require_admin)');
        if (!hasAuthDep) {
          fail(`Protected route "${key}" (${relFile}) does not enforce Depends(require_auth/require_admin)`);
        }
      }
      if (level === 'ADMIN' && !fnParams.includes('Depends(require_admin)')) {
        fail(`ADMIN route "${key}" (${relFile}) must enforce Depends(require_admin)`);
      }
    }
  }

  if (discoveredCount === 0) {
    fail('No FastAPI routes discovered during security check');
  }
}

// 2. Scan tracked source files for secrets, personal paths, unsafe patterns, and legacy branding
function checkSourcePatterns() {
  const scanFiles = [
    ...listFiles('backend/app', ['.py']),
    ...listFiles('backend/tests', ['.py']),
    ...listFiles('frontend/src', ['.ts', '.tsx', '.js', '.jsx']),
    ...listFiles('supabase', ['.sql']),
    'frontend/next.config.mjs',
  ];

  const rules = [
    { name: 'Google API key', re: /AIza[0-9A-Za-z_-]{30,}/ },
    { name: 'OpenAI/Groq API key', re: /\b(?:sk-|gsk_)[0-9A-Za-z_-]{20,}/ },
    { name: 'Hardcoded JWT token', re: /eyJhbGciOi[0-9A-Za-z_.-]{20,}/ },
    { name: 'Private key block', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
    { name: 'Hardcoded default password', re: /VeraLearnPassword|admin123|password123/i },
    { name: 'Nil UUID bypass', re: /00000000-0000-0000-0000-000000000000/ },
    { name: 'Windows personal path', re: /[A-Za-z]:\\Users\\/ },
    { name: 'macOS personal path', re: /\/Users\/[A-Za-z0-9._-]+\// },
    { name: 'Linux personal path', re: /\/home\/[A-Za-z0-9._-]+\// },
    { name: 'dangerouslySetInnerHTML', re: /dangerouslySetInnerHTML/ },
    { name: 'innerHTML assignment', re: /\.innerHTML\s*=/ },
    { name: 'eval() usage', re: /\beval\s*\(/ },
    { name: 'subprocess shell=True', re: /shell\s*=\s*True/ },
    { name: 'Legacy third-party brand name', re: /\bStudley\b/i },
  ];

  const uiOnlyRules = [
    { name: 'Native alert() call', re: /\balert\s*\(/ },
    { name: 'Native confirm() call', re: /\bconfirm\s*\(/ },
  ];

  for (const relFile of scanFiles) {
    const content = readText(relFile);
    for (const rule of rules) {
      if (rule.re.test(content)) {
        fail(`${relFile}: detected forbidden pattern (${rule.name})`);
      }
    }
    if (relFile.startsWith('frontend/src')) {
      for (const rule of uiOnlyRules) {
        if (rule.re.test(content)) {
          fail(`${relFile}: detected forbidden UI pattern (${rule.name})`);
        }
      }
    }
  }
}

// 3. Verify every RLS-enabled Supabase table has at least one policy
function checkSupabaseRls() {
  const sql = readText('supabase/migrations/001_initial_schema.sql');
  const rlsTables = new Set();
  const rlsRe = /alter\s+table\s+public\.(\w+)\s+enable\s+row\s+level\s+security/gi;
  let m;
  while ((m = rlsRe.exec(sql)) !== null) {
    rlsTables.add(m[1].toLowerCase());
  }

  const policyTables = new Set();
  const polRe = /create\s+policy\s+"[^"]+"\s+on\s+public\.(\w+)/gi;
  while ((m = polRe.exec(sql)) !== null) {
    policyTables.add(m[1].toLowerCase());
  }

  if (rlsTables.size === 0) {
    fail('No RLS-enabled tables found in supabase/migrations/001_initial_schema.sql');
  }

  for (const table of rlsTables) {
    if (!policyTables.has(table)) {
      fail(`Supabase table "public.${table}" enables RLS but has no CREATE POLICY statement`);
    }
  }
}

// 4. Verify .env hygiene and .env.example template
function checkEnvHygiene() {
  if (!fs.existsSync(path.join(ROOT, '.env.example'))) {
    fail('Missing root .env.example file');
  } else {
    const example = readText('.env.example');
    if (/AIza[0-9A-Za-z_-]{30,}|\b(?:sk-|gsk_)[0-9A-Za-z_-]{20,}|eyJhbGciOi/.test(example)) {
      fail('.env.example appears to contain a real secret value');
    }
  }

  const trackedEnv = spawnSync('git', ['ls-files', '--error-unmatch', '.env'], {
    cwd: ROOT,
    stdio: 'pipe',
  });
  if (trackedEnv.status === 0) {
    fail('.env is tracked by Git! Remove it from version control immediately.');
  }

  const trackedLocal = spawnSync('git', ['ls-files', '--error-unmatch', 'frontend/.env.local'], {
    cwd: ROOT,
    stdio: 'pipe',
  });
  if (trackedLocal.status === 0) {
    fail('frontend/.env.local is tracked by Git! Remove it from version control immediately.');
  }
}

checkRouteAuthPolicies();
checkSourcePatterns();
checkSupabaseRls();
checkEnvHygiene();

if (errors.length > 0) {
  console.error('\n[security:check] FAILED with the following violations:\n');
  for (const err of errors) {
    console.error(`  - ${err}`);
  }
  console.error('');
  process.exit(1);
}

console.log('[security:check] All security invariants PASSED.');
