import * as THREE from 'three';

function createCandyStripeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff7f2';
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = '#cf2338';
  for (let i = -128; i < 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 15, 0);
    ctx.lineTo(i + 15 + 128, 128);
    ctx.lineTo(i + 128, 128);
    ctx.closePath();
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 5);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGiftBox(size, boxColor, ribbonColor) {
  const group = new THREE.Group();
  const [w, h, d] = size;

  const boxMat = new THREE.MeshStandardMaterial({
    color: boxColor,
    roughness: 0.34,
    metalness: 0.18,
    emissive: new THREE.Color(boxColor).multiplyScalar(0.14),
  });

  const ribbonMat = new THREE.MeshStandardMaterial({
    color: ribbonColor,
    roughness: 0.22,
    metalness: 0.86,
    emissive: new THREE.Color(ribbonColor).multiplyScalar(0.22),
  });

  // Main body + slightly overhanging lid for authentic gift silhouette
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.82, d), boxMat);
  body.position.y = h * 0.41;
  group.add(body);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(w * 1.06, h * 0.22, d * 1.06), boxMat);
  lid.position.y = h * 0.89;
  group.add(lid);

  // Crossed satin ribbons
  const ribW = Math.min(w, d) * 0.16;
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.075, h * 1.02, ribW), ribbonMat);
  r1.position.y = h * 0.51;
  group.add(r1);

  const r2 = new THREE.Mesh(new THREE.BoxGeometry(ribW, h * 1.02, d * 1.075), ribbonMat);
  r2.position.y = h * 0.51;
  group.add(r2);

  // Sculpted double-loop bow on top
  const bowGeom = new THREE.TorusGeometry(ribW * 1.05, ribW * 0.28, 10, 18);
  const bow1 = new THREE.Mesh(bowGeom, ribbonMat);
  bow1.position.set(-ribW * 0.72, h * 1.04, 0);
  bow1.rotation.set(0.35, 0.25, 0.55);
  group.add(bow1);

  const bow2 = new THREE.Mesh(bowGeom, ribbonMat);
  bow2.position.set(ribW * 0.72, h * 1.04, 0);
  bow2.rotation.set(-0.35, -0.25, -0.55);
  group.add(bow2);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(ribW * 0.42, 10, 10), ribbonMat);
  knot.position.y = h * 1.02;
  group.add(knot);

  return group;
}

function createPeaceApple(scale = 1) {
  const group = new THREE.Group();

  // Lathe profile for realistic plump apple with top/bottom dimples
  const pts = [
    new THREE.Vector2(0.0, -0.24),
    new THREE.Vector2(0.11, -0.26),
    new THREE.Vector2(0.24, -0.17),
    new THREE.Vector2(0.28, 0.02),
    new THREE.Vector2(0.25, 0.2),
    new THREE.Vector2(0.12, 0.27),
    new THREE.Vector2(0.0, 0.21),
  ];
  const appleGeom = new THREE.LatheGeometry(pts, 20);
  const appleMat = new THREE.MeshStandardMaterial({
    color: 0xd91c34,
    roughness: 0.14,
    metalness: 0.25,
    emissive: 0x450610,
    emissiveIntensity: 0.42,
  });
  const body = new THREE.Mesh(appleGeom, appleMat);
  group.add(body);

  // Curved wooden stem
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.024, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.7 })
  );
  stem.position.set(0.01, 0.26, 0);
  stem.rotation.z = -0.22;
  group.add(stem);

  // Glossy emerald leaf
  const leaf = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 10, 8),
    new THREE.MeshStandardMaterial({
      color: 0x269964,
      roughness: 0.28,
      metalness: 0.18,
      emissive: 0x0a3822,
      emissiveIntensity: 0.35,
    })
  );
  leaf.scale.set(1.35, 0.32, 0.65);
  leaf.position.set(0.09, 0.28, 0.02);
  leaf.rotation.set(0.2, 0.3, -0.35);
  group.add(leaf);

  // Delicate gold greeting ring collar
  const collar = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.01, 8, 16),
    new THREE.MeshStandardMaterial({ color: 0xf6d37c, metalness: 0.92, roughness: 0.16 })
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.22;
  group.add(collar);

  group.scale.setScalar(scale);
  return group;
}

