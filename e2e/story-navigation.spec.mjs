import {test,expect} from '@playwright/test';
const base=process.env.PAGES_BASE_PATH||'';
async function open(page){await page.goto(`${base}/`);await expect(page.locator('.scrolly .step-status')).toContainText('Step 1 of 17');}
test('mobile chapters, exact neighborhood values and full labels stay readable',async({page})=>{
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.setViewportSize({width:390,height:844});await open(page);
 const story=page.locator('.scrolly');
 await story.getByRole('button',{name:/Where/}).click();
 await expect(story.locator('.step-status')).toContainText('Step 7 of 17');
 await expect(story.locator('.mobile-step')).toContainText('Where snow tows land');
 await expect(story.locator('.scrolly-steps')).toBeHidden();
 await expect(story.locator('.html-legend')).toContainText('12%');
 const picker=story.getByLabel('Inspect a neighborhood');
 await picker.selectOption("Steven's Square - Loring Heights");
 await expect(story.locator('.selected-area h4')).toHaveText("Steven's Square - Loring Heights");
 expect(await story.locator('.mobile-data').evaluate(node=>parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(16);
 expect((await picker.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await story.getByRole('button',{name:'Next',exact:true}).click();
 await expect(story.locator('.step-status')).toContainText('Step 8 of 17');
 await expect(story.locator('.selected-area h4')).toHaveText("Steven's Square - Loring Heights");
 await story.getByRole('button',{name:'Previous',exact:true}).click();
 await expect(story.locator('.step-status')).toContainText('Step 7 of 17');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await story.locator('.scrolly-graphic').screenshot({path:'artifacts/fp4-mobile-story-navigation.png'});
 await story.getByRole('button',{name:/Explore/}).click();
 await expect(story.getByRole('button',{name:'Next',exact:true})).toBeDisabled();
 await expect(story.locator('.mobile-step a')).toBeVisible();
 expect(errors).toEqual([]);
});
test('all explorer charts fit a narrow phone with readable exact-value alternatives',async({page})=>{
 await page.setViewportSize({width:320,height:740});await open(page);
 const explorer=page.locator('.findings-explorer');
 for(const tab of ['By hour','Storm timeline','Snow map','Police-stop map','Difference map','Types map','Biggest differences','Neighborhood types','Per street-km','Who carries it','Poverty groups']){
  await explorer.getByRole('button',{name:tab,exact:true}).click();
  await expect(explorer.locator('.mobile-data')).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),tab).toBe(true);
 }
 await explorer.getByRole('button',{name:'By hour',exact:true}).click();
 await expect(explorer.locator('.layer.on .peak-hour')).toHaveCount(3);
 await expect(explorer.locator('.layer.on .peak-label')).toHaveText([
   'Day 1 · 11 pm · 801 calls', 'Day 2 · 12 pm · 1,254 calls', 'Day 3 · 11 am · 1,088 calls'
 ]);
 await expect(explorer.locator('.mobile-data')).toContainText('12 pm · 1,254 calls');
 await page.evaluate(() => document.fonts.ready);
 const clipped = await explorer.locator('.layer.on text').evaluateAll(nodes => nodes.filter(node => {
   const {x,y,width,height} = node.getBBox();
   const view = node.ownerSVGElement.viewBox.baseVal;
   return x < -1 || y < -1 || x + width > view.width + 1 || y + height > view.height + 1;
 }).map(node => node.textContent));
 expect(clipped).toEqual([]);
 await explorer.getByText('Read exact hourly counts',{exact:true}).click();
 await expect(explorer.locator('.mobile-data tbody tr')).toHaveCount(24);
 const viewport=explorer.locator('.chart-viewport');
 expect(await viewport.evaluate(node=>node.scrollWidth>node.clientWidth)).toBe(true);
 await viewport.focus();await page.keyboard.press('ArrowRight');
 await expect.poll(()=>viewport.evaluate(node=>node.scrollLeft)).toBeGreaterThan(0);
 await explorer.locator('.story-graphic').screenshot({path:'artifacts/fp4-mobile-hour-values.png'});
});
test('desktop chapter navigation, keyboard steps, replay and scroll stay in sync',async({page})=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await page.setViewportSize({width:1440,height:1000});await open(page);
 const story=page.locator('.scrolly');
 await story.getByRole('button',{name:/When/}).click();
 await expect(story.locator('.step-status')).toContainText('Step 3 of 17');
 await story.getByRole('button',{name:'Next',exact:true}).focus();await page.keyboard.press('Enter');
 await expect(story.locator('.step-status')).toContainText('Step 4 of 17');
 await story.getByRole('button',{name:'Replay animation',exact:true}).click();
 const column=story.locator('.column').first();
 await expect.poll(()=>column.evaluate(node=>new DOMMatrix(getComputedStyle(node).transform).d),{intervals:[10,20,50]}).toBeLessThan(.95);
 await expect.poll(()=>column.evaluate(node=>new DOMMatrix(getComputedStyle(node).transform).d)).toBe(1);
 await expect(story.locator('.step-status')).toContainText('Step 4 of 17');
 await story.locator('.step[data-step="12"]').evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
 await expect(story.locator('.step-status')).toContainText('Step 13 of 17');
 await page.screenshot({path:'artifacts/fp4-desktop-story-controls.png'});
});
test('reduced motion displays final charts and disables animation replay',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await open(page);
 const story=page.locator('.scrolly');await story.getByRole('button',{name:/Why/}).click();
 await expect(story.locator('.step-status')).toContainText('Step 12 of 17');
 await expect(story.getByRole('button',{name:'Replay animation',exact:true})).toBeDisabled();
 await expect(story.locator('.motion-note')).toBeVisible();
 await expect(page.getByRole('button',{name:'Replay chart animation',exact:true})).toBeDisabled();
});
