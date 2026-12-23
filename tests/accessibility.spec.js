import AxeBuilder from '@axe-core/playwright';
import { expect, GOOD_CARD, test } from './store-page.js';

const problems = async (page) => (await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id);

test('the sign-in page has no detectable accessibility problems', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  expect(await problems(page)).toEqual([]);
});

test('the store has no detectable accessibility problems', async ({ store, page }) => {
  await store.add('Coffee mug');
  await expect(store.cart).toHaveCount(1);
  expect(await problems(page)).toEqual([]);
});

test('checkout works with the keyboard alone', async ({ store, page }) => {
  await store.add('Coffee mug');
  await expect(store.cart).toHaveCount(1);
  await page.getByLabel('Name on card').focus();
  await page.keyboard.type('Demo Shopper');
  await page.keyboard.press('Tab');
  await page.keyboard.type(GOOD_CARD);
  await page.keyboard.press('Enter');
  await expect(store.confirmation).toContainText('Order 1 placed.');
});
