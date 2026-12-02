import assert from 'node:assert/strict';
import { once } from 'node:events';
import { after, afterEach, before, beforeEach, test } from 'node:test';
import { chromium } from 'playwright';
import { staticServer } from '../scripts/serve.mjs';

let browser;
let server;
let origin;
let context;
let page;

before(async () => {
  browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  server = staticServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  origin = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await browser?.close();
  if (server?.listening) await new Promise((resolve) => server.close(resolve));
});

async function openTab() {
  const tab = await context.newPage();
  // The module URL gives this tab the app's origin without booting its UI.
  await tab.goto(`${origin}/store.js`);
  return tab;
}

function callStore(tab, method, ...args) {
  return tab.evaluate(async ({ method, args }) => {
    const store = await import('/store.js');
    return store[method](...args);
  }, { method, args });
}

beforeEach(async () => {
  context = await browser.newContext();
  page = await openTab();
});

afterEach(async () => {
  await context?.close();
});

test('a new installation starts empty', async () => {
  assert.deepEqual(await callStore(page, 'loadHabits'), []);
});

test('names and counts survive closing and reopening a tab in creation order', async () => {
  const first = await callStore(page, 'createHabit', '  Yoga  ');
  const second = await callStore(page, 'createHabit', 'Água');
  await callStore(page, 'recordHabit', first, '2028-02-29');
  await callStore(page, 'recordHabit', first, '2028-03-01');
  await callStore(page, 'recordHabit', second, '2028-03-01');
  await page.close();
  const reopened = await openTab();
  assert.deepEqual(await callStore(reopened, 'loadHabits'), [
    { id: first, name: 'Yoga', days: { '2028-02-29': 1, '2028-03-01': 1 } },
    { id: second, name: 'Água', days: { '2028-03-01': 1 } },
  ]);
});

test('rejects empty names before creating a habit', async () => {
  for (const name of ['', '  ', null]) {
    await assert.rejects(callStore(page, 'createHabit', name));
  }
  assert.deepEqual(await callStore(page, 'loadHabits'), []);
});

test('two tabs can register the same habit without losing increments', async () => {
  const id = await callStore(page, 'createHabit', 'Ler');
  const otherTab = await openTab();
  const calls = Array.from({ length: 12 }, () => [
    callStore(page, 'recordHabit', id, '2026-12-01'),
    callStore(otherTab, 'recordHabit', id, '2026-12-01'),
  ]).flat();
  await Promise.all(calls);
  assert.deepEqual((await callStore(page, 'loadHabits'))[0].days, { '2026-12-01': 24 });
});

test('rejects malformed and impossible calendar dates without changing history', async () => {
  const id = await callStore(page, 'createHabit', 'Caminhar');
  for (const day of ['2026-02-29', '2026-04-31', '2026-13-01', '2026-1-1', '2026-12-01T00:00:00Z', null]) {
    await assert.rejects(callStore(page, 'recordHabit', id, day));
  }
  assert.deepEqual((await callStore(page, 'loadHabits'))[0].days, {});
});

test('rejects a record for an unknown habit', async () => {
  await assert.rejects(callStore(page, 'recordHabit', 999, '2026-12-01'));
  assert.deepEqual(await callStore(page, 'loadHabits'), []);
});
