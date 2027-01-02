/* Pilot pay pages: filters on the list, the year and aircraft on an airline's page, and side by side. Nothing is stored or sent. */
{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const AIR = $('#data') ? JSON.parse($('#data').textContent) : [], by = Object.fromEntries(AIR.map(a => [a.id, a]));
const MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
const day = d => { const [y, m, n] = d.split('-').map(Number); return MON[m - 1] + ' ' + n + ', ' + y; };
const now = new Date(), two = n => String(n).padStart(2, '0'), today = [now.getFullYear(), two(now.getMonth() + 1), two(now.getDate())].join('-');
const col = dates => { let i = 0; dates.forEach((d, k) => { if (d <= today) i = k; }); return i; };
const comma = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
const money = (v, unit) => { if (unit !== 'h') return '$' + comma(Math.round(v)); const [a, b] = v.toFixed(2).split('.'); return '$' + comma(a) + '.' + b; };
const PER = { h: 'an hour', y: 'a year' }, STATE = { current: 'Current', talks: 'In negotiation', new: 'New deal', expired: 'Expired', none: 'No date found' };
const about = (v, t) => money(Math.floor(v * t.eh * 12 / 100 + .5) * 100, 'y');   // a year, to the nearest $100; eh = the hours a month
/* Every amount says which dollar it is. */
const coin = c => `<i class="cur">\u00a0${c}</i>`, coins = (t, c) => t.replace(/\$\d(?:[\d,]*\d)?(?:\.\d+)?(?: to (?:nearly |more than )?\$\d(?:[\d,]*\d)?(?:\.\d+)?)?/g, m => m + coin(c));
const press = (box, b) => { for (const x of box.children) x.setAttribute('aria-pressed', x === b); };
let picked = ['westjet-encore', 'morningstar'];

/* The rate in force today, wherever a page shows one. */
for (const b of $$('[data-rate]')) { const r = JSON.parse(b.dataset.rate); b.innerHTML = money(r.v[col(r.d)], r.u) + coin(b.closest('[data-cur]').dataset.cur); }

/* The list */
const list = $('#list');
const drawTray = () => {
  if (!list) return;
  for (const c of $$('input[type=checkbox]', list)) c.checked = picked.includes(c.value);
  $('#tray').hidden = picked.length < 2; $('#trayn').textContent = picked.length + ' picked';
  $('#traygo').href = 'compare/#' + picked.join(',');
};
if (list) {
  picked = $$('input:checked', list).map(c => c.value).slice(0, 3);
  const parts = $$('.country', list).map(s => ({ s, c: s.dataset.c, ul: $('ul', s), rows: $$('li', s) })); let state = 'all', land = 'all';
  const LAND = { ca: 'Canada', us: 'the United States' };
  const draw = () => {
    const q = $('#q').value.trim().toLowerCase(), kind = $('#kind').value, sort = $('#sort').value, N = { ca: 0, us: 0 }; let other = 0;
    const key = r => sort === 'name' ? $('h3', r).textContent.toLowerCase() : sort === 'n' ? -r.dataset.n : r.dataset.end;
    for (const p of parts) {
      for (const r of p.rows) { const on = (state === 'all' || r.dataset.state === state) && (!kind || r.dataset.kind === kind) && r.dataset.q.includes(q), here = land === 'all' || land === p.c; r.hidden = !(on && here); N[p.c] += on && here; other += on && !here; }
      p.ul.append(...(sort ? [...p.rows].sort((a, b) => key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0) : p.rows));   // each country on its own, never one pay against the other
      p.s.hidden = !N[p.c];
    }
    const n = N.ca + N.us, air = k => k === 1 ? '1 airline' : k + ' airlines';
    $('#count').textContent = N.ca && N.us ? `${air(n)}: ${N.ca} in Canada, ${N.us} in the United States` : air(n) + (n ? ' in ' + LAND[N.ca ? 'ca' : 'us'] : '');
    for (const x of $$('#nopay > [data-c]')) x.hidden = land !== 'all' && land !== x.dataset.c;
    $('#nopay .cn').textContent = land === 'us' ? 'in' : 'In';
    /* Someone who looks for an airline in the line under the list is told so. */
    const names = q ? $$('#nopay > :not([hidden]) a').filter(a => a.dataset.q.includes(q)).map(a => a.textContent) : [];
    $('#nomatch').hidden = n > 0;
    $('#nomatch').textContent = names.length ? `Pay is not public for ${names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0]}. See the line under this list.` : other ? `No match in ${LAND[land]}. Choose All to look in both countries.` : 'No airline with pay matches.';
  };
  const setLand = k => { land = LAND[k] ? k : 'all'; press($('#countries'), $(`[data-c=${land}]`, $('#countries'))); };
  $('#q').oninput = $('#kind').onchange = $('#sort').onchange = draw;
  $('#countries').onclick = e => { const b = e.target.closest('button'); if (!b) return; setLand(b.dataset.c); history.replaceState(null, '', land === 'all' ? location.pathname : '#' + land); draw(); };
  setLand(location.hash.slice(1));
  $('#states').onclick = e => { const b = e.target.closest('button'); if (!b) return; state = b.dataset.s; press($('#states'), b); draw(); const s = $('#states'); s.scrollLeft = b.offsetLeft - (s.clientWidth - b.offsetWidth) / 2; };
  /* On a phone the filters are one row that slides: the edge fades while there is more to see. */
  const edge = () => { const s = $('#states'); s.classList.toggle('more', s.scrollLeft + s.clientWidth < s.scrollWidth - 2); };
  $('#states').addEventListener('scroll', edge, { passive: true }); addEventListener('resize', edge); edge();
  list.onchange = e => { const id = e.target.value; if (e.target.checked) { picked.push(id); if (picked.length > 3) picked.shift(); } else picked = picked.filter(x => x !== id); drawTray(); };
  draw(); drawTray();
  addEventListener('pageshow', e => { if (e.persisted) { draw(); drawTray(); } });
}

/* One airline: the year and the aircraft */
for (const page of $$('[data-air]')) {
  const a = by[page.dataset.air];
  if (page.dataset.read && (now - new Date(page.dataset.read + 'T12:00:00')) / 864e5 > 183) $('.pay-head', page).insertAdjacentHTML('afterend', '<p class="old stale">Nobody has checked this page for more than six months. Look at the sources before you rely on it.</p>');
  if (!a || !a.tables.length || !$('[data-tn]', page)) continue;
  const T = $('[data-pick=table]', page), Y = $('[data-pick=year]', page);
  const years = t => { if (!Y) return; const c = col(t.dates); Y.innerHTML = t.dates.map((d, i) => `<option value="${i}">From ${day(d)}${i === c && !a.old ? ' (now)' : ''}</option>`).join(''); Y.value = c; };
  const draw = () => {
    const t = a.tables[T ? +T.value : 0], i = Y ? +Y.value : 0, est = t.unit === 'h', cell = (x, r) => x[r] && x[r][i] ? money(x[r][i], t.unit) + coin(a.cur) + (est ? `<small>(about ${about(x[r][i], t)}${coin(a.cur)})</small>` : '') : '';
    const seats = [['First officer', t.fo], ['Captain', t.ca]].filter(s => s[1].length), rows = Array.from({ length: Math.max(t.fo.length, t.ca.length) }, (_, r) => seats.map(s => cell(s[1], r))).filter(r => r.some(Boolean));
    $('.scale thead', page).innerHTML = `<tr><th scope="col">Step</th>${seats.map(s => `<th scope="col">${s[0]}${est ? '<small>an hour (a year)</small>' : ''}</th>`).join('')}</tr>`;
    $('.scale tbody', page).innerHTML = rows.map((r, k) => `<tr><th scope="row">${k + 1}</th>${r.map(v => `<td>${v}</td>`).join('')}</tr>`).join('');
    $('[data-tn]', page).textContent = t.name; $('[data-td]', page).textContent = day(t.dates[i]); $('[data-src]', page).textContent = t.src; $('[data-note]', page).textContent = t.note;
  };
  if (T) T.onchange = () => { years(a.tables[+T.value]); draw(); };
  if (Y) Y.onchange = draw;
  years(a.tables[T ? +T.value : 0]); draw();
}

/* Side by side */
const LABEL = { guarantee: 'Minimum guarantee', perdiem: 'Per diem', retire: 'Retirement', days: 'Schedule and days off', bases: 'Bases', vacation: 'Vacation' };
const chosen = {}; let yearly = false;
const drawVs = () => {
  const groups = [...new Set(AIR.map(a => a.g))], S = picked.map(k => by[k]);
  const table = a => a.tables[chosen[a.id] || 0];
  $('#pickers').innerHTML = [0, 1, 2].map(i => `<select class="field" id="p${i}" aria-label="Airline ${i + 1}"><option value="">${i < 2 ? 'Pick an airline' : picked[2] ? 'Only two airlines' : 'Add a third airline'}</option>${groups.map(g => `<optgroup label="${g}">${AIR.filter(a => a.g === g).map(a => `<option value="${a.id}" ${picked[i] === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}</optgroup>`).join('')}</select>`).join('');
  $$('#pickers select').forEach((s, i) => s.onchange = () => {
    const p = $$('#pickers select').map(x => x.value), was = picked[i] || '';
    p.forEach((v, k) => { if (k !== i && v && v === s.value) p[k] = was; });   // picking one that is already there swaps the two
    picked = p.filter(Boolean); save(); drawVs(); $('#p' + i).focus({ preventScroll: true });
  });
  const box = $('#vs'), n = S.length; box.hidden = !n; $('#vsblank').textContent = '';
  if (!n) return;
  box.style.setProperty('--n', n);
  $('#vsmix').hidden = new Set(S.map(a => a.cur)).size < 2;
  const blank = [];
  /* A row that nobody can fill is left out, and named once under the table. */
  const row = (h, f, cls = '') => { const v = S.map(f); if (v.every(x => !x || x.gap)) { blank.push(h); return ''; } return `<h3>${h}</h3>` + v.map(x => !x || x.gap ? `<p class="gap">${x ? x.gap : 'Not public'}</p>` : `<p class="${cls}">${x}</p>`).join(''); };
  const pay = (seat, r) => a => {
    const t = table(a); if (!t) return { gap: '<span aria-label="Not public">–</span>' };
    if (!t[seat].length) return { gap: 'Captains only' };
    const c = col(t.dates), x = t[seat].map(v => v[c]).filter(Boolean), p = r < 0 ? x.at(-1) : x[r]; if (!p) return { gap: 'No such step' };
    const end = r < 0 ? ', step ' + x.length : '';
    if (yearly && t.unit === 'h') return `${about(p, t)}${coin(a.cur)}<small>a year at ${t.eh} h a month${end}${a.old ? ', previous agreement' : ''}</small>`;
    return `${money(p, t.unit)}${coin(a.cur)}<small>${PER[t.unit]}${end}${a.old ? ', previous agreement' : ''}</small>`;
  };
  const block = (title, rows) => { const s = rows.join(''); return s ? `<h2>${title}</h2>${s}` : ''; };
  const scale = a => { const t = table(a); if (!t) return { gap: a.link ? `<a href="${a.link}">On the airline’s own site</a>` : a.own ? 'Only a few rates are public' : a.adv ? 'Full pay table not public' : 'Pay table not public' };
    return (a.tables.length > 1 ? `<select class="field" data-t="${a.id}" id="vt-${a.id}" aria-label="Aircraft, ${a.name}">${a.tables.map((x, i) => `<option value="${i}" ${i === (chosen[a.id] || 0) ? 'selected' : ''}>${x.name}</option>`).join('')}</select>` : t.name) + `<small>${a.old ? `Previous agreement, ${a.prev}. Rates from ` : 'From '}${day(t.dates[col(t.dates)])}</small>`; };
  const steps = blank.length;
  let h = S.map(a => `<p class="who"><a href="../${a.id}/">${a.name}</a></p>`).join('')
    + row('Agreement', a => `<span class="tag ${a.state}">${STATE[a.state]}</span><small>${a.dates}</small>`) + row('Aircraft', a => a.fleet);
  if (S.some(a => a.adv)) h += row('Starting pay, from the airline’s careers page', a => a.adv ? `First officer ${money(a.adv[0], 'y')}, captain ${money(a.adv[1], 'y')}<small>a year, ${a.adv[2]}</small>` : { gap: '–' });
  const REPORTED = '<span class="rtag">Reported</span>', some = (r, c, tag) => `${tag}<span class="replist">${r.rows.map(r => `<span><b>${coins(r.v, c)}</b> ${PER[r.u]}${r.a ? ` (about ${coins(r.a, c)} a year)` : ''}<small>${r.who}${r.s ? '. ' + r.s : ''}</small></span>`).join('')}</span><small>${r.by}</small>`;
  const gap = a => ({ gap: table(a) ? 'Has a pay scale, below' : a.rep || a.own ? 'See the other pay row' : 'None found' });
  if (S.some(a => a.own)) h += row('A few rates from the airline’s own page', a => a.own ? some(a.own, a.cur, '') : gap(a));
  if (S.some(a => a.rep)) h += row('Reported pay, not checked on the agreement', a => a.rep ? some(a.rep, a.cur, REPORTED) : gap(a));
  h += row('Pay scale', scale)
    + block('First officer', [row('Step 1', pay('fo', 0), 'big'), row('Step 3', pay('fo', 2), 'big'), row('Step 5', pay('fo', 4), 'big'), row('Top step', pay('fo', -1), 'big')])
    + block('Captain', [row('Step 1', pay('ca', 0), 'big'), row('Step 5', pay('ca', 4), 'big'), row('Top step', pay('ca', -1), 'big')]);
  if (S.every(a => !table(a))) blank.length = steps, blank.push('pay scale');
  h += block('The rest', Object.keys(LABEL).map(k => row(LABEL[k], a => (a.facts[k][0] && coins(a.facts[k][0], a.cur)) || (a.facts[k][1] === 'Paid as a salary' ? 'Paid as a salary' : { gap: a.facts[k][1] }))));
  box.innerHTML = h;
  if (blank.length) { const w = [...new Set(blank)].map(b => b.toLowerCase()); $('#vsblank').textContent = `Not public or not added yet for ${n > 1 ? 'any of these' : 'this airline'}: ${w.length > 1 ? w.slice(0, -1).join(', ') + ' and ' + w.at(-1) : w[0]}.`; }
  $$('[data-t]', box).forEach(s => s.onchange = () => { chosen[s.dataset.t] = +s.value; drawVs(); $('#vt-' + s.dataset.t).focus({ preventScroll: true }); });
};
const save = () => { history.replaceState(null, '', '#' + picked.join(',')); drawTray(); };
if ($('#vs')) {
  const read = () => { const p = [...new Set(location.hash.slice(1).split(','))].filter(k => by[k]).slice(0, 3); if (p.length) picked = p.length > 1 ? p : [p[0], p[0] === 'westjet-encore' ? 'morningstar' : 'westjet-encore']; };
  $('#unit').onclick = e => { const b = e.target.closest('button'); if (!b) return; yearly = b.dataset.y === '1'; press($('#unit'), b); drawVs(); };
  read(); drawVs();
  addEventListener('hashchange', () => { read(); drawVs(); });
}
}
