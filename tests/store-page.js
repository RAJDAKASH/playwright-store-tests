import { test as base, expect } from '@playwright/test';

export const USER = { email: 'demo@example.com', password: 'demo-pass' };
export const GOOD_CARD = '4242424242424242';
export const DECLINED_CARD = '4000000000000002';

/** What a shopper can see and do in the store. */
export class StorePage {
  constructor(page) {
    this.page = page;
    this.products = page.getByRole('list', { name: 'Products' }).getByRole('listitem');
    this.cart = page.getByRole('list', { name: 'Cart' }).getByRole('listitem');
    this.search = page.getByLabel('Search products');
    this.total = page.getByTestId('total');
    this.alert = page.getByRole('alert');
    this.confirmation = page.getByRole('status');
    this.placeOrder = page.getByRole('button', { name: 'Place order' });
  }

  async signIn({ email, password }) {
    await this.page.getByLabel('Email').fill(email);
    await this.page.getByLabel('Password').fill(password);
    await this.page.getByRole('button', { name: 'Sign in' }).click();
  }

  async add(name) {
    await this.page.getByRole('button', { name: `Add to cart: ${name}` }).click();
  }

  quantityOf(name) {
    return this.page.getByLabel(`Quantity of ${name}`);
  }

  async fillPayment(card, name = 'Demo Shopper') {
    await this.page.getByLabel('Name on card').fill(name);
    await this.page.getByLabel('Card number').fill(card);
  }
}

export const test = base.extend({
  /** The store, already signed in through the API to keep tests fast. */
  store: async ({ page }, use) => {
    const response = await page.request.post('/api/login', { data: USER });
    expect(response.ok()).toBe(true);
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Products' })).toBeVisible();
    await use(new StorePage(page));
  },
});

export { expect };
