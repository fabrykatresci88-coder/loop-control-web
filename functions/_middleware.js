// One address for the public page and the platform. Pages of the platform are passed to it unchanged;
// everything else is the static site. "/" is the desktop for a signed-in person and the public page for a guest.
const PLATFORM = 'https://loop-control-os-56gzbwa67q-ew.a.run.app';
const AREAS = new Set(['akademia', 'analyzer', 'auth', 'automatyzacje', 'bi', 'compliance', 'content', 'crm', 'dashboard', 'demo', 'finance', 'health', 'k', 'kalendarz', 'konsultant', 'leads', 'marketing', 'modules', 'operator', 'outreach', 'plan-sprzedazy', 'polaczenia', 'pomoc', 'portal', 'projects', 'raypath', 'rolka', 'sales', 'service-worker.js', 'settings', 'silnik-sprzedazy', 'social', 'static', 'studio', 'workflow', 'workspace', 'zakupy', 'zaproszenie', 'zespol']);

function toPlatform(request, url) {
  const passed = new Request(PLATFORM + url.pathname + url.search, request);
  passed.headers.set('X-Forwarded-Proto', 'https');
  return fetch(passed, { redirect: 'manual' });
}

export async function onRequest({ request, next, env }) {
  const url = new URL(request.url);
  if (url.hostname !== 'loopcontrolos.pl' && env?.LCOS_ANY_HOST !== 'yes') return next();  // previews never reach real data
  const area = url.pathname.split('/')[1];
  if (area === 'api' && url.pathname !== '/api/demo-lead') return toPlatform(request, url);
  if (AREAS.has(area)) return toPlatform(request, url);
  if (url.pathname === '/' && /(?:^|;\s*)lcos_in=1(?:;|$)/.test(request.headers.get('Cookie') || '')) {
    const answer = await toPlatform(request, url);
    if (!(answer.headers.get('Location') || '').includes('/auth/login')) return answer;
    const page = new Response((await next()).body, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
    page.headers.append('Set-Cookie', 'lcos_in=; Path=/; Max-Age=0; Secure; HttpOnly; SameSite=Lax');
    return page;  // the session ended: show the public page, not the sign-in form
  }
  return next();
}
