import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { advanceTyping, initialTypingState, splitGraphemes, typingTick } from '../../src/utils/typingCycle.js';
const tests = [];
const test = (name, fn) => tests.push([name, fn]);
const simulate = length => {
  const totals = { type: 0, erase: 0, hold: 0, empty: 0 };
  let s = initialTypingState(), n = 0, full = false;
  do {
    const { delay, steps } = typingTick(s, [length]);
    assert.ok(delay >= 16 && steps >= 1);
    totals[s.phase] += delay;
    const next = advanceTyping(s, [length], steps);
    assert.ok(next.count >= 0 && next.count <= length);
    if (next.phase === 'hold') { assert.equal(next.count, length); full = true; }
    s = next;
    assert.ok(++n < 10000);
  } while (s.phase !== 'empty');
  assert.ok(full); assert.equal(s.count, 0);
  return totals;
};
for (const length of [1, 20, 50, 100, 150, 300, 1000]) test(`adaptive complete cycle, ${length} graphemes`, () => {
  const t = simulate(length);
  assert.ok(t.type <= Math.min(length * 34, 2600) + 40);
  assert.ok(t.erase <= Math.min(length * 17, 1100) + 40);
  console.log('  scheduled time (ms)', JSON.stringify(t));
});
test('short text advances one grapheme per typing and erase tick', () => {
  assert.deepEqual(typingTick({index:0,phase:'type'}, [20]), {delay:34,steps:1});
  assert.deepEqual(typingTick({index:0,phase:'erase'}, [20]), {delay:17,steps:1});
});
test('long text never overshoots boundary', () => {
  assert.deepEqual(advanceTyping({index:0,count:99,phase:'type'},[100],9),{index:0,count:100,phase:'hold'});
  assert.deepEqual(advanceTyping({index:0,count:1,phase:'erase'},[100],9),{index:0,count:0,phase:'empty'});
});
test('single phrase repeats, multiple phrases rotate', () => {
  assert.deepEqual(advanceTyping({index:0,count:0,phase:'empty'},[5]),{index:0,count:1,phase:'type'});
  assert.deepEqual(advanceTyping({index:0,count:0,phase:'empty'},[5,2]),{index:1,count:1,phase:'type'});
});
test('Vietnamese and emoji intact', () => assert.deepEqual(splitGraphemes('a\u0301👨‍👩‍👧‍👦'),['a\u0301','👨‍👩‍👧‍👦']));
test('all five section descriptions opt into animation', () => {
  for (const name of ['ServicesSection','BenefitsSection','PortfolioSection','TestimonialsSection','BlogPreviewSection']) {
    assert.match(readFileSync(new URL(`../../src/components/home/${name}.jsx`,import.meta.url),'utf8'),/<SectionHeading\s+typing/);
  }
});
test('pointer hover no longer pauses animation', () => {
  for(const path of ['components/home/HeroSection.jsx','components/common/ViewportTyping.jsx','hooks/useLoopTyping.js']) {
    const text=readFileSync(new URL(`../../src/${path}`,import.meta.url),'utf8');
    assert.doesNotMatch(text,/setPaused|onPointerEnter|onPointerLeave/);
  }
});
let pass=0;for(const [name,fn] of tests){try{fn();pass++;console.log('PASS',name)}catch(error){console.error('FAIL',name,error);process.exitCode=1;}}console.log(`${pass}/${tests.length} PASS`);
