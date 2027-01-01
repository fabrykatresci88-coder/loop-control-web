/* NOVA: a live star and the companies that orbit it. No libraries, no network, no stored data.
   Star: one small WebGL shader. Orbits: a 2D canvas. Both stop when they are off screen or the tab is hidden. */
(() => {
  'use strict';
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const COLD = [128, 158, 255], ICE = [122, 231, 255], GOLD = [255, 198, 112];
  const tint = w => { const [a, b, k] = w < .5 ? [COLD, ICE, w * 2] : [ICE, GOLD, w * 2 - 1]; return a.map((v, i) => Math.round(mix(v, b[i], k))).join(','); };

  const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
  const FRAGMENT = `precision highp float;uniform vec2 c;uniform float s,t,p,e;
float h(vec3 q){q=fract(q*.3183099+.1);q*=17.;return fract(q.x*q.y*q.z*(q.x+q.y+q.z));}
float n(vec3 x){x+=37.3;vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 x){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*n(x);x=x*2.03+1.7;a*=.5;}return v;}
void main(){vec2 u=(gl_FragCoord.xy-c)/s;float d=length(u);vec2 w=u/max(d,.001);
vec3 ice=vec3(.48,.9,1.),vio=vec3(.46,.33,1.),gold=vec3(1.,.72,.36),col=vec3(0.);
if(d<1.02){float z=sqrt(max(0.,1.-d*d));vec3 q=vec3(u*1.9,z*1.9);float an=t*.12;q.xz=mat2(cos(an),-sin(an),sin(an),cos(an))*q.xz;
float f=fbm(q*1.15+vec3(0.,t*.08,0.)+fbm(q*1.9-t*.1)*1.7);float v=smoothstep(.3,.8,f),k=smoothstep(.5,.9,f+.2*z*z-.08);
vec3 b=mix(vec3(.16,.12,.62),vio*1.15,v);b=mix(b,ice,k);b=mix(b,vec3(1.,.97,.92),smoothstep(.72,1.02,f+.26*z*z));b=mix(b,gold*1.1,(.12+e*.75)*smoothstep(.42,.8,f)*(1.-.5*k));
b+=mix(ice,gold,e*.7)*pow(1.-z,1.7)*1.15+vio*.35*z;col=b*1.15*smoothstep(1.03,.95,d);}
float fl=fbm(vec3(w*2.3,d*1.1-t*.32)+vec3(0.,0.,t*.05));float fine=fbm(vec3(w*6.,d*.8-t*.5));
float o=smoothstep(.96,1.04,d);float g=pow(max(d,1.),-2.5)*(.42+1.5*fl*fl+.5*fine*fine);
col+=o*g*mix(mix(vio,ice,clamp(1.9-d*.7,0.,1.)),gold,e*.5*clamp(2.-d,0.,1.));
float ray=exp(-abs(u.y)*26.)*exp(-abs(u.x)*.62)+exp(-abs(u.x)*30.)*exp(-abs(u.y)*.95);col+=o*ray*.34*mix(ice,vec3(1.),.35);
float r=1.+(1.-p)*7.;col+=p*exp(-pow((d-r)*2.6,2.))*mix(ice,gold,.65)*.9+p*p*exp(-d*.75)*gold*.5;
col*=1.-smoothstep(2.6,5.3,d);col=1.-exp(-col*1.5);gl_FragColor=vec4(col,clamp(max(col.r,max(col.g,col.b)),0.,1.));}`;

  function star(canvas) {
    const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return null;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
      const shader = gl.createShader(type); gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
    gl.useProgram(program); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(program, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(program, 'a'), 2, gl.FLOAT, false, 0, 0);
    const at = name => gl.getUniformLocation(program, name), u = { c: at('c'), s: at('s'), t: at('t'), p: at('p'), e: at('e') };
    return (view, time, pulse, energy) => {  // the glow reaches eight radii, so only that square is drawn
      const box = Math.ceil(view.star * 11), px = Math.min(620, Math.round(box * Math.min(devicePixelRatio || 1, 1.5)));
      if (canvas.width !== px) { canvas.width = canvas.height = px; gl.viewport(0, 0, px, px); }
      canvas.style.width = canvas.style.height = box + 'px';
      canvas.style.transform = `translate(${view.x - box / 2}px,${view.y - box / 2}px)`;
      gl.uniform2f(u.c, px / 2, px / 2); gl.uniform1f(u.s, px / 11); gl.uniform1f(u.t, time); gl.uniform1f(u.p, pulse); gl.uniform1f(u.e, energy);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  /* options.view(w, h) gives the centre, the star radius, the outer and inner orbit and the tilt.
     A body has: ring (0 outer … 1 inner), warmth (0 cold … 1 warm), angle, size, name. */
  function mount(root, options) {
    const starCanvas = document.createElement('canvas'), canvas = document.createElement('canvas');
    for (const c of [starCanvas, canvas]) { c.setAttribute('aria-hidden', 'true'); c.style.cssText = 'position:absolute;left:0;top:0;pointer-events:none'; root.append(c); }
    const draw = star(starCanvas), ctx = canvas.getContext('2d');
    if (!draw) root.classList.add('nova-plain');
    const state = { bodies: options.bodies || [], rings: options.rings || 5, energy: options.energy || 0, pulse: 0, labels: options.labels !== false, focus: null };
    const dust = Array.from({ length: options.dust ?? 90 }, (_, i) => ({ x: (i * .6180339) % 1, y: (i * .7548776) % 1, z: .3 + ((i * .569) % .7) }));
    let w = 0, h = 0, time = 7, last = 0, shown = true, frame = 0, px = 0, py = 0, energy = state.energy, seen = [];
    const size = () => { const d = Math.min(devicePixelRatio || 1, 2); w = root.clientWidth; h = root.clientHeight; canvas.width = w * d; canvas.height = h * d; canvas.style.width = w + 'px'; canvas.style.height = h + 'px'; ctx.setTransform(d, 0, 0, d, 0, 0); };
    const place = (v, ring, angle) => { const r = mix(v.outer, v.inner, ring), c = Math.cos(angle) * r, s = Math.sin(angle) * r, a = v.roll; return { x: v.x + c * Math.cos(a) - s * v.tilt * Math.sin(a), y: v.y + c * Math.sin(a) + s * v.tilt * Math.cos(a), z: Math.sin(angle), r }; };
    const hidden = (v, q) => q.z < 0 && Math.hypot(q.x - v.x, q.y - v.y) < v.star;

    function render(now) {
      frame = 0;
      const ease = k => calm.matches ? 1 : Math.min(1, dt * k), dt = last ? Math.min(.05, (now - last) / 1000) : .016; last = now; if (!calm.matches) time += dt;
      if (!w || !h) size();
      options.tick && options.tick(dt, state, time);
      const v = { roll: -.16, tilt: .36, ...options.view(w, h, state) }; v.x += px * 14; v.y += py * 9; v.tilt += py * .04;
      state.pulse = Math.max(0, state.pulse - dt * .55); energy += (state.energy - energy) * ease(2);
      draw && draw(v, time, state.pulse, clamp(energy + state.pulse * .5));
      ctx.clearRect(0, 0, w, h);
      for (const d of dust) { ctx.globalAlpha = d.z * (.35 + .25 * Math.sin(time * d.z + d.x * 40)); ctx.fillStyle = '#b9ccff'; ctx.fillRect((d.x * w + px * 30 * d.z + w) % w, (d.y * h + py * 20 * d.z + h) % h, d.z * 1.6, d.z * 1.6); }
      for (let i = 0; i < state.rings; i++) {
        const k = state.rings > 1 ? i / (state.rings - 1) : 0;
        for (let part = 0; part < 48; part++) {
          const a = part / 48 * Math.PI * 2, p = place(v, k, a), q = place(v, k, a + Math.PI / 24); if (hidden(v, p)) continue;
          ctx.globalAlpha = (.13 + .2 * (p.z + 1) / 2) * (v.lines ?? 1); ctx.strokeStyle = '#8fb0ff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
      seen = []; const boxes = [];
      for (const b of [...state.bodies].sort((m, n) => (n.alert ? 1 : 0) - (m.alert ? 1 : 0))) {
        if (!calm.matches) b.angle += dt * (b.speed ?? .16) * (1 + b.ring * .9);
        b.shownRing = b.shownRing === undefined ? b.ring : mix(b.shownRing, b.ring, ease(2.2)); b.shownWarmth = b.shownWarmth === undefined ? b.warmth : mix(b.shownWarmth, b.warmth, ease(3));
        const p = place(v, b.shownRing, b.angle), rgb = tint(b.shownWarmth), depth = .72 + .28 * p.z, dim = b.dim ?? 1, size = (b.size ?? 5) * depth;
        const tail = .25 + b.shownWarmth * .75;
        for (let i = 1; i <= 22; i++) { const q = place(v, b.shownRing, b.angle - i * .028 * tail), q2 = place(v, b.shownRing, b.angle - (i - 1) * .028 * tail); if (hidden(v, q)) continue; ctx.globalAlpha = dim * depth * .55 * (1 - i / 22); ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = Math.max(.6, size * .9 * (1 - i / 22)); ctx.beginPath(); ctx.moveTo(q2.x, q2.y); ctx.lineTo(q.x, q.y); ctx.stroke(); }
        if (hidden(v, p)) continue;
        const glow = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, size * 4.5); glow.addColorStop(0, `rgba(${rgb},.55)`); glow.addColorStop(1, `rgba(${rgb},0)`);
        ctx.globalAlpha = dim * depth; ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, size * 4.5, 0, 7); ctx.fill();
        ctx.fillStyle = `rgb(${rgb})`; ctx.beginPath(); ctx.arc(p.x, p.y, size, 0, 7); ctx.fill(); ctx.fillStyle = '#fff'; ctx.globalAlpha *= .8; ctx.beginPath(); ctx.arc(p.x - size * .25, p.y - size * .25, size * .42, 0, 7); ctx.fill();
        if (b.alert) { const beat = (time * .8 + b.angle) % 1; ctx.globalAlpha = dim * (1 - beat) * .8; ctx.strokeStyle = `rgb(${rgb})`; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(p.x, p.y, size + 3 + beat * 15, 0, 7); ctx.stroke(); }
        seen.push({ b, x: p.x, y: p.y });
        if (b.beam > 0) { b.beam -= dt * 1.1; const g = ctx.createLinearGradient(v.x, v.y, p.x, p.y); g.addColorStop(0, 'rgba(255,198,112,0)'); g.addColorStop(1, 'rgba(255,214,150,.9)'); ctx.globalAlpha = clamp(b.beam); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(v.x, v.y); ctx.lineTo(p.x, p.y); ctx.stroke(); }
        if (state.labels && b.name && dim > .5 && (p.z > -.35 || b === state.focus)) {
          ctx.font = '600 13px "Saira Variable",system-ui,sans-serif'; const text = b.name, tw = ctx.measureText(text).width, right = p.x + size + 12 + tw < w - 8, x = right ? p.x + size + 10 : p.x - size - 10 - tw, tall = b.note ? 34 : 18;
          if (boxes.some(o => x < o[0] + o[2] + 8 && x + tw + 8 > o[0] && p.y - 14 < o[1] + o[3] && p.y - 14 + tall > o[1])) continue;
          boxes.push([x, p.y - 14, tw, tall]);
          ctx.globalAlpha = dim * clamp(.35 + depth * .65); ctx.fillStyle = '#eef4ff'; ctx.fillText(text, x, p.y + 1);
          if (b.note) { ctx.font = '400 12px "Saira Variable",system-ui,sans-serif'; ctx.fillStyle = `rgb(${rgb})`; ctx.fillText(b.note, right ? x : p.x - size - 10 - ctx.measureText(b.note).width, p.y + 16); }
        }
      }
      ctx.globalAlpha = 1;
      if (shown && !document.hidden && !calm.matches) frame = requestAnimationFrame(render);
    }
    const wake = () => { if (!frame && shown && !document.hidden) { last = 0; frame = requestAnimationFrame(render); } };
    new ResizeObserver(() => { size(); wake(); }).observe(root);
    new IntersectionObserver(entries => { shown = entries[0].isIntersecting; wake(); }).observe(root);
    document.addEventListener('visibilitychange', wake); calm.addEventListener('change', wake);
    if (matchMedia('(hover: hover)').matches) addEventListener('pointermove', e => { px = mix(px, e.clientX / innerWidth - .5, .12); py = mix(py, e.clientY / innerHeight - .5, .12); }, { passive: true });
    document.fonts && document.fonts.ready.then(wake);
    return { state, wake, pulse() { state.pulse = 1; wake(); }, near(x, y, reach = 34) { const box = canvas.getBoundingClientRect(); let best = null, d = reach; for (const s of seen) { const m = Math.hypot(s.x - (x - box.left), s.y - (y - box.top)); if (m < d) { d = m; best = s.b; } } return best; } };
  }
  window.Nova = { mount, clamp, mix, calm };
})();
