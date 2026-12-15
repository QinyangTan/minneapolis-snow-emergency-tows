import { test, expect } from '@playwright/test';

test('3D map link is visible without scrolling on desktop and mobile',async ({page})=>{
  await page.goto('./');
  const link=page.getByRole('navigation',{name:'Main navigation'}).getByRole('link',{name:'Explore in 3D'});
  await expect(link).toHaveAttribute('href','https://qinyangtan.github.io/minneapolis-snow-emergency-tows/3d/');
  await expect(link).toHaveAttribute('target','_blank');
  for(const width of [1440,390,320]){
    await page.setViewportSize({width,height:800});
    await expect(link).toBeInViewport({ratio:1});
  }
});

// Works from / locally and from /minneapolis-snow-emergency-tows/ in a
// deployed project-path preview. Does not assume root-mounted /data URLs.
test('static project-path preview loads the official City data and maps',async ({page})=>{
  const requests=[];
  page.on('response',response=>{
    if(/\/(summary\.json|neighborhoods\.geojson)$/.test(new URL(response.url()).pathname)) {
      requests.push({url:response.url(),status:response.status()});
    }
  });
  await page.goto('./');
  await expect(page.locator('.status-strip')).toContainText('Regenerated City ArcGIS');
  await page.getByRole('button',{name:'Explore all charts ↗'}).click();
  await expect(page.locator('.fingerprint-card')).toHaveCount(9);
  await expect(page.locator('.small-map-panel')).toHaveCount(3);
  const base=process.env.PAGES_BASE_PATH||'';
  for(const name of ['summary.json','neighborhoods.geojson']){
    const data=requests.find(r=>r.url.endsWith(base+'/data/'+name));
    expect(data,'Expected fetched processed dataset under declared app base: '+name).toBeTruthy();
    expect(data.status).toBe(200);
  }
  await expect(page.locator('.pair-evidence .pair-row')).toHaveCount(3);
});
test('FP4 credits display the five team roles at mobile width', async ({page}) => {
  await page.setViewportSize({width:390, height:844});
  await page.goto('./');
  await page.getByRole('navigation', {name:'Main navigation'}).getByRole('link', {name:'Sources & Credits'}).click();
  const credits = page.locator('#sources-credits');
  await expect(credits.locator('.team dt')).toHaveText(['Kun Chen', 'Yiming Chen', 'Kaiyi Guo', 'QinYang Tan', 'Tianlin Lu']);
  await expect(credits.locator('.team dd')).toHaveText([
    'Tow records and missing location checks',
    'User testing and the evaluation report',
    'Neighborhood analysis and charts for the story',
    'Linked dashboard and website deployment',
    'Camera controls and tests for day selection',
  ]);
  await expect(credits).toContainText('Professor Qianwen Wang');
  expect(await credits.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
});

test('a dashboard link restores the map, range and measure on the project path', async ({page}) => {
  const query = '?event=Jefferson&day=3&neighborhood=Lowry+Hill+East&brushMin=40&brushMax=55&measure=count&attribute=poverty';
  await page.goto('./' + query + '#focus-dashboard');
  await expect(page.getByLabel('Dashboard Snow Emergency')).toHaveValue('Jefferson');
  await expect(page.locator('.focus-day-picker .active')).toContainText('Day 3');
  await expect(page.locator('.focus-map-footer')).toContainText('Lowry Hill East');
  await expect(page.locator('.focus-map-footer')).toContainText('39 mapped tows');
  await expect(page.getByLabel('Map and plot measure')).toHaveValue('count');
  await expect(page.locator('.focus-brush')).toContainText('3 matching events');
  await expect(page.locator('.explore-3d')).toHaveAttribute('href', 'https://qinyangtan.github.io/minneapolis-snow-emergency-tows/3d/' + query);
  await page.locator('.focus-reset').click();
  await expect(page.locator('.explore-3d')).toHaveAttribute('href', 'https://qinyangtan.github.io/minneapolis-snow-emergency-tows/3d/');
});
