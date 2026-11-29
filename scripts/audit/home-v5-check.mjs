import assert from 'node:assert/strict';
import { advanceTyping, initialTypingState, splitGraphemes, typingDelay, TYPING_TIMING } from '../../src/utils/typingCycle.js';
import { readFileSync } from 'node:fs';
const sequence = (lengths, ticks) => {
  const states = [initialTypingState()];
  for (let i=0; i<ticks; i++) states.push(advanceTyping(states.at(-1), lengths));
  return states;
};
const cases = [
  ['single phrase types, holds, erases, then repeats', () => {
    assert.deepEqual(sequence([3],10).map(s=>s.count),[0,1,2,3,2,1,0,1,2,3,2]);
    assert.deepEqual(sequence([3],7).map(s=>s.phase),['type','type','type','hold','erase','erase','empty','type']);
  }],
  ['multiple phrases rotate and return to first', () => {
    const s=sequence([2,1],8);
    assert.deepEqual(s.map(v=>[v.index,v.count]),[[0,0],[0,1],[0,2],[0,1],[0,0],[1,1],[1,0],[0,1],[0,2]]);
  }],
  ['one character repeats safely',()=>assert.deepEqual(sequence([1],4).map(s=>s.count),[0,1,0,1,0])],
  ['no phrases returns idle',()=>assert.deepEqual(advanceTyping(initialTypingState(),[]),initialTypingState())],
  ['Vietnamese combining characters stay together',()=>assert.deepEqual(splitGraphemes('a\u0301ộ'),['a\u0301','ộ'])],
  ['emoji grapheme stays together',()=>assert.equal(splitGraphemes('👨‍👩‍👧‍👦').length,1)],
  ['normal typing interval matches configured V6 timing',()=>{assert.equal(typingDelay({phase:'type'},[20]),TYPING_TIMING.type);assert.equal(typingDelay({phase:'erase'},[20]),TYPING_TIMING.erase)}],
  ['hold and blank intervals',()=>{assert.equal(typingDelay({index:0,phase:'hold'},[3]),1800);assert.equal(typingDelay({index:0,phase:'hold'},[120]),3600);assert.equal(typingDelay({index:0,phase:'hold'},[500]),6000);assert.equal(typingDelay({phase:'empty'},[3]),260)}],
  ['carousel removes text, preserves navigation',()=>{const s=readFileSync(new URL('../../src/components/common/MobileCarousel.jsx',import.meta.url),'utf8');assert.doesNotMatch(s,/Vuốt để xem thêm|Swipe to explore/);assert.match(s,/carousel-arrow/);assert.match(s,/carousel-count/)}],
  ['typing pauses offscreen and clears timers',()=>{const s=readFileSync(new URL('../../src/hooks/useLoopTyping.js',import.meta.url),'utf8');assert.match(s,/!visible \|\| !tabActive/);assert.match(s,/clearTimeout\(timer\)/);assert.match(s,/advanceTyping/)}],
];
let pass=0; for(const [name,run] of cases){try{run();pass++;console.log('PASS',name)}catch(e){console.error('FAIL',name,e);process.exitCode=1;}}console.log(`${pass}/${cases.length} PASS`);
