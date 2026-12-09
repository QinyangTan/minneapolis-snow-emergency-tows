import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motionZone, createMotionGate} from '../src/lib/cameraMotion.mjs';
import {comparisonScales, mapColor, mapLegend} from '../src/lib/story/mapScales.mjs';
import {readFileSync} from 'node:fs';
const width=90, height=60;
const blank=new Uint8ClampedArray(width*height*4);
function frame(zones){const data=blank.slice();for(const zone of zones)for(let y=15;y<40;y++)for(let x=(zone-1)*30+8;x<(zone-1)*30+20;x++){const i=(y*width+x)*4;data[i]=data[i+1]=data[i+2]=255;}return data;}
test('camera selects localized motion, ignores static, missing and ambiguous frames',()=>{
 for(const day of [1,2,3])assert.equal(motionZone(frame([day]),blank,width,height),day);
 assert.equal(motionZone(blank,blank,width,height),0);
 assert.equal(motionZone(frame([1]),undefined,width,height),0);
 assert.equal(motionZone(frame([1,2]),blank,width,height),0);
 assert.equal(motionZone(new Uint8ClampedArray(blank.length).fill(255),blank,width,height),0);
});
test('camera requires sustained motion, rejects brief flashes and applies cooldown',()=>{
 const gate=createMotionGate();
 assert.equal(gate(1,0).day,0);assert.equal(gate(1,80).day,0);gate(0,400);
 assert.equal(gate(2,500).day,0);
 for(let t=580;t<1220;t+=80)assert.equal(gate(2,t).day,0);
 assert.equal(gate(2,1220).day,2);
 assert.equal(gate(3,1300).day,0);
 assert.equal(gate(3,3100).day,0);
});
test('comparison domains cover real data; equal shares have identical colors',()=>{
 const story=JSON.parse(readFileSync(new URL('../static/data/story.json',import.meta.url),'utf8'));
 const scales=comparisonScales(story.neighborhoods);
 for(const row of story.neighborhoods){assert.ok(row.snowShare<=scales.share);assert.ok(row.ordinaryShare<=scales.share);assert.ok(Math.abs(row.gap)<=scales.gap);assert.ok(row.perStreetKm==null||row.perStreetKm<=scales.street);}
 for(const value of [0,1,5,scales.share])assert.equal(mapColor(value,'snow',scales),mapColor(value,'ordinary',scales));
 for(const metric of ['snow','ordinary','gap','street']){
  const {ticks,gradient}=mapLegend(metric,scales);
  ticks.forEach((v,i)=>assert.ok(gradient.includes(`${mapColor(v,metric,scales)} ${i*50}%`)));
 }
 assert.notEqual(mapColor(null,'snow',scales),mapColor(0,'snow',scales));
 assert.equal(mapLegend('gap',scales).ticks[1],0);
});
