import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {comparisonScales,mapColor,mapLegend} from '../src/lib/story/mapScales.mjs';
const story=JSON.parse(readFileSync(new URL('../static/data/story.json',import.meta.url),'utf8'));
const scales=comparisonScales(story.neighborhoods);
const base=process.env.PAGES_BASE_PATH||'';
async function open(page){await page.goto(`${base}/`);await expect(page.locator('.status-strip')).toContainText('Regenerated City ArcGIS');}
async function fakeCamera(page, mode='stream'){
 await page.addInitScript(({mode})=>{
  window.cameraCalls=0;window.cameraStreams=[];window.motionDay=0;
  Object.defineProperty(navigator.mediaDevices,'getUserMedia',{configurable:true,value:async constraints=>{
   window.cameraCalls++;window.cameraConstraints=constraints;
   if(mode==='denied')throw new DOMException('Denied','NotAllowedError');
   const canvas=document.createElement('canvas');canvas.width=180;canvas.height=135;
   const context=canvas.getContext('2d');let tick=0;
   const paint=()=>{context.fillStyle='#101010';context.fillRect(0,0,180,135);if(window.motionDay){context.fillStyle=tick++%2?'#fff':'#101010';context.fillRect((3-window.motionDay)*60+18,35,24,55);}};
   paint();const stream=canvas.captureStream(25);window.cameraStreams.push(stream);
   const timer=setInterval(paint,80);
   const track=stream.getVideoTracks()[0],stop=track.stop.bind(track);
   track.stop=()=>{clearInterval(timer);stop();};
   if(mode==='pending')await new Promise(resolve=>window.resolveCamera=resolve);
   return stream;
  }});
 },{mode});
}
test('camera pixels select all three days and stop releases tracks',async({page})=>{
 await fakeCamera(page);await open(page);
 expect(await page.evaluate(()=>window.cameraCalls)).toBe(0);
 const camera=page.locator('.camera-control');
 await camera.getByRole('button',{name:'Enable camera',exact:true}).click();
 await expect(camera.getByRole('status')).toContainText('Keep the camera steady');
 for(const day of [1,2,3]){
  await page.evaluate(day=>window.motionDay=day,day);
  await expect(camera.getByRole('status')).toContainText(`Day ${day} selected by camera`);
  await expect(page.locator('.focus-day-picker button.active')).toHaveText(`Day ${day}`);
  await expect(page.locator('.focus-map .focus-panel-title')).toContainText(`Day ${day}`);
 }
 expect(await page.evaluate(()=>window.cameraConstraints.audio)).toBe(false);
 await camera.getByRole('button',{name:'Stop camera',exact:true}).click();
 expect(await page.evaluate(()=>window.cameraStreams.every(s=>s.getTracks().every(t=>t.readyState==='ended')))).toBe(true);
 await camera.getByRole('button',{name:'Camera alternative: All days',exact:true}).click();
 await expect(page.locator('.focus-day-picker button.active')).toHaveText('All');
});
test('denied permission preserves button controls and mobile layout',async({page})=>{
 await page.setViewportSize({width:390,height:844});await fakeCamera(page,'denied');await open(page);
 const camera=page.locator('.camera-control');await camera.getByRole('button',{name:'Enable camera',exact:true}).click();
 await expect(camera.getByRole('status')).toContainText('permission was denied');
 await camera.getByRole('button',{name:'Camera alternative: Day 2',exact:true}).click();
 await expect(page.locator('.focus-day-picker button.active')).toHaveText('Day 2');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await camera.screenshot({path:'artifacts/fp4-camera-mobile.png'});
});
test('cancel pending camera request releases a stream that arrives later',async({page})=>{
 await fakeCamera(page,'pending');await open(page);const camera=page.locator('.camera-control');
 await camera.getByRole('button',{name:'Enable camera',exact:true}).click();
 await camera.getByRole('button',{name:'Cancel camera',exact:true}).click();
 await page.evaluate(()=>window.resolveCamera());
 await expect.poll(()=>page.evaluate(()=>window.cameraStreams[0].getTracks()[0].readyState)).toBe('ended');
 await expect(camera.getByRole('button',{name:'Enable camera',exact:true})).toBeVisible();
});
test('hidden page shuts down capture',async({page})=>{
 await fakeCamera(page);await open(page);const camera=page.locator('.camera-control');
 await camera.getByRole('button',{name:'Enable camera',exact:true}).click();await expect(camera.getByRole('status')).toContainText('Keep the camera steady');
 await page.evaluate(()=>{Object.defineProperty(document,'hidden',{configurable:true,value:true});document.dispatchEvent(new Event('visibilitychange'));});
 await expect(camera.getByRole('status')).toContainText('page is hidden');
 expect(await page.evaluate(()=>window.cameraStreams[0].getTracks()[0].readyState)).toBe('ended');
});
test('rendered comparison maps match shared scale and legend',async({page})=>{
 await open(page);const explorer=page.locator('.findings-explorer');
 for(const [tab,metric,key] of [['Snow map','snow','snowShare'],['Police-stop map','ordinary','ordinaryShare'],['Difference map','gap','gap']]){
  await explorer.getByRole('button',{name:tab,exact:true}).click();
  const areas=explorer.locator('path.area');
  const row=story.neighborhoods.find(h=>h.name==='Marcy Holmes');
  const path=areas;
  const fills=await path.evaluateAll(nodes=>nodes.map(n=>({label:n.getAttribute('aria-label'),fill:n.getAttribute('fill')})));
  expect(fills.find(x=>x.label.startsWith('Marcy Holmes')).fill).toBe(mapColor(row[key],metric,scales));
  expect((await explorer.locator('.legend-bar').getAttribute('style')).replaceAll(' ', '')).toContain(mapLegend(metric,scales).gradient.replaceAll(' ', ''));
  if(metric!=='gap')await expect(explorer.locator('.map-scale-note')).toContainText(`same 0–${scales.share}% range`);
 }
 await explorer.getByRole('button',{name:'Snow map',exact:true}).click();
 await explorer.screenshot({path:'artifacts/fp4-shared-map-scale.png'});
});
