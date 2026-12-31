/* Shared helpers: text binding, petals, music, calendar files, reveal-on-scroll */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const dt = s => new Date(s + INVITE.timezone);
const fmt = (s, o) => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', ...o }).format(dt(s));

/* <span data-t="bride.first"> is filled from config.js */
function bindText() {
  $$('[data-t]').forEach(e => { e.textContent = e.dataset.t.split('.').reduce((o, k) => o?.[k], INVITE) ?? '' });
  document.title = `${INVITE.bride.first} & ${INVITE.groom.first} | ${INVITE.city}`;
}
/* adds .in once when an element is seen, then runs fn */
function onSee(el, fn, amount = .35) {
  const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); el.classList.add('in'); fn?.(el) } }), { threshold: amount });
  o.observe(el);
}

/* ---------- one section at a time ----------
   Stage.add(el, play, ms): when el is in view, play() runs and the page holds still
   until it is finished (ms, or the promise play returns). Set holdScroll: false in config.js to turn this off. */
const Stage = (() => {
  const items = [], root = document.documentElement; let busy = 0, moving = false, still, id = 0;
  const release = () => { id++; busy = 0; root.classList.remove('hold') };
  async function hold(work) {
    if (calm || INVITE.holdScroll === false) return;
    const me = ++id; busy = 1; root.classList.add('hold');
    await Promise.race([work, wait(12000)]); // never holds longer than 12 seconds
    if (me === id) { release(); setTimeout(pump, 500) }
  }
  function pump() {
    if (busy || moving || document.body.classList.contains('locked')) return;
    const vh = innerHeight, ready = items.filter(i => { const r = i.el.getBoundingClientRect(); return Math.min(r.bottom, vh) - Math.max(r.top, 0) >= i.amount * Math.min(r.height, vh) });
    if (!ready.length) return;
    ready.forEach(i => items.splice(items.indexOf(i), 1));
    const el = ready[0].el, r = el.getBoundingClientRect();
    hold(Promise.all(ready.map(i => { i.el.classList.add('in'); return Promise.all([i.play?.(), wait(i.ms)]) })));
    if (ready.length === 1 && busy && (r.top < 0 || r.bottom > vh)) el.scrollIntoView({ block: r.height > vh ? 'start' : 'center', behavior: 'smooth' });
  }
  const stop = e => { if (busy && !e.target.closest?.('dialog')) e.preventDefault() };
  addEventListener('wheel', stop, { passive: false }); addEventListener('touchmove', stop, { passive: false });
  addEventListener('scroll', () => { if (moving) { clearTimeout(still); still = setTimeout(() => { moving = false; pump() }, 180) } else pump() }, { passive: true });
  addEventListener('resize', pump);
  // menu links always work, even during a hold
  addEventListener('click', e => { if (e.target.closest?.('a[href^="#"]')) { release(); moving = true; clearTimeout(still); still = setTimeout(() => { moving = false; pump() }, 400) } }, true);
  return { add(el, play, ms = 0, amount = .75) { items.push({ el, play, ms, amount }) }, hold, release, pump };
})();

/* runs enter() each time el is properly in view, leave() once it is fully out */
function eachVisit(el, enter, leave, amount = .6) {
  let inside = true; // the first visit is played by Stage
  new IntersectionObserver(es => { const e = es.at(-1); if (!inside && e.intersectionRatio >= amount) { inside = true; enter() } else if (inside && !e.isIntersecting) { inside = false; leave() } }, { threshold: [0, amount] }).observe(el);
}
/* walks through the month one date at a time, up to the wedding day.
   hop: the heart jumps along; otherwise only the numbers light up. alive() turns false when cancelled */
async function walkDates(grid, heart, last, { hop, alive }) {
  const cell = d => $(`[data-d="${d}"]`, grid);
  const spot = d => { const a = cell(d).getBoundingClientRect(), b = heart.parentElement.getBoundingClientRect(); return [a.left - b.left + a.width / 2 - heart.clientWidth / 2, a.top - b.top + a.height / 2 - heart.clientHeight / 2 + 1] };
  const put = ([x, y]) => { heart.style.transform = `translate(${x}px,${y}px)` };
  if (!calm) for (let d = 1; d <= last; d++) {
    if (!alive()) return false;
    const ms = d > last - 4 ? 260 : 165, to = spot(d); // slows down near the day
    if (hop) { const [x, y] = d > 1 ? spot(d - 1) : [to[0], to[1] - 40]; put(to); heart.style.opacity = 1; await heart.animate([{ transform: `translate(${x}px,${y}px)` }, { transform: `translate(${(x + to[0]) / 2}px,${Math.min(y, to[1]) - 13}px) scale(1.12)` }, { transform: `translate(${to[0]}px,${to[1]}px)` }], { duration: ms, easing: 'ease-in-out' }).finished }
    cell(d).animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)', color: '#c2185b', fontWeight: 700, offset: .35 }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' });
    if (!hop) await wait(ms * .7);
  }
  if (!alive()) return false;
  put(spot(last)); heart.style.opacity = 1; cell(last).classList.add('hit'); return true;
}

