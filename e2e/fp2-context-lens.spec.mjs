import {test,expect} from '@playwright/test';
test('FP2 traffic lens keeps site choice inside the selected neighborhood',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('fp2/');
 await page.getByLabel('Context layer',{exact:true}).selectOption('traffic');
 const lens=page.locator('.lens'),select=lens.getByLabel('Select traffic site',{exact:true});
 await expect(lens.locator('svg [role=button]')).toHaveCount(39); // Marcy Holmes sites only
 await expect(lens.getByRole('button',{name:/^Traffic site 40984:/})).toHaveCount(0); // a Como site
 await lens.locator('svg circle').filter({has:page.locator('title',{hasText:'East Hennepin Avenue: 16,227'})}).dispatchEvent('click');
 await expect(select).toHaveJSProperty('selectedIndex',0); // still "Choose a site", not blank
 await expect(lens.locator('.content p b')).toHaveCount(0);
 await lens.locator('svg [role=button]').first().focus();await page.keyboard.press('Enter');
 await expect(select).not.toHaveJSProperty('selectedIndex',0);
 await expect(lens.locator('.content p b')).toContainText('vehicles/day');
 expect(errors).toEqual([]);
});
