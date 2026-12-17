/* Assem Mohsen — portfolio interactions
   Modules: split · loader · hero graph · smooth scroll · nav · reveals ·
   timeline · stack · work · cases · principles · cursor · magnetic · contact */
(() => {
  'use strict';

  const root = document.documentElement;
  const mqReduce = matchMedia('(prefers-reduced-motion: reduce)');
  const reduced = mqReduce.matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (reduced) root.classList.add('reduced');

  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const hasGsap = typeof window.gsap !== 'undefined' && typeof window.ScrollTrigger !== 'undefined';

  /* ---------------- split text ---------------- */
  // Wraps words (and optionally characters) in spans, keeping inline elements like <em>.
  function split(el, mode) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    if (!el.hasAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const w = document.createElement('span');
            w.className = 'w';
            w.setAttribute('aria-hidden', 'true');
            const inner = document.createElement('span');
            if (mode === 'chars') {
              [...part].forEach((ch) => {
                const c = document.createElement('span');
                c.className = 'c';
                c.textContent = ch;
                inner.appendChild(c);
              });
            } else inner.textContent = part;
            w.appendChild(inner);
            frag.appendChild(w);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1) walk(n);
      });
    };
    walk(el);
  }
  $$('[data-split]').forEach((el) => split(el, 'chars'));
  $$('[data-split-words]').forEach((el) => split(el, 'words'));

  /* ---------------- clock + year ---------------- */
  const clock = $('.clock');
  if (clock) {
    const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Cairo' });
    let off = 'GMT+2';
    try {
      off = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Cairo', timeZoneName: 'shortOffset' })
        .formatToParts(new Date()).find((p) => p.type === 'timeZoneName').value;
    } catch (e) { /* older browsers keep GMT+2 */ }
    const tick = () => { clock.textContent = fmt.format(new Date()); clock.nextSibling && (clock.nextSibling.textContent = ' ' + off); };
    tick(); setInterval(tick, 30000);
  }
  $$('.year').forEach((y) => (y.textContent = new Date().getFullYear()));

  /* ---------------- hero graph (canvas) ---------------- */
  // A request travelling through a Laravel backend: nodes, edges, pulses.
  function heroGraph() {
    const cvs = $('.hero__graph');
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    const N = [
      ['Request', .07, .30], ['Router', .22, .21], ['Middleware', .37, .33], ['Controller', .52, .20],
      ['Service', .66, .32], ['Repository', .80, .21], ['MySQL', .93, .35], ['Queue', .62, .47],
      ['Horizon', .77, .54], ['Mail', .91, .50], ['Broadcast', .47, .52], ['Response', .30, .50]
    ].map(([label, x, y], i) => ({ i, label, x, y, e: 0, d: .6 + (i % 4) * .25 }));
    const E = [[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[4,7],[7,8],[8,9],[7,10],[10,11],[3,11]];
    const out = N.map(() => []);
    E.forEach(([a, b]) => out[a].push(b));

    let w = 0, h = 0, dpr = 1, mobile = false;
    const mouse = { x: .5, y: .5, tx: .5, ty: .5, on: false };
    const pulses = [];
    let spawnT = 0, running = false, raf = 0, last = 0;

    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      w = cvs.clientWidth; h = cvs.clientHeight;
      cvs.width = w * dpr; cvs.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mobile = w < 700;
      if (!running) draw(0);
    };

    const pos = (n) => {
      // On phones the graph sits higher and spreads vertically
      const bx = mobile ? .04 + n.x * .92 : n.x;
      const by = mobile ? .14 + n.y * .62 : n.y;
      const px = (mouse.x - .5) * 36 * n.d, py = (mouse.y - .5) * 24 * n.d;
      return [bx * w + px, by * h + py];
    };

    const draw = (dt) => {
      ctx.clearRect(0, 0, w, h);
      // dotted grid with a soft cursor spotlight
      const gap = mobile ? 26 : 34;
      const mx = mouse.x * w, my = mouse.y * h;
      for (let x = gap / 2; x < w; x += gap) {
        for (let y = gap / 2; y < h; y += gap) {
          let a = .07;
          if (mouse.on) { const dd = Math.hypot(x - mx, y - my); if (dd < 220) a += (1 - dd / 220) * .3; }
          ctx.fillStyle = `rgba(31,32,30,${a})`;
          ctx.fillRect(x, y, 1.2, 1.2);
        }
      }
      // edges
      ctx.lineWidth = 1;
      E.forEach(([a, b]) => {
        const [x1, y1] = pos(N[a]), [x2, y2] = pos(N[b]);
        ctx.strokeStyle = 'rgba(31,32,30,.14)';
        ctx.setLineDash([3, 6]);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      });
      ctx.setLineDash([]);
      // pulses
      pulses.forEach((p) => {
        const [x1, y1] = pos(N[p.a]), [x2, y2] = pos(N[p.b]);
        const x = x1 + (x2 - x1) * p.t, y = y1 + (y2 - y1) * p.t;
        const tx = x1 + (x2 - x1) * Math.max(0, p.t - .25), ty = y1 + (y2 - y1) * Math.max(0, p.t - .25);
        const g = ctx.createLinearGradient(tx, ty, x, y);
        g.addColorStop(0, 'rgba(47,93,70,0)'); g.addColorStop(1, 'rgba(47,93,70,.9)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(x, y); ctx.stroke();
        ctx.fillStyle = '#2F5D46';
        ctx.beginPath(); ctx.arc(x, y, 2.6, 0, Math.PI * 2); ctx.fill();
      });
      // nodes
      ctx.font = `${mobile ? 9 : 11}px "Geist Mono", ui-monospace, monospace`;
      ctx.textBaseline = 'middle';
      N.forEach((n) => {
        const [x, y] = pos(n);
        n.e = Math.max(0, n.e - dt * 1.6);
        ctx.fillStyle = '#E8E6E1';
        ctx.strokeStyle = n.e > .02 ? `rgba(47,93,70,${.4 + n.e * .6})` : 'rgba(31,32,30,.35)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, y, 4 + n.e * 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (n.e > .02) {
          ctx.fillStyle = `rgba(47,93,70,${n.e * .18})`;
          ctx.beginPath(); ctx.arc(x, y, 14 + n.e * 10, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = n.e > .02 ? `rgba(47,93,70,${.6 + n.e * .4})` : 'rgba(31,32,30,.5)';
        ctx.fillText(n.label.toUpperCase(), x + 10, y - 12);
      });
    };

    const step = (now) => {
      const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
      mouse.x += (mouse.tx - mouse.x) * .06; mouse.y += (mouse.ty - mouse.y) * .06;
      spawnT -= dt;
      if (spawnT <= 0) { pulses.push({ a: 0, b: 1, t: 0, s: .9 + Math.random() * .5 }); N[0].e = 1; spawnT = 1.1 + Math.random() * .8; }
      for (let k = pulses.length - 1; k >= 0; k--) {
        const p = pulses[k];
        p.t += dt * p.s;
        if (p.t >= 1) {
          N[p.b].e = 1;
          const nx = out[p.b];
          if (!nx.length || pulses.length > 14) { pulses.splice(k, 1); continue; }
          p.a = p.b; p.b = nx[Math.floor(Math.random() * nx.length)]; p.t = 0;
        }
      }
      draw(dt);
      raf = requestAnimationFrame(step);
    };

    const start = () => { if (running || reduced) return; running = true; last = performance.now(); raf = requestAnimationFrame(step); };
    const stop = () => { running = false; cancelAnimationFrame(raf); };

    addEventListener('resize', resize, { passive: true });
    if (finePointer) {
      const hero = $('.hero');
      hero.addEventListener('pointermove', (e) => {
        const r = cvs.getBoundingClientRect();
        mouse.tx = (e.clientX - r.left) / r.width; mouse.ty = (e.clientY - r.top) / r.height; mouse.on = true;
      }, { passive: true });
      hero.addEventListener('pointerleave', () => { mouse.on = false; mouse.tx = .5; mouse.ty = .5; });
    }
    new IntersectionObserver(([en]) => (en.isIntersecting ? start() : stop())).observe(cvs);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));
    resize();
    if (reduced) { N.forEach((n, i) => (n.e = i < 7 ? .6 : 0)); draw(0); }
  }
  heroGraph();

  /* ---------------- mobile menu ---------------- */
  const toggle = $('.nav__toggle'), menu = $('#menu');
  let lenis = null;
  const setMenu = (open) => {
    toggle.setAttribute('aria-expanded', String(open));
    if (open) { menu.hidden = false; requestAnimationFrame(() => menu.classList.add('is-open')); lenis && lenis.stop(); document.body.style.overflow = 'hidden'; }
    else { menu.classList.remove('is-open'); setTimeout(() => { if (toggle.getAttribute('aria-expanded') === 'false') menu.hidden = true; }, 600); lenis && lenis.start(); document.body.style.overflow = ''; }
  };
  toggle && toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setMenu(false); toggle.focus(); } });

  /* ---------------- experience toggles ---------------- */
  $$('.job__toggle').forEach((btn) => btn.addEventListener('click', () => {
    const job = btn.closest('.job'), open = btn.getAttribute('aria-expanded') !== 'true';
    btn.setAttribute('aria-expanded', String(open));
    job.classList.toggle('is-open', open);
    if (hasGsap) setTimeout(() => ScrollTrigger.refresh(), 650);
  }));

  /* ---------------- stack: where it shipped ---------------- */
  const shipped = $('.shipped');
  const chips = $$('.chips button');
  const show = (btn) => {
    const used = (btn.dataset.used || '').split(' ').filter(Boolean);
    shipped.classList.add('is-filtering');
    shipped.classList.toggle('is-general', !used.length);
    $$('.shipped__list li').forEach((li) => li.classList.toggle('is-hit', used.includes(li.dataset.key)));
  };
  const clear = () => { shipped.classList.remove('is-filtering', 'is-general'); chips.forEach((c) => c.classList.remove('is-on')); };
  chips.forEach((btn) => {
    btn.setAttribute('aria-pressed', 'false');
    btn.addEventListener('mouseenter', () => show(btn));
    btn.addEventListener('focus', () => show(btn));
    btn.addEventListener('mouseleave', () => { if (!btn.classList.contains('is-on')) clear(); });
    btn.addEventListener('blur', () => { if (!btn.classList.contains('is-on')) clear(); });
    btn.addEventListener('click', () => {
      const on = !btn.classList.contains('is-on');
      chips.forEach((c) => { c.classList.remove('is-on'); c.setAttribute('aria-pressed', 'false'); });
      if (on) { btn.classList.add('is-on'); btn.setAttribute('aria-pressed', 'true'); show(btn); } else clear();
    });
  });

  /* ---------------- contact form ---------------- */
  const form = $('.payload');
  if (form) {
    const status = $('.payload__status', form);
    const say = (msg, cls) => { status.textContent = msg; status.className = 'payload__status mono ' + (cls || ''); };
    const mailto = (d) => `mailto:asemmohsen911@gmail.com?subject=${encodeURIComponent('Portfolio enquiry from ' + d.name)}&body=${encodeURIComponent(d.message + '\n\n' + d.name + ' <' + d.email + '>')}`;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const d = { name: form.name.value.trim(), email: form.email.value.trim(), message: form.message.value.trim() };
      let bad = null;
      [['name', d.name.length > 1], ['email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)], ['message', d.message.length > 4]]
        .forEach(([k, ok]) => { form[k].setAttribute('aria-invalid', String(!ok)); if (!ok && !bad) bad = form[k]; });
      if (bad) { say('422 Unprocessable: please check the highlighted field.', 'err'); bad.focus(); return; }
      const btn = $('button[type=submit]', form);
      btn.disabled = true; say('Sending…');
      try {
        const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
        const json = await res.json();
        if (!res.ok || !json.ok) throw new Error(json.error || 'failed');
        say('201 Created: thanks, your message is on its way. I\'ll reply by email.', 'ok');
        form.reset();
      } catch (err) {
        say('Couldn\'t send from the site, so I\'m opening your email app instead.', 'err');
        setTimeout(() => { location.href = mailto(d); }, 900);
      } finally { btn.disabled = false; }
    });
  }

  /* ================= Motion (GSAP) ================= */
  if (!hasGsap) { $$('.loader').forEach((l) => l.remove()); $$('.reveal').forEach((r) => { r.style.opacity = 1; r.style.transform = 'none'; }); return; }
  gsap.registerPlugin(ScrollTrigger);

  // Smooth scroll (desktop and touch both OK; Lenis leaves native touch scrolling by default)
  if (!reduced && typeof window.Lenis !== 'undefined') {
    lenis = new Lenis({ duration: 1.1, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  } else root.classList.add('no-smooth');

  // In-page links
  $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    const t = id.length > 1 ? $(id) : null;
    if (!t) return;
    e.preventDefault();
    if (toggle.getAttribute('aria-expanded') === 'true') setMenu(false);
    if (lenis) lenis.scrollTo(t, { offset: id === '#main' ? 0 : -20, duration: 1.4 });
    else t.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    history.replaceState(null, '', id);
    if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: true });
  }));

  // Nav: hide on scroll down, show on scroll up; active section
  const nav = $('.nav');
  ScrollTrigger.create({
    start: 0, end: 'max',
    onUpdate: (s) => {
      const y = s.scroll();
      nav.classList.toggle('is-scrolled', y > 40);
      nav.classList.toggle('is-hidden', s.direction === 1 && y > 600 && toggle.getAttribute('aria-expanded') !== 'true');
    }
  });
  $$('.nav__links a').forEach((a) => {
    const sec = $(a.getAttribute('href'));
    sec && ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: (s) => a.classList.toggle('is-active', s.isActive) });
  });

  if (reduced) { gsap.set('.reveal', { clearProps: 'all' }); return; }

  /* ---- loader → hero intro ---- */
  const intro = gsap.timeline({ paused: true, defaults: { ease: 'expo.out' } });
  intro
    .from('.hero__title .c', { yPercent: 110, duration: 1.3, stagger: .035 })
    .from('.hero__meta > *', { y: 12, opacity: 0, duration: .8, stagger: .08 }, '<.2')
    .to('.hero .reveal', { y: 0, opacity: 1, duration: 1, stagger: .1 }, '<.3')
    .from('.scroll-cue', { opacity: 0, duration: .8 }, '<.4')
    .from('.nav', { opacity: 0, duration: .9, clearProps: 'opacity' }, '<');

  const loader = $('.loader');
  const code = $('.loader__code');
  const seen = sessionStorage.getItem('am-seen');
  if (loader && !seen) {
    sessionStorage.setItem('am-seen', '1');
    const o = { v: 0 };
    gsap.timeline()
      .to(o, { v: 200, duration: .9, ease: 'power2.inOut', onUpdate: () => (code.textContent = String(Math.round(o.v)).padStart(3, '0')) })
      .to('.loader__ok', { opacity: 1, duration: .2 })
      .to(loader, { clipPath: 'inset(0 0 100% 0)', duration: .9, ease: 'expo.inOut', delay: .25 })
      .add(() => intro.play(), '-=.45')
      .add(() => loader.remove());
  } else { loader && loader.remove(); intro.play(); }

  /* ---- marquee: drifts, speeds up with scroll velocity ---- */
  const mq = gsap.to('.marquee__track', { xPercent: -50, duration: 28, ease: 'none', repeat: -1 });
  ScrollTrigger.create({
    trigger: '.marquee', start: 'top bottom', end: 'bottom top',
    onUpdate: (s) => { const v = s.getVelocity() / 300; gsap.to(mq, { timeScale: s.direction * Math.max(1, Math.abs(v)), duration: .3, overwrite: true }); }
  });

  /* ---- hero exits: title drifts on scroll ---- */
  gsap.to('.hero__title', { yPercent: -18, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  gsap.to('.hero__graph', { opacity: .2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

  /* ---- headings: word reveals ---- */
  $$('[data-split-words]').forEach((el) => {
    gsap.from($$('.w > span', el), { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: .06, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });
  $$('.case__title[data-split]').forEach((el) => {
    gsap.from($$('.c', el), { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: .04, scrollTrigger: { trigger: el, start: 'top 85%' } });
  });

  /* ---- generic reveals (outside hero) ---- */
  ScrollTrigger.batch($$('.reveal').filter((r) => !r.closest('.hero')), {
    start: 'top 88%',
    onEnter: (b) => gsap.to(b, { y: 0, opacity: 1, duration: 1, ease: 'expo.out', stagger: .08, overwrite: true })
  });

  /* ---- experience rail draws with scroll ---- */
  gsap.to('.timeline__rail i', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: '.timeline', start: 'top 70%', end: 'bottom 60%', scrub: true } });
  gsap.from('.job', { opacity: 0, y: 40, duration: 1, ease: 'expo.out', stagger: .12, scrollTrigger: { trigger: '.timeline', start: 'top 80%' } });

  const mm = gsap.matchMedia();

  /* ---- work: horizontal pinned track on desktop ---- */
  mm.add('(min-width: 901px)', () => {
    const track = $('.work__track');
    const dist = () => Math.max(0, track.scrollWidth - innerWidth);
    const tw = gsap.to(track, {
      x: () => -dist(), ease: 'none',
      scrollTrigger: { trigger: '.work__pin', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .8, invalidateOnRefresh: true, anticipatePin: 1 }
    });
    gsap.to('.work__progress i', { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.work__pin', start: 'top top', end: () => '+=' + dist(), scrub: true } });
    $$('.card').forEach((c) => {
      gsap.from(c.querySelector('.card__media'), { clipPath: 'inset(0 0 0 100%)', duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: c, containerAnimation: tw, start: 'left 95%' } });
    });
    return () => gsap.set(track, { clearProps: 'transform' });
  });
  mm.add('(max-width: 900px)', () => {
    gsap.from('.card__media', { clipPath: 'inset(100% 0 0 0)', duration: 1.1, ease: 'expo.out', stagger: .1, scrollTrigger: { trigger: '.work__track', start: 'top 85%' } });
  });

  /* ---- case study shots: clip reveal + inner parallax ---- */
  $$('.shot').forEach((s) => {
    const a = s.querySelector('a'), img = s.querySelector('img');
    gsap.from(a, { clipPath: 'inset(18% 10% 18% 10% round 14px)', duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 85%' } });
    gsap.fromTo(img, { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: s, start: 'top bottom', end: 'bottom top', scrub: true } });
  });
  $$('.mini__media').forEach((m) => gsap.from(m, { clipPath: 'inset(100% 0 0 0)', duration: 1.2, ease: 'expo.out', scrollTrigger: { trigger: m, start: 'top 88%' } }));

  /* ---- Imentet architecture: lines draw, a request pulses through ---- */
  const arch = $('.arch__svg');
  if (arch) {
    const paths = $$('.arch__lines path', arch);
    const pulse = $('.arch__pulse', arch);
    gsap.from($$('.arch__nodes rect, .arch__nodes text', arch), { opacity: 0, y: 10, duration: .8, stagger: .06, ease: 'expo.out', scrollTrigger: { trigger: arch, start: 'top 80%' } });
    const routes = [[paths[0], paths[2]], [paths[1], paths[2]]];
    let r = 0;
    const run = () => {
      const [p1, p2] = routes[r++ % 2];
      const o = { t: 0 };
      const L1 = p1.getTotalLength(), L2 = p2.getTotalLength();
      gsap.to(o, {
        t: 1, duration: 2.2, ease: 'power1.inOut',
        onUpdate: () => {
          const d = o.t * (L1 + L2);
          const pt = d < L1 ? p1.getPointAtLength(d) : p2.getPointAtLength(d - L1);
          pulse.setAttribute('cx', pt.x); pulse.setAttribute('cy', pt.y);
        },
        onComplete: () => gsap.delayedCall(.4, run)
      });
    };
    ScrollTrigger.create({ trigger: arch, start: 'top 80%', once: true, onEnter: run });
  }

  /* ---- principles: each line fills as it crosses the viewport ---- */
  $$('.tenet__big').forEach((el) => {
    gsap.to(el, { backgroundPosition: '0% 0', ease: 'none', scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 35%', scrub: true } });
  });

  /* ---- footer name rises ---- */
  gsap.from('.foot__name', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: '.foot', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  // Refresh once fonts and images settle
  document.fonts && document.fonts.ready.then(() => ScrollTrigger.refresh());
  addEventListener('load', () => ScrollTrigger.refresh());

  /* ---------------- cursor + magnetic (fine pointers only) ---------------- */
  if (finePointer) {
    root.classList.add('has-cursor');
    const cur = $('.cursor'), label = $('.cursor__label');
    const xTo = gsap.quickTo(cur, 'x', { duration: .35, ease: 'power3' });
    const yTo = gsap.quickTo(cur, 'y', { duration: .35, ease: 'power3' });
    addEventListener('pointermove', (e) => { xTo(e.clientX); yTo(e.clientY); cur.classList.add('is-live'); }, { passive: true });
    document.addEventListener('pointerover', (e) => {
      const lab = e.target.closest('[data-cursor]');
      const link = e.target.closest('a, button, input, textarea');
      cur.classList.toggle('is-label', !!lab);
      label.textContent = lab ? lab.dataset.cursor : '';
      cur.classList.toggle('is-link', !lab && !!link);
      cur.classList.toggle('is-hidden', !!e.target.closest('input, textarea'));
    });
    document.addEventListener('pointerleave', () => cur.classList.add('is-hidden'));
    document.addEventListener('pointerenter', () => cur.classList.remove('is-hidden'));

    $$('.magnetic').forEach((m) => {
      const mx = gsap.quickTo(m, 'x', { duration: .6, ease: 'elastic.out(1,.4)' });
      const my = gsap.quickTo(m, 'y', { duration: .6, ease: 'elastic.out(1,.4)' });
      m.addEventListener('pointermove', (e) => {
        const r = m.getBoundingClientRect();
        mx((e.clientX - r.left - r.width / 2) * .3); my((e.clientY - r.top - r.height / 2) * .4);
      });
      m.addEventListener('pointerleave', () => { mx(0); my(0); });
    });
  }
})();