/* tells fn(id) which section is being read, whenever that changes */
function spy(ids, fn) {
  let now; const look = () => { const id = ids.filter(i => $('#' + i).getBoundingClientRect().top <= innerHeight * .45).at(-1) ?? ids[0]; if (id !== now) fn(now = id) };
  addEventListener('scroll', look, { passive: true }); addEventListener('resize', look); look();
}

/* ---------- drifting petals, or embers that rise like sparks from a lamp ---------- */
const Petals = (() => {
  let c, x, W, H, list = [], on = false, colors = [], ember = false;
  const add = (p = {}) => list.push({ x: Math.random() * W, y: -20, vx: (Math.random() - .5) * .5, vy: .5 + Math.random() * .8, s: 3.5 + Math.random() * 4, a: Math.random() * 6, va: (Math.random() - .5) * .05, f: Math.random() * 6, c: colors[Math.floor(Math.random() * colors.length)], life: Infinity, ...(ember && { y: H + 10, vy: -.35 - Math.random() * .6, s: 1 + Math.random() * 1.5 }), ...p });
  const size = () => { const r = c.parentElement.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); W = r.width; H = innerHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0) };
  const tick = () => {
    x.clearRect(0, 0, W, H);
    if (on && list.length < 11 && Math.random() < .025) add();
    list = list.filter(p => p.y < H + 30 && p.y > -30 && p.life > 0);
    for (const p of list) {
      p.x += p.vx + Math.sin(p.f += .02) * .4; p.y += p.vy; if (p.g) { p.vy += p.g; p.vx *= .985 } p.a += p.va; p.life--;
      if (ember) { const a = Math.min(1, p.life / 40) * (.55 + .45 * Math.sin(p.f * 4)); x.fillStyle = p.c; x.globalAlpha = a * .22; x.beginPath(); x.arc(p.x, p.y, p.s * 3.6, 0, 6.3); x.fill(); x.globalAlpha = a; x.beginPath(); x.arc(p.x, p.y, p.s, 0, 6.3); x.fill(); continue }
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(1, .45 + .5 * Math.abs(Math.sin(p.f * 1.3))); x.globalAlpha = Math.min(.9, p.life / 40); x.fillStyle = p.c;
      x.beginPath(); x.moveTo(0, -p.s); x.bezierCurveTo(p.s * 1.3, -p.s * .8, p.s, p.s, 0, p.s * 1.1); x.bezierCurveTo(-p.s, p.s, -p.s * 1.3, -p.s * .8, 0, -p.s); x.fill(); x.restore();
    }
    x.globalAlpha = 1; requestAnimationFrame(tick);
  };
  return {
    start(canvas, cols, kind) { ember = kind === 'ember'; c = canvas; x = c.getContext('2d'); colors = cols; size(); addEventListener('resize', size); on = !calm; tick() },
    burst(el, n = 26) { if (calm) return; const r = el.getBoundingClientRect(), b = c.getBoundingClientRect(); for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, v = 1 + Math.random() * 3; add({ x: r.left - b.left + r.width / 2, y: r.top + r.height / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.6, g: .05, life: 150 }) } }
  };
})();

/* ---------- music: a gentle plucked raga made in the browser, or your own file ---------- */
const Music = (() => {
  let ctx, out, timer, playing = false, step = 0, audio;
  const N = INVITE.notes ?? [0, 4, 7, 11, 12, 11, 7, 9, 7, 4, 2, 4, 0, -5, 0, 2, 4, 7, 9, 12, 14, 12, 9, 7, 4, 7, 4, 2, 0, null, 0, null];
  const hz = n => 261.63 * 2 ** (n / 12);
  const pluck = (f, t, v, d) => [[1, v], [2, v * .35], [3, v * .16], [4.02, v * .07]].forEach(([m, g]) => { const o = ctx.createOscillator(), a = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * m; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + .008); a.gain.exponentialRampToValueAtTime(.0001, t + d / Math.sqrt(m)); o.connect(a).connect(out); o.start(t); o.stop(t + d) });
  const beat = () => { const t = ctx.currentTime + .06, n = N[step % N.length]; if (n !== null) pluck(hz(n), t, .16, 1.9); if (step % 8 === 0) pluck(hz(-24), t, .16, 4.5); if (step % 8 === 4) pluck(hz(-17), t, .11, 4); if (step % 4 === 2) pluck(hz(-12), t, .06, 2.5); step++ };
  const paint = () => $$('[data-music]').forEach(b => { b.classList.toggle('on', playing); b.setAttribute('aria-pressed', playing); b.setAttribute('aria-label', playing ? 'Pause music' : 'Play music') });
  return {
    play() {
      if (playing) return; playing = true; paint();
      if (INVITE.music) { audio ??= Object.assign(new Audio(INVITE.music), { loop: true, volume: .6 }); audio.play().catch(() => { playing = false; paint() }); return }
      if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); const dl = ctx.createDelay(1), fb = ctx.createGain(); dl.delayTime.value = .33; fb.gain.value = .32; out.connect(ctx.destination); out.connect(dl); dl.connect(fb).connect(dl); fb.connect(ctx.destination) }
      ctx.resume(); beat(); timer = setInterval(beat, INVITE.tempo ?? 430);
    },
    stop() { playing = false; paint(); clearInterval(timer); audio?.pause(); ctx?.suspend() },
    toggle() { playing ? this.stop() : this.play() }
  };
})();

