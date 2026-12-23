import { expect, StorePage, test, USER } from './store-page.js';

test('a shopper can sign in and stays signed in after a reload', async ({ page }) => {
  const store = new StorePage(page);
  await page.goto('/');
  await store.signIn(USER);
  await expect(store.products).toHaveCount(4);
  await page.reload();
  await expect(store.products).toHaveCount(4);
});

test('a wrong password shows an error and keeps the store closed', async ({ page }) => {
  const store = new StorePage(page);
  await page.goto('/');
  await store.signIn({ ...USER, password: 'wrong' });
  await expect(store.alert).toHaveText('Email or password is incorrect.');
  await expect(page.getByRole('heading', { name: 'Products' })).toBeHidden();
});

test('the API refuses shoppers who are not signed in', async ({ request }) => {
  for (const path of ['/api/products', '/api/cart', '/api/orders']) {
    expect((await request.get(path)).status(), path).toBe(401);
  }
});
