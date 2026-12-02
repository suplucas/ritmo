/* global document, navigator, innerWidth */
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';
import { staticServer } from '../scripts/serve.mjs';

test('os mapas preservam registros repetidos após reabrir o app e registrar offline', async t => {
  const profile = await mkdtemp(join(tmpdir(), 'ritmo-browser-'));
  let origin = process.env.RITMO_TEST_URL;
  let context;
  let server;
  t.after(async () => {
    await context?.close();
    if (server) await new Promise(resolve => server.close(resolve));
    await rm(profile, { recursive: true, force: true });
  });
  if (!origin) {
    server = staticServer().listen(0, '127.0.0.1');
    await once(server, 'listening');
    origin = 'http://127.0.0.1:' + server.address().port;
  }
  const launch = () => chromium.launchPersistentContext(profile, {
    executablePath: process.env.CHROMIUM_PATH,
    viewport: { width: 390, height: 844 },
  });
  context = await launch();
  let page = await context.newPage();
  const waitText = (selector, value) => page.waitForFunction(
    ([selector, value]) => document.querySelector(selector)?.textContent === value,
    [selector, value], { timeout: 7000 },
  );
  await page.goto(origin);
  await page.getByRole('button', { name: 'Hábitos', exact: true }).click();
  async function create(name) {
    await page.getByRole('button', { name: 'Criar hábito', exact: true }).click();
    await page.getByLabel('Nome do hábito').fill(name);
    await page.locator('form button[type=submit]').click();
    await waitText('#title', name);
  }
  await create('Caminhar');
  await page.locator('#record').click({ clickCount: 2 });
  await waitText('#today-count', '2 registros hoje');
  await create('Ler');
  await waitText('#total', '0 registros');
  await page.locator('#record').click();
  await waitText('#total', '1 registro');
  await page.locator('#home-tab').click();
  await waitText('#total', '3 registros');
  assert.equal(await page.locator('#breakdown').textContent(), 'Caminhar × 2 · Ler × 1');
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  await page.reload();
  await waitText('#total', '3 registros');
  await context.close();
  context = await launch();
  await context.setOffline(true);
  page = await context.newPage();
  await page.goto(origin);
  await waitText('#total', '3 registros');
  await page.locator('#habits-tab').click();
  await waitText('#today-count', '2 registros hoje');
  await page.locator('#next').click();
  await waitText('#title', 'Ler');
  await page.locator('#record').click();
  await waitText('#total', '2 registros');
  await page.reload();
  await waitText('#total', '4 registros');
  assert.equal(await page.locator('#breakdown').textContent(), 'Caminhar × 2 · Ler × 2');
  assert.equal(await page.locator('#weeks [aria-pressed=true]').getAttribute('data-level'), '4');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
});
