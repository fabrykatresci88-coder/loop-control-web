import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/_middleware.js';
const run = async (path, { cookie, host = 'loopcontrolos.pl', method = 'GET', answer = () => new Response('app') } = {}) => {
  const seen = []; globalThis.fetch = async (request, options) => { seen.push([request.url, request.method, options.redirect]); return answer(); };
  const response = await onRequest({ request: new Request(`https://${host}${path}`, { method, headers: cookie ? { Cookie: cookie } : {} }), next: async () => new Response('site'), env: {} });
  return { text: await response.text(), seen, response };
};
test('platform pages go to the platform, the rest stays on the site', async () => {
  const page = await run('/crm/clients?page=2'); assert.equal(page.text, 'app');
  assert.deepEqual(page.seen, [['https://loop-control-os-56gzbwa67q-ew.a.run.app/crm/clients?page=2', 'GET', 'manual']]);
  for (const path of ['/rejestracja', '/nie-ma', '/api/demo-lead', '/crmx']) assert.equal((await run(path)).text, 'site', path);
});
test('the start page depends on being signed in', async () => {
  assert.equal((await run('/')).text, 'site');
  assert.equal((await run('/', { cookie: 'xlcos_in=1' })).text, 'site');
  assert.equal((await run('/', { cookie: 'a=b; lcos_in=1' })).text, 'app');
  const ended = await run('/', { cookie: 'lcos_in=1', answer: () => new Response(null, { status: 302, headers: { Location: '/auth/login' } }) });
  assert.equal(ended.text, 'site'); assert.match(ended.response.headers.get('Set-Cookie'), /Max-Age=0/);
});
test('previews never reach the platform', async () => { assert.equal((await run('/auth/login', { host: 'x.loop-control-web.pages.dev' })).text, 'site'); });
