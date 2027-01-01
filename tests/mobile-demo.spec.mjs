import { test, expect } from '@playwright/test';
for (const width of [320, 360, 390, 432, 768, 1280]) {
  test('pages fit and the live star works at ' + width + 'px', async ({ browser }) => {
    const page = await browser.newPage({ viewport: { width, height: 850 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const path of ['/', '/rejestracja', '/usuwanie-danych', '/regulamin', '/polityka-prywatnosci']) {
      await page.goto(path);
      if (path.length < 2 || path === '/rejestracja') await expect(page.locator('#sky canvas')).toHaveCount(2);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(1);
      await expect(page.locator('.bar a[href="/rejestracja"]')).toBeInViewport({ ratio: 1 });
      await expect(page.locator('.bar a[href="/auth/login"]')).toBeInViewport({ ratio: 1 });
    }
    expect(errors).toEqual([]);
    await page.close();
  });
}
test('a visitor can pull a company back to a sale', async ({ page }) => {
  await page.goto('/');
  for (let i = 0; i < 30 && await page.locator('#sold').textContent() === '0'; i++) await page.locator('#call').click();
  await expect(page.locator('#sold')).not.toHaveText('0');
});
test('the calculator uses the same arithmetic as the app', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#a-contacts')).toHaveText('27');
  await expect(page.locator('#a-meetings')).toHaveText('7');
  await page.locator('#goal').fill('50000');
  await expect(page.locator('#a-deals')).toHaveText('20 sprzedaży');
  await expect(page.locator('#a-meetings')).toHaveText('17');
});
test('official contact address is present', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('a[href="mailto:kontakt@loopcontrolos.pl"]')).toHaveCount(1);
  await expect(page.locator('a[href^="mailto:kontakt@loopcontrolos.pl?subject="]')).toHaveCount(1);
});