/* ---------- add to calendar (.ics) ---------- */
function saveEvent(ev) {
  const z = s => dt(s).toISOString().replace(/[-:]|\.\d+/g, ''), esc = s => s.replace(/([,;\\])/g, '\\$1');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Wedding Invitation//EN', 'BEGIN:VEVENT', `UID:${z(ev.start)}-${ev.name.replace(/\W/g, '')}@invite`, `DTSTAMP:${z(ev.start)}`, `DTSTART:${z(ev.start)}`, `DTEND:${z(ev.end)}`, `SUMMARY:${esc(`${ev.name}: ${INVITE.bride.first} & ${INVITE.groom.first}`)}`, `LOCATION:${esc(`${INVITE.venue.name}, ${INVITE.venue.address}`)}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })), download: ev.name.toLowerCase().replace(/\W+/g, '-') + '.ics' });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/* ---------- calendar grid ---------- */
function monthGrid(box, year, month, monday) { // month is 1-12
  const pad = (new Date(year, month - 1, 1).getDay() + (monday ? 6 : 0)) % 7, days = new Date(year, month, 0).getDate();
  box.replaceChildren(...(monday ? 'Mo Tu We Th Fr Sa Su' : 'Su Mo Tu We Th Fr Sa').split(' ').map(d => Object.assign(document.createElement('b'), { textContent: d })), ...Array.from({ length: pad + days }, (_, i) => { const s = document.createElement('span'); if (i >= pad) { s.textContent = i - pad + 1; s.dataset.d = i - pad + 1 } s.style.setProperty('--i', i); return s }));
}

/* ---------- reply form ---------- */
function setupReply() {
  const form = $('#reply-form'), dlg = $('#reply-preview'), guests = form.guests;
  $('#event-checks').replaceChildren(...INVITE.events.map(e => { const l = document.createElement('label'); l.className = 'check'; const i = Object.assign(document.createElement('input'), { type: 'checkbox', name: 'events', value: e.name }); const s = document.createElement('span'); s.append(e.name, Object.assign(document.createElement('small'), { textContent: fmt(e.start, { day: 'numeric', month: 'short' }) })); l.append(i, s); return l }));
  $$('[data-step]', form).forEach(b => b.onclick = () => { guests.value = Math.min(10, Math.max(1, +guests.value + +b.dataset.step)) });
  form.onchange = () => form.classList.toggle('declined', form.join.value === 'no');
  form.onsubmit = e => {
    e.preventDefault(); const d = new FormData(form), yes = d.get('join') === 'yes', evs = d.getAll('events');
    const lines = [`Dear ${INVITE.bride.first} & ${INVITE.groom.first},`, yes ? `We will gladly join you. Guests: ${guests.value}.` : 'Sorry, we cannot be there, but we send our love.', yes && evs.length ? `Celebrations: ${evs.join(', ')}.` : '', d.get('wish').trim(), `With love, ${d.get('name').trim()}`].filter(Boolean);
    $('#reply-text').replaceChildren(...lines.map(t => Object.assign(document.createElement('p'), { textContent: t })));
    const send = $('#reply-send'), wa = INVITE.whatsapp.replace(/\D/g, ''); send.hidden = !wa; if (wa) send.href = `https://wa.me/${wa}?text=${encodeURIComponent(lines.join('\n'))}`;
    $('#reply-note').hidden = !!wa; dlg.showModal(); 
  };
  $('#reply-close').onclick = () => dlg.close();
}
function setupMenu() {
  const m = $('#menu'); $('#menu-open').onclick = () => m.showModal(); m.onclick = e => { if (e.target === m || e.target.closest('a,button')) m.close() };
  $$('[data-music]').forEach(b => b.onclick = () => Music.toggle());
  document.addEventListener('visibilitychange', () => { if (document.hidden) Music.stop() });
}
