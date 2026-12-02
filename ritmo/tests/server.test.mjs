import assert from 'node:assert/strict';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { staticServer } from '../scripts/serve.mjs';

test('serve a página inicial e restringe a leitura à pasta pública', async t => {
  const root = await mkdtemp(join(tmpdir(), 'ritmo-server-'));
  await writeFile(join(root, 'index.html'), '<h1>Ritmo</h1>');
  const server = staticServer(root);
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const url = 'http://127.0.0.1:' + server.address().port;
  const response = await fetch(url);
  assert.match(response.headers.get('content-type'), /text\/html/);
  assert.equal(await response.text(), '<h1>Ritmo</h1>');
  assert.equal((await fetch(url + '/missing.js')).status, 404);
  assert.equal((await fetch(url + '/..%2fprivate.txt')).status, 403);
  assert.equal((await fetch(url, { method: 'POST' })).status, 405);
});