function createChristmasStocking(scale = 1) {
  const group = new THREE.Group();

  const velvetRed = new THREE.MeshStandardMaterial({
    color: 0xc81f38,
    roughness: 0.58,
    metalness: 0.08,
    emissive: 0x3b0711,
    emissiveIntensity: 0.35,
  });
  const creamFur = new THREE.MeshStandardMaterial({
    color: 0xfbf4e6,
    roughness: 0.85,
    metalness: 0.02,
    emissive: 0x3a3228,
    emissiveIntensity: 0.22,
  });
  const goldTrim = new THREE.MeshStandardMaterial({
    color: 0xf5cf74,
    metalness: 0.88,
    roughness: 0.2,
  });

  // Leg shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.13, 0.44, 14), velvetRed);
  shaft.position.y = 0.02;
  group.add(shaft);

  // Fluffy white top cuff
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.165, 0.14, 16), creamFur);
  cuff.position.y = 0.25;
  group.add(cuff);

  // Gold ribbon ring under cuff
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.014, 8, 18), goldTrim);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.17;
  group.add(band);

  // Rounded heel
  const heel = new THREE.Mesh(new THREE.SphereGeometry(0.142, 12, 12), velvetRed);
  heel.position.set(0, -0.2, 0);
  group.add(heel);

  // Curved foot & golden toe cap
  const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.18, 8, 12), velvetRed);
  foot.rotation.z = Math.PI / 2 - 0.15;
  foot.position.set(0.13, -0.23, 0);
  group.add(foot);

  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.112, 12, 12), creamFur);
  toe.scale.set(0.85, 0.95, 0.95);
  toe.position.set(0.25, -0.25, 0);
  group.add(toe);

  // Small gold hanging loop
  const loop = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.011, 8, 14), goldTrim);
  loop.position.set(-0.12, 0.33, 0);
  group.add(loop);

  group.scale.setScalar(scale);
  return group;
}

