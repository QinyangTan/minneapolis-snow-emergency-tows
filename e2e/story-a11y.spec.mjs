import {test,expect} from '@playwright/test';

// Story graphic semantics, explorer toggles, readout reset and the shared map color scale.
test('story marks, explorer toggles, readout reset and day-map legend',async({page})=>{
  await page.goto('/');
  await expect(page.locator('.status-strip')).toContainText('Regenerated City ArcGIS');
  await expect(page.locator('.scene-track [aria-current="step"]')).toHaveCount(1);
  // Storm columns are list items with their values, not keyboard "buttons" that do nothing.
  await expect(page.locator('.scrolly .column[role="listitem"]')).toHaveCount(29);
  await expect(page.locator('.story-graphic .column[role="button"], .story-graphic .column[tabindex]')).toHaveCount(0);

  await page.getByRole('button',{name:'Explore all charts ↗'}).click();
  const explorer=page.locator('.findings-explorer');
  await expect(explorer.getByRole('tab')).toHaveCount(0);
  const stormBtn=explorer.getByRole('button',{name:'Storm timeline',exact:true});
  await expect(stormBtn).toHaveAttribute('aria-pressed','true');

  const readout=explorer.locator('.readout');
  await expect(readout).not.toHaveAttribute('aria-live',/.*/);
  await explorer.locator('.column').nth(10).hover();
  await expect(readout).toContainText('tows (Day 1');
  await explorer.getByRole('button',{name:'Snow map',exact:true}).click();
  await expect(explorer.getByRole('button',{name:'Snow map',exact:true})).toHaveAttribute('aria-pressed','true');
  await expect(stormBtn).toHaveAttribute('aria-pressed','false');
  await expect(readout).toHaveText('Hover, tap or tab to any mark for its exact values.');

  // The shared day-map legend ends on the darkest fill the three maps can draw.
  const {legend,fills}=await page.evaluate(()=>({
    legend:getComputedStyle(document.querySelector('.scale-common .map-gradient')).backgroundImage,
    fills:[...document.querySelectorAll('.small-map-panel svg path')].map((p)=>p.getAttribute('fill'))
  }));
  expect(legend).toContain('rgb(24, 80, 112)');
  expect(legend).not.toContain('rgb(99, 88, 119)'); // old purple #635877
  expect(fills.map((f)=>f.replace(/,/g,', '))).toContain('rgb(24, 80, 112)');
});
