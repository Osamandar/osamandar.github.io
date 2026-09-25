/* =====================================================================
   Анимированный фон в стиле GitHub:
   звёздное небо + мягкое «северное сияние» + редкие падающие звёзды
   + модель Млечного Пути на весь экран, построенная по реальным данным
     и раскрашенная как астрофотография.
   Звёзды и галактика слегка смещаются за курсором (параллакс) и при скролле.
   Подключение: <script src="background.js"></script>
   ===================================================================== */
(() => {
  // ---------- настройки (меняй здесь) ----------
  const CONFIG = {
    starDensity: 0.00018,     // звёзд на 1 пиксель площади экрана
    starColors: ['#ffffff', '#c9d8ff', '#a8f0d8'], // белый, голубоватый, мятный
    parallax: 18,             // насколько сильно звёзды следуют за мышью (px)
    scrollParallax: 0.08,     // сдвиг звёзд при прокрутке страницы
    drift: 0.02,              // скорость медленного дрейфа звёзд вверх
    shootingStarEvery: 5000,  // в среднем раз в N мс падает звезда
    glows: [                  // пятна свечения: цвет, позиция (0..1), радиус (доля ширины)
      { color: [124, 58, 237], x: 0.20, y: 0.05, r: 0.55 },  // фиолетовый (как у GitHub)
      { color: [90, 160, 255], x: 0.75, y: 0.00, r: 0.50 },  // голубой (--accent-2)
      { color: [77, 208, 167], x: 0.50, y: 0.25, r: 0.40 },  // мятный (--accent)
    ],
    glowOpacity: 0.22,
    galaxy: {
      x: 0.7, y: 0.42,        // центр галактики (доля экрана) — справа, чтобы ядро не мешало тексту
      size: 0.78,             // радиус (доля большей стороны экрана): больше = галактика ближе
      tilt: 0.5,              // наклон диска: 1 = смотрим сверху, 0.2 = почти с ребра
      angle: -0.45,           // поворот всей галактики (рад)
      periodSec: 480,         // за сколько секунд Солнце делает оборот (в реальности ~230 млн лет)
      quality: 1,             // 0.3..1.5 — количество звёзд (меньше = быстрее на слабых устройствах)
      opacity: 0.9,           // общая яркость галактики
      colors: 1,              // насыщенность цветной дымки: 0 = почти без цвета, 1.5 = очень ярко
      bloom: 0.55,            // мягкое сияние вокруг ярких областей (0 = выключить)
      nebulae: 0.35,          // яркость розовых туманностей в рукавах: 0 = выключить, 1 = полностью
      brightStars: 16,        // яркие звёзды с «лучами», как на снимках телескопов
    },
  };

  /* ---------- Млечный Путь: реальные параметры ----------
     Расстояния в килопарсеках (1 кпк ≈ 3 260 световых лет).
     Источники: Bland-Hawthorn & Gerhard 2016 (ARA&A, обзор структуры Галактики);
     GRAVITY Collaboration 2019 (расстояние до центра); Vallée 2017 (рукава, угол закрутки);
     Benjamin et al. 2008 / Spitzer GLIMPSE (два главных звёздных рукава). */
  const MW = {
    radius: 16,          // видимый звёздный диск ~30 кпк в диаметре (~100 000 св. лет)
    scaleLength: 2.6,    // плотность диска падает как e^(-r/2.6 кпк)
    scaleHeight: 0.3,    // толщина тонкого диска ~300 пк — диск очень плоский
    sunR: 8.2,           // Солнце в 8.2 кпк (~26 700 св. лет) от центра
    pitchDeg: 12,        // рукава — логарифмические спирали с углом закрутки ~12°
    spurPitchDeg: 40,    // «перья» между рукавами закручены гораздо круче
    barHalf: 5.0,        // центральная перемычка (бар): полудлина ~5 кпк
    barAxis: 0.35,       // бар вытянутый: ширина ≈ 1/3 длины
    bulgeR: 0.9,         // «арахисовый» балдж в центре, ~1 кпк
    armRef: 5.0,         // радиус, от которого отсчитываются фазы рукавов
    arms: [
      // два главных рукава начинаются у концов бара и содержат больше всего звёзд
      { name: 'Щит — Центавр',   phase: 0,               from: 5.0, to: 16,   weight: 1.0,  major: true },
      { name: 'Персей',          phase: Math.PI,         from: 5.0, to: 16,   weight: 1.0,  major: true },
      // два второстепенных рукава — в основном газ, пыль и молодые звёзды
      { name: 'Наугольник',      phase: Math.PI / 2,     from: 3.5, to: 15,   weight: 0.6 },
      { name: 'Стрелец — Киль',  phase: Math.PI * 1.5,   from: 3.5, to: 14,   weight: 0.6 },
      // рукав Ориона — короткий «отросток», в котором живёт Солнце
      { name: 'Орион (местный)', phase: Math.PI * 1.25,  from: 7.0, to: 10.5, weight: 0.3 },
    ],
  };
  const TAN_PITCH = Math.tan(MW.pitchDeg * Math.PI / 180);
  const TAN_SPUR = Math.tan(MW.spurPitchDeg * Math.PI / 180);

  /* Цвета звёзд по спектральным классам (как их видит глаз):
     O, B — горячие голубые (живут всего несколько млн лет, поэтому есть только в рукавах),
     G — как Солнце, K и M — холодные оранжево-красные старые звёзды (их много в ядре). */
  const SPECTRAL = {
    O: [155, 176, 255], B: [170, 191, 255], A: [202, 215, 255],
    F: [248, 247, 255], G: [255, 244, 234], K: [255, 210, 161], M: [255, 204, 111],
  };
  const pick = table => {
    let u = Math.random();
    for (const [key, w] of table) { if ((u -= w) <= 0) return key; }
    return table[table.length - 1][0];
  };
  const YOUNG = [['O', 0.08], ['B', 0.45], ['A', 0.3], ['F', 0.17]];
  const OLD_DISK = [['F', 0.15], ['G', 0.3], ['K', 0.4], ['M', 0.15]];
  const OLD_CORE = [['G', 0.2], ['K', 0.5], ['M', 0.3]];

  /* Цвет светящейся дымки от центра к краю — как на обработанных астрофото:
     золотое ядро из старых звёзд → персиковое кольцо у концов бара →
     голубые и циановые рукава с молодыми звёздами → фиолетовая окраина. */
  const HAZE_GRADIENT = [
    [0.00, [255, 186, 110]],
    [0.22, [255, 208, 160]],
    [0.34, [255, 170, 190]],
    [0.45, [130, 215, 255]],
    [0.62, [95, 145, 255]],
    [0.82, [150, 110, 255]],
    [1.00, [200, 120, 250]],
  ];
  const HA = [255, 90, 140];     // водород (линия Hα, 656 нм) — розово-красный
  const OIII = [60, 230, 210];   // ионизованный кислород (линия [O III], 501 нм) — бирюзовый
  const DUST_RIM = [210, 120, 70]; // края пылевых полос краснеют: пыль рассеивает синий свет

  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  Object.assign(canvas.style, {
    position: 'fixed', inset: '0', width: '100%', height: '100%',
    zIndex: '0', pointerEvents: 'none',
  });
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  // галактика собирается на отдельном слое, чтобы пыль «съедала» только её свет
  const gCanvas = document.createElement('canvas');
  const gctx = gCanvas.getContext('2d');

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let W = 0, H = 0, DPR = 1;
  let stars = [];
  let shooting = [];
  let galaxy = null;
  let mouseX = 0, mouseY = 0;   // целевое смещение от мыши (-1..1)
  let camX = 0, camY = 0;       // сглаженное смещение
  let lastShot = 0;

  let builtW = 0, builtH = 0;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    for (const [c, x] of [[canvas, ctx], [gCanvas, gctx]]) {
      c.width = W * DPR;
      c.height = H * DPR;
      x.setTransform(DPR, 0, 0, DPR, 0, 0);
    }
    // на телефоне высота «прыгает», когда прячется адресная строка —
    // не пересобираем галактику из-за такой мелочи, иначе она бы менялась при скролле
    if (W !== builtW || Math.abs(H - builtH) > 160) {
      builtW = W; builtH = H;
      makeStars();
      makeGalaxy();
    }
  }

  function makeStars() {
    const count = Math.round(W * H * CONFIG.starDensity);
    stars = Array.from({ length: count }, () => {
      const depth = Math.random();            // 0 = далеко, 1 = близко
      return {
        x: Math.random() * W,
        y: Math.random() * H,
        depth,
        size: 0.4 + depth * 1.4,
        color: CONFIG.starColors[Math.floor(Math.random() * CONFIG.starColors.length)],
        phase: Math.random() * Math.PI * 2,   // для мерцания
        speed: 0.5 + Math.random() * 1.5,
      };
    });
  }

  // ---------- галактика: вспомогательное ----------
  const gauss = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());
  const rand = (a, b) => a + Math.random() * (b - a);
  const newCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  const spriteCache = new Map();
  function sprite([r, g, b]) {
    const key = `${r},${g},${b}`;
    if (spriteCache.has(key)) return spriteCache.get(key);
    const c = newCanvas(64, 64);
    const x = c.getContext('2d');
    const grad = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, `rgba(${r},${g},${b},1)`);
    grad.addColorStop(0.4, `rgba(${r},${g},${b},0.45)`);
    grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    x.fillStyle = grad;
    x.fillRect(0, 0, 64, 64);
    spriteCache.set(key, c);
    return c;
  }

  function hazeColor(f, saturation) {
    let i = 0;
    while (i < HAZE_GRADIENT.length - 2 && f > HAZE_GRADIENT[i + 1][0]) i++;
    const [f0, c0] = HAZE_GRADIENT[i], [f1, c1] = HAZE_GRADIENT[i + 1];
    const k = Math.min(1, Math.max(0, (f - f0) / (f1 - f0)));
    return c0.map((v, j) => {
      const mixed = v + (c1[j] - v) * k + gauss() * 14;     // лёгкий разброс оттенков
      const grey = 200;                                      // насыщенность = отход от серого
      // квантуем, чтобы переиспользовать спрайты из кэша
      return Math.min(255, Math.round(Math.max(0, grey + (mixed - grey) * saturation) / 8) * 8);
    });
  }

  /* Вращение. Кривая вращения Галактики почти плоская (~230 км/с),
     поэтому внутренние звёзды делают оборот быстрее внешних (дифференциальное вращение).
     А сам узор рукавов — это волна плотности (теория Линя — Шу): он крутится
     как единое целое, медленнее звёзд, и звёзды проходят сквозь рукава.
     Поэтому всё, что привязано к узору (рукава, бар, пыль, туманности), рисуется ОДИН раз
     на большой слой и потом просто поворачивается, а по-настоящему «живые» звёзды
     старого диска и ядра пересчитываются каждый кадр. */
  function makeGalaxy() {
    const G = CONFIG.galaxy;
    const q = G.quality * Math.min(1, Math.max(0.35, (W * H) / (1920 * 1080)));
    const n = k => Math.round(k * q);
    const scale = Math.max(W, H) * G.size / MW.radius;                       // пикселей на 1 кпк
    const omegaSun = (Math.PI * 2) / (G.periodSec * 1000);                    // рад/мс
    const omega = r => omegaSun * (MW.sunR / r) * (1 - Math.exp(-r / 1.2));   // плоская кривая, в центре — твёрдое тело
    const omegaPattern = omegaSun * 0.9;

    const armAngle = (arm, r) => arm.phase + Math.log(r / MW.armRef) / TAN_PITCH;
    const sampleArmR = arm => {
      let r;
      do { r = arm.from - MW.scaleLength * 1.4 * Math.log(Math.random() || 1e-9); } while (r > arm.to);
      return r;
    };
    const pickArm = majorOnly => {
      const list = majorOnly ? MW.arms.filter(a => a.major) : MW.arms;
      const total = list.reduce((s, a) => s + a.weight, 0);
      let u = Math.random() * total;
      for (const a of list) { if ((u -= a.weight) <= 0) return a; }
      return list[0];
    };

    // ===== A. «живые» звёзды: пересчитываются каждый кадр =====
    const buckets = {};
    const addStar = (cls, p) => (buckets[cls] ||= []).push(p);

    // старый диск: экспоненциальный профиль, дифференциальное вращение
    for (let i = 0; i < n(6000); i++) {
      let r;
      do { r = -MW.scaleLength * Math.log((Math.random() * Math.random()) || 1e-9); } while (r > MW.radius);
      addStar(pick(OLD_DISK), {
        r: r * scale, a: Math.random() * Math.PI * 2, z: gauss() * MW.scaleHeight * scale,
        w: omega(r), size: rand(0.5, 1.2), alpha: rand(0.15, 0.55),
      });
    }
    // балдж — плотное, почти сферическое ядро (поэтому выступает над диском)
    for (let i = 0; i < n(2200); i++) {
      const r = Math.abs(gauss()) * MW.bulgeR;
      addStar(pick(OLD_CORE), {
        r: r * scale, a: Math.random() * Math.PI * 2, z: gauss() * MW.bulgeR * 0.6 * scale,
        w: omega(Math.max(r, 0.3)), size: rand(0.5, 1.4), alpha: rand(0.4, 0.9),
      });
    }
    // шаровые скопления — ~150 древних скоплений в сферическом гало вокруг диска
    const globulars = [];
    for (let i = 0; i < n(70); i++) {
      const R3 = 0.8 + 14 * Math.pow(Math.random(), 2);
      const u = rand(-1, 1);
      globulars.push({ r: R3 * Math.sqrt(1 - u * u) * scale, a: Math.random() * Math.PI * 2, z: R3 * u * scale,
        w: omegaSun * 0.1, size: rand(0.06, 0.12) * scale, alpha: rand(0.5, 0.9) });
    }

    // ===== B. слой узора: рисуется один раз, потом только поворачивается =====
    const Rpx = MW.radius * scale * 1.05;
    const ls = Math.min(1, 1400 / Rpx);           // разрешение слоя (ограничиваем память)
    const C = Math.ceil(Rpx * ls);
    const layer = newCanvas(C * 2, C * 2);
    const L = layer.getContext('2d');
    const dustLayer = newCanvas(C * 2, C * 2);
    const D = dustLayer.getContext('2d');
    const k2px = scale * ls;                      // кпк → пиксели слоя
    const at = (r, a) => [C + Math.cos(a) * r * k2px, C + Math.sin(a) * r * k2px];

    const blob = (x, img, r, a, sizeKpc, alpha) => {
      const [px, py] = at(r, a);
      const s = sizeKpc * k2px;
      x.globalAlpha = alpha;
      x.drawImage(img, px - s, py - s, s * 2, s * 2);
    };
    const dot = (rgbArr, r, a, size, alpha) => {
      const [px, py] = at(r, a);
      const s = Math.max(0.5, size * Math.sqrt(ls));
      L.globalAlpha = alpha;
      L.fillStyle = `rgb(${rgbArr.join(',')})`;
      L.fillRect(px, py, s, s);
    };

    L.globalCompositeOperation = 'lighter';

    // золотое свечение бара
    for (let i = 0; i < n(120); i++) {
      const x = gauss() * MW.barHalf * 0.4, y = gauss() * MW.barHalf * MW.barAxis * 0.3;
      blob(L, sprite([255, 196, 120]), Math.hypot(x, y), Math.atan2(y, x), rand(0.5, 1.1), 0.05);
    }

    // цветная дымка рукавов: свет миллионов звёзд, которые не видны по отдельности
    for (let i = 0; i < n(900); i++) {
      const arm = pickArm(false);
      const r = sampleArmR(arm) + gauss() * 0.35;
      const col = hazeColor(r / MW.radius, G.colors);
      blob(L, sprite(col), r, armAngle(arm, r) + gauss() * 0.02, rand(0.3, 0.9), 0.05 * (0.4 + arm.weight));
    }

    // бирюзовые облака ионизованного кислорода — широкие и мягкие, без резких точек
    for (let i = 0; i < n(70); i++) {
      const arm = pickArm(false);
      const r = sampleArmR(arm);
      blob(L, sprite(OIII), r + gauss() * 0.2, armAngle(arm, r), rand(0.4, 0.9), 0.035 * G.colors);
    }

    // розовые туманности HII — области звездообразования
    for (let i = 0; i < n(110) * Math.min(1, G.nebulae * 2); i++) {
      const arm = pickArm(false);
      const r = sampleArmR(arm);
      blob(L, sprite(HA), r + gauss() * 0.15, armAngle(arm, r), rand(0.1, 0.3), rand(0.25, 0.55) * G.nebulae);
    }

    // старые звёзды, собравшиеся в два главных рукава (по данным Spitzer)
    for (let i = 0; i < n(4000); i++) {
      const arm = pickArm(true);
      const r = sampleArmR(arm) + gauss() * 0.6;
      dot(SPECTRAL[pick(OLD_DISK)], r, armAngle(arm, r) + gauss() * 0.06, rand(0.5, 1.3), rand(0.25, 0.7));
    }

    // бар — вытянутая перемычка из старых звёзд
    for (let i = 0; i < n(3000); i++) {
      const x = Math.max(-MW.barHalf, Math.min(MW.barHalf, gauss() * MW.barHalf * 0.45));
      const y = gauss() * MW.barHalf * MW.barAxis * 0.4 * (1 - Math.abs(x) / MW.barHalf * 0.5);
      dot(SPECTRAL[pick(OLD_CORE)], Math.hypot(x, y), Math.atan2(y, x), rand(0.5, 1.3), rand(0.3, 0.8));
    }

    // молодые голубые звёзды — только в рукавах: они живут слишком мало, чтобы уйти из них
    for (let i = 0; i < n(12000); i++) {
      const arm = pickArm(false);
      const r = sampleArmR(arm);
      const rr = r + gauss() * (0.2 + 0.035 * r);
      dot(SPECTRAL[pick(YOUNG)], rr, armAngle(arm, r) + gauss() * 0.03,
        Math.random() < 0.03 ? rand(1.6, 2.4) : rand(0.5, 1.4), rand(0.45, 1));
    }

    // рассеянные звёздные скопления — тугие группки молодых звёзд вдоль рукавов
    for (let c = 0; c < n(70); c++) {
      const arm = pickArm(false);
      const r0 = sampleArmR(arm);
      const a0 = armAngle(arm, r0);
      blob(L, sprite([170, 200, 255]), r0, a0, 0.12, 0.25);
      for (let i = 0; i < 8 + Math.random() * 16; i++) {
        const dx = gauss() * 0.06, dy = gauss() * 0.06;
        const x = Math.cos(a0) * r0 + dx, y = Math.sin(a0) * r0 + dy;
        dot(SPECTRAL[pick(YOUNG)], Math.hypot(x, y), Math.atan2(y, x), rand(0.7, 1.6), rand(0.6, 1));
      }
    }

    // «перья» (spurs) — короткие круто закрученные отростки от главных рукавов наружу
    const spurs = [];
    for (const arm of MW.arms.filter(a => a.major)) {
      for (let s = 0; s < 9; s++) {
        const r0 = rand(6, 14);
        spurs.push({ a0: armAngle(arm, r0), r0, len: rand(1.2, 3) });
      }
    }
    for (const sp of spurs) {
      const spurAngle = r => sp.a0 - Math.log(r / sp.r0) / TAN_SPUR;   // закручены в обратную сторону — «перо»
      for (let i = 0; i < n(260); i++) {
        const r = sp.r0 + Math.random() * sp.len;
        const fade = 1 - (r - sp.r0) / sp.len;
        dot(SPECTRAL[pick(YOUNG)], r + gauss() * 0.08, spurAngle(r), rand(0.5, 1.2), rand(0.3, 0.8) * fade);
      }
      for (let i = 0; i < n(20); i++) {
        const r = sp.r0 + Math.random() * sp.len;
        blob(L, sprite(hazeColor(r / MW.radius, G.colors)), r, spurAngle(r), rand(0.2, 0.4), 0.04);
        blob(D, sprite([0, 0, 0]), r - 0.1, spurAngle(r), rand(0.1, 0.22), 0.3);
      }
    }

    // пыль — тёмные полосы по внутреннему (вогнутому) краю рукавов, где газ сжимается волной плотности
    const dark = sprite([0, 0, 0]);
    const rim = sprite(DUST_RIM);
    for (let i = 0; i < n(1100); i++) {
      const arm = pickArm(false);
      const r = sampleArmR(arm);
      const rd = r - (0.3 + 0.025 * r) + gauss() * 0.1;
      const a = armAngle(arm, r) + gauss() * 0.01;
      const size = rand(0.12, 0.45);
      blob(D, dark, rd, a, size, rand(0.2, 0.4) * Math.min(1, arm.weight + 0.3));
      blob(L, rim, rd + size * 0.6, a, size * 0.8, 0.02);                 // красноватая кромка
    }
    // и вдоль передних (по ходу вращения) краёв бара
    for (let i = 0; i < n(120); i++) {
      const x = rand(0.8, MW.barHalf) * (Math.random() < 0.5 ? -1 : 1);
      const y = -Math.sign(x) * MW.barHalf * MW.barAxis * 0.35 + gauss() * 0.08;
      blob(D, dark, Math.hypot(x, y), Math.atan2(y, x), rand(0.15, 0.35), rand(0.25, 0.4));
    }

    // размытая копия слоя для мягкого сияния (bloom): уменьшаем в 8 раз — это и есть размытие
    let bloom = layer;
    for (let f = 2; f <= 8; f *= 2) {
      const c = newCanvas(Math.max(1, Math.round(C * 2 / f)), Math.max(1, Math.round(C * 2 / f)));
      c.getContext('2d').drawImage(bloom, 0, 0, c.width, c.height);
      bloom = c;
    }

    // яркие звёзды-сверхгиганты с дифракционными лучами
    const brights = Array.from({ length: G.brightStars }, () => {
      const arm = pickArm(false);
      const r = sampleArmR(arm);
      const hot = Math.random() < 0.7;
      return { r: r * scale, a: armAngle(arm, r), z: 0, w: omegaPattern,
        color: hot ? [190, 215, 255] : [255, 214, 160], len: rand(5, 13), phase: Math.random() * 6.3 };
    });

    galaxy = {
      scale, omegaPattern, layer, dustLayer, bloom, C, ls, globulars, brights,
      buckets: Object.entries(buckets).map(([cls, items]) => ({ color: `rgb(${SPECTRAL[cls].join(',')})`, items })),
      warm: sprite([255, 214, 160]),
      gold: sprite([255, 225, 170]),
    };
  }

  function drawGalaxy(t) {
    const G = CONFIG.galaxy;
    const { scale, omegaPattern, layer, dustLayer, bloom, C, ls, globulars, brights, buckets, warm, gold } = galaxy;
    const cx = G.x * W + camX * CONFIG.parallax * 0.5;
    const cy = G.y * H + camY * CONFIG.parallax * 0.5 - window.scrollY * CONFIG.scrollParallax * 0.5;
    const cosA = Math.cos(G.angle), sinA = Math.sin(G.angle);
    const tilt = G.tilt, sinI = Math.sqrt(Math.max(0, 1 - tilt * tilt));
    let X = 0, Y = 0;
    const project = p => {
      const ang = p.a - p.w * t;                       // вращение по часовой (вид с северного полюса)
      const px = Math.cos(ang) * p.r;
      const py = Math.sin(ang) * p.r * tilt - p.z * sinI;
      X = cx + px * cosA - py * sinA;
      Y = cy + px * sinA + py * cosA;
    };
    // слой узора в той же проекции: поворот узора → наклон диска → поворот галактики
    const drawPattern = (img, alpha) => {
      gctx.save();
      gctx.translate(cx, cy);
      gctx.rotate(G.angle);
      gctx.scale(1, tilt);
      gctx.rotate(-omegaPattern * t);
      gctx.scale(1 / ls, 1 / ls);
      gctx.globalAlpha = alpha;
      gctx.drawImage(img, -C, -C, C * 2, C * 2);
      gctx.restore();
    };

    gctx.clearRect(0, 0, W, H);
    gctx.globalCompositeOperation = 'lighter';

    // общее свечение диска — свет звёзд, которые не видны по отдельности
    gctx.save();
    gctx.translate(cx, cy);
    gctx.rotate(G.angle);
    gctx.scale(1, tilt);
    const disk = MW.scaleLength * 2.2 * scale;
    gctx.globalAlpha = 0.2;
    gctx.drawImage(warm, -disk, -disk, disk * 2, disk * 2);
    gctx.restore();

    if (G.bloom > 0) drawPattern(bloom, G.bloom);
    drawPattern(layer, 1);

    for (const b of buckets) {
      gctx.fillStyle = b.color;
      for (const p of b.items) {
        project(p);
        if (X < -4 || Y < -4 || X > W + 4 || Y > H + 4) continue;
        gctx.globalAlpha = p.alpha;
        gctx.fillRect(X, Y, p.size, p.size);
      }
    }

    for (const g of globulars) {
      project(g);
      gctx.globalAlpha = g.alpha;
      gctx.drawImage(gold, X - g.size, Y - g.size, g.size * 2, g.size * 2);
    }

    // яркое ядро — балдж не сплющен так сильно, как диск
    const core = MW.bulgeR * scale;
    gctx.save();
    gctx.translate(cx, cy);
    gctx.rotate(G.angle);
    gctx.scale(1, 0.5 + tilt * 0.5);
    gctx.globalAlpha = 0.6;
    gctx.drawImage(warm, -core * 2.2, -core * 2.2, core * 4.4, core * 4.4);
    gctx.globalAlpha = 0.9;
    gctx.drawImage(warm, -core * 0.6, -core * 0.6, core * 1.2, core * 1.2);
    gctx.restore();

    // пыль поглощает свет — вычитаем её из слоя галактики
    gctx.globalCompositeOperation = 'destination-out';
    drawPattern(dustLayer, 1);

    // яркие звёзды поверх пыли, с четырьмя лучами как на снимках телескопов
    gctx.globalCompositeOperation = 'lighter';
    for (const s of brights) {
      project(s);
      if (X < -20 || Y < -20 || X > W + 20 || Y > H + 20) continue;
      const [r, g, b] = s.color;
      const pulse = 0.8 + 0.2 * Math.sin(t * 0.0015 + s.phase);
      const len = s.len * pulse;
      gctx.globalAlpha = 0.9;
      gctx.drawImage(sprite(s.color), X - 4, Y - 4, 8, 8);
      for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const grad = gctx.createLinearGradient(X - dx * len, Y - dy * len, X + dx * len, Y + dy * len);
        grad.addColorStop(0, `rgba(${r},${g},${b},0)`);
        grad.addColorStop(0.5, `rgba(${r},${g},${b},0.9)`);
        grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
        gctx.strokeStyle = grad;
        gctx.lineWidth = 1;
        gctx.beginPath();
        gctx.moveTo(X - dx * len, Y - dy * len);
        gctx.lineTo(X + dx * len, Y + dy * len);
        gctx.stroke();
      }
    }
    gctx.globalCompositeOperation = 'source-over';
    gctx.globalAlpha = 1;

    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = G.opacity;
    ctx.drawImage(gCanvas, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // ---------- фон ----------
  function drawGlows(t) {
    ctx.globalCompositeOperation = 'lighter';
    CONFIG.glows.forEach((g, i) => {
      // пятна медленно «плавают» по синусоиде
      const x = (g.x + Math.sin(t * 0.00007 + i * 2) * 0.08) * W;
      const y = (g.y + Math.cos(t * 0.00005 + i) * 0.05) * H;
      const r = g.r * Math.max(W, 700);
      const grad = ctx.createRadialGradient(x, y, 0, x, y, r);
      const [cr, cg, cb] = g.color;
      grad.addColorStop(0, `rgba(${cr},${cg},${cb},${CONFIG.glowOpacity})`);
      grad.addColorStop(1, `rgba(${cr},${cg},${cb},0)`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);
    });
    ctx.globalCompositeOperation = 'source-over';
  }

  function drawStars(t) {
    const scroll = window.scrollY * CONFIG.scrollParallax;
    for (const s of stars) {
      // ближние звёзды двигаются сильнее — эффект глубины
      const offX = camX * CONFIG.parallax * s.depth;
      const offY = camY * CONFIG.parallax * s.depth - scroll * s.depth
                   - t * CONFIG.drift * s.depth * 0.05;
      const x = ((s.x + offX) % W + W) % W;
      const y = ((s.y + offY) % H + H) % H;
      const twinkle = 0.55 + 0.45 * Math.sin(t * 0.002 * s.speed + s.phase);
      ctx.globalAlpha = (0.3 + s.depth * 0.7) * twinkle;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(x, y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function spawnShootingStar() {
    shooting.push({
      x: Math.random() * W * 0.8 + W * 0.2,
      y: Math.random() * H * 0.4,
      vx: -(6 + Math.random() * 4),
      vy: 2 + Math.random() * 2,
      life: 1,
    });
  }

  function drawShootingStars(t) {
    if (t - lastShot > CONFIG.shootingStarEvery * (0.5 + Math.random())) {
      lastShot = t;
      spawnShootingStar();
    }
    shooting = shooting.filter(s => s.life > 0);
    for (const s of shooting) {
      const tailX = s.x - s.vx * 12;
      const tailY = s.y - s.vy * 12;
      const grad = ctx.createLinearGradient(s.x, s.y, tailX, tailY);
      grad.addColorStop(0, `rgba(255,255,255,${s.life})`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
      s.x += s.vx;
      s.y += s.vy;
      s.life -= 0.012;
    }
  }

  function frame(t) {
    camX += (mouseX - camX) * 0.05;
    camY += (mouseY - camY) * 0.05;
    ctx.clearRect(0, 0, W, H);
    drawGlows(t);
    drawGalaxy(t);
    drawStars(t);
    if (reduceMotion) return;
    drawShootingStars(t);
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', () => {
    resize();
    if (reduceMotion) frame(0);
  });
  window.addEventListener('mousemove', e => {
    mouseX = (e.clientX / W - 0.5) * 2;
    mouseY = (e.clientY / H - 0.5) * 2;
  });

  resize();
  // при «уменьшении движения» в настройках системы рисуем один статичный кадр
  requestAnimationFrame(frame);
})();
