// Widgetmood site motion: smooth scroll, reveals, scroll-linked parallax and the matching story.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  // Headline words rise one by one.
  $$('[data-words]').forEach((h) => {
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const w = document.createElement('span'); w.className = 'w';
            const s = document.createElement('span'); s.textContent = part;
            w.append(s); frag.append(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') {
          const w = document.createElement('span'); w.className = 'w';
          const s = document.createElement('span');
          n.replaceWith(w); s.append(n); w.append(s);
        }
      });
    };
    walk(h);
    $$('.w > span', h).forEach((s, i) => s.style.setProperty('--d', `${0.08 + i * 0.07}s`));
  });

  // Reveal on enter.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  $$('.rv, [data-words]').forEach((el) => io.observe(el));


  // Count-ups.
  const fmt = (n) => n.toLocaleString('en-US');
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, plus = el.hasAttribute('data-plus');
      const t0 = performance.now(), dur = reduce ? 1 : 1600;
      const tick = (t) => {
        const k = ease(clamp((t - t0) / dur));
        el.textContent = fmt(Math.round(to * k)) + (plus && k === 1 ? '+' : '');
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }, { threshold: .5 });
  $$('[data-count]').forEach((el) => countIO.observe(el));

  // Widgets you can tap: each one steps through real pictures of its states.
  const say = $('#tapSay');
  $$('[data-tap]').forEach((b) => {
    const kind = b.dataset.tap, frames = $$('img', b), labels = b.dataset.labels.split('|'), tick = $('.tick', b);
    let at = 0, left = 1499, timer = 0;
    const clock = () => { tick.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; };
    const show = (n) => {
      at = n;
      frames.forEach((f, i) => f.classList.toggle('on', i === n));
      b.setAttribute('aria-label', `${b.nextElementSibling.textContent} widget: ${labels[n]}${/[.?!]$/.test(labels[n]) ? '' : '.'} Tap to try it.`);
      say.textContent = labels[n];
      if (!tick) return;
      clearInterval(timer); tick.classList.toggle('on', n > 0);
      if (n === 0) left = 1499;
      clock();
      if (n === 1) run();
    };
    const run = () => { clearInterval(timer); timer = setInterval(() => { left = Math.max(0, left - 1); clock(); }, 1000); };
    if (tick) new IntersectionObserver(([e]) => {
      if (at !== 1) return;
      if (e.isIntersecting) run(); else clearInterval(timer);   // the timer stops while it's off screen
    }).observe(b);
    b.addEventListener('click', (e) => {
      const r = b.getBoundingClientRect(), key = e.detail === 0;   // detail 0: pressed with the keyboard
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      if (kind === 'focus') {
        const stop = !key && at > 0 && x > .66 && y > .6;
        show(stop ? 0 : at === 1 ? 2 : 1);
      } else if (kind === 'mood' && at === 0 && !key) {
        const faces = [[.22, .41], [.5, .41], [.79, .41], [.34, .72], [.66, .72]];
        const d = faces.map(([a, c]) => Math.hypot(a - x, c - y));
        show(1 + d.indexOf(Math.min(...d)));
      } else if (kind === 'mood' && !key) show(0);
      else show((at + 1) % frames.length);
    });
  });

  // New themes: one pack at a time.
  const rail = $('#packRail');
  $$('[data-pack]').forEach((c) => c.addEventListener('click', () => {
    $$('[data-pack]').forEach((o) => o.setAttribute('aria-pressed', o === c));
    const shown = $$('figure', rail).filter((f) => { f.hidden = f.dataset.in !== c.dataset.pack; return !f.hidden; });
    rail.scrollLeft = 0;
    $('#packSay').textContent = `Showing ${shown.length} ${c.textContent} themes`;
  }));

  // Smooth FAQ open/close.
  $$('.faq details').forEach((d) => {
    const s = $('summary', d), a = $('.ans', d);
    s.addEventListener('click', (e) => {
      if (reduce) return;
      e.preventDefault();
      if (d.open) {
        a.animate([{ height: a.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 380, easing: 'cubic-bezier(.7,0,.84,0)' })
          .onfinish = () => { d.open = false; };
      } else {
        d.open = true;
        const h = a.offsetHeight;
        a.animate([{ height: '0px', opacity: 0 }, { height: h + 'px', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });

  // Nav glass after scrolling.
  const nav = $('#nav');

  // Mobile menu: opens below the header, closes on Esc, a link or a click outside.
  const toggle = $('.nav-toggle'), menu = $('#navLinks');
  if (toggle && menu) {
    const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
    const setOpen = (open, refocus) => {
      toggle.setAttribute('aria-expanded', String(open));
      menu.classList.toggle('open', open);
      if (open) $('a', menu)?.focus();
      else if (refocus) toggle.focus();
    };
    toggle.addEventListener('click', () => setOpen(!isOpen()));
    menu.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && isOpen()) setOpen(false, true); });
    document.addEventListener('click', (e) => { if (isOpen() && !menu.contains(e.target) && !toggle.contains(e.target)) setOpen(false); });
    matchMedia('(min-width: 901px)').addEventListener('change', (e) => { if (e.matches && isOpen()) setOpen(false); });
  }

  // Story: the matched widgets are revealed as you scroll through the pinned section.
  const story = $('#how'), compare = $('#compare'), cColours = $('#cColours'), cWidgets = $('#cWidgets'), swatches = $$('.swatches i');

  // Scroll-linked frame.
  const stage = $('#stage'), par = $$('[data-par]');
  let lastY = -1;
  const frame = () => {
    const y = scrollY, vh = innerHeight;
    if (y !== lastY) {
      lastY = y;
      nav.classList.toggle('scrolled', y > 10);

      if (!reduce && stage) {
        const r = stage.getBoundingClientRect();
        const k = clamp(1 - r.top / vh);
        par.forEach((el) => {
          const f = +el.dataset.par;
          const tilt = el.classList.contains('p-center') ? (1 - clamp(k * 1.6)) * 14 : 0;
          el.style.transform = `translateY(${(y * f).toFixed(1)}px) rotateX(${tilt.toFixed(2)}deg)`;
        });
      }

      if (story && compare) {
        let p;
        if (innerWidth > 900) { const r = story.getBoundingClientRect(); p = clamp(-r.top / (r.height - vh)); }
        else { const r = compare.getBoundingClientRect(); p = clamp((vh * .85 - r.top) / (vh * .6)); }
        if (reduce) p = 1;   // reduced motion: show the finished match
        const k = ease(clamp(p / .9));
        compare.style.setProperty('--cut', `${(k * 100).toFixed(2)}%`);
        compare.style.setProperty('--a', clamp((k - .3) * 5).toFixed(2));
        compare.style.setProperty('--b', clamp((.7 - k) * 5).toFixed(2));
        compare.style.setProperty('--line', k > .985 || k < .01 ? 0 : 1);
        const found = Math.round(k * 6);
        cColours.textContent = found;
        cWidgets.textContent = Math.round(k * 3);
        swatches.forEach((s, n) => s.style.setProperty('--s', n < found ? 1 : .3));
      }
    }
  };

  // Lenis smooth scrolling when available; plain scroll otherwise.
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), smoothWheel: true });
    $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
      const id = a.getAttribute('href'); if (id.length < 2) return;
      const t = $(id); if (!t) return;
      e.preventDefault();
      // Same landing spot as the CSS scroll-margin-top, so every nav link lands on its section's label.
      lenis.scrollTo(t, { offset: -(parseFloat(getComputedStyle(t).scrollMarginTop) || 0) });
    }));
  }
  const loop = (t) => { lenis?.raf(t); frame(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
