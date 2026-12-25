/* 3D-сцена: планети з картами, камера, обробка кадру. Де зараз гортання, каже page із app.js */
(() => {
  'use strict';
  const canvas = document.querySelector('[data-stage]');
  if (!window.THREE) return;
  let gl;
  try { gl = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' }); } catch (e) { return; }
  if (!gl.capabilities.isWebGL2) return;       // без WebGL2 лишаються тексти на темному тлі
  const { calm } = page;
  const V3 = THREE.Vector3, DEG = Math.PI / 180, TAU = Math.PI * 2;
  const small = Math.min(innerWidth, innerHeight) < 600;
  const lerp = (a, b, f) => a + (b - a) * f;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const turn = (a, b, f) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * f;
  gl.autoClear = false; gl.setClearColor(0, 1);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(35, 1, .3, 900);
  let dirty = true;
  const val = (value) => ({ value });
  const vec = (...a) => val(a.length === 2 ? new THREE.Vector2(...a) : a.length === 3 ? new V3(...a) : new THREE.Vector4(...a));
  const mat = (vertexShader, fragmentShader, uniforms, extra) => new THREE.ShaderMaterial({ vertexShader, fragmentShader, uniforms, ...extra });
  const GLOW = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending };

  /* ===== Карти ===== */
  const aniso = Math.min(16, gl.capabilities.getMaxAnisotropy());
  const setup = (t, srgb) => Object.assign(t, { flipY: false, wrapS: THREE.RepeatWrapping, anisotropy: aniso, internalFormat: srgb ? 'SRGB8_ALPHA8' : null, needsUpdate: true });
  const px = (r, g, b, srgb = true) => setup(new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1, THREE.RGBAFormat), srgb);
  const image = async (url, w, signal) => {
    const res = await fetch(url, { signal });
    if (!res.ok) throw new Error(res.status);
    const blob = await res.blob(), o = { premultiplyAlpha: 'none', colorSpaceConversion: 'none' };
    try { return await createImageBitmap(blob, w ? { ...o, resizeWidth: w, resizeHeight: w / 2, resizeQuality: 'high' } : o); } catch (e) {
      const im = new Image(); im.src = URL.createObjectURL(blob); await im.decode(); URL.revokeObjectURL(im.src);
      if (!w) return im;
      const c = document.createElement('canvas'); c.width = w; c.height = w / 2; c.getContext('2d').drawImage(im, 0, 0, w, w / 2); return c;
    }
  };
  const tick = () => new Promise((ok) => { requestAnimationFrame(() => setTimeout(ok)); setTimeout(ok, 90); }); // кадр устигає намалюватися, прокрутка й кліки не чекають; у фоновій вкладці кадрів немає, тож довше за 90 мс не чекаємо
  let line = Promise.resolve();                // у відеопам'ять по одній карті за кадр, щоб політ не смикався
  const load = async (url, srgb, w, signal, edge) => {
    const im = await image(url, w, signal);
    await (line = line.then(tick));
    const t = setup(new THREE.Texture(im), srgb); if (edge) t.wrapS = THREE.ClampToEdgeWrapping;
    t.px = [1 / im.width, 1 / im.height]; gl.initTexture(t); if (im.close) im.close();
    skip = 12; dirty = true; return t;
  };
  let skip = 0;
  const noise = (() => {
    const n = 64, d = new Uint8Array(n * n * n * 4); let s = 7;
    for (let i = 0; i < d.length; i++) { s = (Math.imul(s, 1664525) + 1013904223) | 0; d[i] = s >>> 24; }
    const t = new THREE.DataTexture3D(d, n, n, n), rep = THREE.RepeatWrapping, lin = THREE.LinearFilter;
    return Object.assign(t, { format: THREE.RGBAFormat, minFilter: lin, magFilter: lin, wrapS: rep, wrapT: rep, wrapR: rep, needsUpdate: true });
  })();
  const nz = val(noise), time = val(0), amb = val(0);
  const rings = (() => {                       // спрощені кільця Сатурна, доки вантажиться справжня карта
    const n = 512, d = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { const u = i / n, [c, a] = u < .255 ? [138, 50 + u * 160] : u < .655 ? [150, 236] : u < .715 ? [165, 60] : u < .945 ? [167, 166] : [0, 0]; d.set([c, c * .98, c * .985, a], i * 4); }
    const t = setup(new THREE.DataTexture(d, n, 1, THREE.RGBAFormat), false); t.wrapS = THREE.ClampToEdgeWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; return t;
  })();
  const black = px(0, 0, 0), flatN = px(128, 128, 255, false), none = px(0, 0, 0, false);

  /* ===== Небо ===== */
  const heaven = new THREE.Group(); heaven.rotation.y = -2.72; scene.add(heaven);
  {
    const u = { map: val(black), k: val(0), px: vec(1 / 4096, 1 / 2048) };
    const m = new THREE.Mesh(new THREE.SphereGeometry(600, 64, 32), mat(V_BODY, F_SKY, u, { side: THREE.BackSide, depthWrite: false, depthTest: false }));
    m.renderOrder = -10; heaven.add(m);
    load(SKY.milky, true, small ? 2048 : 0).then((t) => { u.map.value = t; u.px.value.set(...t.px); u.k.value = .26; }).catch(() => {});

    const at = (ra, de) => {                   // пряме сходження й схилення → осі сцени, де площина орбіт горизонтальна
      const c = Math.cos(de), x = c * Math.cos(ra), y = c * Math.sin(ra), z = Math.sin(de), ce = .917482, se = .397777;
      return new V3(x, -y * se + z * ce, -(y * ce + z * se));
    };
    const tint = (bv) => { const t = clamp((bv + .3) / 1.9); return t < .45 ? [lerp(.62, 1, t / .45), lerp(.75, .97, t / .45), 1] : [1, lerp(.97, .68, (t - .45) / .55), lerp(1, .38, (t - .45) / .55)]; };
    const p = [], c = [], g = [];
    const star = (v, mag, bv) => { v.multiplyScalar(560); p.push(v.x, v.y, v.z); c.push(...tint(bv)); g.push(mag); };
    const show = () => {
      const q = new THREE.BufferGeometry();
      q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('col', new THREE.Float32BufferAttribute(c, 3)); q.setAttribute('mag', new THREE.Float32BufferAttribute(g, 1));
      const s = new THREE.Points(q, mat(V_STARS, F_STARS, { pr: ratioU, k: val(1) }, { ...GLOW })); s.renderOrder = -9; s.frustumCulled = false; heaven.add(s); dirty = true;
    };
    const faint = async (n, from, to) => {     // слабких зір у каталозі немає: розсипаємо їх за яскравістю карти, густіше в Чумацькому Шляху
      let d = null;
      try { const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 256; x.drawImage(await image(SKY.milky, 512), 0, 0); d = x.getImageData(0, 0, 512, 256).data; } catch (e) { /* без карти — рівномірно */ }
      for (let i = 0, t = 0, t0 = performance.now(); i < n && t < n * 40; t++) {
        if (t % 500 === 0 && performance.now() - t0 > 7) { await tick(); t0 = performance.now(); }
        const ra = Math.random() * TAU, de = Math.asin(Math.random() * 2 - 1);
        if (d) { const k = (Math.floor((.5 - de / Math.PI) * 255.9) * 512 + (Math.floor((1.5 - ra / TAU) * 512) % 512)) * 4; if (Math.pow((d[k] + d[k + 1] + d[k + 2]) / 480, 1.9) + .03 < Math.random()) continue; }
        star(at(ra, de), to - (to - from) * Math.pow(Math.random(), 2.6), Math.random() * 1.5 - .1); i++;
      }
    };
    fetch(SKY.stars).then((r) => r.json()).then((d) => d.features.forEach((f) => star(at(f.geometry.coordinates[0] * DEG, f.geometry.coordinates[1] * DEG), f.properties.mag, Number(f.properties.bv) || .4)))
      .catch(() => faint(3000, 1, 6)).then(() => faint(small ? 14000 : 46000, 5.2, 7.2)).then(show);
  }
  const ratioU = val(1);

  /* ===== Планети ===== */
  const LOOK = {                               // alb — середній колір, gr — контраст і насиченість легкої та детальної карт, kN — сила рельєфу
    mercury: { kind: 'rock', alb: [.345, .308, .266], gr: [1.3, 1, 1.55, 1.5], kN: 2.4, moon: .55 },
    moon: { kind: 'rock', alb: [.34, .325, .305], gr: [1.1, 1, 1.35, 1.1], kN: 1.9, moon: .6 },
    venus: { kind: 'venus' }, earth: { kind: 'earth' }, uranus: { kind: 'uranus' },
    mars: { kind: 'rock', alb: [.53, .195, .078], gr: [1.1, .9, 1.5, 1.05], kN: 2.1, moon: .25 },
    jupiter: { kind: 'gas', def: '#define JUP\n#define LIMB .20\n', alb: [.62, .495, .375], gr: [1, 1, 1.75, 1.7] },
    saturn: { kind: 'gas', def: '#define SAT\n#define LIMB .26\n', alb: [.86, .575, .315], gr: [1, .8, 1.55, 1.1] },
    neptune: { kind: 'gas', def: '#define NEP\n#define LIMB .24\n', alb: [.050, .165, .56], gr: [1, .6, 2.3, 1.15] }
  };
  const sphere = new THREE.SphereGeometry(1, small ? 128 : 192, small ? 64 : 96);
  const RR = { saturn: [1.2363, 2.3270], uranus: [1.44, 2.02] };
  const m4 = new THREE.Matrix4(), quat = new THREE.Quaternion(), va = new V3();
  const makePlanet = (b) => {
    const K = LOOK[b.id], air = b.air || { H: .001, R: [0, 0, 0], M: [0, 0, 0] }, f = 1 - (b.flat || 0);
    const u = {
      mapA: val(b.id === 'earth' ? px(44, 74, 118) : px(150, 140, 130)), mapB: val(black), kB: val(0), uA: val(b.id === 'neptune' ? -.38 : 0), fl: val(1 / (f * f)), amb, time, nz, alb: vec(...(K.alb || [1, 1, 1])), gr: vec(...(K.gr || [1, 1, 1, 1])),
      rot: val(new THREE.Matrix3()), W2U: val(new THREE.Matrix3()), L: vec(1, 0, 0), pos: vec(0, 0, 0), axis: vec(0, 1, 0), tR: vec(...air.R), tM: vec(...air.M), tC: vec(...(air.C || [1, 1, 1])), tS: vec(...(air.S || [0, 0, 0])), H: val(air.H), R: val(b.r),
      nmap: val(flatN), kN: val(0), nW: val(2048), moon: val(K.moon || 0), pack: val(none), night: val(black), kC: val(0), cU: val(0), ring: val(rings), rr: vec(...(RR[b.id] || [1, 2]))
    };
    const S = new V3(b.r, b.r * f, b.r);
    const body = new THREE.Mesh(sphere, mat(V_BODY, F_BODY(K.kind, K.def), u)); body.scale.copy(S);
    const tilt = new THREE.Group(); tilt.rotation.z = -(b.tilt || 0) * DEG; tilt.add(body);
    if (b.air) {
      const a = new THREE.Mesh(sphere, mat(V_BODY, F_AIR, u, GLOW));
      a.scale.copy(S).multiplyScalar(1 + 6.1 * air.H); a.renderOrder = 1; tilt.add(a);
    }
    const o = { b, u, S, body, tilt, spin: 0, push: 0, got: [], job: null, fade: {} };
    const w = (n) => (small && n > 2048 ? 2048 : 0);
    o.needs = [b.hi && [b.hi[0], 'mapB', true, w(b.hi[1]), 'kB', 1], b.n && [b.n[0], 'nmap', false, 0, 'kN', K.kN], b.pack && [b.pack[0], 'pack', false, w(b.pack[1]), 'kC', 1], b.night && [b.night[0], 'night', true, w(b.night[1])]].filter(Boolean);
    if (b.lo) load(b.lo.startsWith('http') ? b.lo : `${LO}${b.lo}-${small ? 512 : 1024}.webp`, true).then((t) => { u.mapA.value = t; }).catch(() => {});
    if (b.ring) load(b.ring, false, 0, undefined, true).then((t) => { u.ring.value = t; }).catch(() => {});
    return o;
  };
  /* Детальні карти тримаємо лише для планет поруч: 4K-карта займає близько 43 МБ відеопам'яті */
  const blank = { mapB: black, nmap: flatN, pack: none, night: black };
  const detail = (o) => {
    if (o.job) return;
    const c = o.job = new AbortController();
    o.needs.forEach(([url, slot, srgb, w, k, to]) => load(url, srgb, w, c.signal).then((t) => {
      if (c.signal.aborted) { t.dispose(); return; }
      o.u[slot].value = t; o.got.push([slot, t]); if (k) o.fade[k] = to;
    }).catch(() => {}));
  };
  const drop = (o) => {
    if (!o.job) return;
    o.job.abort(); o.job = null; o.fade = {};
    o.got.forEach(([slot, t]) => { o.u[slot].value = blank[slot]; t.dispose(); }); o.got = [];
    ['kB', 'kN', 'kC'].forEach((k) => { o.u[k].value = 0; });
  };
  const pose = (o, dt, k) => {                 // положення в просторі → змінні шейдера; k — масштаб
    const { u } = o;
    o.body.rotation.y = o.spin; o.tilt.updateMatrixWorld(true);
    u.pos.value.setFromMatrixPosition(o.tilt.matrixWorld); u.L.value.copy(u.pos.value).normalize().negate();
    o.body.getWorldQuaternion(quat); u.rot.value.setFromMatrix4(m4.makeRotationFromQuaternion(quat));
    o.tilt.getWorldQuaternion(quat); m4.makeRotationFromQuaternion(quat); u.axis.value.set(0, 1, 0).applyMatrix4(m4);
    u.W2U.value.setFromMatrix4(m4.scale(va.copy(o.S).multiplyScalar(k))).invert(); u.R.value = o.b.r * k;
    for (const k in o.fade) { const v = u[k].value, to = o.fade[k]; if (v !== to) { u[k].value = calm || Math.abs(to - v) < .004 ? to : lerp(v, to, 1 - Math.exp(-dt * 3.2)); dirty = true; } }
  };

  const list = BODIES.map((b) => {
    const g = new THREE.Group(); scene.add(g);
    if (b.id === 'sun') {
      const u = { nz, time, R: val(b.r), far: val(4.2), spin: val(0), gain: val(1) };
      const body = new THREE.Mesh(sphere, mat(V_BODY, F_SUN, u)); body.scale.setScalar(b.r);
      const corona = new THREE.Mesh(new THREE.PlaneGeometry(b.r * 9.4, b.r * 9.4), mat(V_BODY, F_CORONA, u, GLOW)); corona.renderOrder = -4;
      g.add(body, corona);
      return { b, g, body, corona, ang: 0, spin: 0, push: 0, needs: [], got: [], u };
    }
    const o = makePlanet(b); o.g = g; o.ang = b.a; o.node = b.a + Math.PI + b.cam[3] * DEG; g.add(o.tilt);
    if (RR[b.id]) {
      const [a, z] = RR[b.id], r = new THREE.Mesh(new THREE.RingGeometry(b.r * a, b.r * z, 256, 1), mat(V_BODY, b.id === 'saturn' ? F_RING : F_RING_U, o.u, { side: THREE.DoubleSide, transparent: true, depthWrite: false, premultipliedAlpha: true }));
      r.rotation.x = -Math.PI / 2; r.renderOrder = 2; o.tilt.add(r);
    }
    if (b.id === 'earth') {
      o.moon = makePlanet({ id: 'moon', r: .355, tilt: 6, lo: 'moon', hi: [NASA + 'a004700/a004720/lroc_color_2k.jpg?w=2048', 2048], n: [CEL + 'medres/moon-normal.png', 2048] });
      o.moonA = b.a; g.add(o.moon.tilt);
    }
    const N = 512, p = [], an = [];
    for (let i = 0; i <= N; i++) { const t = i / N * TAU; p.push(Math.cos(t) * b.orbit, 0, -Math.sin(t) * b.orbit); an.push(t); }
    const q = new THREE.BufferGeometry();
    q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('ang', new THREE.Float32BufferAttribute(an, 1));
    o.orbit = new THREE.Line(q, mat(V_ORBIT, F_ORBIT, { at: val(0), op: val(1), gap: val(0) }, GLOW)); o.orbit.renderOrder = -5;
    scene.add(o.orbit);
    return o;
  });

  /* Пояс астероїдів між Марсом і Юпітером: три форми брил */
  const belt = new THREE.Group(), beltU = { nz, amb, op: val(1) }; scene.add(belt);
  for (let k = 0; k < 3; k++) {
    const n = small ? 170 : 380, geo = new THREE.SphereGeometry(1, small ? 16 : 22, small ? 10 : 14), q = geo.attributes.position;
    const dents = Array.from({ length: 7 }, () => new V3(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize());
    for (let i = 0; i < q.count; i++) {
      va.fromBufferAttribute(q, i);
      let s = 1 + .16 * Math.sin(va.x * 3.1 + k * 2 + va.y * 2) + .11 * Math.sin(va.z * 4.3 - va.y * 3.4 + k);
      dents.forEach((d, j) => { const t = va.distanceTo(d) / (.42 + .07 * j); if (t < 1) s -= .16 * (1 - t * t); });
      q.setXYZ(i, va.x * s * (1.25 - k * .12), va.y * s * .82, va.z * s);
    }
    geo.computeVertexNormals();
    const m = new THREE.InstancedMesh(geo, mat(V_ROCK, F_ROCK, beltU, { transparent: true }), n), d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, r = 27 + (Math.random() + Math.random() - 1) * 1.9;
      d.position.set(Math.cos(a) * r, (Math.random() - .5) * 1.1, Math.sin(a) * r); d.rotation.set(a * 9, a * 5, 0);
      d.scale.setScalar(.018 + Math.pow(Math.random(), 5) * .085); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    }
    m.frustumCulled = false; belt.add(m);
  }

  /* ===== Обробка кадру ===== */
  const ctx = gl.getContext();
  const HDR = ctx.getExtension('EXT_color_buffer_float') || ctx.getExtension('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const target = (Kind, depth) => new Kind(4, 4, { type: HDR, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: depth, stencilBuffer: depth, generateMipmaps: false });
  const main = target(THREE.WebGLMultisampleRenderTarget, true); main.samples = 4;
  let mips = [];
  const quadCam = new THREE.Camera(), quadScene = new THREE.Scene(), quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadScene.add(quad);
  const flat2d = { depthTest: false, depthWrite: false };
  const down = mat(V_QUAD, F_DOWN, { src: val(null), px: vec(1, 1), first: val(0) }, flat2d);
  const up = mat(V_QUAD, F_UP, { src: val(null), px: vec(1, 1), k: val(.86) }, { ...flat2d, ...GLOW });
  const final = mat(V_QUAD, F_FINAL, { src: val(main.texture), glow: val(null), k: val(.085), expo: val(1) }, flat2d);
  const blit = (m, to) => { quad.material = m; gl.setRenderTarget(to); gl.render(quadScene, quadCam); };
  const draw = () => {
    heaven.position.copy(cam.position); list[0].corona.lookAt(cam.position);
    gl.setRenderTarget(main); gl.clear(); gl.render(scene, cam);
    let src = main;
    mips.forEach((m, i) => { down.uniforms.src.value = src.texture; down.uniforms.px.value.set(1 / src.width, 1 / src.height); down.uniforms.first.value = i ? 0 : 1; blit(down, m); src = m; });
    for (let i = mips.length - 1; i > 0; i--) { up.uniforms.src.value = mips[i].texture; up.uniforms.px.value.set(1 / mips[i].width, 1 / mips[i].height); blit(up, mips[i - 1]); }
    final.uniforms.glow.value = mips[0].texture; blit(final, null);
  };

  /* ===== Камера: для кожної зупинки точка й ціль; між ними летимо довкола Сонця, а не крізь нього ===== */
  let W = 0, H = 0, wide = true, ratio = Math.min(devicePixelRatio, small ? 2 : 1.75);
  const resize = () => {
    W = innerWidth; H = canvas.clientHeight || innerHeight; wide = W > 860;
    gl.setPixelRatio(ratio); gl.setSize(W, H, false); ratioU.value = ratio;
    cam.aspect = W / H; cam.updateProjectionMatrix();
    let w = Math.floor(W * ratio), h = Math.floor(H * ratio);
    main.depthBuffer = main.stencilBuffer = true; main.setSize(w, h); gl.setRenderTarget(main);
    main.depthBuffer = main.stencilBuffer = false; // глибину після згладжування копіювати не треба: у Windows це коштувало 8 мс на кадр
    mips.forEach((m) => m.dispose()); mips = [];
    while (mips.length < 7 && Math.min(w, h) > 20) { w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); const m = target(THREE.WebGLRenderTarget, false); m.setSize(w, h); mips.push(m); }
    dirty = true;
  };
  const er = new V3(), et = new V3(), Y = new V3(0, 1, 0);
  const toCyl = (v, ref) => { let a = Math.atan2(-v.z, v.x); a += Math.round((ref - a) / TAU) * TAU; return [Math.hypot(v.x, v.z), a, v.y]; };
  const view = (i) => {
    const half = Math.tan(cam.fov * DEG / 2);
    if (i === 0) { const k = wide ? 1 : 1.25; return { p: new V3(6 * k, 31 * k, 86 * k), t: new V3(), sx: 0, sy: wide ? .17 : .2 }; }
    const o = list[i - 1], b = o.b, [fill, phase, lift] = b.cam;
    const d = b.r / ((wide ? fill : Math.min(fill, .8) * .92) * Math.min(half, half * cam.aspect * (wide ? .62 : 1.2)));
    const c = Math.cos(lift * DEG), s = Math.sin(lift * DEG), sx = wide ? -.2 : 0, sy = wide ? -.04 : .2;
    if (b.id === 'sun') return { p: new V3(d * c * .12, d * s, d * c * .99), t: new V3(), sx, sy };
    er.set(Math.cos(o.ang), 0, -Math.sin(o.ang)); et.crossVectors(Y, er);
    const dir = new V3().addScaledVector(er, -Math.cos(phase * DEG) * c).addScaledVector(et, -Math.sin(phase * DEG) * c).addScaledVector(Y, s);
    return { p: o.g.position.clone().addScaledVector(dir, d), t: o.g.position.clone(), sx, sy, dir };
  };
  const place = (pos) => {
    const i = Math.min(list.length, Math.floor(pos)), f = pos - i, A = view(i);
    if (f < 1e-4 || i >= list.length) { cam.position.copy(A.p); va.copy(A.t); cam.setViewOffset(W, H, A.sx * W, A.sy * H, W, H); } else {
      const B = view(i + 1), a = toCyl(A.p, 0), b = toCyl(B.p, a[1]), r = lerp(a[0], b[0], f), an = lerp(a[1], b[1], f);
      cam.position.set(Math.cos(an) * r, lerp(a[2], b[2], f) + (i > 0 ? Math.sin(f * Math.PI) * 3.2 : 0), -Math.sin(an) * r);
      const g = clamp(f / .62); va.lerpVectors(A.t, B.t, g * g * (3 - 2 * g)); // погляд переходить на наступну планету раніше за камеру, тож кадр не порожніє
      cam.setViewOffset(W, H, lerp(A.sx, B.sx, f) * W, lerp(A.sy, B.sy, f) * H, W, H);
    }
    cam.lookAt(va);
  };

  /* Планету можна покрутити мишкою або пальцем */
  let drag = null;
  document.querySelectorAll('.stop').forEach((s, i) => s.addEventListener('pointerdown', (e) => { if (e.button) return; drag = { o: list[i], x: e.clientX, s }; s.classList.add('drag'); }));
  addEventListener('pointermove', (e) => { if (!drag) return; const dx = (e.clientX - drag.x) * .007; drag.x = e.clientX; drag.o.spin += dx; drag.o.push = dx * 60; dirty = true; });
  ['pointerup', 'pointercancel', 'blur'].forEach((t) => addEventListener(t, () => { if (drag) drag.s.classList.remove('drag'); drag = null; }));

  /* ===== Рух ===== */
  const JUP = BODIES.findIndex((b) => b.id === 'jupiter') + 1;
  let pos = page.goal, last = 0, rest = 0, was = -1;
  const step = (dt) => {
    const near = clamp(pos), { speed } = page;  // біля планети роки йдуть повільніше, щоб камера не кружляла
    const yr = dt * speed * lerp(1, .07, near), dy = dt * lerp(speed, Math.max(calm ? 0 : .8, Math.min(speed, 2.4)), near), sp = lerp(1, .5, near);
    time.value += dy; amb.value = lerp(.24, .004, clamp(pos * 1.6));
    list.forEach((o, i) => {
      const { b } = o, d = Math.abs(pos - i - 1);
      o.ang += b.year * yr * .55;
      if (!drag || drag.o !== o) { o.spin += b.day * dy * sp + o.push * dt; o.push *= Math.exp(-dt * 2.2); }
      if (b.id === 'sun') { o.body.rotation.y = o.u.spin.value = o.spin; o.u.gain.value = clamp((2 - pos) * 1.2); o.corona.visible = o.u.gain.value > 0; return; } // далі від Сонця корона гасне, інакше вона лягала б туманом на Меркурій; саме Сонце темніє, щоб заголовок поверх нього читався
      o.g.position.set(Math.cos(o.ang) * b.orbit, 0, -Math.sin(o.ang) * b.orbit); o.g.updateMatrixWorld();
      if (d < 1 && d > .3) o.node = turn(o.node, o.ang + Math.PI + b.cam[3] * DEG, calm ? 1 : 1 - Math.exp(-dt * 4)); // вісь стає так, щоб планету було видно найкраще
      o.tilt.rotation.y = o.node;
      if (d > .9) o.met = false; else if (d < .75 && !o.met) {        // планета зустрічає глядача цікавим боком
        o.met = true; va.copy(view(i + 1).dir); o.tilt.updateMatrixWorld(true); va.applyQuaternion(o.tilt.getWorldQuaternion(quat).invert());
        o.spin = Math.atan2(va.z, -va.x) - TAU * (.5 + b.face / 360); if (o.moon) o.moonA = o.ang + Math.PI + b.cam[1] * DEG + (wide ? 2.30 : 2.52);
      }
      const k = lerp(1, clamp((.95 - d) / .55), clamp(near * 1.6 - .6)); // біля зупинки видно лише її планету, щоб інші не опинялися за текстом
      o.g.visible = k > .01; o.g.scale.setScalar(Math.max(k, .01)); pose(o, dt, Math.max(k, .01));
      o.orbit.material.uniforms.at.value = o.ang; o.orbit.material.uniforms.op.value = lerp(1, .09 * clamp(d * 2 - .3), near); o.orbit.material.uniforms.gap.value = b.r * k * 1.15 / b.orbit;
      if (o.moon) {
        o.u.cU.value = time.value * -.0006; o.moonA += dy * .02;
        o.moon.tilt.position.set(Math.cos(o.moonA) * 2.05, wide ? 1.12 : -2.4, -Math.sin(o.moonA) * 2.05); o.moon.spin = o.moonA + Math.PI; pose(o.moon, dt, Math.max(k, .01));
      }
    });
    belt.rotation.y += yr * .05;
    beltU.op.value = Math.max(1 - near * 1.6, clamp((pos - JUP + .92) * 5) * clamp((JUP - .22 - pos) * 5)); belt.visible = beltU.op.value > 0; // каміння видно здалеку та в польоті від Марса до Юпітера, на текст воно не лізе
  };
  const fetchNear = () => list.forEach((o, i) => {
    if (o.b.id === 'sun') return;
    const d = Math.abs(page.goal - i - 1);
    if (d < 1.3) { detail(o); if (o.moon) detail(o.moon); } else if (d > 2.6) { drop(o); if (o.moon) drop(o.moon); }
  });
  /* Повільна відеокарта: зменшуємо роздільність. Якщо не допомогло, повертаємо, бо справа не в ній */
  let n = 0, sum = 0, before = 0, tuned = false;
  const adapt = (dt) => {
    if (tuned) return;
    if (skip > 0) { skip--; n = sum = 0; return; }
    n++; sum += dt; if (n < 45) return;
    const avg = sum / n, floor = small ? 1.1 : .8; n = sum = 0;
    if (before && avg > before * .9) { ratio = Math.min(devicePixelRatio, ratio / .8); tuned = true; resize(); return; }
    if (avg > .023 && ratio > floor) { before = avg; ratio = Math.max(floor, ratio * .8); skip = 8; resize(); } else before = 0;
  };
  const frame = (now) => {
    requestAnimationFrame(frame);
    const raw = (now - last) / 1000, dt = Math.min(.05, raw); last = now;
    if (page.covered || document.hidden) { skip = 8; return; }
    if (Math.abs(page.goal - was) > .004) { was = page.goal; rest = 0; } else if (rest >= 0 && (rest += dt) > .16) { rest = -1; fetchNear(); }
    const old = pos;
    pos = calm ? page.goal : pos + (page.goal - pos) * (1 - Math.exp(-dt * 6));
    if (Math.abs(page.goal - pos) < 1e-4) pos = page.goal;
    if (calm && !dirty && old === pos && page.speed === 0) return;
    dirty = false;
    step(dt); place(pos); draw(); if (!calm) adapt(raw);
  };
  addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); canvas.classList.remove('on'); });
  /* Шейдери збираємо по одному за кадр: разом вони зупиняли б сторінку на півтори секунди */
  (async () => {
    resize(); step(0); place(pos);
    const seen = new Set(), one = new THREE.Scene(), all = [];
    scene.traverse((m) => { if (m.material && !seen.has(m.material.fragmentShader)) { seen.add(m.material.fragmentShader); all.push(m); } });
    gl.setRenderTarget(main);
    for (const m of all) { one.children = [m]; gl.compile(one, cam); await tick(); }
    for (const m of [down, up, final]) { quad.material = m; gl.compile(quadScene, quadCam); await tick(); }
    pos = page.goal; step(0); place(pos); draw();
    canvas.classList.add('on');
    requestAnimationFrame((t) => { last = t; frame(t); });
  })();
})();
