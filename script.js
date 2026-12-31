bindText(); setupReply(); $$('[data-music]').forEach(b => b.onclick = () => Music.toggle());
const pages = $$('.page'), names = ['Cover', 'The two of us', 'The letter', 'The date', 'The days', 'The place', 'Your reply', 'The end']; let at = 0;
pages.forEach((p, i) => p.style.setProperty('--i', i));
/* turn to page n. Pages before it lie face down on the left */
function go(n) {
  at = Math.min(pages.length - 1, Math.max(0, n));
  pages.forEach((p, i) => { p.classList.toggle('past', i < at); p.classList.toggle('now', i === at); p.classList.toggle('under', i === at + 1); p.inert = i !== at });
  $('#where').textContent = names[at]; $('#prev').disabled = !at; $('#next').disabled = at === pages.length - 1;
}
const turn = d => { if (at === 0 && d > 0) Music.play(); go(at + d) };
$('#cover').onclick = $('#next').onclick = () => turn(1); $('#prev').onclick = () => turn(-1); $('#again').onclick = () => go(0);
$('#skip').onclick = () => { document.body.classList.add('quick'); go(1) };
addEventListener('keydown', e => { if (e.target.closest('input, textarea, dialog') || $('dialog[open]')) return; if (e.key === 'ArrowRight' || e.key === 'PageDown') turn(1); if (e.key === 'ArrowLeft' || e.key === 'PageUp') turn(-1) });
let sx = null, sy; const book = $('#book'); book.addEventListener('pointerdown', e => { if (e.target.closest('input, textarea')) return; sx = e.clientX; sy = e.clientY }); const drop = e => { if (sx === null) return; const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { swiped = true; setTimeout(() => swiped = false, 50); turn(dx < 0 ? 1 : -1) } }; let swiped = false;
addEventListener('pointerup', drop); addEventListener('pointercancel', drop); book.addEventListener('click', e => { if (swiped) { e.stopPropagation(); e.preventDefault() } }, true);
let still = 0; book.addEventListener('wheel', e => { if (e.target.closest('.scroll')) return; const now = Date.now(); if (Math.abs(e.deltaY) > 12 && now - still > 900) { still = now; turn(e.deltaY > 0 ? 1 : -1) } }, { passive: true });

/* the month as a chinar: a leaf for each day, and the wedding day in gold */
const [Y, M, D] = INVITE.wedding.split('-').map(Number), tree = $('#tree'), C = ['#c4451c', '#d8622a', '#a83213', '#b4521f'], n = new Date(Y, M, 0).getDate();
tree.innerHTML = '<svg class="trunk" viewBox="0 0 300 300" aria-hidden="true"><path d="M132 300c10-50 8-80 4-110-20-14-50-24-76-50 34 14 54 18 74 26-6-34-20-60-34-88 26 26 40 48 50 78 8-34 14-64 12-100 14 36 12 70 4 106 18-28 40-46 72-62-22 26-44 52-60 84 28-12 48-14 74-12-32 10-62 22-80 44-4 32 0 56 10 84Z" fill="#4a2a1c"/></svg>';
for (let d = 1, i = 0; d <= n; d++) { const day = d === D, e = document.createElement('i'), a = i * 2.39996, r = 10.5 * Math.sqrt(i + 3.2); if (!day) i++; const x = day ? 50 : 50 + r * .78 * Math.cos(a), y = day ? 38 : 40 + r * .63 * Math.sin(a); e.className = 'leaf' + (day ? ' day' : ''); e.style.cssText = `left:${x}%;top:${y}%;font-style:normal;--k:${d};--r:${(d * 47) % 70 - 35}deg;--c:${day ? '#ffc94a' : C[d % 4]}`; e.innerHTML = `<svg aria-hidden="true"><use href="#chinar"/></svg><span>${d}</span>`; tree.append(e) }
$('#day').textContent = INVITE.dateLine; $('#save').onclick = () => saveEvent({ ...INVITE.events[1], name: 'Wedding' });

/* the days fold open like a paper fan, one at a time */
const F = ['#b43c17', '#2f6a73', '#7a4a1c', '#6b2f4a'], open = e => $$('.fold').forEach(f => { const on = f === e; f.classList.toggle('open', on); $('button', f).setAttribute('aria-expanded', on) });
INVITE.events.forEach((ev, i) => { const e = document.createElement('div'); e.className = 'fold'; e.style.setProperty('--c', F[i % 4]); e.innerHTML = '<button aria-expanded="false"><span></span><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button><div class="body"><div><section><time></time><p></p><button class="link">Add to calendar</button></section></div></div>'; $('button span', e).textContent = ev.name; $('time', e).textContent = fmt(ev.start, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true }).replace(',', ''); $('p', e).textContent = ev.line; $('button', e).onclick = () => open(e.classList.contains('open') ? null : e); $('.link', e).onclick = () => saveEvent(ev); $('#folds').append(e) });
open($('.fold')); $('#map').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(INVITE.venue.map);
if (!calm) for (let i = 0; i < 5; i++) { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'drift'); s.setAttribute('aria-hidden', 'true'); s.style.cssText = `left:${8 + i * 21}%;--c:${C[i % 4]};--t:${11 + i * 2}s;--w:${-i * 4}s`; s.innerHTML = '<use href="#chinar"/>'; document.body.append(s) }
go(0);
