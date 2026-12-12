// Widgetmood site motion: smooth scroll, reveals, scroll-linked parallax and the matching story.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const ease = (t) => 1 - Math.pow(1 - t, 3);

  // Phones: real app captures (they include their own status bar).
  $$('.phone[data-img]').forEach((p) => {
    p.innerHTML = `<div class="scr"><i class="di" aria-hidden="true"></i><img src="${p.dataset.img}" alt="${p.dataset.alt || 'Widgetmood on iPhone'}" loading="lazy" decoding="async"></div>`;
  });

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
        if (reduce) p = .5;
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
      e.preventDefault(); lenis.scrollTo(t, { offset: -40 });
    }));
  }
  const loop = (t) => { lenis?.raf(t); frame(); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
})();