function createCandyCane(stripeTex, scale = 1) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.34, 0),
    new THREE.Vector3(0, 0.12, 0),
    new THREE.Vector3(0.02, 0.26, 0),
    new THREE.Vector3(0.12, 0.31, 0),
    new THREE.Vector3(0.2, 0.23, 0),
    new THREE.Vector3(0.21, 0.14, 0),
  ]);
  const geom = new THREE.TubeGeometry(curve, 24, 0.042, 10, false);
  const mat = new THREE.MeshStandardMaterial({
    map: stripeTex,
    roughness: 0.25,
    metalness: 0.1,
    emissive: 0x261414,
    emissiveIntensity: 0.22,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.scale.setScalar(scale);
  return mesh;
}

function createReindeer({ champagne = false, rudolph = true } = {}) {
  const group = new THREE.Group();

  const coatMat = new THREE.MeshStandardMaterial({
    color: champagne ? 0xd9b168 : 0x9c6644,
    roughness: champagne ? 0.24 : 0.45,
    metalness: champagne ? 0.78 : 0.18,
    emissive: champagne ? 0x3b2607 : 0x221208,
    emissiveIntensity: 0.28,
  });

  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0xf7df9c,
    roughness: 0.2,
    metalness: 0.9,
    emissive: 0x543a0c,
    emissiveIntensity: 0.35,
  });

  const scarfMat = new THREE.MeshStandardMaterial({
    color: 0xc92038,
    roughness: 0.55,
    emissive: 0x3a0710,
    emissiveIntensity: 0.3,
  });

  // Torso
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.54, 10, 16), coatMat);
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.68;
  group.add(body);

  // Graceful neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.42, 12), coatMat);
  neck.position.set(0.36, 0.95, 0);
  neck.rotation.z = -0.35;
  group.add(neck);

  // Festive red collar/scarf
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.042, 10, 18), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.rotation.y = 0.3;
  collar.position.set(0.32, 0.86, 0);
  group.add(collar);

  // Head & snout
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 14), coatMat);
  head.scale.set(1.35, 0.95, 0.88);
  head.position.set(0.5, 1.15, 0);
  group.add(head);

  // Glowing Rudolph ruby nose
  const nose = new THREE.Mesh(
    new THREE.SphereGeometry(0.048, 12, 12),
    new THREE.MeshStandardMaterial({
      color: rudolph ? 0xff3b54 : 0x2b1810,
      emissive: rudolph ? 0xff2b45 : 0x000000,
      emissiveIntensity: rudolph ? 1.5 : 0,
      roughness: 0.2,
    })
  );
  nose.position.set(0.7, 1.14, 0);
  group.add(nose);

  // Ears
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 8), coatMat);
    ear.position.set(0.41, 1.25, side * 0.12);
    ear.rotation.set(side * 0.45, 0, 0.45);
    group.add(ear);

    // Sculpted branched golden antlers
    const mainAntler = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.022, 0.46, 8), antlerMat);
    mainAntler.position.set(0.42, 1.44, side * 0.1);
    mainAntler.rotation.set(side * 0.34, 0, 0.28);
    group.add(mainAntler);

    const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.015, 0.2, 6), antlerMat);
    tine1.position.set(0.46, 1.48, side * 0.16);
    tine1.rotation.set(side * 0.55, 0, -0.45);
    group.add(tine1);

    const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.014, 0.18, 6), antlerMat);
    tine2.position.set(0.38, 1.58, side * 0.19);
    tine2.rotation.set(side * 0.2, 0, -0.35);
    group.add(tine2);
  }

  // Little fluffy tail
  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), coatMat);
  tail.position.set(-0.46, 0.76, 0);
  group.add(tail);

  // 4 articulated legs for subtle galloping animation
  const legs = [];
  const legPositions = [
    [0.24, 0.36, 0.12],
    [0.24, 0.36, -0.12],
    [-0.25, 0.36, 0.12],
    [-0.25, 0.36, -0.12],
  ];
  for (const [lx, ly, lz] of legPositions) {
    const legPivot = new THREE.Group();
    legPivot.position.set(lx, ly + 0.22, lz);
    const legMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.026, 0.58, 8), coatMat);
    legMesh.position.y = -0.28;
    legPivot.add(legMesh);
    group.add(legPivot);
    legs.push(legPivot);
  }

  group.userData.legs = legs;
  return group;
}

