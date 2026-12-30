#!/usr/bin/env node
/**
 * Cross-platform backend lint & test runner.
 * Automatically resolves a working Python interpreter and backend venv site-packages.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const mode = process.argv[2] || 'test';
const rootDir = process.cwd();
const backendDir = path.join(rootDir, 'backend');
const venvSitePackagesWin = path.join(backendDir, 'venv', 'Lib', 'site-packages');
const venvBinPython = path.join(backendDir, 'venv', 'bin', 'python');
const venvScriptsPython = path.join(backendDir, 'venv', 'Scripts', 'python.exe');

function probe(cmd, args = ['--version']) {
  const res = spawnSync(cmd, args, { encoding: 'utf8', stdio: 'pipe' });
  return res.status === 0;
}

function resolvePython() {
  if (fs.existsSync(venvBinPython) && probe(venvBinPython)) {
    return { cmd: venvBinPython, extraPath: backendDir };
  }
  if (fs.existsSync(venvScriptsPython) && probe(venvScriptsPython)) {
    return { cmd: venvScriptsPython, extraPath: backendDir };
  }
  const sep = process.platform === 'win32' ? ';' : ':';
  const combinedPath = fs.existsSync(venvSitePackagesWin)
    ? `${backendDir}${sep}${venvSitePackagesWin}`
    : backendDir;

  if (process.platform === 'win32' && probe('py', ['-c', 'import sys; print(sys.version)'])) {
    return { cmd: 'py', extraPath: combinedPath };
  }
  if (probe('python3')) {
    return { cmd: 'python3', extraPath: combinedPath };
  }
  if (probe('python')) {
    return { cmd: 'python', extraPath: combinedPath };
  }
  throw new Error('Could not find a working Python 3 interpreter.');
}

function runPython(python, args) {
  const sep = process.platform === 'win32' ? ';' : ':';
  const existing = process.env.PYTHONPATH ? `${sep}${process.env.PYTHONPATH}` : '';
  const res = spawnSync(python.cmd, args, {
    cwd: rootDir,
    stdio: 'inherit',
    env: {
      ...process.env,
      PYTHONPATH: `${python.extraPath}${existing}`,
    },
  });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

const python = resolvePython();

if (mode === 'lint') {
  console.log(`[backend:lint] Using interpreter: ${python.cmd}`);
  runPython(python, ['-m', 'compileall', '-q', 'backend/app', 'backend/tests']);
  // Run pylint --errors-only if installed
  const hasPylint = spawnSync(python.cmd, ['-m', 'pylint', '--version'], {
    stdio: 'pipe',
    env: { ...process.env, PYTHONPATH: python.extraPath },
  });
  if (hasPylint.status === 0) {
    runPython(python, ['-m', 'pylint', '--errors-only', 'backend/app']);
  } else {
    console.log('[backend:lint] pylint not installed; compileall passed.');
  }
} else if (mode === 'test') {
  console.log(`[backend:test] Using interpreter: ${python.cmd}`);
  runPython(python, ['-m', 'pytest', '-v', 'backend/tests']);
} else {
  console.error(`Unknown mode: ${mode}. Use 'lint' or 'test'.`);
  process.exit(1);
}
