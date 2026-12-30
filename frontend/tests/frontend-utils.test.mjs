import test from 'node:test';
import assert from 'node:assert/strict';

// Pure helper mirrors verifying frontend utility contracts without requiring a TS bundler
function parseSseChunk(buffer) {
  const normalized = buffer.replace(/\r\n/g, '\n');
  const blocks = normalized.split('\n\n');
  const remainder = blocks.pop() ?? '';
  const events = [];

  for (const block of blocks) {
    const dataLines = block
      .split('\n')
      .filter((line) => line.startsWith('data:'))
      .map((line) => line.slice(5).trimStart());

    if (dataLines.length === 0) continue;
    const rawData = dataLines.join('\n').trim();
    if (!rawData) continue;

    if (rawData === '[DONE]') {
      events.push({ done: true });
      continue;
    }

    try {
      const parsed = JSON.parse(rawData);
      if (parsed && typeof parsed === 'object') {
        events.push(parsed);
      }
    } catch {
      events.push({ token: rawData });
    }
  }

  return { events, remainder };
}

function mapMethodToItemType(method) {
  switch (method) {
    case 'flashcards':
      return 'flashcard';
    case 'quiz':
      return 'quiz';
    case 'fill_in_blanks':
      return 'fill_in_blank';
    case 'written_test':
      return 'written';
    default:
      return null;
  }
}

function computeNextMasteryStatus(current, isCorrectOrQuality) {
  const isSuccess =
    typeof isCorrectOrQuality === 'boolean'
      ? isCorrectOrQuality
      : isCorrectOrQuality >= 3;

  if (!isSuccess) return 'unfamiliar';
  if (current === 'unfamiliar') return 'learning';
  if (current === 'learning') return 'familiar';
  return 'mastered';
}

function summarizeMastery(statusMap) {
  const summary = {
    unfamiliar: 0,
    learning: 0,
    familiar: 0,
    mastered: 0,
    total_questions: 0,
  };
  for (const status of Object.values(statusMap)) {
    summary[status] += 1;
    summary.total_questions += 1;
  }
  return summary;
}

function evaluateWrittenOffline(studentAnswer, rubricKeywords = []) {
  const normalized = studentAnswer.trim().toLowerCase();
  const cleanKeywords = rubricKeywords.map((k) => k.trim()).filter(Boolean);
  if (cleanKeywords.length === 0) {
    const wc = normalized.split(/\s+/).filter(Boolean).length;
    return {
      score_percentage: wc >= 12 ? 65 : 35,
      is_correct_or_passing: wc >= 12,
      is_offline_check: true,
    };
  }
  const matched = cleanKeywords.filter((kw) => normalized.includes(kw.toLowerCase()));
  const score = Math.round((matched.length / cleanKeywords.length) * 100);
  return {
    score_percentage: score,
    is_correct_or_passing: score >= 60,
    matched,
    is_offline_check: true,
  };
}

test('mapMethodToItemType aligns frontend tabs to backend enums', () => {
  assert.equal(mapMethodToItemType('flashcards'), 'flashcard');
  assert.equal(mapMethodToItemType('quiz'), 'quiz');
  assert.equal(mapMethodToItemType('fill_in_blanks'), 'fill_in_blank');
  assert.equal(mapMethodToItemType('written_test'), 'written');
  assert.equal(mapMethodToItemType('notes'), null);
  assert.equal(mapMethodToItemType('podcast'), null);
});

test('computeNextMasteryStatus promotes on success and resets on failure', () => {
  let s = 'unfamiliar';
  s = computeNextMasteryStatus(s, true);
  assert.equal(s, 'learning');
  s = computeNextMasteryStatus(s, 4);
  assert.equal(s, 'familiar');
  s = computeNextMasteryStatus(s, 5);
  assert.equal(s, 'mastered');
  s = computeNextMasteryStatus(s, 2);
  assert.equal(s, 'unfamiliar');
});

test('summarizeMastery counts sum strictly to total_questions', () => {
  const summary = summarizeMastery({
    a: 'unfamiliar',
    b: 'learning',
    c: 'familiar',
    d: 'mastered',
    e: 'unfamiliar',
  });
  assert.deepEqual(summary, {
    unfamiliar: 2,
    learning: 1,
    familiar: 1,
    mastered: 1,
    total_questions: 5,
  });
});

test('parseSseChunk handles split TCP chunks cleanly', () => {
  const first = parseSseChunk('data: {"token":"Hel"}\n\ndata: {"tok');
  assert.deepEqual(first.events, [{ token: 'Hel' }]);
  assert.equal(first.remainder, 'data: {"tok');

  const second = parseSseChunk(`${first.remainder}en":"lo"}\n\ndata: {"done":true}\n\n`);
  assert.deepEqual(second.events, [{ token: 'lo' }, { done: true }]);
  assert.equal(second.remainder, '');
});

test('evaluateWrittenOffline grades deterministically against rubric keywords', () => {
  const res = evaluateWrittenOffline(
    'Anatomy studies the structure of bones, muscles, and organs.',
    ['structure', 'bones', 'muscles', 'organs', 'tissues']
  );
  assert.equal(res.score_percentage, 80);
  assert.equal(res.is_correct_or_passing, true);
  assert.equal(res.is_offline_check, true);
});
