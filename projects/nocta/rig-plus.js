/* NOCTA rig, second version: live ARGB, a temperature screen on the cooler, combed cables.
   Used by the club site (projects/nocta) and by the 3D frame in the portfolio (pc3d.js). */
window.NoctaPlus = (() => {
  'use strict';
  const L = (document.documentElement.lang || 'uk') === 'en'
    ? { group: 'Case lighting', names: ['Ice', 'Lava', 'Neon', 'White'], cpu: 'CPU' }
    : { group: 'Підсвітка корпусу', names: ['Лід', 'Лава', 'Неон', 'Біла'], cpu: 'ПРОЦЕСОР' };
  const SETS = [['#2fd0ff', '#1f4dff'], ['#ff9a1f', '#ff1a2e'], ['#22ff9c', '#12a8ff'], ['#ffffff', '#cfd8e6']];

  function upgrade(o) {
    const { T, root, cs, cooler, gpu, mLight, mBlade, lights, glowMaps, reduce, ui } = o;
    const col = SETS.map(s => s.map(c => new T.Color(c).convertSRGBToLinear()));
    const a = col[0][0].clone(), b = col[0][1].clone(), mid = new T.Color(), u = { uA: { value: a }, uB: { value: b }, uT: { value: 0 } };
    const white = new T.Color(1, 1, 1);
    let want = 0, light = !!o.light;

    /* every light strip shares one wave of two colours running through the case */
    const argb = (mat, gain, base) => {
      mat.color.set(base);
      mat.onBeforeCompile = s => {
        Object.assign(s.uniforms, u);
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <project_vertex>', '#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.)).xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP; uniform vec3 uA,uB; uniform float uT;')
          .replace('#include <emissivemap_fragment>', `float wv = .5 + .5*sin(vWP.y*2.6 + vWP.x*1.7 + vWP.z*1.3 - uT*1.5); totalEmissiveRadiance = mix(uA,uB,wv)*${gain};`);
      };
      mat.needsUpdate = true;
    };
    argb(mLight, '(1.15 + .35*wv)', 0x111111);
    argb(mBlade, '.42', 0x23262e);

    /* printed names glow a little */
    root.traverse(m => { [].concat(m.material || []).forEach(q => { if (q.map && glowMaps.includes(q.map) && !q.emissiveMap) { q.emissiveMap = q.map; q.emissive = new T.Color(0xffffff); q.emissiveIntensity = .55; q.needsUpdate = true; } }); });

    const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; return t; };
    const add = (g, geo, mat, x, y, z) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
    const tube = (g, pts, r, mat) => { const m = add(g, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), 40, r, 8, false), mat, 0, 0, 0); m.castShadow = m.receiveShadow = true; return m; };

    /* soft halo round every fan ring */
    const tHalo = canvasTex(256, 256, x => { const g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,.10)'); g.addColorStop(.5, 'rgba(255,255,255,.22)'); g.addColorStop(.63, 'rgba(255,255,255,.75)'); g.addColorStop(.74, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
    const mHalo = new T.MeshBasicMaterial({ map: tHalo, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
    const rings = [];
    root.traverse(m => { if (m.isMesh && m.material === mLight && m.geometry.type === 'TorusGeometry' && m.geometry.parameters.radius > .15 && m.position.z > 0 && m.parent !== cs) rings.push(m); });
    rings.forEach(m => { const s = m.geometry.parameters.radius * 3.16; add(m.parent, new T.PlaneGeometry(s, s), mHalo, 0, 0, m.position.z + .006); });

    /* light spilling onto the floor */
    const tPool = canvasTex(256, 256, x => { const g = x.createRadialGradient(128, 128, 10, 128, 128, 128); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(.45, 'rgba(255,255,255,.28)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256); });
    const mPool = new T.MeshBasicMaterial({ map: tPool, transparent: true, depthWrite: false });
    const pool = add(root, new T.PlaneGeometry(4.6, 3.4), mPool, 0, -.08, .25); pool.rotation.x = -Math.PI / 2;

    /* strips: along the shroud and up the cable side */
    add(cs, new T.BoxGeometry(1.88, .008, .008), mLight, 0, .516, .5);
    add(cs, new T.BoxGeometry(.008, 1.5, .008), mLight, .56, 1.33, -.512);

    /* 24-pin cable: twelve sleeved strands held by combs */
    const sleeve = [0x17181c, 0xd9dce3].map(c => new T.MeshStandardMaterial({ color: c, roughness: .8, metalness: .05 }));
    const comb = new T.MeshStandardMaterial({ color: 0x0b0b0e, roughness: .3, metalness: .2 });
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
      const y = 1.36 + i * .034, z = -.45 + j * .032, k = -.42 + i * .034;
      tube(cs, [[.5, y, z], [.58, y, z + .04], [.7 + j * .03, y - .14, k + .02], [.73 + j * .03, 1.02, k], [.72 + j * .03, .72, k], [.68 + j * .03, .5, k]], .0135, sleeve[i % 3 === 1 ? 1 : 0]);
    }
    [1.0, .72].forEach(y => add(cs, new T.BoxGeometry(.075, .014, .215), comb, y > .9 ? .744 : .735, y, -.335));

    /* graphics card power lead: part of the card, unplugged once the card moves */
    const lead = new T.Group(); gpu.add(lead);
    for (let i = 0; i < 6; i++) { const x = .322 + i * .0115 * 1.5; tube(lead, [[x, .0, .3], [x, .0, .35], [x + .05, -.09, .38], [x + .1, -.24, .34], [x + .11, -.36, .28]], .0085, sleeve[i % 3 === 1 ? 1 : 0]); }
    const gpuHome = gpu.position.clone();

    /* temperature screen on the cooler */
    const sc = document.createElement('canvas'); sc.width = sc.height = 256; const sx = sc.getContext('2d');
    const tScreen = new T.CanvasTexture(sc); tScreen.encoding = T.sRGBEncoding;
    const bezel = add(cooler, new T.CylinderGeometry(.118, .118, .014, 64), comb, 0, .06, .371); bezel.rotation.x = Math.PI / 2;
    add(cooler, new T.CircleGeometry(.108, 64), new T.MeshBasicMaterial({ map: tScreen, toneMapped: false }), 0, .06, .379);
    let shown = -1, temp = 43;
    const screen = () => {
      const t = Math.round(temp), c = `#${mid.clone().convertLinearToSRGB().getHexString()}`;
      sx.fillStyle = '#05060a'; sx.fillRect(0, 0, 256, 256); sx.lineWidth = 13; sx.lineCap = 'round';
      sx.strokeStyle = '#20232b'; sx.beginPath(); sx.arc(128, 128, 104, Math.PI * .75, Math.PI * 2.25); sx.stroke();
      sx.strokeStyle = c; sx.beginPath(); sx.arc(128, 128, 104, Math.PI * .75, Math.PI * (.75 + 1.5 * temp / 90)); sx.stroke();
      sx.fillStyle = '#fff'; sx.textAlign = 'center'; sx.font = 'bold 84px Arial, sans-serif'; sx.fillText(t + '°', 138, 154);
      sx.fillStyle = '#9aa2b1'; sx.font = 'bold 20px Arial, sans-serif'; sx.fillText(L.cpu, 128, 194); tScreen.needsUpdate = true;
    };

    /* colour buttons */
    const box = document.createElement('div'); box.className = 'rgb'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', L.group);
    const btns = SETS.map((s, i) => {
      const e = document.createElement('button'); e.type = 'button'; e.className = 'rgb__b'; e.title = L.names[i]; e.setAttribute('aria-label', L.names[i]);
      const dot = document.createElement('i'); dot.style.background = `linear-gradient(135deg, ${s[0]}, ${s[1]})`; e.append(dot);
      e.addEventListener('click', () => pick(i)); box.append(e); return e;
    });
    const pick = i => { want = i; btns.forEach((e, k) => e.setAttribute('aria-pressed', k === i)); if (o.wake) o.wake(); };
    ui(box); pick(0);

    const pts = lights.map(l => [l, l.intensity]);
    return {
      setLight(v) { light = v; },
      tick(dt, now) {
        const k = Math.min(1, dt * 4); a.lerp(col[want][0], k); b.lerp(col[want][1], k); mid.copy(a).lerp(b, .35);
        if (!reduce) u.uT.value += dt;
        pts.forEach(([l, base], i) => { l.color.copy(i ? b : a).lerp(white, .12); l.intensity = base * (light ? 3 : 6.5); });
        mHalo.color.copy(mid); mHalo.opacity = light ? .5 : 1;
        mPool.color.copy(mid); mPool.opacity = light ? .2 : .45;
        lead.visible = gpu.position.distanceToSquared(gpuHome) < .0004;
        temp = reduce ? 43 : 43 + Math.sin(now / 2300) * 1.4 + Math.sin(now / 900) * .6;
        const key = Math.round(temp * 4) + ':' + mid.getHexString(); if (key !== shown) { shown = key; screen(); }
      }
    };
  }
  return { upgrade };
})();
