// Pitch-Seite Wohlgemuth Dach AG
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- Storyboards als Handy-Player: Bild wechselt alle 2 Sekunden, Antippen pausiert ----------
  $$('[data-story]').forEach(el => {
    const frames = $$('.wst__img', el);
    const bars = $$('.wst__bars i', el);
    const cap = el.querySelector('.wst__cap');
    const hit = el.querySelector('.wst__hit');
    let i = 0, user = reduce, visible = false;
    el.style.setProperty('--iv', '2s');

    const sync = () => {
      el.classList.toggle('is-userpaused', user);
      el.classList.toggle('is-paused', user || !visible);
    };
    const show = n => {
      i = (n + frames.length) % frames.length;
      frames.forEach((f, k) => f.classList.toggle('on', k === i));
      bars.forEach((b, k) => {
        b.classList.toggle('done', k < i);
        b.classList.remove('now');
        if (k === i) { void b.offsetWidth; b.classList.add('now'); }
      });
      cap.textContent = frames[i].dataset.cap;
    };
    bars.forEach(b => b.addEventListener('animationend', () => { if (!user) show(i + 1); }));
    hit.addEventListener('click', () => {
      if (reduce) { show(i + 1); return; }   // bei reduzierter Bewegung: Antippen blättert weiter
      user = !user; sync();
    });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(x => { visible = x.isIntersecting; sync(); }), { threshold: .4 }).observe(el);
    } else { visible = true; }
    show(0); sync();
  });

  // ---------- Monatsablauf: Zeitleiste läuft ein, sobald sie sichtbar ist ----------
  const flow = document.querySelector('[data-flow]');
  if (flow) {
    const check = () => {
      const r = flow.getBoundingClientRect();
      if (r.top < innerHeight * .85 && r.bottom > 0) {
        flow.classList.add('is-in');
        removeEventListener('scroll', check); removeEventListener('resize', check);
      }
    };
    if (reduce) flow.classList.add('is-in');
    else { addEventListener('scroll', check, { passive: true }); addEventListener('resize', check); check(); setTimeout(check, 400); }
  }

  // ---------- Umschalter Organisch / Anzeige ----------
  const modeBtns = $$('[data-mode]');
  modeBtns.forEach(b => b.addEventListener('click', () => {
    modeBtns.forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('[data-pane]').forEach(p => p.hidden = p.dataset.pane !== b.dataset.mode);
  }));

  // ---------- Umschalter Paket / Paket + Werbebudget ----------
  const priceBtns = $$('[data-price]');
  const info = document.querySelector('[data-priceinfo]');
  priceBtns.forEach(b => b.addEventListener('click', () => {
    const mit = b.dataset.price === 'mit';
    priceBtns.forEach(x => x.setAttribute('aria-pressed', x === b));
    $$('.pkgc').forEach(c => {
      c.querySelector('[data-total]').textContent = mit ? c.dataset.mit : c.dataset.ohne;
      c.querySelector('[data-total-label]').textContent = mit ? 'Jahrestotal: 12 Monate inkl. Einrichtung und Werbebudget' : '12 Monate inkl. Einrichtung';
      c.querySelector('.pkgc__werb').hidden = !mit;
    });
    info.textContent = mit
      ? 'Jahrestotal im ersten Jahr: Betreuung inklusive Einrichtung plus Werbebudget. Das Werbebudget bezahlst du direkt an Meta und Google.'
      : 'Jahrestotal ohne Werbebudget, inklusive Einrichtung.';
  }));

  // ---------- Wunschliste ----------
  const form = document.getElementById('wl');
  if (form) {
    const status = form.querySelector('.wl__status');
    const fb = form.querySelector('.wl__fallback');
    const label = { ja: 'Ja', spaeter: 'Später', nein: 'Nein' };

    const collect = () => {
      const answers = {};
      $$('fieldset.wl__row', form).forEach(fs => {
        const name = fs.querySelector('input').name;
        const v = form.elements[name].value;
        if (v) answers[name] = { frage: fs.querySelector('legend').textContent, antwort: v };
      });
      return {
        answers,
        paket: form.elements.paket.value.trim(),
        budget: form.elements.budget.value.trim(),
        wuensche: form.elements.wuensche.value.trim(),
        rechner: form.elements.rechner ? form.elements.rechner.value : '',
      };
    };
    const summary = d => {
      const lines = ['Wunschliste Wohlgemuth Dach AG', ''];
      Object.values(d.answers).forEach(a => lines.push(`${a.frage}: ${label[a.antwort]}`));
      if (d.rechner) lines.push('', d.rechner);
      lines.push('', `Bevorzugtes Paket: ${d.paket || '-'}`, `Werbebudget pro Monat: ${d.budget || '-'}`, `Wünsche, No-Gos, Fragen: ${d.wuensche || '-'}`);
      return lines.join('\n');
    };

    form.addEventListener('submit', ev => {
      ev.preventDefault();
      status.classList.remove('is-err');
      const d = collect();
      if (!Object.keys(d.answers).length && !d.paket && !d.budget && !d.wuensche) {
        status.textContent = 'Bitte fülle mindestens einen Punkt aus.';
        status.classList.add('is-err');
        return;
      }
      // Kein Server: Zusammenfassung zum Weiterschicken anbieten
      const text = summary(d);
      fb.querySelector('textarea').value = text;
      fb.querySelector('[data-wa]').href = 'https://wa.me/41786384874?text=' + encodeURIComponent(text);
      fb.querySelector('[data-mail]').href = 'mailto:tobiasmahrer@outlook.com?subject=' + encodeURIComponent('Wunschliste Wohlgemuth Dach AG') + '&body=' + encodeURIComponent(text);
      fb.hidden = false;
      status.textContent = '';
    });
  }
})();
