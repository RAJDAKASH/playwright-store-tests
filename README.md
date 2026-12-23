# Playwright store tests

[![tests](https://github.com/RAJDAKASH/playwright-store-tests/actions/workflows/tests.yml/badge.svg)](https://github.com/RAJDAKASH/playwright-store-tests/actions/workflows/tests.yml)

End-to-end tests for a small online store, written in JavaScript with Playwright. The store is included, so there is nothing else to set up.

17 tests run in Chromium, Firefox, WebKit and a mobile-sized Chromium.

| Area | What the tests check |
|---|---|
| Sign-in | Correct and wrong passwords, staying signed in, and an API that refuses signed-out visitors |
| Cart | Search, totals, quantity limits, and a cart that survives a reload |
| Checkout | A completed order, a declined card, a server error with a retry, and one order when the form is sent twice |
| Slow network | A late search result can't replace a newer one |
| Accessibility | Automatic axe checks, and checkout using only the keyboard |

## Run it

You need Node.js 20 or later.

```
npm ci
npx playwright install
npm test
```

To use the store yourself, run `npm start` and open http://127.0.0.1:4180. Sign in with `demo@example.com` and `demo-pass`.

## How it is built

- `app/` is the store: a Node.js server and plain JavaScript, with no dependencies.
- `tests/store-page.js` holds the page object and a fixture that signs in through the API, so only the sign-in tests use the form.
- Each test gets its own session, so tests can run in parallel.
- When a test fails, Playwright saves a trace and a screenshot.

## Scope

This is a personal sample with made-up data. It contains no code from any employer.
