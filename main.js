// switch between the three offers (home page only)
const tabs = [...document.querySelectorAll('[role="tab"]')];

function select(name){
  tabs.forEach(tab => {
    const on = tab.id === 't-' + name;
    tab.setAttribute('aria-selected', on);
    tab.tabIndex = on ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !on;
  });
  document.querySelectorAll('.grid').forEach(g => g.hidden = g.dataset.for !== name);
}

tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => select(tab.id.slice(2)));
  tab.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!step) return;
    const next = tabs[(i + step + tabs.length) % tabs.length];
    select(next.id.slice(2));
    next.focus();
  });
});

// the floating objects in the hero open their offer
document.querySelectorAll('[data-tab]').forEach(a => a.addEventListener('click', () => select(a.dataset.tab)));

// project filter (projects page)
const filters = [...document.querySelectorAll('[data-filter]')];
filters.forEach(btn => btn.addEventListener('click', () => {
  const f = btn.dataset.filter;
  filters.forEach(b => b.setAttribute('aria-pressed', b === btn));
  document.querySelectorAll('.proj').forEach(p => p.hidden = f !== 'alle' && p.dataset.pillar !== f);
  document.querySelector('.projects').classList.toggle('is-filtered', f !== 'alle');
}));

// cookie window (sample only, nothing is stored or tracked)
const cookie = document.querySelector('.cookie');
if (cookie) cookie.querySelectorAll('button').forEach(b => b.addEventListener('click', () => cookie.hidden = true));

// videos: stay still for people who prefer less motion
if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('video[autoplay]').forEach(v => { v.removeAttribute('autoplay'); v.pause(); });
}

// large reels: load and play only while they are on screen
const lazyReels = document.querySelectorAll('video[data-inview]');
if (lazyReels.length && 'IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const io = new IntersectionObserver(entries => entries.forEach(e => e.isIntersecting ? e.target.play().catch(() => {}) : e.target.pause()), { threshold: .25 });
  lazyReels.forEach(v => io.observe(v));
}

// videos with data-end: loop only the first part (e.g. the bright welding scenes)
document.querySelectorAll('video[data-end]').forEach(v => {
  const end = parseFloat(v.dataset.end);
  const start = parseFloat(v.dataset.start || 0);
  const back = () => { if (v.currentTime >= end) v.currentTime = start; };
  if ('requestVideoFrameCallback' in v) {
    const tick = () => { back(); v.requestVideoFrameCallback(tick); };
    v.requestVideoFrameCallback(tick);
  } else {
    v.addEventListener('timeupdate', back);
  }
});

// gallery pages: click an image to see it large, arrows and Esc work
const galleryImgs = [...document.querySelectorAll('.masonry img, .sh-wall img')];
if (galleryImgs.length) {
  const dlg = document.createElement('dialog');
  dlg.className = 'lightbox';
  dlg.setAttribute('aria-label', 'Bild gross');
  dlg.innerHTML = '<button type="button" class="lightbox__x" aria-label="Schliessen">×</button><button type="button" class="lightbox__nav lightbox__prev" aria-label="Voriges Bild">‹</button><img alt=""><button type="button" class="lightbox__nav lightbox__next" aria-label="Nächstes Bild">›</button>';
  document.body.appendChild(dlg);
  const big = dlg.querySelector('img');
  let cur = 0;
  const show = n => { cur = (n + galleryImgs.length) % galleryImgs.length; big.src = galleryImgs[cur].currentSrc || galleryImgs[cur].src; big.alt = galleryImgs[cur].alt; };
  galleryImgs.forEach((g, n) => {
    g.tabIndex = 0;
    g.addEventListener('click', () => { show(n); dlg.showModal(); });
    g.addEventListener('keydown', e => { if (e.key === 'Enter') { show(n); dlg.showModal(); } });
  });
  dlg.querySelector('.lightbox__x').addEventListener('click', () => dlg.close());
  dlg.querySelector('.lightbox__prev').addEventListener('click', () => show(cur - 1));
  dlg.querySelector('.lightbox__next').addEventListener('click', () => show(cur + 1));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('keydown', e => { if (e.key === 'ArrowLeft') show(cur - 1); if (e.key === 'ArrowRight') show(cur + 1); });
}

// case videos: only one may have sound; silent loops keep running, others pause
const solo = [...document.querySelectorAll('video[data-solo]')];
const only = v => { if (!v.muted && !v.paused) solo.forEach(o => { if (o !== v) { if (o.loop) o.muted = true; else o.pause(); } }); };
solo.forEach(v => ['play', 'volumechange'].forEach(ev => v.addEventListener(ev, () => only(v))));
