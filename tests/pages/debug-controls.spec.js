import {test,expect} from '@playwright/test';
test('one Mini showcase changes localized explanation and capture together without the removed IDE instructions',async({page})=>{
 for(const route of ['', 'en/']){
  const en=!!route;await page.goto(route);
  const mini=page.locator('#mini-widget');await mini.scrollIntoViewIfNeeded();
  await expect(mini.getByRole('heading',{level:2})).toHaveText(en?'One small widget.Your whole workflow.':'Một widget nhỏ.Cả nhịp làm việc.');
  const image=mini.locator('#mini-feature-image');
  for(const mode of ['focus','utility','debug']){
   await mini.locator('[data-mini-view='+mode+']').click();
   await expect(mini.locator('#mini-copy-'+mode)).toBeVisible();
   await expect(mini.locator('[data-mini-view='+mode+']')).toHaveAttribute('aria-pressed','true');
   await expect(image).toHaveAttribute('src',new RegExp((mode==='debug'?'kit-mini-debug':mode==='focus'?'kit-mini':'kit-mini-tools')+(en?'':'-vi')+'\\.webp'));
   await expect.poll(()=>image.evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
  }
  await expect(mini.locator('#debug-controls, #extension-download')).toHaveCount(0);
  for(const width of [375,768,1440]){await page.setViewportSize({width,height:1000});expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await mini.screenshot({path:`screenshots/landing-mini-${en?'en':'vi'}-${width}.png`});}
  await mini.locator('[data-mini-view=focus]').click();await page.evaluate(()=>location.hash='debug-controls');
  await expect(mini.locator('#mini-copy-debug')).toBeVisible();await expect(mini.locator('#debug-controls')).toHaveCount(0);
 }
});