function createSantaClaus() {
  const group = new THREE.Group();

  const redSuit = new THREE.MeshStandardMaterial({
    color: 0xd61f38,
    roughness: 0.48,
    emissive: 0x450712,
    emissiveIntensity: 0.35,
  });
  const whiteFur = new THREE.MeshStandardMaterial({
    color: 0xfff8ef,
    roughness: 0.85,
    emissive: 0x40382e,
    emissiveIntensity: 0.22,
  });
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xffd5b8,
    roughness: 0.55,
  });
  const goldBuckle = new THREE.MeshStandardMaterial({
    color: 0xffd875,
    metalness: 0.92,
    roughness: 0.15,
  });
  const beltMat = new THREE.MeshStandardMaterial({ color: 0x1a1414, roughness: 0.4 });

  // Plump coat torso
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), redSuit);
  torso.scale.set(1.0, 1.15, 0.95);
  torso.position.y = 0.32;
  group.add(torso);

  // Black belt & gold buckle
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.04, 8, 20), beltMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.26;
  group.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.09), goldBuckle);
  buckle.position.set(0.26, 0.26, 0);
  group.add(buckle);

  // White coat fur collar
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.052, 10, 18), whiteFur);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.58;
  group.add(collar);

  // Head
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 16), skinMat);
  head.position.y = 0.72;
  group.add(head);

  // Lush white beard
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.24, 14), whiteFur);
  beard.rotation.x = Math.PI;
  beard.position.set(0.08, 0.59, 0);
  group.add(beard);

  // Santa hat + fluffy trim + pom-pom
  const hatBrim = new THREE.Mesh(new THREE.TorusGeometry(0.158, 0.044, 10, 18), whiteFur);
  hatBrim.rotation.x = Math.PI / 2;
  hatBrim.position.y = 0.84;
  group.add(hatBrim);

  const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 14), redSuit);
  hatCone.position.set(-0.04, 1.01, 0);
  hatCone.rotation.z = 0.28;
  group.add(hatCone);

  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), whiteFur);
  pom.position.set(-0.14, 1.17, 0);
  group.add(pom);

  // Cheerful waving right arm
  const armPivot = new THREE.Group();
  armPivot.position.set(0.04, 0.52, 0.22);
  const arm = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 8, 10), redSuit);
  arm.position.set(0.05, 0.14, 0.04);
  arm.rotation.z = -0.35;
  armPivot.add(arm);
  const mitten = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 10), whiteFur);
  mitten.position.set(0.12, 0.3, 0.05);
  armPivot.add(mitten);
  group.add(armPivot);

  group.userData.wavingArm = armPivot;
  return group;
}

function createSantaSleighSquadron() {
  const root = new THREE.Group();

  const sleighRed = new THREE.MeshStandardMaterial({
    color: 0xb8182e,
    roughness: 0.24,
    metalness: 0.32,
    emissive: 0x3b050d,
    emissiveIntensity: 0.35,
  });
  const sleighGold = new THREE.MeshStandardMaterial({
    color: 0xfad782,
    metalness: 0.92,
    roughness: 0.16,
    emissive: 0x6b470c,
    emissiveIntensity: 0.38,
  });

  // Sleigh body
  const sleigh = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.42, 0.78), sleighRed);
  hull.position.y = 0.34;
  sleigh.add(hull);

  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.58, 0.8), sleighRed);
  backrest.position.set(-0.62, 0.62, 0);
  backrest.rotation.z = 0.22;
  sleigh.add(backrest);

  const goldRail = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.07, 0.84), sleighGold);
  goldRail.position.y = 0.56;
  sleigh.add(goldRail);

  // Curved golden runners
  for (const side of [-1, 1]) {
    const runnerCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.85, 0.04, side * 0.42),
      new THREE.Vector3(0.0, 0.02, side * 0.42),
      new THREE.Vector3(0.75, 0.08, side * 0.42),
      new THREE.Vector3(1.02, 0.32, side * 0.42),
    ]);
    const runner = new THREE.Mesh(new THREE.TubeGeometry(runnerCurve, 18, 0.036, 8, false), sleighGold);
    sleigh.add(runner);
  }

  // Santa Claus seated in sleigh
  const santa = createSantaClaus();
  santa.position.set(0.08, 0.34, 0);
  sleigh.add(santa);

  // Gift sack + mini gifts behind Santa
  const gift1 = createGiftBox([0.32, 0.32, 0.32], 0x1e845c, 0xfad782);
  gift1.position.set(-0.36, 0.52, 0.15);
  gift1.rotation.y = 0.4;
  sleigh.add(gift1);

  const gift2 = createGiftBox([0.28, 0.26, 0.28], 0x2663a8, 0xffd778);
  gift2.position.set(-0.32, 0.52, -0.18);
  gift2.rotation.y = -0.35;
  sleigh.add(gift2);

  root.add(sleigh);

  // Twin luminous golden Reindeer pulling the sleigh!
  const deer1 = createReindeer({ champagne: true, rudolph: true });
  deer1.scale.setScalar(0.82);
  deer1.position.set(2.05, -0.04, 0.34);
  root.add(deer1);

  const deer2 = createReindeer({ champagne: true, rudolph: false });
  deer2.scale.setScalar(0.82);
  deer2.position.set(2.05, -0.04, -0.34);
  root.add(deer2);

  // Glowing golden reins connecting sleigh to reindeer
  for (const side of [-1, 1]) {
    const reinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.55, 0.62, side * 0.22),
      new THREE.Vector3(1.25, 0.48, side * 0.28),
      new THREE.Vector3(2.15, 0.72, side * 0.34),
    ]);
    const rein = new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 12, 0.015, 6, false), sleighGold);
    root.add(rein);
  }

  // Warm lantern point light carried by Santa's sleigh
  const sleighLight = new THREE.PointLight(0xffd785, 2.6, 12, 1.5);
  sleighLight.position.set(1.2, 0.9, 0);
  root.add(sleighLight);

  root.userData.santa = santa;
  root.userData.reindeers = [deer1, deer2];
  return root;
}

