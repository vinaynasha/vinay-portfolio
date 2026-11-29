import {test,expect} from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('responsive layouts have no overflow and preserve navigation',async({page})=>{
  for(const width of [360,390,768,1024,1440]){
    await page.setViewportSize({width,height:900});await page.goto('/');
    await expect(page.getByRole('heading',{level:1})).toBeVisible();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBeTruthy();
    if(width<768){await page.getByRole('button',{name:'Open menu'}).click();await page.getByRole('navigation').getByRole('link',{name:'Work',exact:true}).click();await expect(page.getByRole('button',{name:'Open menu'})).toBeVisible();}
  }
});
test('project filtering, accessible dialog, and theme persistence',async({page})=>{
  await page.goto('/');await expect(page.locator('.project-card')).toHaveCount(7);
  await expect(page.locator('.project-title h3')).toHaveText(['vSnapU','Balaji Forex','UltraClean','AA Valuation','Ramdarber.com','Reema D Divines Destiny','Content Brain']);
  await page.getByRole('button',{name:'View AA Valuation project details'}).click();
  await expect(page.getByRole('dialog')).toContainText('mobile field inspections');
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'AI & Automation',exact:true}).click();await expect(page.locator('.project-card')).toHaveCount(2);
  await page.getByRole('button',{name:'View Content Brain project details'}).click();
  const dialog=page.getByRole('dialog');await expect(dialog).toBeVisible();await expect(dialog.getByRole('heading',{name:'The business challenge'})).toBeVisible();
  await page.keyboard.press('Escape');await expect(dialog).not.toBeVisible();
  await page.getByRole('button',{name:'Switch to light mode'}).click();await page.reload();await expect(page.locator('html')).toHaveAttribute('data-theme','light');
  const a11y=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(a11y.violations).toEqual([]);
});
test('service choice, form validation, and real enquiry submission',async({page})=>{
  await page.goto('/');await page.getByRole('button',{name:'AI Application Development',exact:true}).click();await expect(page.getByLabel('What can I help you with?')).toHaveValue('AI Application Development');
  await page.getByRole('button',{name:'Let’s build something'}).click();await expect(page.getByText('Enter a valid email address.')).toBeVisible();
  await page.getByLabel('Your name').fill('Portfolio browser test');await page.getByLabel('Email address').fill('browser-test@example.invalid');await page.getByLabel('Tell me about your project').fill('TEST ONLY: A browser integration check of the portfolio enquiry form and PostgreSQL storage.');
  await page.getByLabel('I agree to my details').check();await page.getByRole('button',{name:'Let’s build something'}).click();
  await expect(page.getByText('ENQUIRY RECEIVED')).toBeVisible({timeout:20000});
});
test('dark theme meets accessibility checks',async({page})=>{await page.goto('/');await expect(page.locator('html')).toHaveAttribute('data-theme','dark');const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();expect(result.violations).toEqual([]);});
test('production stylesheet loads under the API content security policy',async({page})=>{
  const errors:string[]=[];page.on('console',message=>{if(message.type()==='error')errors.push(message.text());});
  const response=await page.goto('http://127.0.0.1:5080/');
  expect(response?.headers()['content-security-policy']).toContain("script-src 'self'");
  await expect(page.getByRole('heading',{level:1})).toBeVisible();
  await expect(page.locator('.hero-grid')).toHaveCSS('display','grid');
  await expect(page.locator('link[rel="stylesheet"]')).not.toHaveAttribute('media','print');
  expect(errors.filter(error=>/Content Security Policy|Refused to execute|Refused to load/i.test(error))).toEqual([]);
});
