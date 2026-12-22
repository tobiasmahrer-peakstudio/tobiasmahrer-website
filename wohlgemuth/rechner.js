// Rechner: Paket selbst zusammenstellen, Preis als Schätzung.
// ----------------------------------------------------------------------------------
// PREISMODELL (Annahme, eingestellt auf die drei Pakete):
//   Mit den Auswahlen von «Sparren», «Dachstuhl» und «First» ergeben sich genau die
//   Richtpreise aus dem Jahresplan (Einrichtung CHF 500 / 900 / 1’500, Betreuung pro Monat
//   CHF 600 / 1’200 / 1’900). Dazwischen ist es eine lineare Schätzung aus Einzelbeträgen.
//   Alle Beträge unten sind Richtwerte. Zum Anpassen nur die Zahlen m (pro Monat) und
//   s (einmalig) ändern.
// ----------------------------------------------------------------------------------
(function () {
  const BASIS_MONAT = 200;      // Planung, Schnitt, Veröffentlichung, Betreuung
  const BASIS_EINRICHTUNG = 500; // Konten, Messung, Start

  const GROUPS = [
    { key: 'drehtage', label: 'Drehtage vor Ort', opts: [
      { v: 'h2', l: 'Halber Tag alle 2 Monate', m: 150 },
      { v: 'h1', l: 'Halber Tag pro Monat', m: 440 },
      { v: 'd1', l: 'Ganzer Tag pro Monat', m: 740 }] },
    { key: 'reels', label: 'Reels pro Monat', opts: [
      { v: '2', l: '2', m: 100 }, { v: '3', l: '3', m: 260 }, { v: '4', l: '4', m: 390 }] },
    { key: 'posts', label: 'Beiträge / Karussells pro Monat', opts: [
      { v: '1', l: '1', m: 50 }, { v: '2', l: '2', m: 100 }, { v: '4', l: '4', m: 170 }] },
    { key: 'plat', label: 'Werbung', opts: [
      { v: 'none', l: 'Keine Werbung', m: 0 }, { v: 'meta', l: 'Meta (Instagram, Facebook)', m: 100 }, { v: 'mg', l: 'Meta und Google', m: 160 }] },
    { key: 'kamp', label: 'Kampagnen gleichzeitig', when: s => s.plat !== 'none', opts: [
      { v: '1', l: '1', m: 0 }, { v: '2', l: '2', m: 40 }, { v: '3', l: '2 bis 3', m: 60 }] },
    { key: 'budget', label: 'Werbebudget pro Monat', when: s => s.plat !== 'none', hint: 'Das Werbebudget bezahlst du direkt an Meta und Google. Es kommt zum Preis dazu.', sliders: [
      { k: 'meta', l: 'Meta (Instagram, Facebook)', min: 0, max: 1500, step: 50, when: s => s.plat !== 'none' },
      { k: 'google', l: 'Google Suchanzeigen', min: 0, max: 600, step: 50, when: s => s.plat === 'mg' }] },
    { key: 'landing', label: 'Neue Seiten für Lehre, Jobs und Sanierung (einmalig)', opts: [
      { v: 'none', l: 'Keine', s: 0 }, { v: 'jobs', l: 'Lehre/Jobs', s: 400 }, { v: 'beide', l: 'Lehre/Jobs und Sanierung', s: 1000 }] },
    { key: 'film', label: 'Recruiting- und Imagefilm', opts: [
      { v: 'no', l: 'Kein Film', m: 0 }, { v: 'yes', l: '1 kurzer Film pro Jahr', m: 100 }] },
    { key: 'eval', label: 'Auswertung', opts: [
      { v: 'q', l: 'Pro Quartal', t: 'pro Quartal', m: 0 }, { v: 'm', l: 'Pro Monat', t: 'pro Monat', m: 80 }] },
    { key: 'months', label: 'Laufzeit', opts: [
      { v: '3', l: '3 Monate (Probephase)', m: 0 }, { v: '6', l: '6 Monate', m: 0 }, { v: '12', l: '12 Monate', m: 0 }] },
  ];

  const PRESETS = {
    sparren:   { name: 'Sparren',   s: { drehtage: 'h2', reels: '2', posts: '1', plat: 'meta', kamp: '1', meta: 300, google: 0,   landing: 'none',  film: 'no',  eval: 'q' } },
    dachstuhl: { name: 'Dachstuhl', s: { drehtage: 'h1', reels: '3', posts: '2', plat: 'mg',   kamp: '2', meta: 400, google: 200, landing: 'jobs',  film: 'no',  eval: 'q' } },
    first:     { name: 'First',     s: { drehtage: 'd1', reels: '4', posts: '4', plat: 'mg',   kamp: '3', meta: 600, google: 300, landing: 'beide', film: 'yes', eval: 'm' } },
  };

  const opt = (g, v) => GROUPS.find(x => x.key === g).opts.find(o => o.v === v);

  // ---------- Rechnen ----------
  function calc(s) {
    let monat = BASIS_MONAT;
    ['drehtage', 'reels', 'posts', 'plat', 'film', 'eval'].forEach(k => { monat += opt(k, s[k]).m; });
    if (s.plat !== 'none') monat += opt('kamp', s.kamp).m;
    const einrichtung = BASIS_EINRICHTUNG + opt('landing', s.landing).s;
    const budgetMonat = s.plat === 'none' ? 0 : s.meta + (s.plat === 'mg' ? s.google : 0);
    const n = Number(s.months || 12);
    const betreuung = einrichtung + n * monat;
    const budget = n * budgetMonat;
    return { monat, einrichtung, budgetMonat, n, betreuung, budget, total: betreuung + budget };
  }

  const OPT_KEYS = ['drehtage', 'reels', 'posts', 'plat', 'kamp', 'landing', 'film', 'eval'];
  function match(s) {
    for (const [id, p] of Object.entries(PRESETS)) {
      if (OPT_KEYS.every(k => k === 'kamp' && s.plat === 'none' ? true : p.s[k] === s[k])) return id;
    }
    return null;
  }
  function nearest(s) {
    const m = calc({ ...s, months: '12' }).monat;
    let best = null, d = 1e9;
    for (const [id, p] of Object.entries(PRESETS)) {
      const x = Math.abs(calc({ ...p.s, months: '12' }).monat - m);
      if (x < d) { d = x; best = id; }
    }
    return best;
  }

  const fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '’');
  const chf = n => 'CHF ' + fmt(n);
  const r100 = n => Math.round(n / 100) * 100;
  const r50 = n => Math.round(n / 50) * 50;

  function leistungen(s) {
    const n = Number(s.months);
    const halbe = s.drehtage === 'h2' ? n / 2 : s.drehtage === 'h1' ? n : 2 * n;   // in halben Tagen
    const tage = halbe / 2;
    const out = [
      `${opt('drehtage', s.drehtage).l}: in ${n} Monaten rund ${String(tage).replace('.', ',')} Drehtage`,
      `${s.reels} Reels und ${s.posts} ${s.posts === '1' ? 'Beitrag' : 'Beiträge'} pro Monat (in ${n} Monaten rund ${s.reels * n} Reels und ${s.posts * n} Beiträge)`,
      s.plat === 'none' ? 'Keine Werbung, nur organische Beiträge'
        : `Werbung auf ${s.plat === 'mg' ? 'Meta und Google' : 'Meta'}, ${opt('kamp', s.kamp).l} ${s.kamp === '1' ? 'Kampagne' : 'Kampagnen'} gleichzeitig`,
    ];
    if (s.landing !== 'none') out.push(`Neue Seiten: ${opt('landing', s.landing).l}`);
    if (s.film === 'yes') out.push('1 kurzer Recruiting- und Imagefilm pro Jahr');
    out.push(`Auswertung: ${opt('eval', s.eval).t}`);
    return out;
  }

  function summaryText(s) {
    const c = calc(s), id = match(s) || nearest(s);
    const head = match(s) ? `Rechner-Auswahl: Paket «${PRESETS[id].name}»` : `Rechner-Auswahl: eigene Zusammenstellung (ähnlich «${PRESETS[id].name}»)`;
    return [head, ...leistungen(s).map(x => '- ' + x),
      `Laufzeit ${c.n} Monate: Betreuung inkl. Einrichtung ca. ${chf(r100(c.betreuung))}, Werbebudget ca. ${chf(r100(c.budget))}, Total ca. ${chf(r100(c.total))} (Schätzung)`].join('\n');
  }

  globalThis.WDRechner = { calc, PRESETS, GROUPS, match, nearest, summaryText, chf, r100 };
  if (typeof document === 'undefined') return;

  // ---------- Oberfläche ----------
  const root = document.getElementById('rechner-app');
  if (!root) return;
  const state = { ...PRESETS.dachstuhl.s, months: '12' };
  const el = (t, c, h) => { const e = document.createElement(t); if (c) e.className = c; if (h != null) e.innerHTML = h; return e; };

  const presetBar = el('div', 'rc__presets');
  presetBar.setAttribute('role', 'group'); presetBar.setAttribute('aria-label', 'Start mit einem Paket');
  presetBar.appendChild(el('span', 'rc__lbl', 'Starten mit'));
  const seg = el('div', 'seg seg--wrap');
  Object.entries(PRESETS).forEach(([id, p]) => {
    const b = el('button', null, `«${p.name}»`); b.type = 'button'; b.dataset.preset = id; seg.appendChild(b);
  });
  presetBar.appendChild(seg);

  const controls = el('div', 'rc__controls');
  const groupEls = {};
  GROUPS.forEach(g => {
    const fs = el('fieldset', 'rc__grp'); fs.dataset.group = g.key;
    fs.appendChild(el('legend', null, g.label));
    if (g.opts) {
      const row = el('div', 'seg seg--wrap');
      g.opts.forEach(o => { const b = el('button', null, o.l); b.type = 'button'; b.dataset.k = g.key; b.dataset.v = o.v; row.appendChild(b); });
      fs.appendChild(row);
    }
    if (g.multi) {
      const row = el('div', 'rc__checks');
      g.multi.forEach(c => {
        const lab = el('label', 'rc__chk', `<input type="checkbox" data-c="${c.k}"><span>${c.l}</span>`);
        row.appendChild(lab);
      });
      fs.appendChild(row);
    }
    if (g.sliders) {
      g.sliders.forEach(sl => {
        const w = el('div', 'rc__slider'); w.dataset.slider = sl.k;
        w.innerHTML = `<label>${sl.l}<output></output></label><input type="range" min="${sl.min}" max="${sl.max}" step="${sl.step}" aria-label="${sl.l}, CHF pro Monat">`;
        fs.appendChild(w);
      });
    }
    if (g.hint) fs.appendChild(el('p', 'small rc__hint', g.hint));
    controls.appendChild(fs); groupEls[g.key] = fs;
  });

  const out = el('aside', 'rc__out wcard');
  out.setAttribute('aria-live', 'polite');
  out.innerHTML = `
    <p class="rc__tag" data-tag></p>
    <p class="rc__big"><small>Geschätztes Total</small><b data-total></b><em data-tl></em></p>
    <dl class="rc__lines">
      <div><dt>Betreuung pro Monat</dt><dd data-monat></dd></div>
      <div><dt>Einrichtung einmalig</dt><dd data-einr></dd></div>
      <div><dt>Werbebudget pro Monat</dt><dd data-bm></dd></div>
      <div><dt data-l1></dt><dd data-betr></dd></div>
      <div><dt data-l2></dt><dd data-bud></dd></div>
    </dl>
    <h3 class="rc__h">Das bekommst du</h3>
    <ul class="ticks rc__list" data-list></ul>
    <button type="button" class="btn rc__take">In die Wunschliste übernehmen</button>
    <p class="small rc__disc"><b>Schätzung, keine Offerte.</b> Richtwerte, gerundet. Ob Mehrwertsteuer dazukommt und was definitiv gilt, steht in der Offerte. Das Werbebudget bezahlst du direkt an Meta und Google.</p>`;

  const mini = el('div', 'rc__mini', '<span>Geschätztes Total <b data-mtotal></b></span><a href="#rechner-ergebnis">Details</a>');
  out.id = 'rechner-ergebnis';
  const layout = el('div', 'rc__layout');
  const left = el('div', 'rc__left');
  left.appendChild(presetBar); left.appendChild(controls);
  layout.appendChild(left); layout.appendChild(out);
  root.appendChild(layout); root.appendChild(mini);

  const q = (s, r = out) => r.querySelector(s);
  function render() {
    // Auswahl markieren
    controls.querySelectorAll('button[data-k]').forEach(b => b.setAttribute('aria-pressed', String(state[b.dataset.k] === b.dataset.v)));
    controls.querySelectorAll('input[data-c]').forEach(i => { i.checked = !!state[i.dataset.c]; });
    GROUPS.forEach(g => { if (g.when) groupEls[g.key].hidden = !g.when(state); });
    GROUPS.find(g => g.key === 'budget').sliders.forEach(sl => {
      const w = controls.querySelector(`[data-slider="${sl.k}"]`);
      w.hidden = !sl.when(state);
      w.querySelector('input').value = state[sl.k];
      w.querySelector('output').textContent = chf(state[sl.k]);
    });
    const m = match(state);
    presetBar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.preset === m)));
    // Ergebnis
    const c = calc(state);
    const near = nearest(state);
    q('[data-tag]').textContent = m ? `Entspricht dem Paket «${PRESETS[m].name}»` : `Eigene Zusammenstellung, ähnlich wie «${PRESETS[near].name}»`;
    q('[data-total]').textContent = 'ca. ' + chf(r100(c.total));
    q('[data-tl]').textContent = `in ${c.n} Monaten, inkl. Einrichtung und Werbebudget`;
    q('[data-monat]').textContent = 'ca. ' + chf(r50(c.monat));
    q('[data-einr]').textContent = 'ca. ' + chf(r50(c.einrichtung));
    q('[data-bm]').textContent = c.budgetMonat ? chf(c.budgetMonat) : 'keines';
    q('[data-l1]').textContent = `Betreuung in ${c.n} Monaten, inkl. Einrichtung`;
    q('[data-betr]').textContent = 'ca. ' + chf(r100(c.betreuung));
    q('[data-l2]').textContent = `Werbebudget in ${c.n} Monaten`;
    q('[data-bud]').textContent = c.budget ? 'ca. ' + chf(r100(c.budget)) : 'keines';
    q('[data-list]').innerHTML = leistungen(state).map(x => `<li>${x.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</li>`).join('');
    mini.querySelector('[data-mtotal]').textContent = 'ca. ' + chf(r100(c.total));
  }

  controls.addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    const k = b.dataset.k, v = b.dataset.v;
    state[k] = v;
    if (k === 'plat') {
      if (v === 'none') { state.meta = 0; state.google = 0; }
      if (v === 'meta') { state.google = 0; if (!state.meta) state.meta = 300; }
      if (v === 'mg') { if (!state.meta) state.meta = 400; if (!state.google) state.google = 200; }
    }
    render();
  });
  controls.addEventListener('change', e => {
    if (e.target.matches('input[data-c]')) { state[e.target.dataset.c] = e.target.checked; render(); }
  });
  controls.addEventListener('input', e => {
    if (e.target.matches('.rc__slider input')) { state[e.target.closest('.rc__slider').dataset.slider] = Number(e.target.value); render(); }
  });
  presetBar.addEventListener('click', e => {
    const b = e.target.closest('button[data-preset]'); if (!b) return;
    Object.assign(state, PRESETS[b.dataset.preset].s); render();
  });

  q('.rc__take').addEventListener('click', () => {
    const form = document.getElementById('wl');
    if (form) {
      const m = match(state), id = m || nearest(state), c = calc(state);
      form.elements.rechner.value = summaryText(state);
      form.elements.paket.value = (m ? `«${PRESETS[id].name}»` : `Eigene Zusammenstellung (ähnlich «${PRESETS[id].name}»)`) + `, ca. ${chf(r100(c.total))} in ${c.n} Monaten (Rechner)`;
      form.elements.budget.value = c.budgetMonat ? chf(c.budgetMonat) : 'keines';
    }
    const t = document.getElementById('wunschliste');
    if (t) t.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    const st = document.querySelector('.wl__status'); if (st) st.textContent = 'Deine Rechner-Auswahl ist übernommen.';
  });

  render();
})();