export class ChristmasPropsSystem {
  constructor(worldPivot, scene) {
    this.worldPivot = worldPivot;
    this.scene = scene;
    this.props = []; // morphable props attached to worldPivot
    this.blessingPulse = 0;

    this.stripeTex = createCandyStripeTexture();

    this._buildGiftBoxes();
    this._buildPeaceApples();
    this._buildStockings();
    this._buildCandyCanes();
    this._buildCompanionReindeer();
    this._buildFlyingSantaSleigh();
    this._buildSleighTrail();
  }

  _registerProp(mesh, treePos, galaxyPos, baseRotY = 0, baseScale = 1, kind = 'prop') {
    mesh.position.copy(treePos);
    mesh.rotation.y = baseRotY;
    this.worldPivot.add(mesh);
    this.props.push({
      mesh,
      treePos,
      galaxyPos,
      baseRotY,
      baseScale,
      kind,
      phase: Math.random() * Math.PI * 2,
      currentPos: treePos.clone(),
    });
  }

  _buildGiftBoxes() {
    const configs = [
      { size: [0.95, 0.85, 0.95], col: 0xb91d32, rib: 0xfad782, r: 3.7, a: 0.25 },
      { size: [0.8, 1.05, 0.8], col: 0x166b4c, rib: 0xffe092, r: 4.15, a: 0.95 },
      { size: [1.1, 0.72, 0.88], col: 0xd9a441, rib: 0xb91d32, r: 3.55, a: 1.72 },
      { size: [0.76, 0.76, 0.76], col: 0x1b4578, rib: 0xfbe2a2, r: 4.35, a: 2.38 },
      { size: [0.98, 0.92, 0.92], col: 0xc92a42, rib: 0xfff0c8, r: 3.85, a: 3.15 },
      { size: [0.82, 0.68, 0.96], col: 0x1f7a56, rib: 0xf6cf74, r: 4.2, a: 3.92 },
      { size: [0.74, 0.96, 0.74], col: 0x8f2447, rib: 0xffdf8c, r: 3.65, a: 4.68 },
      { size: [1.05, 0.78, 0.84], col: 0xc81f38, rib: 0xfad782, r: 4.25, a: 5.42 },
      { size: [0.68, 0.68, 0.68], col: 0x20685a, rib: 0xffe49c, r: 2.85, a: 0.62 },
      { size: [0.72, 0.64, 0.72], col: 0xd49b3b, rib: 0x9e1b2f, r: 2.95, a: 2.75 },
      { size: [0.66, 0.78, 0.66], col: 0xb8223a, rib: 0xffe8b0, r: 3.05, a: 4.32 },
      { size: [0.88, 0.62, 0.88], col: 0x26547c, rib: 0xf7d788, r: 4.5, a: 5.95 },
    ];

    configs.forEach((cfg, i) => {
      const box = createGiftBox(cfg.size, cfg.col, cfg.rib);
      const treePos = new THREE.Vector3(
        Math.cos(cfg.a) * cfg.r,
        -5.82,
        Math.sin(cfg.a) * cfg.r
      );
      const gR = 11.4 + (i % 3) * 1.8;
      const gA = (i / configs.length) * Math.PI * 2;
      const galaxyPos = new THREE.Vector3(
        Math.cos(gA) * gR,
        -4.4 + (i % 2) * 1.4,
        Math.sin(gA) * gR
      );
      this._registerProp(box, treePos, galaxyPos, cfg.a + 0.5, 1.0, 'gift');
    });
  }

