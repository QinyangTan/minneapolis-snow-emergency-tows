import {test,expect} from '@playwright/test';

// Section 05 scroll steps must not rewrite the shared day filter used by the dashboard, context, matrix and explorer.
async function ready(page){await page.goto('/');await expect(page.locator('.status-strip')).toContainText('Regenerated City ArcGIS');}
// IntersectionObserver callbacks land on a rendering frame; two rAFs make sure they ran.
const settle=page=>page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));

// 1280: steps stacked beside sticky maps; 900: steps side by side (story.css 761–1040px); 390: single column.
for(const {width,activeStep} of [
  {width:1280,activeStep:'DAY 03'}, // scroll still drives section 05's own focus
  {width:900,activeStep:'DAY 02'},  // no single current step -> keep the user's day
  {width:390,activeStep:'DAY 02'}
]){
  test(`scrolling through section 05 keeps the dashboard's Day 2 at ${width}px`,async({page})=>{
    await page.setViewportSize({width,height:900});await ready(page);
    await page.locator('.focus-day-picker button').filter({hasText:'Day 2'}).click();
    await page.getByRole('button',{name:'Explore all charts ↗'}).click();
    for(const step of await page.locator('.story-step').all()){await step.scrollIntoViewIfNeeded();await settle(page);}
    await expect(page.locator('.story-step.step-active')).toContainText(activeStep);
    await page.locator('#explore').scrollIntoViewIfNeeded();await settle(page);
    await expect(page.locator('.explore-section .day-picker button.active')).toHaveText('2');
    await expect(page.locator('.focus-day-picker button[aria-pressed="true"]')).toHaveText('Day 2');
  });
}

test('an explicit click inside section 05 still sets the shared day',async({page})=>{
  await page.setViewportSize({width:1280,height:900});await ready(page);
  await page.getByRole('button',{name:'Explore all charts ↗'}).click();
  await page.locator('.story-step').last().scrollIntoViewIfNeeded();await settle(page);
  await page.getByRole('button',{name:'Focus Day 1 ↗'}).click();
  await expect(page.locator('.story-step.step-active')).toContainText('DAY 01');
  await expect(page.locator('.small-map-panel.focused')).toContainText('DAY 1');
  await expect(page.locator('.focus-day-picker button[aria-pressed="true"]')).toHaveText('Day 1');
});
