import {test,expect} from '@playwright/test';
for(const [label,fail] of [['missing',r=>r.fulfill({status:404,body:''})],['corrupt',r=>r.fulfill({body:'{',contentType:'application/json'})],['mixed release',r=>r.fulfill({body:'{}',contentType:'application/json'})],['offline',r=>r.abort('internetdisconnected')]])test(`${label} data stays hidden and recovers on retry`,async({page})=>{
 let broken=true;await page.route('**/data/story.json',r=>broken?fail(r):r.continue());
 await page.goto('./');await expect(page.getByRole('alert')).toContainText('Data unavailable');await expect(page.locator('.data-content')).toBeHidden();
 broken=false;await page.getByRole('button',{name:'Retry data'}).click();await expect(page.locator('.data-content')).toBeVisible();await expect(page.getByRole('alert')).toHaveCount(0);
});
test('FP2 ancillary data failure recovers as a complete bundle',async({page})=>{let broken=true;await page.route('**/data/fp2-geography.json',r=>broken?r.fulfill({status:404,body:''}):r.continue());await page.goto('./fp2/');await expect(page.getByRole('alert')).toContainText('fp2-geography.json');broken=false;await page.getByRole('button',{name:'Retry data'}).click();await expect(page.getByRole('alert')).toHaveCount(0);await expect(page.locator('svg').first()).toBeVisible();});