  _buildPeaceApples() {
    // 9 glossy ruby Peace Apples (平安果) on boughs & beside gift boxes
    for (let i = 0; i < 9; i++) {
      const onBase = i < 3;
      const apple = createPeaceApple(onBase ? 1.18 : 0.88);
      let treePos;
      if (onBase) {
        const a = i * 2.1 + 0.55;
        treePos = new THREE.Vector3(Math.cos(a) * 3.3, -5.52, Math.sin(a) * 3.3);
      } else {
        const hNorm = 0.16 + ((i - 3) / 6) * 0.66;
        const a = i * 1.85 + 0.4;
        const r = (1 - hNorm) * 4.35 + 0.34;
        treePos = new THREE.Vector3(Math.cos(a) * r, -5.2 + hNorm * 10.2, Math.sin(a) * r);
      }
      const gA = (i / 9) * Math.PI * 2 + 0.35;
      const galaxyPos = new THREE.Vector3(
        Math.cos(gA) * 12.2,
        (i % 2 === 0 ? 3.2 : -3.2) + Math.sin(i) * 0.8,
        Math.sin(gA) * 12.2
      );
      this._registerProp(apple, treePos, galaxyPos, i * 0.7, 1.0, 'apple');
    }
  }

  _buildStockings() {
    // 7 velvet Christmas stockings gently hanging from tree boughs
    for (let i = 0; i < 7; i++) {
      const stocking = createChristmasStocking(0.95);
      const hNorm = 0.18 + (i / 7) * 0.56;
      const a = i * 1.72 + 1.1;
      const r = (1 - hNorm) * 4.42 + 0.32;
      const treePos = new THREE.Vector3(Math.cos(a) * r, -5.1 + hNorm * 10.1, Math.sin(a) * r);

      const gA = (i / 7) * Math.PI * 2 + 0.8;
      const galaxyPos = new THREE.Vector3(
        Math.cos(gA) * 13.0,
        2.4 - (i % 2) * 4.6,
        Math.sin(gA) * 13.0
      );
      this._registerProp(stocking, treePos, galaxyPos, -a + Math.PI / 2, 1.0, 'stocking');
    }
  }

  _buildCandyCanes() {
    // 8 festive candy canes tucked among pine boughs
    for (let i = 0; i < 8; i++) {
      const cane = createCandyCane(this.stripeTex, 1.02);
      const hNorm = 0.22 + (i / 8) * 0.6;
      const a = i * 2.15 + 0.2;
      const r = (1 - hNorm) * 4.35 + 0.26;
      const treePos = new THREE.Vector3(Math.cos(a) * r, -5.0 + hNorm * 10.0, Math.sin(a) * r);

      const gA = (i / 8) * Math.PI * 2 + 0.15;
      const galaxyPos = new THREE.Vector3(
        Math.cos(gA) * 11.8,
        (i % 2 === 0 ? 3.8 : -2.2),
        Math.sin(gA) * 11.8
      );
      this._registerProp(cane, treePos, galaxyPos, -a, 1.0, 'cane');
    }
  }

  _buildCompanionReindeer() {
    // Two luxury champagne-gold sculptural reindeer standing gracefully beside the tree base
    const deerLeft = createReindeer({ champagne: true, rudolph: true });
    deerLeft.scale.setScalar(1.32);
    this._registerProp(
      deerLeft,
      new THREE.Vector3(-4.05, -5.82, 2.15),
      new THREE.Vector3(-12.5, -3.5, 4.5),
      0.58,
      1.32,
      'reindeer'
    );

    const deerRight = createReindeer({ champagne: false, rudolph: false });
    deerRight.scale.setScalar(1.14);
    this._registerProp(
      deerRight,
      new THREE.Vector3(4.1, -5.82, 1.85),
      new THREE.Vector3(12.5, -3.2, 4.2),
      Math.PI - 0.65,
      1.14,
      'reindeer'
    );
  }

