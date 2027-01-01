// Use the generated archive, including the release engine and both historical inputs.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const story = fs.readFileSync('build/workflow/index.html','utf8');
const game = fs.readFileSync('build/index.html','utf8');
const source = story.match(/<script>\s*([\s\S]*?)<\/script>/)[1];
const elements = {};
for (const id of ['early','shipped','results','score','report','viz','detail']) {
  assert(story.includes(`id="${id}"`));
  elements[id] = {
    clientWidth: 960,
    addEventListener(k,fn) { this[k] = fn; },
    setAttribute(k,v) { this[k] = v; },
  };
}
const document = {getElementById: id => elements[id]};
const window = {addEventListener(k,fn) { this[k] = fn; }};
const {DECKS, batches} = new Function('document','window',source + '\nreturn {DECKS,batches};')(document,window);
const shipped = JSON.parse(game.match(/const DECKS = (.*);/)[1]);
assert.equal(shipped.length,32);
for (let i=0;i<32;i++) {
  assert.deepEqual(DECKS[32+i][1], shipped[i][1]);
  for (const batch of batches) {
    assert.equal(batch[i].g.tick,3600);
    assert.equal(batch[i].g.index,26);
    assert.equal(batch[i].g.events.length,0);
  }
  assert.deepEqual(batches[0][i].samples,batches[1][i].samples);
}
assert.deepEqual(batches[0].map((r,i)=> r.score ? i+1:0).filter(Boolean),[3,10,16,17,18,27]);
assert(batches[1].every(r=>r.score===0));
assert.equal(batches[0][26].score,210);
assert.deepEqual(batches[0][26].log,[[546,105],[1431,210]]);
for(const width of [320, 984]) {
  elements.viz.clientWidth = width;
  for(const version of ['early','shipped','early']) {
    elements[version].click();
    window.resize();
    assert.equal(elements[version]['aria-pressed'],'true');
    assert.equal(elements.score.textContent,version==='early'?'210 PTS':'0 PTS');
    assert.equal((elements.results.innerHTML.match(/class="hit"/g)||[]).length,version==='early'?6:0);
    const svg=elements.viz.innerHTML;
    assert(!/NaN|undefined|Infinity/.test(svg));
    assert.equal((svg.match(/\+105/g)||[]).length,version==='early'?2:0);
    if(process.env.CHART_PATH)fs.writeFileSync(process.env.CHART_PATH+'/'+version+'-'+width+'.svg',svg);
  }
}
console.log('64 idle simulations verified. 6 affected courses before the fix, 0 in the release. Both chart sizes passed.');
