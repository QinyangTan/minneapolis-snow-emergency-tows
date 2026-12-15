import {test,expect} from '@playwright/test';

async function open(page, suffix=''){
  await page.goto('./'+suffix);
  await expect(page.locator('.focus-event-list button')).toHaveCount(9);
}

test('precision, day scope, linked scale and no stale filters after reset',async({page})=>{
  await open(page,'?event=Bridge&day=3&neighborhood=Marcy+Holmes#focus-dashboard');
  const dashboard=page.locator('#focus-dashboard');
  await expect(dashboard.locator('.focus-stats strong')).toHaveText(['852','Day 2','348','1']);
  await expect(dashboard.locator('.focus-map-footer')).toContainText('1 mapped tow in scope');
  await expect(page.locator('.context-value')).toContainText('0.0375');
  await expect(dashboard.locator('path[aria-label^="Marcy Holmes:"]')).toHaveAttribute('aria-label',/0.0375/);
  await page.locator('.context-records summary').click();
  await expect(page.locator('.context-records tr').filter({hasText:'Marcy Holmes'})).toContainText('0.0375');
  await page.getByLabel('Dashboard Snow Emergency').selectOption('Glenwood');
  const spread=()=>page.locator('.context-chart circle.point').evaluateAll(nodes=>{
    const ys=nodes.map(node=>Number(node.getAttribute('cy')));
    return Math.max(...ys)-Math.min(...ys);
  });
  expect(await spread()).toBeLessThan(5);
  const legend=await dashboard.locator('.map-key').innerText();
  await page.getByLabel('Scatterplot scale').selectOption({label:'Fit current selection'});
  expect(await spread()).toBeGreaterThan(200);
  expect(await dashboard.locator('.map-key').innerText()).toBe(legend);
  await expect(page).toHaveURL(/event=Glenwood.*fit=1/);
  await page.reload();
  await expect(page.getByLabel('Dashboard Snow Emergency')).toHaveValue('Glenwood');
  await expect(page.locator('.scale-context')).toContainText('Fitted');
  await page.locator('.focus-reset').click();
  expect(new URL(page.url()).search).toBe('');
  await page.reload();
  await expect(page.getByLabel('Dashboard Snow Emergency')).toHaveValue('all');
  await expect(page.locator('.scale-context')).toContainText('Fixed');
});

test('selected point, correlation and pie reflect their active encodings',async({page})=>{
  await open(page,'?neighborhood=Marcy+Holmes');
  const view=page.locator('.findings-explorer');
  await view.getByRole('button',{name:'Who carries it',exact:true}).click();
  for(const [key,value,rho] of [['poverty','42.34%','0.340'],['renters','89.7%','0.373'],['age1824','56.07%','0.301'],['noVehicle','25.15%','0.489']]){
    await view.locator('.x-select select').first().selectOption(key);
    const mark=view.locator('circle.dot[aria-label^="Marcy Holmes"]');
    await mark.focus();
    // Reflow can put a different dot under a stationary mouse after focus scrolls the chart.
    await view.locator('circle.dot[aria-label^="Loring Park"]').dispatchEvent('mouseenter');
    await expect(mark).toBeFocused();
    await expect(mark).toHaveAttribute('aria-label',new RegExp(value));
    await expect(view.locator('.readout')).toContainText(value);
    await expect(view.locator('.explorer-notes')).toContainText('ρ = '+rho);
  }
  await view.locator('circle.dot[aria-label^="Steven"]').first().hover();
  await expect(view.locator('.readout')).toContainText("Steven");
  await view.getByRole('button',{name:'Types map',exact:true}).click();
  await expect(view.locator('.readout')).toContainText('Day 1 · 171, Day 2 · 257, Day 3 · 149');
  await view.getByRole('button',{name:'Snow map',exact:true}).click();
  await expect(view.locator('path.area[aria-label^="Beltrami"]')).toHaveAttribute('aria-label',/0\.019%/);
});

test('keyboard navigation covers clock hours and neighborhood profiles',async({page})=>{
  await open(page);
  const v=page.locator('.findings-explorer');
  await v.getByRole('button',{name:'By hour',exact:true}).click();
  const entry=v.locator('.cell[tabindex="0"]');
  await expect(entry).toHaveCount(1);
  await entry.focus();
  for(let i=0;i<6;i++)await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowDown');
  await expect(v.locator('.readout')).toContainText('1,254 calls');
  await page.keyboard.press('Tab');
  await expect(v.locator('.cell:focus')).toHaveCount(0);
  await v.getByRole('button',{name:'Neighborhood types',exact:true}).click();
  await v.locator('.type-row').first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(v.locator('.readout')).toContainText('Young renter area');
  await expect(page.locator('[aria-label="Story chart viewport"]')).toHaveCount(1);
});

test('historical events stay distinct, including two events named Jane',async({page})=>{
  await open(page);
  const section=page.locator('.history-explorer');
  const event=section.getByRole('combobox',{name:'Historical event',exact:true});
  const other=section.getByRole('combobox',{name:'Comparison event',exact:true});
  await event.selectOption('Jefferson_Tows_2025');
  await section.locator('.compare-toggle input').check();
  await expect(other).not.toHaveValue('Jefferson_Tows_2025');
  await event.selectOption('Jane_Tows_2017');
  await other.selectOption('Jane_Tows_2022');
  await section.getByRole('combobox',{name:'Inspect a neighborhood',exact:true}).selectOption('Marcy Holmes');
  await expect(section.locator('.selected-history')).toContainText('2017-01-11: 240');
  await expect(section.locator('.selected-history')).toContainText('2022-12-15: 76');
  await expect(section.locator('thead')).toContainText('Jane · 2022-12-15');
  await event.selectOption('Jane_Tows_2022');
  await expect(other).not.toHaveValue('Jane_Tows_2022');
});

for(const id of ['story','history-explorer','focus-dashboard','findings-explorer','constellation','geography','comparison','methods','sources-credits']){
  test('direct link restores section '+id,async({page})=>{
    await open(page,'#'+id);
    const position=()=>page.locator('#'+id).evaluate(node=>node.getClientRects().length?node.getBoundingClientRect().top:99999);
    await expect.poll(position).toBeLessThan(180);
    expect(await position()).toBeGreaterThan(-120);
  });
}

test('browser history restores the correct section, including on narrow screens',async({page})=>{
  await page.setViewportSize({width:320,height:820});
  await open(page,'#focus-dashboard');
  const names=page.locator('.focus-event-list button span');
  expect(await names.evaluateAll(xs=>xs.every(n=>n.scrollWidth<=n.clientWidth+1))).toBe(true);
  await page.locator('nav a[href="#comparison"]').first().click();
  await expect(page).toHaveURL(/#comparison$/);
  await page.goBack();
  await expect(page.locator('#focus-title')).toBeInViewport();
  await page.goForward();
  await expect.poll(()=>page.locator('#comparison').evaluate(n=>Math.abs(n.getBoundingClientRect().top))).toBeLessThan(140);
});
