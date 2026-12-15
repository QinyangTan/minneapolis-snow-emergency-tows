import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {displayNumber, signedPoints} from '../src/lib/displayNumber.mjs';
import {contextRows} from '../src/lib/neighborhoodContext.mjs';
import {fmt, selectedAssociation} from '../src/lib/story/storyModel.mjs';
import {readView, applyView} from '../demo/src/lib/viewLink.mjs';

const data = file => JSON.parse(readFileSync(new URL('../static/data/' + file, import.meta.url)));
const story = data('story.json');

test('all 40 dashboard scopes preserve nonzero rates and true zeros', () => {
  const geo = data('neighborhoods.geojson');
  const ctx = data('neighborhood-context.json');
  let positives=0;
  for(const event of ['all',...data('summary.json').events.map(e=>e.id)]){
    for(const day of [0,1,2,3]){
      for(const row of contextRows(geo,ctx,event,day,'street')){
        if(row.value>0) positives++;
        assert.equal(displayNumber(row.value)==='0',row.value===0);
      }
    }
  }
  assert.equal(positives,1420);
  assert.equal(displayNumber(1/26.671898),'0.0375');
  assert.equal(fmt.format(100/5355),'0.019');
  assert.equal(displayNumber(null),'Not available');
  assert.equal(signedPoints(0),'0');
  for(const row of story.neighborhoods){
    if(row.snowShare>0)assert.notEqual(fmt.format(row.snowShare),'0');
    if(row.gap)assert.doesNotMatch(signedPoints(row.gap),/^[+−]0$/);
  }
});
test('scatter readouts report the active trait and its own reliability subset',()=>{
  for(const row of story.robustness.indicators){
    const text=selectedAssociation(story,row.key);
    assert.ok(text.includes(row.rho.toFixed(3)));
    assert.ok(text.includes(row.reliableRho.toFixed(3)));
    assert.ok(text.includes(row.reliableN+' neighborhoods'));
  }
});
test('shareable links preserve sections and restrict named events by destination',()=>{
  const url=new URL('https://example.org/?event=Omega&keep=yes#methods');
  const view=readView(url.search,['Omega'],[]);
  assert.equal(view.event,'Omega');
  assert.equal(readView(url.search,['Jane'],[]).event,'all');
  assert.equal(applyView(url,{...view,event:'all'}).href,'https://example.org/?keep=yes#methods');
});
