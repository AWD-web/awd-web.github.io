/* 3D-модель ігрового ПК (з сайту клубу NOCTA) у рамці розділу «Роботи».
   Крутиться мишкою, пальцем або стрілками; коли її не чіпають, повільно обертається сама.
   three.js підвантажується лише тоді, коли рамка майже на екрані. */
(() => {
  'use strict';
  const stage = document.querySelector('[data-rig]');
  if (!stage) return;
  const canvas = stage.querySelector('canvas');
  const hint = stage.querySelector('.rig3d__hint');
  const fallback = stage.querySelector('.rig3d__fallback');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const THREE_SRC = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

  const fail = (err) => {
    if (err) console.error(err);
    stage.classList.add('is-failed');
    canvas.hidden = true;
    if (hint) hint.hidden = true;
    if (fallback) fallback.hidden = false;
  };

  const loadThree = () => new Promise((resolve, reject) => {
    if (window.THREE) return resolve();
    const s = document.createElement('script');
    s.src = THREE_SRC;
    s.crossOrigin = 'anonymous';
    s.referrerPolicy = 'no-referrer';
    s.onload = () => (window.THREE ? resolve() : reject(new Error('three.js не завантажився')));
    s.onerror = () => reject(new Error('three.js не завантажився'));
    document.head.appendChild(s);
  });

  const start = () => {
    loadThree().then(() => {
      try { build(); stage.classList.add('is-ready'); } catch (e) { fail(e); }
    }).catch(fail);
  };

  if ('IntersectionObserver' in window) {
    const lazy = new IntersectionObserver((es) => {
      if (es.some((e) => e.isIntersecting)) { lazy.disconnect(); start(); }
    }, { rootMargin: '400px 0px' });
    lazy.observe(stage);
  } else start();

  function build() {
    const T = window.THREE;
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputEncoding = T.sRGBEncoding;
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    const aniso = renderer.capabilities.getMaxAnisotropy();
    const scene = new T.Scene();
    const cam = new T.PerspectiveCamera(30, 1, 0.1, 100);
    const v3 = (x, y, z) => new T.Vector3(x, y, z);

    /* studio reflections */
    const env = new T.Scene();
    env.add(new T.Mesh(new T.SphereGeometry(30, 16, 8), new T.MeshBasicMaterial({ color: 0x3c3c40, side: T.BackSide })));
    const panel = (k, w, h, x, y, z) => {
      const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(0xffffff).multiplyScalar(k), side: T.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
    };
    panel(1.5, 5, 2, 1, 7, 5); panel(0.6, 3, 6, 6, 2, 6); panel(0.5, 2, 6, -8, 2, 1); panel(0.4, 2, 6, 8, 1, -2);
    scene.environment = new T.PMREMGenerator(renderer).fromScene(env, 0.04).texture;

    /* lights */
    scene.add(new T.HemisphereLight(0xffffff, 0x9a9a9a, 0.55));
    const key = new T.DirectionalLight(0xfff6ee, 1.7);
    key.position.set(3, 7, 6); scene.add(key, key.target);
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 1, far: 22 });
    key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
    const rim = new T.PointLight(0xffffff, 0.8, 10); rim.position.set(-3.5, 0.9, 2); scene.add(rim);
    const back = new T.DirectionalLight(0xffffff, 0.5); back.position.set(-4, 3, -4); scene.add(back);
    const inner = new T.PointLight(0xffffff, 0.7, 2.4); inner.position.set(0, 0.1, 0.1); scene.add(inner);
    const innerTop = new T.PointLight(0xf4f4ff, 0.4, 2.2); innerTop.position.set(-0.2, 0.95, 0.3); scene.add(innerTop);

    /* textures (drawn on canvas, no image files) */
    let seed = 11;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const tex = (w, h, draw, rx, ry) => {
      const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
      const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = aniso;
      if (rx) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry); }
      return t;
    };
    const F = (wt, px) => `${wt} ${px}px Arial, sans-serif`;
    const tPcb = tex(512, 512, (x, w, h) => {
      x.fillStyle = '#0e0d16'; x.fillRect(0, 0, w, h); x.strokeStyle = '#1c1b2c'; x.lineWidth = 2;
      for (let i = 0; i < 160; i++) { let px = rnd() * w, py = rnd() * h; x.beginPath(); x.moveTo(px, py); for (let k = 0; k < 3; k++) { if (rnd() < 0.5) px += (rnd() - 0.5) * 170; else py += (rnd() - 0.5) * 170; x.lineTo(px, py); } x.stroke(); }
      x.strokeStyle = '#3a3854'; x.lineWidth = 3; x.strokeRect(198, 134, 102, 102);
      [372, 386, 400, 414].forEach((sx) => x.strokeRect(sx, 66, 14, 238));
      for (let i = 0; i < 50; i++) { x.fillStyle = i % 3 ? '#24233a' : '#2f2d46'; x.fillRect(rnd() * w, rnd() * h, 9, 5); }
      x.fillStyle = '#4a4766'; x.font = F('bold', 24); x.fillText('NOCTA B650', 36, 478);
    });
    const dots = (x, bg, fg) => { x.fillStyle = bg; x.fillRect(0, 0, 64, 64); x.fillStyle = fg; [[16, 16], [48, 48], [48, 16], [16, 48]].forEach((p) => { x.beginPath(); x.arc(p[0], p[1], 10, 0, 7); x.fill(); }); };
    const tPerf = tex(64, 64, (x) => dots(x, '#fff', '#000'), 18, 36);
    const tTop = tex(64, 64, (x) => dots(x, '#1c1c25', '#06060a'), 30, 16);
    const tFins = tex(64, 16, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#a9a7b8' : '#3e3c4c'; x.fillRect(i * 4, 0, 4, 16); } }, 14, 1);
    const tBack = tex(1024, 410, (x, w, h) => { x.fillStyle = '#262530'; x.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * 0.05})`; x.fillRect(0, rnd() * h, w, 1); } x.fillStyle = 'rgba(255,255,255,.13)'; x.font = F('bold', 120); x.textAlign = 'center'; x.fillText('NOCTA', w / 2, h / 2 + 42); });
    const tCpu = tex(256, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#dcdce4'); g.addColorStop(1, '#a9a9b5'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#5f5f6c'; x.textAlign = 'center'; x.font = F('bold', 40); x.fillText('9800X3D', w / 2, 122); x.font = F('', 22); x.fillText('8C/16T · 5.2 GHz', w / 2, 160); });

    const moonImg = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.beginPath(); x.arc(128, 128, 110, 0, 7); x.fill(); x.globalCompositeOperation = 'destination-out'; x.beginPath(); x.arc(176, 94, 96, 0, 7); x.fill(); return c; })();
    const moon = (x, cx, cy, s, col) => { const c = document.createElement('canvas'); c.width = c.height = 256; const y = c.getContext('2d'); y.drawImage(moonImg, 0, 0); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, 256, 256); x.drawImage(c, cx - s / 2, cy - s / 2, s, s); };
    const brushed = (x, w, h, base) => { x.fillStyle = base; x.fillRect(0, 0, w, h); for (let i = 0; i < h * 1.5; i++) { x.fillStyle = `rgba(255,255,255,${rnd() * 0.045})`; x.fillRect(0, rnd() * h, w, 1); x.fillStyle = `rgba(0,0,0,${rnd() * 0.06})`; x.fillRect(0, rnd() * h, w, 1); } };
    const tBrush = tex(512, 128, (x, w, h) => brushed(x, w, h, '#3a3a40'), 2, 1);
    const tHub = tex(128, 128, (x, w, h) => { x.fillStyle = '#141418'; x.fillRect(0, 0, w, h); moon(x, 64, 64, 74, '#e9e9ee'); });
    const tLogo2 = tex(512, 256, (x, w, h) => { brushed(x, w, h, '#101013'); moon(x, 150, 128, 90, '#f0f0f0'); x.fillStyle = '#f0f0f0'; x.font = F('bold', 62); x.fillText('NOCTA', 214, 150); });
    const tWord = tex(512, 96, (x, w) => { x.fillStyle = 'rgba(255,255,255,.85)'; x.font = F('bold', 60); x.textAlign = 'center'; x.fillText('N O C T A', w / 2, 68); });
    const tEtch = tex(512, 96, (x, w) => { x.fillStyle = 'rgba(255,255,255,.35)'; x.font = F('bold', 44); x.textAlign = 'right'; x.fillText('NOCTA  ECLIPSE', w - 10, 62); });
    const tCap = tex(256, 512, (x, w, h) => { brushed(x, w, h, '#2b2b31'); moon(x, w / 2, h / 2 - 30, 120, '#0c0c0f'); x.fillStyle = '#d9d9df'; x.font = F('bold', 30); x.textAlign = 'center'; x.fillText('NOCTA', w / 2, h / 2 + 80); });
    const tChip = tex(256, 192, (x, w, h) => { brushed(x, w, h, '#26262c'); moon(x, w / 2, h / 2, 96, '#d9d9df'); });
    const tHoney = tex(128, 128, (x, w, h) => { x.fillStyle = '#2a2a30'; x.fillRect(0, 0, w, h); x.fillStyle = '#050507'; const r = 7; for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const cx = i * 16 + (j % 2 ? 8 : 0), cy = j * 13.5; x.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 3 * k + Math.PI / 6; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } x.fill(); } }, 2, 2);
    const tBraid = tex(64, 16, (x, w, h) => { x.fillStyle = '#16161a'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2e2e35'; x.lineWidth = 3; for (let i = -2; i < 10; i++) { x.beginPath(); x.moveTo(i * 8, 0); x.lineTo(i * 8 + 8, h); x.stroke(); } }, 30, 1);
    const tGpu2 = tex(1024, 128, (x, w, h) => { brushed(x, w, h, '#141418'); moon(x, 64, 64, 70, '#f0f0f0'); x.fillStyle = '#e9e9ee'; x.font = F('bold', 58); x.fillText('RTX 5070 Ti', 112, 84); x.fillStyle = '#8a8a92'; x.font = F('', 26); x.textAlign = 'right'; x.fillText('NOCTA ECLIPSE EDITION', w - 30, 80); });
    const tRam2 = tex(512, 96, (x, w, h) => { brushed(x, w, h, '#1f1f24'); moon(x, 40, 48, 52, '#f0f0f0'); x.fillStyle = '#ebebf2'; x.font = F('bold', 40); x.fillText('DDR5-6000', 78, 62); x.fillStyle = '#9a9aa2'; x.font = F('', 24); x.textAlign = 'right'; x.fillText('16GB · CL30', w - 20, 60); });
    const tSsd2 = tex(512, 128, (x, w, h) => { x.fillStyle = '#0f0f13'; x.fillRect(0, 0, w, h); moon(x, 56, 64, 70, '#f0f0f0'); x.fillStyle = '#e6e6ee'; x.font = F('bold', 38); x.fillText('NVMe Gen4', 104, 78); x.font = F('bold', 54); x.textAlign = 'right'; x.fillText('2TB', w - 22, 84); });
    const tPsu2 = tex(512, 256, (x, w, h) => { brushed(x, w, h, '#111115'); moon(x, w - 70, 64, 70, '#f0f0f0'); x.fillStyle = '#ececf3'; x.font = F('bold', 104); x.fillText('850W', 28, 136); x.fillStyle = '#d6ae4a'; x.font = F('bold', 32); x.fillText('80 PLUS GOLD', 32, 190); x.fillStyle = '#8f8f99'; x.font = F('', 24); x.fillText('ATX 3.1 · 12V-2x6 · FULLY MODULAR', 32, 230); });

    /* materials */
    const M = (c, m, r, o) => new T.MeshStandardMaterial(Object.assign({ color: c, metalness: m, roughness: r }, o || {}));
    const PM = (c, m, r, o) => new T.MeshPhysicalMaterial(Object.assign({ color: c, metalness: m, roughness: r }, o || {}));
    const mCase = PM(0x0c0c0f, 0.45, 0.4, { clearcoat: 0.6, clearcoatRoughness: 0.3 }), mGun = M(0x26262c, 0.85, 0.3), mPcb = M(0x0e0d16, 0.2, 0.7),
      mNickel = M(0xdadae3, 1, 0.16), mAlu = M(0xc4c3cf, 1, 0.28), mGold = M(0xd8a94a, 1, 0.26), mSlot = M(0x0b0b0f, 0.1, 0.6),
      mGreen = M(0x1a3a2a, 0.2, 0.55), mChip = M(0x0d0d10, 0.2, 0.4), mBlade = PM(0x18181e, 0.1, 0.25, { clearcoat: 0.8 }),
      mFrame = M(0x141418, 0.3, 0.55), mEdge = M(0x050507, 0.3, 0.25), mRubber = M(0x2c2c31, 0, 0.95),
      mBrush = new T.MeshStandardMaterial({ map: tBrush, metalness: 0.9, roughness: 0.3 }),
      mBraid = new T.MeshStandardMaterial({ map: tBraid, roughness: 0.85 }), mSlotLight = M(0x3a3a42, 0.2, 0.5);
    const mFront = new T.MeshStandardMaterial({ color: 0x1a1a20, metalness: 0.6, roughness: 0.45, alphaMap: tPerf, alphaTest: 0.5, side: T.DoubleSide });
    const mTop = new T.MeshStandardMaterial({ map: tTop, metalness: 0.5, roughness: 0.5 });
    const mFins = new T.MeshStandardMaterial({ map: tFins, metalness: 0.8, roughness: 0.32 });
    const mLight = new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 1.5, roughness: 0.4 });
    const gm = new T.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.12, side: T.DoubleSide, envMapIntensity: 0.6, depthWrite: false });
    const faces = (base, map, idx) => { const a = Array(6).fill(base); a[idx] = new T.MeshStandardMaterial({ map, metalness: base.metalness, roughness: base.roughness }); return a; };
    const flat = (map) => new T.MeshStandardMaterial({ map, metalness: 0.35, roughness: 0.45 });
    const decal = (map) => new T.MeshStandardMaterial({ map, transparent: true, depthWrite: false, roughness: 0.4, metalness: 0 });

    /* geometry helpers */
    function rr(w, h, r) { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
    const hole = (x, y, r) => { const p = new T.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); return p; };
    function RB(w, h, d, r) { const b = Math.min(r, d / 2.5, w / 2.5, h / 2.5), dd = Math.max(d - 2 * b, 0.0005), ww = w - 2 * b, hh = h - 2 * b; const g = new T.ExtrudeGeometry(rr(ww, hh, Math.min(b, ww / 2, hh / 2) * 0.9 + 0.0001), { depth: dd, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 5 }); g.translate(0, 0, -dd / 2); return g; }
    const add = (g, geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    const B = (g, w, h, d, mat, x, y, z) => add(g, new T.BoxGeometry(w, h, d), mat, x, y, z);
    const R = (g, w, h, d, r, mat, x, y, z) => add(g, RB(w, h, d, r), mat, x, y, z);
    const Cz = (g, r, h, mat, x, y, z) => { const m = add(g, new T.CylinderGeometry(r, r, h, 40), mat, x, y, z); m.rotation.x = Math.PI / 2; return m; };
    const Cy = (g, r, h, mat, x, y, z) => add(g, new T.CylinderGeometry(r, r, h, 40), mat, x, y, z);
    const Pl = (g, w, h, mat, x, y, z) => add(g, new T.PlaneGeometry(w, h), mat, x, y, z);
    const tube = (g, pts, r, mat) => add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((p) => v3(...p))), 48, r, 12, false), mat, 0, 0, 0);
    const spinners = [];
    const bladeGeo = {};
    function blade(r) {
      if (bladeGeo[r]) return bladeGeo[r];
      const ri = r * 0.3, ro = r * 0.94, s = new T.Shape(), n = 10, lead = [], trail = [];
      for (let i = 0; i <= n; i++) { const t = i / n, rad = ri + (ro - ri) * t, a = 0.75 * t ** 1.25, w = 0.36 + 0.3 * t; lead.push([Math.cos(a) * rad, Math.sin(a) * rad]); trail.push([Math.cos(a + w) * rad, Math.sin(a + w) * rad]); }
      s.moveTo(...lead[0]); lead.forEach((p) => s.lineTo(...p)); trail.reverse().forEach((p) => s.lineTo(...p)); s.closePath();
      return (bladeGeo[r] = new T.ExtrudeGeometry(s, { depth: 0.004, bevelEnabled: false }));
    }
    function fan(g, size, x, y, z, rx, ry, framed) {
      const f = new T.Group(); f.position.set(x, y, z); f.rotation.set(rx || 0, ry || 0, 0); g.add(f);
      const r = size * 0.46;
      if (framed !== false) {
        const s = rr(size, size, size * 0.12); s.holes.push(hole(0, 0, r));
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach((c) => s.holes.push(hole(c[0] * size * 0.4, c[1] * size * 0.4, size * 0.028)));
        const geo = new T.ExtrudeGeometry(s, { depth: 0.046, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 36 }); geo.translate(0, 0, -0.023);
        add(f, geo, mFrame, 0, 0, 0);
        [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach((c) => { const p = B(f, size * 0.16, size * 0.16, 0.006, mRubber, c[0] * size * 0.4, c[1] * size * 0.4, 0.028); p.rotation.z = Math.PI / 4; });
      }
      const rot = new T.Group(); f.add(rot); spinners.push(rot);
      Cz(rot, r * 0.3, 0.036, mBlade, 0, 0, 0);
      add(rot, new T.CircleGeometry(r * 0.27, 40), flat(tHub), 0, 0, 0.019);
      for (let i = 0; i < 7; i++) { const b = new T.Mesh(blade(r), mBlade); b.rotation.set(0.42, 0, i / 7 * Math.PI * 2, 'ZYX'); rot.add(b); }
      add(f, new T.TorusGeometry(r * 0.99, 0.006, 8, 80), mLight, 0, 0, 0.02);
      add(f, new T.TorusGeometry(r * 0.99, 0.006, 8, 80), mLight, 0, 0, -0.02);
      return f;
    }

    /* the PC is centred on the origin: it spins around its own middle */
    const root = new T.Group(); root.position.y = -1.1; scene.add(root);
    const floor = new T.Mesh(new T.PlaneGeometry(9, 9), new T.ShadowMaterial({ opacity: 0.22, depthWrite: false }));
    floor.rotation.x = -Math.PI / 2; floor.position.y = -0.085; floor.receiveShadow = true; scene.add(floor);
    floor.position.y += root.position.y;

    /* case: NOCTA Eclipse */
    const cs = new T.Group(); root.add(cs);
    R(cs, 2, 2.2, 0.03, 0.012, mCase, 0, 1.1, -0.535);
    add(cs, new T.BoxGeometry(1.55, 0.03, 1.1), [mCase, mCase, mTop, mCase, mCase, mCase], -0.225, 2.185, 0);
    R(cs, 0.45, 0.03, 1.1, 0.012, mCase, 0.775, 2.185, 0);
    R(cs, 2, 0.03, 1.1, 0.012, mCase, 0, 0.015, 0);
    R(cs, 0.03, 2.2, 1.1, 0.012, mCase, -0.985, 1.1, 0);
    R(cs, 0.04, 2.2, 0.72, 0.012, mCase, 0.985, 1.1, 0);
    [-0.455, 0.455].forEach((z) => B(cs, 0.03, 2.2, 0.19, mFront, 0.985, 1.1, z));
    B(cs, 0.03, 2.2, 0.012, mCase, 0.985, 1.1, 0.546); B(cs, 0.03, 2.2, 0.012, mCase, 0.985, 1.1, -0.546);
    { const rg = new T.Group(); rg.position.set(1.006, 1.42, 0); rg.rotation.y = Math.PI / 2; cs.add(rg);
      Cz(rg, 0.34, 0.004, mEdge, 0, 0, 0);
      add(rg, new T.TorusGeometry(0.3, 0.011, 12, 96), mLight, 0, 0, 0.004);
      Cz(rg, 0.3, 0.012, mCase, -0.07, 0.07, 0.012); }
    { const w = Pl(cs, 0.42, 0.08, decal(tWord), 1.007, 0.32, 0); w.rotation.y = Math.PI / 2; }
    B(cs, 0.008, 2.1, 0.008, mLight, 1.004, 1.1, 0.552);
    B(cs, 1.5, 0.006, 0.006, mLight, -0.2, 2.163, 0.48);
    Cy(cs, 0.045, 0.014, mBrush, 0.8, 2.205, 0.32);
    { const t = add(cs, new T.TorusGeometry(0.052, 0.004, 8, 48), mLight, 0.8, 2.204, 0.32); t.rotation.x = Math.PI / 2; }
    [0.17, 0.11].forEach((z) => B(cs, 0.014, 0.006, 0.036, mSlot, 0.8, 2.2, z));
    Cy(cs, 0.009, 0.006, mSlot, 0.8, 2.2, 0.05);
    R(cs, 1.8, 0.07, 0.92, 0.012, mEdge, 0, -0.045, 0);
    B(cs, 1.7, 0.006, 0.006, mLight, 0, -0.06, 0.462);
    B(cs, 1.94, 0.02, 1.04, mCase, 0, 0.5, 0);
    add(cs, new T.BoxGeometry(0.98, 0.48, 0.02), faces(mCase, tLogo2, 4), 0.5, 0.255, 0.52);
    fan(cs, 0.5, -0.94, 1.75, -0.05, 0, Math.PI / 2);
    [1.8, 1.35, 0.9].forEach((y) => R(cs, 0.05, 0.17, 0.02, 0.018, mRubber, 0.62, y, -0.514));

    /* motherboard */
    add(cs, new T.BoxGeometry(1.45, 1.45, 0.02), faces(mPcb, tPcb, 4), -0.18, 1.35, -0.51);
    B(cs, 0.3, 0.3, 0.012, M(0x3a3a46, 0.9, 0.3), -0.2, 1.55, -0.495);
    R(cs, 0.55, 0.11, 0.08, 0.015, mBrush, -0.27, 1.99, -0.46); R(cs, 0.11, 0.5, 0.08, 0.015, mBrush, -0.74, 1.69, -0.46);
    for (let i = 0; i < 5; i++) B(cs, 0.5, 0.006, 0.081, mEdge, -0.27, 1.955 + i * 0.018, -0.46);
    R(cs, 0.17, 0.55, 0.13, 0.02, mCase, -0.83, 1.77, -0.44); B(cs, 0.006, 0.45, 0.006, mLight, -0.743, 1.77, -0.373);
    add(cs, new T.BoxGeometry(0.3, 0.22, 0.04), faces(mGun, tChip, 4), 0.25, 0.76, -0.48);
    B(cs, 1.02, 0.045, 0.045, mNickel, -0.36, 0.99, -0.479); B(cs, 1.0, 0.035, 0.047, mSlot, -0.36, 0.99, -0.478);
    [0.21, 0.25, 0.29, 0.33].forEach((x) => { B(cs, 0.022, 0.66, 0.03, mSlot, x, 1.55, -0.485); B(cs, 0.024, 0.04, 0.034, mSlotLight, x, 1.9, -0.484); });
    B(cs, 0.06, 0.22, 0.06, mSlot, 0.5, 1.45, -0.47);
    for (let i = 0; i < 6; i++) Cz(cs, 0.016, 0.04, mNickel, -0.62 + i * 0.09, 1.9, -0.48);
    for (let i = 0; i < 4; i++) Cz(cs, 0.014, 0.03, mGold, -0.82 + i * 0.035, 0.72, -0.485);
    Cz(cs, 0.045, 0.008, mNickel, 0.32, 1.12, -0.496);
    tube(cs, [[-0.55, 2.03, -0.47], [-0.72, 2.1, -0.42], [-0.95, 2.1, -0.5]], 0.018, mBraid);

    /* parts, assembled */
    const part = (x, y, z) => { const g = new T.Group(); g.position.set(x, y, z); root.add(g); return g; };

    let g = part(0, 1.1, 0.565); // glass side panel
    B(g, 2, 2.18, 0.012, gm, 0, 0, 0);
    B(g, 2, 0.03, 0.013, mEdge, 0, 1.075, 0.001); B(g, 2, 0.03, 0.013, mEdge, 0, -1.075, 0.001); B(g, 0.03, 2.18, 0.013, mEdge, 0.985, 0, 0.001); B(g, 0.03, 2.18, 0.013, mEdge, -0.985, 0, 0.001);
    g.add(new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(2, 2.18, 0.012)), new T.LineBasicMaterial({ color: 0xcfcfd6, transparent: true, opacity: 0.35 })));
    Pl(g, 0.5, 0.09, decal(tEtch), 0.68, -1.0, 0.008);

    g = part(-0.18, 0.86, -0.2); // GPU
    const gGpu = g;
    B(g, 1.3, 0.1, 0.5, mFins, 0, -0.03, 0);
    { const s = rr(1.4, 0.56, 0.06); [-0.45, 0, 0.45].forEach((x) => s.holes.push(hole(x, 0, 0.2))); const geo = new T.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 3, curveSegments: 40 }); geo.translate(0, 0, -0.0175); const m = add(g, geo, M(0x18181c, 0.75, 0.35), 0, -0.095, 0); m.rotation.x = Math.PI / 2; }
    [-0.45, 0, 0.45].forEach((x) => { fan(g, 0.42, x, -0.12, 0, Math.PI / 2, 0, false); const t = add(g, new T.TorusGeometry(0.205, 0.008, 10, 72), mBrush, x, -0.118, 0); t.rotation.x = Math.PI / 2; });
    [-1, 1].forEach((sd) => { const e = R(g, 0.1, 0.07, 0.56, 0.012, mBrush, sd * 0.68, -0.08, 0); e.rotation.z = sd * 0.45; });
    add(g, new T.BoxGeometry(1.4, 0.018, 0.56), faces(mGun, tBack, 2), 0, 0.03, 0);
    Cy(g, 0.17, 0.022, M(0x050507, 0.2, 0.6), 0.45, 0.03, 0);
    for (let i = 0; i < 7; i++) B(g, 0.3, 0.024, 0.008, mAlu, 0.45, 0.03, -0.12 + i * 0.04);
    Pl(g, 1.3, 0.13, flat(tGpu2), 0, -0.03, 0.281);
    B(g, 1.34, 0.008, 0.008, mLight, 0, -0.104, 0.284);
    B(g, 0.45, 0.008, 0.03, mGold, -0.05, -0.03, -0.29);
    B(g, 0.012, 0.24, 0.6, mNickel, -0.71, -0.03, 0);
    B(g, 0.08, 0.05, 0.03, mSlot, 0.35, 0.0, 0.29);

    g = part(-0.2, 1.55, -0.15); // tower cooler
    const gCooler = g;
    R(g, 0.28, 0.28, 0.04, 0.01, mNickel, 0, 0, -0.3); B(g, 0.2, 0.2, 0.04, M(0xc77b4a, 1, 0.3), 0, 0, -0.27);
    for (let i = 0; i < 18; i++) B(g, i % 2 ? 0.25 : 0.23, 0.6, 0.006, mAlu, i % 2 ? 0 : -0.01, 0, -0.2 + i * 0.029);
    [[0, 0.07], [-0.06, 0.14], [0.06, 0.21]].forEach((p) => { const x = p[0], a = p[1]; tube(g, [[x, a, 0.33], [x, a, -0.12], [x, a * 0.6, -0.25], [x, 0, -0.285], [x, -a * 0.6, -0.25], [x, -a, -0.12], [x, -a, 0.33]], 0.013, mNickel); });
    [[0, 0.07], [-0.06, 0.14], [0.06, 0.21]].forEach((p) => { Cz(g, 0.016, 0.012, mNickel, p[0], p[1], 0.335); Cz(g, 0.016, 0.012, mNickel, p[0], -p[1], 0.335); });
    R(g, 0.27, 0.62, 0.03, 0.01, mGun, 0, 0, 0.35); Pl(g, 0.25, 0.6, flat(tCap), 0, 0, 0.366);
    fan(g, 0.58, 0.16, 0, 0.04, 0, Math.PI / 2);
    [-0.31, 0.31].forEach((y) => B(g, 0.006, 0.012, 0.5, mNickel, 0.19, y, 0.04));

    g = part(-0.2, 1.55, -0.48); // CPU
    B(g, 0.2, 0.2, 0.012, mGreen, 0, 0, 0);
    add(g, new T.BoxGeometry(0.16, 0.16, 0.016), faces(mNickel, tCpu, 4), 0, 0, 0.014);

    g = part(0.29, 1.55, -0.4); // RAM
    [-0.04, 0.04].forEach((xo) => {
      R(g, 0.022, 0.62, 0.11, 0.004, mGun, xo, 0, -0.01); B(g, 0.006, 0.58, 0.016, mGold, xo, 0, -0.073);
      R(g, 0.026, 0.62, 0.024, 0.006, mCase, xo, 0, 0.058); B(g, 0.012, 0.6, 0.008, mLight, xo, 0, 0.074);
      const lb = Pl(g, 0.58, 0.1, flat(tRam2), xo + 0.0115, 0, -0.01);
      lb.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(v3(0, 1, 0), v3(0, 0, 1), v3(1, 0, 0)));
    });

    g = part(-0.25, 1.22, -0.49); // SSD
    B(g, 0.42, 0.1, 0.008, mGreen, 0, 0, 0); B(g, 0.09, 0.07, 0.01, mChip, -0.1, 0, 0.008); B(g, 0.09, 0.07, 0.01, mChip, 0.03, 0, 0.008); B(g, 0.05, 0.05, 0.01, mNickel, 0.15, 0, 0.008);
    Pl(g, 0.3, 0.075, flat(tSsd2), -0.03, 0, 0.0135); B(g, 0.02, 0.08, 0.009, mGold, -0.205, 0, 0);

    g = part(-0.45, 0.26, 0); // PSU
    R(g, 0.85, 0.42, 0.95, 0.02, mCase, 0, 0, 0);
    Pl(g, 0.66, 0.33, flat(tPsu2), 0, 0, 0.4765);
    { const v = add(g, new T.CircleGeometry(0.17, 48), new T.MeshStandardMaterial({ map: tHoney, metalness: 0.6, roughness: 0.4 }), 0, 0.2115, 0); v.rotation.x = -Math.PI / 2; const t = add(g, new T.TorusGeometry(0.175, 0.006, 8, 64), mBrush, 0, 0.212, 0); t.rotation.x = Math.PI / 2; }
    B(g, 0.005, 0.34, 0.8, mSlot, 0.426, 0, 0);
    for (let i = 0; i < 6; i++) B(g, 0.01, 0.06, 0.1, mSlotLight, 0.43, (i % 2 ? 0.07 : -0.07), -0.25 + Math.floor(i / 2) * 0.25);
    B(g, 0.006, 0.3, 0.006, mLight, -0.426, 0, 0.47);

    g = part(0.9, 1.38, 0); // front intake fans
    [-0.52, 0, 0.52].forEach((y) => fan(g, 0.5, 0, y, 0, 0, Math.PI / 2));

    root.traverse((o) => { if (o.isMesh && o.material !== gm) { o.castShadow = true; o.receiveShadow = true; } });

    /* ARGB, cooler screen and cables: shared with the club site */
    const plus = window.NoctaPlus && window.NoctaPlus.upgrade({ T, root, cs, cooler: gCooler, gpu: gGpu, mLight, mBlade, lights: [inner, innerTop], glowMaps: [tGpu2, tRam2, tLogo2, tPsu2], reduce, light: true, ui: (el) => stage.append(el) });

    /* input: drag (mouse, pen, finger) and arrow keys */
    let yaw = 0.55, pitch = 0.2, vel = reduce ? 0 : 0.25, dragging = false, lastTouch = -1e9, px = 0, py = 0, lastMoveX = 0, lastMoveT = 0;
    const AUTO = reduce ? 0 : 0.25; // rad/s when idle
    const touched = () => { lastTouch = performance.now(); if (hint) hint.classList.add('is-hidden'); };
    canvas.addEventListener('pointerdown', (e) => {
      dragging = true; px = e.clientX; py = e.clientY; lastMoveT = performance.now(); lastMoveX = 0; vel = 0;
      canvas.setPointerCapture(e.pointerId); touched();
    });
    canvas.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dx = e.clientX - px, dy = e.clientY - py, now = performance.now();
      yaw -= dx * 0.008;
      if (e.pointerType !== 'touch') pitch = clamp(pitch + dy * 0.005, -0.15, 0.75);
      const dt = Math.max(1, now - lastMoveT);
      lastMoveX = (-dx * 0.008) / (dt / 1000); lastMoveT = now;
      px = e.clientX; py = e.clientY; touched();
    });
    const up = () => {
      if (!dragging) return;
      dragging = false;
      vel = reduce ? 0 : clamp(lastMoveX, -6, 6) * (performance.now() - lastMoveT < 80 ? 1 : 0);
      touched();
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: [0.25, 0], ArrowRight: [-0.25, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1] }[e.key];
      if (!step) return;
      e.preventDefault(); vel = 0;
      yaw += step[0]; pitch = clamp(pitch + step[1], -0.15, 0.75); touched(); kick();
    });

    /* size */
    let W = 1, H = 1;
    const resize = () => {
      W = stage.clientWidth || 1; H = stage.clientHeight || 1;
      renderer.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
      kick();
    };
    new ResizeObserver(resize).observe(stage);

    /* render loop: only while the frame is on screen and the tab is visible */
    let visible = false, running = false, tPrev = performance.now();
    const radius = () => {
      // fit the whole case (about 2.6 tall, 2.3 wide when turned) with a little air
      const tanH = Math.tan((cam.fov * Math.PI / 180) / 2);
      const byH = 1.85 / tanH, byW = 1.7 / (tanH * cam.aspect);
      return clamp(Math.max(byH, byW), 5.5, 14);
    };
    function frame(now) {
      if (!visible || document.hidden) { running = false; return; }
      const dt = Math.min(0.05, (now - tPrev) / 1000); tPrev = now;
      if (!dragging) {
        const idle = now - lastTouch > 2500;
        vel += ((idle ? AUTO : 0) - vel) * Math.min(1, dt * (idle ? 0.8 : 2.2));
        yaw += vel * dt;
        if (idle) pitch += (0.2 - pitch) * Math.min(1, dt * 0.6);
      }
      if (!reduce) spinners.forEach((r, i) => { r.rotation.z += dt * (6 + i % 3); });
      if (plus) plus.tick(dt, now);
      const Rr = radius();
      cam.position.set(Rr * Math.sin(yaw) * Math.cos(pitch), Rr * Math.sin(pitch) - 0.08, Rr * Math.cos(yaw) * Math.cos(pitch));
      cam.lookAt(0, -0.08, 0);
      key.position.set(cam.position.x * 0.5 + 3, 7, cam.position.z * 0.5 + 3);
      renderer.render(scene, cam);
      requestAnimationFrame(frame);
    }
    function kick() {
      if (running || !visible || document.hidden) return;
      running = true; tPrev = performance.now(); requestAnimationFrame(frame);
    }
    new IntersectionObserver((es) => { visible = es[0].isIntersecting; kick(); }).observe(stage);
    document.addEventListener('visibilitychange', kick);
    resize();
  }
})();
