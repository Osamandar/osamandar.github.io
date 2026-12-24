(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rand = (a, b) => a + Math.random() * (b - a);

  const topbar = document.querySelector('.topbar');
  if (topbar) {
    const onScroll = () => topbar.classList.toggle('scrolled', window.scrollY > 40);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  const topBar = document.querySelector('.topbar'), menuBtn = document.querySelector('.menu-btn');
  if (topBar && menuBtn) {
    const setOpen = v => { topBar.classList.toggle('open', v); menuBtn.setAttribute('aria-expanded', v); };
    menuBtn.addEventListener('click', () => setOpen(!topBar.classList.contains('open')));
    topBar.querySelectorAll('.nav a').forEach(a => a.addEventListener('click', () => setOpen(false)));
  }

  const links = [...document.querySelectorAll('.nav a')];
  const byId = new Map(links.map(a => [a.getAttribute('href').slice(1), a]));
  const navIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.remove('on'));
      const a = byId.get(e.target.id);
      if (a) a.classList.add('on');
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  byId.forEach((_, id) => { const s = document.getElementById(id); if (s) navIO.observe(s); });

  const glow = document.querySelector('.bg-grid-glow');
  if (glow && !reduce) {
    let gx = -999, gy = -999, raf = 0;
    window.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      gx = e.clientX; gy = e.clientY;
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        glow.style.setProperty('--gx', gx + 'px');
        glow.style.setProperty('--gy', gy + 'px');
        glow.classList.add('on');
      });
    }, { passive: true });
    document.addEventListener('pointerleave', () => glow.classList.remove('on'));
  }

  const floaters = document.querySelector('.floaters');
  if (floaters) {
    const SYMBOLS = ['fn main() {}', 'cargo run --release', 'enum Option<T>', 'let mut v = Vec::new();',
      'impl Display for User', 'match res {', '#[derive(Debug)]', 'cargo test', 'use std::fs;', 'pub struct Config',
      '.iter().map(|x| x * 2)', 'Result<T, E>', 'Box<dyn Error>', 'async fn fetch()', '.await?', 'trait Shape',
      'Arc<Mutex<T>>', '#[test]', "&'a str", 'println!("{x}");', 'cargo clippy', 'impl<T> From<T>',
      '.unwrap_or_default()', 'Some(x) => x,', 'cargo add serde', 'fn len(&self) -> usize', 'mod tests;', 'Ok(())'];
    const HERO = [
      [4, 16], [11, 30], [3, 44], [2.5, 62], [5, 80], [92, 18], [97, 32], [88, 9], [96, 52], [93, 74], [97.5, 88],
    ];
    const make = (text, x, topPx, i) => {
      const s = document.createElement('span');
      s.textContent = text;
      if (i % 5 === 0) s.className = 'boxed';
      const depth = Math.random();
      const side = x < 50 ? `left:${x}%` : `right:${(100 - x).toFixed(1)}%`;
      const big = text.length > 14 ? 6 : 13;
      s.style.cssText = `${side};top:${topPx}px;--o:${(0.12 + depth * 0.24).toFixed(2)};` +
        `--s:${Math.round(12 + depth * big)}px;--d:${rand(6, 11).toFixed(1)}s;--dl:${(-rand(0, 8)).toFixed(1)}s;` +
        `--r:${rand(-6, 6).toFixed(1)}deg;--b:${depth < 0.3 ? 1.5 : 0}px`;
      floaters.appendChild(s);
    };
    const build = () => {
      floaters.textContent = '';
      const docH = document.body.scrollHeight;
      floaters.style.setProperty('--doc-h', docH + 'px');
      const heroH = document.querySelector('header').offsetHeight;
      let i = 0;
      HERO.forEach(([x, y]) => make(SYMBOLS[i % SYMBOLS.length], x, y / 100 * heroH, i++));
      for (let y = heroH + 120; y < docH - 200; y += rand(130, 200)) {
        const left = i % 2 === 0;
        const x = left ? rand(1.5, 7) : rand(93, 98.5);
        make(SYMBOLS[i % SYMBOLS.length], x, y, i++);
      }
    };
    build();
    let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(build, 250); });
    window.addEventListener('load', build);
    if (!reduce) {
      window.addEventListener('pointermove', e => {
        floaters.style.setProperty('--px', `${(e.clientX / window.innerWidth - 0.5) * -24}px`);
        floaters.style.setProperty('--py', `${(e.clientY / window.innerHeight - 0.5) * -16}px`);
      });
    }
  }

  const dust = document.querySelector('.dust');
  if (dust && !reduce) {
    const ctx = dust.getContext('2d');
    let W, H, parts = [], lastY = window.scrollY;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      dust.width = W * dpr; dust.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      parts = Array.from({ length: Math.round(W / 18) }, () => ({
        x: rand(0, W), y: rand(0, H), r: rand(0.4, 1.5), v: rand(0.08, 0.3), a: rand(0.15, 0.65), p: rand(0, 6.28),
      }));
    };
    const tick = t => {
      if (!document.hidden) {
        const dy = (window.scrollY - lastY) * 0.15; lastY = window.scrollY;
        ctx.clearRect(0, 0, W, H);
        ctx.fillStyle = '#bfe0ff';
        for (const p of parts) {
          p.y -= p.v + dy;
          if (p.y < -5) p.y = H + 5;
          if (p.y > H + 5) p.y = -5;
          ctx.globalAlpha = p.a * (0.6 + 0.4 * Math.sin(t / 900 + p.p));
          ctx.beginPath(); ctx.arc(p.x + Math.sin(t / 2000 + p.p) * 6, p.y, p.r, 0, 6.283); ctx.fill();
        }
      }
      requestAnimationFrame(tick);
    };
    resize();
    window.addEventListener('resize', resize);
    requestAnimationFrame(tick);
  }

  const counters = [...document.querySelectorAll('[data-count]')];
  const countIO = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target, end = +el.dataset.count;
      if (reduce) { el.textContent = end; return; }
      const t0 = performance.now(), dur = 1600;
      const step = t => {
        const k = Math.min(1, (t - t0) / dur);
        el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  counters.forEach(c => countIO.observe(c));

  const rows = [...document.querySelectorAll('.mq-row')];
  if (rows.length) {
    let base = 0, last = performance.now();
    const loop = t => {
      const dt = Math.min(64, t - last); last = t;
      if (!reduce) base += dt * 0.03;
      const y = window.scrollY * 0.35;
      rows.forEach(row => {
        const dir = +row.dataset.dir;
        const half = row.scrollWidth / 2;
        let x = ((base + y) % half);
        row.style.transform = `translate3d(${dir < 0 ? -x : x - half}px,0,0)`;
      });
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  const steps = [...document.querySelectorAll('.step')];
  const bar = document.querySelector('.steps-progress');
  if (steps.length) {
    let cur = 0, paused = false;
    const set = i => {
      cur = i;
      steps.forEach((s, j) => s.classList.toggle('on', j === i));
      if (bar) bar.style.transform = `translateX(${i * 100}%)`;
    };
    steps.forEach((s, i) => {
      s.addEventListener('click', () => set(i));
      s.addEventListener('focus', () => set(i));
      s.addEventListener('mouseenter', () => { paused = true; set(i); });
      s.addEventListener('mouseleave', () => { paused = false; });
    });
    if (!reduce) setInterval(() => { if (!paused) set((cur + 1) % steps.length); }, 3800);
  }
})();

(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const onVisible = (el, cb) => new IntersectionObserver(([e]) => cb(e.isIntersecting)).observe(el);

  const h1 = document.querySelector('h1.wave');
  if (h1) {
    const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
    let i = 0;
    const wrap = (text, colorize) => {
      const frag = document.createDocumentFragment();
      const letters = [...text];
      let word = null;
      letters.forEach((c, j) => {
        if (c === ' ') { word = null; const sp = document.createElement('span'); sp.className = 'sp'; frag.appendChild(sp); return; }
        if (!word) { word = document.createElement('span'); word.className = 'wd'; frag.appendChild(word); }
        const s = document.createElement('span');
        s.className = 'ch'; s.textContent = c; s.style.setProperty('--i', i++);
        if (colorize) {
          const [r, g, b] = mix([140, 196, 238], [236, 246, 255], j / Math.max(1, letters.length - 1));
          s.style.color = `rgb(${r},${g},${b})`;
        }
        word.appendChild(s);
      });
      return frag;
    };
    [...h1.childNodes].forEach(n => {
      if (n.nodeType === 3) n.replaceWith(wrap(n.textContent, false));
      else if (n.nodeType === 1) {
        const out = document.createElement('span');
        out.style.cssText = 'filter:drop-shadow(0 0 22px rgba(140,196,238,.35))';
        out.appendChild(wrap(n.textContent, true));
        n.replaceWith(out);
      }
    });
  }

  const scene = document.querySelector('.scene');
  const hc = scene && scene.querySelector('canvas.hands');
  if (hc && window.HANDS) {
    const ctx = hc.getContext('2d');
    const DIM = 0.45;
    let W = 0, H = 0, s = 1, dots = [], tips = {}, sparks = [], visible = true, t0 = 0;
    let mx = -1e4, my = -1e4;
    const tint = (r, g, b) => {
      const l = Math.pow((0.2126 * r + 0.7152 * g + 0.0722 * b) / 255, 1.5);
      const A = [61, 123, 176], B = [140, 196, 238], C = [236, 246, 255];
      const [p, q, k] = l < 0.5 ? [A, B, l / 0.5] : [B, C, (l - 0.5) / 0.5];
      return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join(',')})`;
    };

    const build = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      W = hc.clientWidth; H = hc.clientHeight;
      hc.width = W * dpr; hc.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const narrow = W < 700;
      const R = window.HANDS.R.d; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (let i = 0; i < R.length; i += 6) { x0 = Math.min(x0, R[i]); x1 = Math.max(x1, R[i]); y0 = Math.min(y0, R[i + 1]); y1 = Math.max(y1, R[i + 1]); }
      const tipY = H * (narrow ? 0.66 : 0.62);
      s = Math.min(W * (narrow ? 0.62 : 0.44) / (x1 - x0), H * 0.62 / (y1 - y0), 13);
      const gap = s * 2.5 + (narrow ? 8 : 14);
      const cx = W / 2;
      tips = { L: [cx - gap, tipY], R: [cx + gap, tipY] };
      dots = [];
      ['L', 'R'].forEach(k => {
        const d = window.HANDS[k].d;
        let ti = 0;
        for (let i = 0; i < d.length; i += 6) {
          if (k === 'L' ? d[i] > d[ti] : d[i] < d[ti]) ti = i;
        }
        const tx = d[ti], ty = d[ti + 1], [px, py] = tips[k];
        const list = []; let maxD = 1;
        for (let i = 0; i < d.length; i += 6) {
          const dist = Math.hypot(d[i] - tx, d[i + 1] - ty);
          maxD = Math.max(maxD, dist);
          list.push({ x: px + (d[i] - tx) * s, y: py + (d[i + 1] - ty) * s,
            c: tint(d[i + 2], d[i + 3], d[i + 4]), a: d[i + 5], dist, side: k === 'L' ? -1 : 1 });
        }
        list.forEach(o => { o.n = o.dist / maxD; });
        dots.push(...list);
      });
      sparks = Array.from({ length: narrow ? 14 : 26 }, (_, i) => ({ side: i % 2 ? 1 : -1, p: Math.random(), v: 0.18 + Math.random() * 0.25, w: (Math.random() - 0.5) * 2 }));
    };

    const draw = now => {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      const breathe = reduce ? 0 : Math.sin(t * 0.7) * s * 0.9;
      const band = 1.25 - ((t * 0.32) % 1.7);
      for (const o of dots) {
        const intro = reduce ? 1 : Math.min(1, Math.max(0, (t - (1 - o.n) * 1.1) / 0.45));
        if (intro <= 0) continue;
        const x = o.x - o.side * breathe, y = o.y;
        const w = Math.exp(-((o.n - band) ** 2) / 0.004);
        const dm = Math.hypot(x - mx, y - my);
        const m = dm < 120 ? 1 - dm / 120 : 0;
        const r = s * 0.42 * (0.55 + 0.45 * o.a) * intro * (1 + m * 0.7 + w * 0.3);
        ctx.globalAlpha = Math.min(1, (0.3 + 0.7 * o.a + w * 0.45 + m * 0.5) * intro) * DIM;
        ctx.fillStyle = o.c;
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (reduce) return;
      ctx.globalCompositeOperation = 'lighter';
      const appear = Math.min(1, Math.max(0, t - 1.2));
      const cx = W / 2, cy = tips.L[1];
      [['L', '140,196,238'], ['R', '190,225,250']].forEach(([k, col], idx) => {
        const side = k === 'L' ? -1 : 1;
        const [x, y] = [tips[k][0] - side * breathe, tips[k][1]];
        const R = s * (5 + Math.sin(t * 3 + idx) * 1.2);
        const g = ctx.createRadialGradient(x, y, 0, x, y, R);
        g.addColorStop(0, `rgba(${col},${0.55 * appear * DIM})`); g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, 6.283); ctx.fill();
      });
      for (const p of sparks) {
        p.p += p.v / 60;
        if (p.p > 1) { p.p = 0; p.w = (Math.random() - 0.5) * 2; }
        const k = p.side < 0 ? 'L' : 'R';
        const sx = tips[k][0] - p.side * breathe, sy = tips[k][1];
        const e = p.p * p.p * (3 - 2 * p.p);
        const x = sx + (cx - sx) * e, y = sy + (cy - sy) * e + Math.sin(p.p * Math.PI) * p.w * s * 4;
        const a = Math.sin(p.p * Math.PI) * appear * (0.4 + DIM);
        ctx.fillStyle = p.side < 0 ? `rgba(160,210,245,${a})` : `rgba(225,242,255,${a})`;
        ctx.beginPath(); ctx.arc(x, y, 1.6, 0, 6.283); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    };

    const loop = now => { if (!t0) t0 = now; if (visible) draw(now); requestAnimationFrame(loop); };
    build();
    window.addEventListener('resize', build);
    window.addEventListener('load', build);
    onVisible(scene, v => { visible = v; });
    window.addEventListener('pointermove', e => {
      const r = hc.getBoundingClientRect(); mx = e.clientX - r.left; my = e.clientY - r.top;
    });
    if (reduce) draw(1e6); else requestAnimationFrame(loop);
  }

  const paras = () => [...document.querySelectorAll('.about-grid p')];
  const split = () => paras().forEach(p => {
    if (p.querySelector('.w')) return;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
          const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) walk(n);
    });
    walk(p);
  });
  const light = () => {
    const vh = window.innerHeight;
    paras().forEach(p => {
      const ws = p.querySelectorAll('.w');
      const r = p.getBoundingClientRect();
      const k = reduce ? 1 : Math.min(1, Math.max(0, (vh * 0.88 - r.top) / (r.height + vh * 0.3)));
      const n = Math.round(ws.length * k);
      ws.forEach((w, i) => w.classList.toggle('lit', i < n));
    });
  };
  split(); light();
  window.addEventListener('scroll', light, { passive: true });
  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => setTimeout(() => { split(); light(); }, 0)));

  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const RE = /(\/\/.*$)|(#\[[^\]]*\])|("[^"]*")|(\b[a-z_]+!)|(\b(?:fn|let|mut|use|mod|for|in|if|else|return|impl|pub|struct|enum|match|super|crate|self)\b)|(\b(?:i32|u64|usize|bool|str|String|Vec|HashSet|Option|Self)\b)|(\b\d+\b)/g;
  document.querySelectorAll('pre.code').forEach(pre => {
    pre.innerHTML = pre.textContent.split('\n').map(line => {
      let out = '', last = 0, m;
      RE.lastIndex = 0;
      while ((m = RE.exec(line))) {
        out += esc(line.slice(last, m.index));
        const cls = m[1] ? 'c' : m[2] ? 'm' : m[3] ? 's' : m[4] ? 'm' : m[5] ? 'k' : m[6] ? 't' : 'n';
        out += `<span class="tk-${cls}">${esc(m[0])}</span>`;
        last = m.index + m[0].length;
      }
      return `<span class="ln">${out + esc(line.slice(last)) || ' '}</span>`;
    }).join('');
  });

  const steps = [...document.querySelectorAll('.step')];
  const panes = [...document.querySelectorAll('.pane')];
  const tabs = [...document.querySelectorAll('.ed-tab')];
  const syncPanes = () => {
    const i = steps.findIndex(s => s.classList.contains('on'));
    panes.forEach((p, j) => p.classList.toggle('on', j === i));
    tabs.forEach((t, j) => t.classList.toggle('on', j === i));
  };
  steps.forEach(s => new MutationObserver(syncPanes).observe(s, { attributes: true, attributeFilter: ['class'] }));
  tabs.forEach((t, i) => t.addEventListener('click', () => steps[i] && steps[i].click()));

  const stage = document.querySelector('.pass-stage');
  if (stage) {
    const pass = stage.querySelector('.pass');
    const onScroll = () => {
      const r = stage.getBoundingClientRect();
      const k = Math.min(1, Math.max(0, 1 - (r.top + r.height) / (window.innerHeight + r.height)));
      if (!reduce) pass.style.setProperty('--shine', `${100 - k * 100}%`);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    if (!reduce) {
      stage.addEventListener('pointermove', e => {
        const r = pass.getBoundingClientRect();
        const x = (e.clientX - (r.left + r.width / 2)) / r.width;
        const y = (e.clientY - (r.top + r.height / 2)) / r.height;
        pass.style.setProperty('--ry', `${-16 + x * 24}deg`);
        pass.style.setProperty('--rx', `${8 - y * 18}deg`);
      });
      stage.addEventListener('pointerleave', () => {
        pass.style.setProperty('--ry', '-16deg'); pass.style.setProperty('--rx', '8deg');
      });
    }
  }

  document.querySelectorAll('.clink').forEach(c => c.addEventListener('pointermove', e => {
    const r = c.getBoundingClientRect();
    c.style.setProperty('--mx', `${e.clientX - r.left}px`);
    c.style.setProperty('--my', `${e.clientY - r.top}px`);
  }));

})();