  _buildFlyingSantaSleigh() {
    this.sleigh = createSantaSleighSquadron();
    this.sleigh.scale.setScalar(1.08);
    this.scene.add(this.sleigh);

    // High gentle orbit normally; swoops dramatically across foreground when Peace (✌️) is triggered!
    this.sleighAngle = 0.4;
    this.swoopTimer = 0; // > 0 means active dramatic Santa flyby!
    this.swoopDuration = 5.6;
  }

  _buildSleighTrail() {
    this.trailCount = 120;
    const positions = new Float32Array(this.trailCount * 3);
    const colors = new Float32Array(this.trailCount * 3);
    const gold = new THREE.Color('#ffe299');
    const warmWhite = new THREE.Color('#fff9e8');

    for (let i = 0; i < this.trailCount; i++) {
      positions[i * 3 + 1] = -999; // hidden until sleigh moves
      const fade = 1 - i / this.trailCount;
      const c = gold.clone().lerp(warmWhite, fade * 0.5);
      colors[i * 3] = c.r * fade;
      colors[i * 3 + 1] = c.g * fade;
      colors[i * 3 + 2] = c.b * fade;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.32,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.sleighTrail = new THREE.Points(geom, mat);
    this.sleighTrail.frustumCulled = false;
    this.scene.add(this.sleighTrail);
    this.trailHistory = Array.from({ length: this.trailCount }, () => new THREE.Vector3(0, -999, 0));
  }

  triggerSantaFlyby() {
    this.swoopTimer = this.swoopDuration;
  }

  triggerBlessingBurst() {
    this.blessingPulse = 1.0;
  }

  update(dt, elapsed, morph, isFocused) {
    this.blessingPulse = Math.max(0, this.blessingPulse - dt * 0.42);
    const focusShrink = isFocused ? 0.58 : 1.0;

    // 1. Update morphable Christmas props (gifts, apples, stockings, candy canes, standing reindeer)
    const temp = new THREE.Vector3();
    for (const p of this.props) {
      temp.lerpVectors(p.treePos, p.galaxyPos, morph);

      // Playful floating & joyful bounce on Love/Blessing gesture (🤟)
      const floatAmp = p.kind === 'gift' || p.kind === 'reindeer' ? morph * 0.35 : 0.06 + morph * 0.28;
      temp.y += Math.sin(elapsed * 1.45 + p.phase) * floatAmp;

      if (this.blessingPulse > 0.01 && (p.kind === 'gift' || p.kind === 'apple')) {
        const jump = Math.abs(Math.sin(elapsed * 7.5 + p.phase)) * this.blessingPulse * 1.15;
        temp.y += jump;
      }

      p.currentPos.lerp(temp, 1 - Math.exp(-dt * 4.0));
      p.mesh.position.copy(p.currentPos);

      const scaleFactor =
        p.baseScale *
        (p.kind === 'gift' || p.kind === 'reindeer' ? 1 - morph * 0.18 : 1 - morph * 0.1) *
        focusShrink *
        (1 + this.blessingPulse * (p.kind === 'gift' || p.kind === 'apple' ? 0.16 : 0.04));
      p.mesh.scale.setScalar(scaleFactor);

      if (p.kind === 'stocking' || p.kind === 'cane') {
        p.mesh.rotation.z = Math.sin(elapsed * 1.8 + p.phase) * 0.14;
        p.mesh.rotation.y = p.baseRotY + morph * elapsed * 0.3;
      } else if (p.kind === 'apple') {
        p.mesh.rotation.y = p.baseRotY + elapsed * (0.4 + this.blessingPulse * 2.5);
      } else if (p.kind === 'gift') {
        p.mesh.rotation.y = p.baseRotY + morph * Math.sin(elapsed * 0.6 + p.phase) * 0.4 + this.blessingPulse * 0.6;
      }
    }

    // 2. Update Flying Santa & Reindeer Sleigh
    let targetPos;
    let lookAhead;

    if (this.swoopTimer > 0) {
      // Dramatic foreground flyby sweeping left-to-right in a lush golden arc!
      this.swoopTimer = Math.max(0, this.swoopTimer - dt);
      const u = 1 - this.swoopTimer / this.swoopDuration; // 0 -> 1
      const nextU = Math.min(1, u + 0.02);

      const evalArc = (t) =>
        new THREE.Vector3(
          THREE.MathUtils.lerp(-14.5, 14.5, t),
          3.4 + Math.sin(t * Math.PI) * 3.0 + Math.sin(t * Math.PI * 3) * 0.35,
          6.2 - Math.sin(t * Math.PI) * 3.8
        );

      targetPos = evalArc(u);
      lookAhead = evalArc(nextU);
      this.sleigh.scale.setScalar(1.22);
    } else {
      // Serene high-sky circular sleigh patrol above the Christmas tree
      this.sleighAngle += dt * 0.28;
      const r = 9.8 + morph * 2.8;
      const evalOrbit = (ang) =>
        new THREE.Vector3(
          Math.cos(ang) * r,
          5.6 + Math.sin(ang * 2) * 0.65,
          Math.sin(ang) * r
        );
      targetPos = evalOrbit(this.sleighAngle);
      lookAhead = evalOrbit(this.sleighAngle + 0.06);
      this.sleigh.scale.setScalar(0.92 * focusShrink);
    }

    this.sleigh.position.lerp(targetPos, 1 - Math.exp(-dt * 5.0));

    // Align sleigh +X forward vector cleanly along flight tangent
    const dir = lookAhead.clone().sub(targetPos).normalize();
    const yaw = Math.atan2(-dir.z, dir.x);
    const pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.6, 0.6));
    this.sleigh.rotation.set(0, yaw, pitch * 0.65);

