(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // ---- label roll hover (C): the label is doubled in a one-line clip box and slides up on hover ----
  $$('[data-roll]').forEach(el => {
    const html = el.innerHTML;
    const box = document.createElement('span'); box.className = 'roll';
    const tr = document.createElement('span'); tr.className = 'roll-t';
    const a = document.createElement('span'); a.innerHTML = html;
    const b = document.createElement('span'); b.innerHTML = html; b.setAttribute('aria-hidden', 'true');
    tr.append(a, b); box.append(tr); el.textContent = ''; el.append(box);
  });

  // ---- entrances (one-shot) ----
  const hero = $('#heroContent');
  if (hero) requestAnimationFrame(() => requestAnimationFrame(() => hero.classList.add('in')));
  const risers = $$('[data-rise], .mask');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.15, rootMargin: '0px 0px -4% 0px' });
    risers.forEach(el => io.observe(el));
  } else risers.forEach(el => el.classList.add('in'));

  // ---- header: dark glass over dark sections, light glass over light ones; phone menu ----
  const hdr = $('#hdr'), mbtn = $('#mbtn');
  const darkSecs = $$('[data-tone="dark"]');
  const tone = () => {
    const y = hdr.getBoundingClientRect().top + 30;
    hdr.classList.toggle('dark', darkSecs.some(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }));
  };
  const setMenu = (o) => { hdr.classList.toggle('open', o); mbtn.textContent = o ? 'Close' : 'Menu'; mbtn.setAttribute('aria-expanded', o); };
  mbtn.addEventListener('click', () => setMenu(!hdr.classList.contains('open')));
  addEventListener('keydown', e => { if (e.key === 'Escape') setMenu(false); });

  // ---- services walk-through (B): cards grow .7 -> 1 as they arrive; the left list lights up ----
  const slots = $$('.vslot'), tabs = $$('.tab');
  const cards = slots.map(s => $('.vcard', s));
  const slotTabs = slots.map(s => s.dataset.tabs.split(',').map(Number));
  let active = -1;
  const walk = () => {
    const H = innerHeight, phone = innerWidth < 810;
    const from = reduce.matches ? 0.92 : 0.7;
    let a = active < 0 ? 0 : active;
    slots.forEach((s, i) => {
      const r = s.getBoundingClientRect();
      // progress runs while the card's top travels from the bottom edge up by its own height (capped at 80% of the screen)
      const p = clamp((H - (phone ? 0 : 60) - r.top) / Math.min(r.height, H * 0.8));
      const sc = from + (1 - from) * p;
      cards[i].style.transform = `scale(${sc.toFixed(4)})`;
      cards[i].style.opacity = (0.7 + 0.3 * p).toFixed(3);
      const vis = (Math.min(H, r.bottom) - Math.max(0, r.top)) / Math.min(r.height, H);
      if (vis >= 0.5) a = i;
    });
    if (a !== active) { active = a; tabs.forEach((t, i) => t.classList.toggle('on', slotTabs[a].includes(i))); }
  };

  let tick = false;
  const onScroll = () => { if (tick) return; tick = true; requestAnimationFrame(() => { tick = false; tone(); walk(); }); };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  tone(); walk();

  // ---- review row (B): moves on its own, pauses under a mouse or a finger, runs only while on screen ----
  const row = $('#rrow'), track = $('#rtrack');
  if (row && track) {
  $$('.rcard', track).forEach(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); track.append(k); });
  let x = 0, last = 0, inView = false, hover = false, touch = false, raf = 0, half = 0, resumeT = 0;
  const measure = () => { const kids = track.children, n = kids.length / 2; half = kids[n].offsetLeft - kids[0].offsetLeft; };
  const step = (t) => {
    raf = 0;
    if (!inView) return;
    const dt = Math.min(50, t - (last || t)); last = t;
    if (!hover && !touch && half > 0) {
      x -= (reduce.matches ? 18 : 45) * dt / 1000;
      if (x <= -half) x += half;
      track.style.transform = `translateX(${x.toFixed(2)}px)`;
    }
    raf = requestAnimationFrame(step);
  };
  const kick = () => { if (!raf && inView) { last = 0; raf = requestAnimationFrame(step); } };
  new IntersectionObserver(es => es.forEach(e => { inView = e.isIntersecting; kick(); }), { threshold: 0 }).observe(row);
  row.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
  row.addEventListener('pointerleave', () => { hover = false; });
  row.addEventListener('touchstart', () => { clearTimeout(resumeT); touch = true; }, { passive: true });
  const release = () => { clearTimeout(resumeT); resumeT = setTimeout(() => { touch = false; hover = false; }, 600); };
  row.addEventListener('touchend', release, { passive: true });
  row.addEventListener('touchcancel', release, { passive: true });
  document.addEventListener('visibilitychange', () => { last = 0; });
  measure(); addEventListener('resize', measure);
  }

  // ---- FAQ: answers start closed ----
  $$('.faq .q').forEach(q => q.addEventListener('click', () => { const o = q.parentElement.classList.toggle('open'); q.setAttribute('aria-expanded', o); }));

  // ---- footer wordmark: fit the name to the full width (C) ----
  const word = $('#word');
  const fit = () => {
    word.style.fontSize = '100px';
    const r = document.createRange(); r.selectNodeContents(word);
    const w = r.getBoundingClientRect().width, avail = word.parentElement.clientWidth - parseFloat(getComputedStyle(word.parentElement).paddingLeft) * 2;
    if (w > 0) word.style.fontSize = (100 * avail / w * 0.995) + 'px';
  };
  fit(); addEventListener('resize', fit);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { fit(); dispatchEvent(new Event('resize')); });

  // ---- prefetch a page of this site when a link to it is hovered or touched ----
  const fetched = new Set([location.pathname]);
  const warm = e => {
    const a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.origin !== location.origin || a.hash || fetched.has(a.pathname)) return;
    fetched.add(a.pathname);
    const l = document.createElement('link'); l.rel = 'prefetch'; l.href = a.href; document.head.append(l);
  };
  addEventListener('mouseover', warm, { passive: true });
  addEventListener('touchstart', warm, { passive: true });
})();
