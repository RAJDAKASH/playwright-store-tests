import { DECLINED_CARD, expect, GOOD_CARD, test } from './store-page.js';

const orders = async (page) => (await page.request.get('/api/orders')).json();

test('a shopper can buy what is in the cart', async ({ store, page }) => {
  await store.add('Coffee mug');
  await store.add('Notebook');
  await expect(store.total).toHaveText('$18.49');
  await store.fillPayment(GOOD_CARD);
  await store.placeOrder.click();
  await expect(store.confirmation).toHaveText('Order 1 placed. You paid $18.49.');
  await expect(store.cart).toHaveCount(0);
  expect(await orders(page)).toEqual([{ number: 1, total: 1849 }]);
});

for (const [problem, card, message] of [
  ['a short card number', '4242', 'Enter your name and a 16-digit card number.'],
  ['a declined card', DECLINED_CARD, 'Your card was declined. Try another card.'],
]) {
  test(`${problem} shows why and keeps the cart`, async ({ store, page }) => {
    await store.add('Desk lamp');
    await store.fillPayment(card);
    await store.placeOrder.click();
    await expect(store.alert).toHaveText(message);
    await expect(store.cart).toHaveCount(1);
    expect(await orders(page)).toEqual([]);
  });
}

test('an empty cart cannot be ordered', async ({ store }) => {
  await store.fillPayment(GOOD_CARD);
  await store.placeOrder.click();
  await expect(store.alert).toHaveText('Your cart is empty.');
});

test('a shopper can try again after a server error', async ({ store, page }) => {
  await page.route('**/api/orders', (route) => route.fulfill({ status: 503, body: '' }), { times: 1 });
  await store.add('Notebook');
  await store.fillPayment(GOOD_CARD);
  await store.placeOrder.click();
  await expect(store.alert).toHaveText('Something went wrong. Please try again.');
  await store.placeOrder.click();
  await expect(store.confirmation).toContainText('Order 1 placed.');
});

test('submitting twice places one order', async ({ store, page }) => {
  let sent = 0;
  await page.route('**/api/orders', async (route) => {
    sent += 1;
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.continue();
  });
  await store.add('Notebook');
  await expect(store.cart).toHaveCount(1);
  await store.fillPayment(GOOD_CARD);
  await page.locator('#checkout').evaluate((form) => {
    form.dispatchEvent(new Event('submit', { cancelable: true }));
    form.dispatchEvent(new Event('submit', { cancelable: true }));
  });
  await expect(store.placeOrder).toBeDisabled();
  await expect(store.confirmation).toContainText('Order 1 placed.');
  expect(sent).toBe(1);
});