    // Animate reindeer galloping legs + Santa waving cheerily!
    const gallopSpeed = this.swoopTimer > 0 ? 11.5 : 6.2;
    for (const deer of this.sleigh.userData.reindeers) {
      const legs = deer.userData.legs;
      if (legs && legs.length === 4) {
        const swing = Math.sin(elapsed * gallopSpeed) * 0.58;
        legs[0].rotation.z = swing;
        legs[1].rotation.z = -swing * 0.85;
        legs[2].rotation.z = -swing;
        legs[3].rotation.z = swing * 0.85;
      }
    }
    const wavingArm = this.sleigh.userData.santa?.userData?.wavingArm;
    if (wavingArm) {
      wavingArm.rotation.z = Math.sin(elapsed * (this.swoopTimer > 0 ? 9.5 : 4.2)) * 0.42;
    }

    // Update sparkling golden stardust trail behind sleigh
    const tailPos = new THREE.Vector3(-0.85, 0.15, 0).applyMatrix4(this.sleigh.matrixWorld);
    tailPos.x += (Math.random() - 0.5) * 0.22;
    tailPos.y += (Math.random() - 0.5) * 0.22;
    tailPos.z += (Math.random() - 0.5) * 0.22;

    this.trailHistory.pop();
    this.trailHistory.unshift(tailPos);

    const posAttr = this.sleighTrail.geometry.attributes.position;
    for (let i = 0; i < this.trailCount; i++) {
      const p = this.trailHistory[i];
      posAttr.setXYZ(i, p.x, p.y - i * 0.004, p.z);
    }
    posAttr.needsUpdate = true;
    this.sleighTrail.material.size = this.swoopTimer > 0 ? 0.46 : 0.26;
  }
}
