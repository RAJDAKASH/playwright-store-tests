import { expect, test } from './store-page.js';

test('search narrows the list and says when nothing matches', async ({ store, page }) => {
  await store.search.fill('LAMP');
  await expect(store.products).toHaveCount(1);
  await expect(store.products).toContainText('Desk lamp');
  await store.search.fill('sofa');
  await expect(store.products).toHaveCount(0);
  await expect(page.getByText('No products found.')).toBeVisible();
});

test('a slow old search cannot replace a newer one', async ({ store, page }) => {
  let releaseOld;
  const held = new Promise((resolve) => { releaseOld = resolve; });
  await page.route('**/api/products?q=mug', async (route) => {
    await held;
    await route.continue();
  });
  await store.search.fill('mug');
  await store.search.fill('lamp');
  await expect(store.products).toHaveText([/Desk lamp/]);

  const oldAnswer = page.waitForResponse('**/api/products?q=mug');
  releaseOld();
  await (await oldAnswer).finished();
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 100)));
  await expect(store.products).toHaveText([/Desk lamp/]);
});

test('the total follows items and quantities', async ({ store }) => {
  await store.add('Notebook');
  await store.add('Desk lamp');
  await expect(store.total).toHaveText('$45.98');
  await store.quantityOf('Notebook').fill('3');
  await store.quantityOf('Notebook').blur();
  await expect(store.total).toHaveText('$57.96');
  await store.quantityOf('Desk lamp').fill('0');
  await store.quantityOf('Desk lamp').blur();
  await expect(store.cart).toHaveCount(1);
  await expect(store.total).toHaveText('$17.97');
});

test('the cart survives a reload', async ({ store, page }) => {
  await store.add('Coffee mug');
  await expect(store.cart).toHaveCount(1);
  await page.reload();
  await expect(store.quantityOf('Coffee mug')).toHaveValue('1');
});

test('a quantity over the limit is refused and the old one comes back', async ({ store }) => {
  await store.add('Coffee mug');
  await store.quantityOf('Coffee mug').fill('10');
  await store.quantityOf('Coffee mug').blur();
  await expect(store.alert).toHaveText('Choose a quantity from 0 to 9.');
  await expect(store.quantityOf('Coffee mug')).toHaveValue('1');
});
