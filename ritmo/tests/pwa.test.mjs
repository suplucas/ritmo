import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { readFile, readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const publicDir = new URL('../public/', import.meta.url);
const scope = 'https://example.org/ritmo/';

test('install stores every distributed app asset under the app scope', async () => {
  const worker = new URL('sw.js', publicDir);
  assert.ok(existsSync(worker), 'An installable service worker must exist');
  const stored = new Set();
  const cache = {
    async addAll(paths) {
      for (const path of paths) stored.add(new URL(path, scope).href);
    },
  };
  const handlers = new Map();
  vm.runInNewContext(await readFile(worker, 'utf8'), {
    URL,
    caches: { open: async () => cache },
    self: {
      location: new URL('sw.js', scope),
      registration: { scope },
      addEventListener: (type, callback) => handlers.set(type, callback),
    },
  });
  let installed;
  handlers.get('install')({ waitUntil(work) { installed = work; } });
  await installed;
  const assets = await readdir(publicDir, { recursive: true, withFileTypes: true });
  const required = assets.filter(entry => entry.isFile() && entry.name !== 'sw.js').map(entry => {
    const path = relative(fileURLToPath(publicDir), join(entry.parentPath, entry.name));
    return new URL(path, scope).href;
  });
  assert.deepEqual([...stored].sort(), required.sort());
});

test('installation provides two installable PNG sizes at the URLs in the manifest', async () => {
  const manifestURL = new URL('manifest.webmanifest', publicDir);
  assert.ok(existsSync(manifestURL), 'The app must provide a web manifest');
  const manifest = JSON.parse(await readFile(manifestURL, 'utf8'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(new URL(manifest.start_url, scope).href, scope);
  for (const size of [192, 512]) {
    const icon = manifest.icons.find(item => item.sizes === `${size}x${size}`);
    assert.ok(icon);
    const png = await readFile(new URL(icon.src, manifestURL));
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
});
