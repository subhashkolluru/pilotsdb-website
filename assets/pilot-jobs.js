{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5; };
const num = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d) / 864e5; };
const rows = $$('.jobs li'), now = today();
const WARN = 14, HIDE = 30; // days since we last looked at the airline's page
const old = e => now - num(e.dataset.checked), closed = e => !!e.dataset.closes && num(e.dataset.closes) < now, gone = e => closed(e) || old(e) > HIDE;
// a job's own page says when it is closed or old, and leaves out the airline's other jobs that are gone
for (const v of $$('[data-view]')) {
  const p = v.querySelector('[data-stale]');
  if (closed(v)) p.textContent = 'This job’s closing date has passed.';
  else if (old(v) > WARN) p.textContent = `We last checked this job ${old(v)} days ago. Look at the airline’s page before you rely on it.`;
  p.hidden = !closed(v) && old(v) <= WARN;
}
for (const l of $$('[data-ref]')) l.hidden = gone(l);
// the list: search, seat and hours
if ($('#find')) {
for (const r of rows) {
  r.gone = gone(r);
  if (!r.gone && old(r) > WARN) { const s = r.querySelector('.when small'); s.textContent += ', more than 14 days ago'; s.classList.add('small-stale'); }
}
const find = $('#find'), hours = $('#hours'), plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '').toLowerCase();
let seat = '';
const draw = () => {
  const words = plain(find.value).split(/\s+/).filter(Boolean), h = hours.value.replace(/\D/g, ''), mine = h === '' ? null : +h;
  let n = 0, open = 0;
  for (const r of rows) {
    const text = plain(r.dataset.find), need = +r.dataset.hours || 0;
    const ok = !r.gone && words.every(w => text.includes(w)) && (!seat || r.dataset.seat.split(' ').includes(seat)) && (mine === null || need <= mine);
    r.hidden = !ok; if (ok) { n++; if (!r.dataset.hours) open++; }
  }
  let air = 0;
  for (const s of $$('.jobs')) { s.hidden = !s.querySelector('li:not([hidden])'); air += !s.hidden; }
  $('#count').textContent = n ? `${n} open job${n === 1 ? '' : 's'} at ${air} airline${air === 1 ? '' : 's'}` : '';
  const none = $('#nomatch'); none.hidden = n > 0;
  if (rows.every(r => r.gone)) none.textContent = 'We haven’t checked these jobs in the last 30 days, so they are hidden. Look at each airline’s own careers page.'; $('.jobhead').hidden = !n;
  const note = $('#hnote'); note.hidden = mine === null || !n;
  note.textContent = 'By total time only, so read what else each ad asks for.' + (open ? ` ${open} of them give${open === 1 ? 's' : ''} no minimum.` : '');
};
find.addEventListener('input', draw); hours.addEventListener('input', draw);
for (const b of $$('#seat button')) b.addEventListener('click', () => { seat = b.dataset.v; for (const x of $$('#seat button')) x.setAttribute('aria-pressed', x === b); draw(); });
draw(); addEventListener('pageshow', draw); // the browser can put back what was typed
}
}
