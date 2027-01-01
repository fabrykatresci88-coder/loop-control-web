(() => {
  'use strict';
  const sky = document.getElementById('sky'), $ = id => document.getElementById(id);
  if (!sky || !window.Nova) return;
  const { mount, mix, clamp, calm } = window.Nova;

  if (sky.hasAttribute('data-gate')) {
    mount(sky, { rings: 3, energy: .25, labels: false, bodies: [0, 1, 2].map(i => ({ ring: i / 2, warmth: .3 + i * .2, angle: i * 2.1, size: 5 })),
      view: (w, h) => w < 900 ? { x: w * .5, y: 150, star: 40, outer: w * .44, inner: 78 } : { x: w * .76, y: h * .5, star: Math.min(96, w * .07), outer: w * .25, inner: w * .13 } });
    return;
  }

  const names = ['Atelier M', 'Dom i Ogród', 'Kwiaty Hania', 'Auto Serwis Lis', 'Biuro Norma', 'Piekarnia Zorza', 'Studio Fala', 'Meble Dąb', 'Gabinet Rytm', 'Okna Wiatr'];
  const stages = ['Nowy kontakt', 'Pierwszy kontakt', 'Spotkanie', 'Oferta', 'Ustalenia'];
  let next = 6, sold = 0, touched = false, idle = 0, story = -1;
  const firm = (i, stage, warmth) => ({ name: names[i % names.length], stage, ring: stage / 4, warmth, angle: i * 1.9 + .6, size: 5 + (i % 3) });
  const bodies = [firm(0, 0, .2), firm(1, 1, .75), firm(2, 2, .9), firm(3, 0, .6), firm(4, 3, .8), firm(5, 1, .55)];
  const hero = { name: '', hero: true, ring: 0, warmth: .3, angle: 2.4, size: 9, dim: 0, speed: .2 };
  const voyage = $('voyage'), steps = [...document.querySelectorAll('.step')], call = $('call'), line = $('state');
  const coldest = () => bodies.reduce((a, b) => b.warmth < a.warmth ? b : a);
  let target = null;
  function aim() { const b = coldest(); if (b === target) return; target = b; call.textContent = `Odezwij się: ${b.name}`; }
  function act(b, mine) {
    if (mine) touched = true;
    b.beam = 1; b.warmth = 1;
    if (b.stage >= 4) {
      b.ring = 1.55; sold++; $('sold').textContent = sold; scene.pulse(); scene.state.energy = clamp(.15 + sold * .17);
      line.textContent = `${b.name}: sprzedane. Gwiazda świeci mocniej.`;
      setTimeout(() => { Object.assign(b, firm(next++, 0, .5), { shownRing: -.35, shownWarmth: .2 }); target = null; aim(); scene.wake(); }, 750);
    } else { b.stage++; b.ring = b.stage / 4; line.textContent = `${b.name} wraca bliżej. Etap: ${stages[b.stage].toLowerCase()}.`; }
    target = null; aim(); scene.wake();
  }
  const scene = mount(sky, {
    bodies: [...bodies, hero], rings: 5, energy: .1, dust: 130,
    tick(dt, state) {
      for (const b of bodies) {
        if (!calm.matches && b.ring <= 1) { b.warmth = Math.max(.02, b.warmth - dt * .035); b.ring = b.stage / 4 - Math.max(0, .35 - b.warmth) * .5; }
        b.alert = b === target && b.warmth < .6; b.note = b.warmth < .3 ? 'stygnie' : b === target ? stages[b.stage].toLowerCase() : ''; b.dim = mix(b.dim ?? 1, story < 0 ? 1 : .16, Math.min(1, dt * 4));
      }
      aim();
      idle += dt; if (!touched && story < 0 && idle > 5) { idle = 0; act(target, false); }
      hero.dim = mix(hero.dim, story < 0 ? 0 : 1, calm.matches ? 1 : Math.min(1, dt * 4));
      if (story >= 0) { hero.ring = story >= 3.75 ? 1.5 : story / 4.2; hero.warmth = clamp(.25 + story / 4); hero.name = story >= 3.75 ? '' : 'Twój klient'; state.energy = clamp(.1 + story * .2); }
    },
    view(w, h) {
      const s = clamp(story + 1, 0, 1), wide = w >= 900;
      const base = wide ? { x: w * .715, y: h * .48, star: Math.min(w * .07, h * .13), outer: Math.min(w * .275, h * .6), inner: Math.min(w * .125, h * .24) }
                        : { x: w * .5, y: h * .275, star: Math.min(w * .135, 60), outer: w * .47, inner: w * .225, tall: 1 };
      return { ...base, tilt: mix(wide ? .36 : .5, .74, clamp(story / 4)), roll: mix(-.18, .1, clamp(story / 4)), lines: 1 + s * .5 };
    },
  });
  call.addEventListener('click', () => act(target || coldest(), true));
  document.querySelector('.hero').addEventListener('click', e => { if (e.target.closest('a,button')) return; const b = scene.near(e.clientX, e.clientY); if (b && !b.hero && b.ring <= 1) act(b, true); });
  let burst = false;
  const scroll = () => {
    const box = voyage.getBoundingClientRect(), first = steps[0].offsetTop, y = -box.top + innerHeight * .55;
    story = y < first ? -1 : clamp((y - first) / (voyage.offsetHeight - first - innerHeight * .45) * 4.4, 0, 4.2);
    if (story >= 3.75 && !burst) { burst = true; scene.pulse(); } else if (story < 3.3) burst = false;
    scene.wake();
  };
  addEventListener('scroll', scroll, { passive: true }); addEventListener('resize', scroll); scroll(); aim();

  const word = (n, one, few, many) => n === 1 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many;
  const money = n => n.toLocaleString('pl-PL') + ' zł', read = id => Number($(id).value);
  function count() {  // the same arithmetic as services/sales_path.py
    const deals = Math.ceil(read('goal') / read('deal')), meetings = Math.ceil(deals * 100 / read('close')), contacts = Math.ceil(meetings * 100 / read('meet'));
    const wm = Math.ceil(meetings / 4), wc = Math.ceil(contacts / 4);
    $('o-goal').textContent = money(read('goal')); $('o-deal').textContent = money(read('deal')); $('o-meet').textContent = read('meet') + '%'; $('o-close').textContent = read('close') + '%';
    $('a-contacts').textContent = wc; $('a-contacts-word').textContent = word(wc, 'pierwszego kontaktu', 'pierwszych kontaktów', 'pierwszych kontaktów');
    $('a-meetings').textContent = wm; $('a-meetings-word').textContent = word(wm, 'spotkania', 'spotkań', 'spotkań');
    $('a-deals').textContent = `${deals} ${word(deals, 'sprzedaż', 'sprzedaże', 'sprzedaży')}`;
    for (const r of document.querySelectorAll('input[type=range]')) r.style.setProperty('--at', (r.value - r.min) / (r.max - r.min) * 100 + '%');
  }
  for (const r of document.querySelectorAll('input[type=range]')) r.addEventListener('input', count);
  count();
})();
