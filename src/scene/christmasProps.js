import * as THREE from 'three';

let _dotTex = null;
export function createDotTexture() {
  if (_dotTex) return _dotTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,0.75)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  _dotTex = new THREE.CanvasTexture(c);
  return _dotTex;
}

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

function createHeartGeometry(scale = 0.24) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.25);
  shape.bezierCurveTo(0, 0.55, -0.5, 0.55, -0.5, 0.15);
  shape.bezierCurveTo(-0.5, -0.25, 0, -0.45, 0, -0.68);
  shape.bezierCurveTo(0, -0.45, 0.5, -0.25, 0.5, 0.15);
  shape.bezierCurveTo(0.5, 0.55, 0, 0.55, 0, 0.25);

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: 0.18,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  geom.center();
  geom.scale(scale, scale, scale);
  return geom;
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

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.82, d), boxMat);
  body.position.y = h * 0.41;
  group.add(body);

  const lid = new THREE.Mesh(new THREE.BoxGeometry(w * 1.06, h * 0.22, d * 1.06), boxMat);
  lid.position.y = h * 0.89;
  group.add(lid);

  const ribW = Math.min(w, d) * 0.16;
  const r1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.075, h * 1.02, ribW), ribbonMat);
  r1.position.y = h * 0.51;
  group.add(r1);

  const r2 = new THREE.Mesh(new THREE.BoxGeometry(ribW, h * 1.02, d * 1.075), ribbonMat);
  r2.position.y = h * 0.51;
  group.add(r2);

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

function createHeroOpeningGiftBox() {
  // Dramatic luxury velvet-and-gold hero gift box with hinged opening lid & inner golden light beam!
  const root = new THREE.Group();
  const w = 1.95;
  const h = 1.55;
  const d = 1.95;

  const velvetMat = new THREE.MeshStandardMaterial({
    color: 0xc21833,
    roughness: 0.28,
    metalness: 0.22,
    emissive: 0x4a0612,
    emissiveIntensity: 0.45,
  });

  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xffdf85,
    roughness: 0.16,
    metalness: 0.92,
    emissive: 0x7a500d,
    emissiveIntensity: 0.48,
  });

  // Hollow-looking base box + glowing golden interior core
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h * 0.82, d), velvetMat);
  body.position.y = h * 0.41;
  root.add(body);

  const ribW = 0.28;
  const bodyRib1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.015, h * 0.83, ribW), goldMat);
  bodyRib1.position.y = h * 0.41;
  root.add(bodyRib1);

  const bodyRib2 = new THREE.Mesh(new THREE.BoxGeometry(ribW, h * 0.83, d * 1.015), goldMat);
  bodyRib2.position.y = h * 0.41;
  root.add(bodyRib2);

  // Subtle dark velvet recessed top interior (no harsh white glare!)
  const interior = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.9, d * 0.9),
    new THREE.MeshStandardMaterial({
      color: 0x3b0812,
      emissive: 0x6b3a08,
      emissiveIntensity: 0.35,
      roughness: 0.7,
    })
  );
  interior.rotation.x = -Math.PI / 2;
  interior.position.y = h * 0.825;
  root.add(interior);

  // Hinged lid pivot at the back edge (-d/2) so it flips open toward the back!
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, h * 0.84, -d * 0.52);

  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(w * 1.08, h * 0.24, d * 1.08), velvetMat);
  lidMesh.position.set(0, h * 0.12, d * 0.52);
  lidPivot.add(lidMesh);

  const lidRib1 = new THREE.Mesh(new THREE.BoxGeometry(w * 1.095, h * 0.255, ribW), goldMat);
  lidRib1.position.set(0, h * 0.12, d * 0.52);
  lidPivot.add(lidRib1);

  const lidRib2 = new THREE.Mesh(new THREE.BoxGeometry(ribW, h * 0.255, d * 1.095), goldMat);
  lidRib2.position.set(0, h * 0.12, d * 0.52);
  lidPivot.add(lidRib2);

  // Lush 4-loop ribbon bow mounted on lid
  const bowGeom = new THREE.TorusGeometry(0.32, 0.085, 12, 22);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const loop = new THREE.Mesh(bowGeom, goldMat);
    loop.position.set(Math.cos(a) * 0.22, h * 0.32, d * 0.52 + Math.sin(a) * 0.22);
    loop.rotation.set(0.45, -a, 0.55);
    lidPivot.add(loop);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), goldMat);
  knot.position.set(0, h * 0.28, d * 0.52);
  lidPivot.add(knot);

  root.add(lidPivot);

  const boxLight = new THREE.PointLight(0xffd780, 0, 10, 1.8);
  boxLight.position.set(0, h * 1.05, 0);
  root.add(boxLight);

  root.userData = { lidPivot, boxLight };
  root.visible = false;
  return root;
}

function createPeaceApple(scale = 1) {
  const group = new THREE.Group();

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
  group.add(new THREE.Mesh(appleGeom, appleMat));

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.024, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.7 })
  );
  stem.position.set(0.01, 0.26, 0);
  stem.rotation.z = -0.22;
  group.add(stem);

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

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.13, 0.44, 14), velvetRed);
  shaft.position.y = 0.02;
  group.add(shaft);

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.165, 0.14, 16), creamFur);
  cuff.position.y = 0.25;
  group.add(cuff);

  const band = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.014, 8, 18), goldTrim);
  band.rotation.x = Math.PI / 2;
  band.position.y = 0.17;
  group.add(band);

  const heel = new THREE.Mesh(new THREE.SphereGeometry(0.142, 12, 12), velvetRed);
  heel.position.set(0, -0.2, 0);
  group.add(heel);

  const foot = new THREE.Mesh(new THREE.CapsuleGeometry(0.118, 0.18, 8, 12), velvetRed);
  foot.rotation.z = Math.PI / 2 - 0.15;
  foot.position.set(0.13, -0.23, 0);
  group.add(foot);

  const toe = new THREE.Mesh(new THREE.SphereGeometry(0.112, 12, 12), creamFur);
  toe.scale.set(0.85, 0.95, 0.95);
  toe.position.set(0.25, -0.25, 0);
  group.add(toe);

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

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.54, 10, 16), coatMat);
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.68;
  group.add(body);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.42, 12), coatMat);
  neck.position.set(0.36, 0.95, 0);
  neck.rotation.z = -0.35;
  group.add(neck);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.042, 10, 18), scarfMat);
  collar.rotation.x = Math.PI / 2;
  collar.rotation.y = 0.3;
  collar.position.set(0.32, 0.86, 0);
  group.add(collar);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.155, 14, 14), coatMat);
  head.scale.set(1.35, 0.95, 0.88);
  head.position.set(0.5, 1.15, 0);
  group.add(head);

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

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 8), coatMat);
    ear.position.set(0.41, 1.25, side * 0.12);
    ear.rotation.set(side * 0.45, 0, 0.45);
    group.add(ear);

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

  const tail = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), coatMat);
  tail.position.set(-0.46, 0.76, 0);
  group.add(tail);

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

  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 16), redSuit);
  torso.scale.set(1.0, 1.15, 0.95);
  torso.position.y = 0.32;
  group.add(torso);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.04, 8, 20), beltMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.26;
  group.add(belt);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.09), goldBuckle);
  buckle.position.set(0.26, 0.26, 0);
  group.add(buckle);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.052, 10, 18), whiteFur);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.58;
  group.add(collar);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 16), skinMat);
  head.position.y = 0.72;
  group.add(head);

  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.155, 0.24, 14), whiteFur);
  beard.rotation.x = Math.PI;
  beard.position.set(0.08, 0.59, 0);
  group.add(beard);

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
    emissiveIntensity: 0.42,
  });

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

  const santa = createSantaClaus();
  santa.position.set(0.08, 0.34, 0);
  sleigh.add(santa);

  const gift1 = createGiftBox([0.32, 0.32, 0.32], 0x1e845c, 0xfad782);
  gift1.position.set(-0.36, 0.52, 0.15);
  gift1.rotation.y = 0.4;
  sleigh.add(gift1);

  const gift2 = createGiftBox([0.28, 0.26, 0.28], 0x2663a8, 0xffd778);
  gift2.position.set(-0.32, 0.52, -0.18);
  gift2.rotation.y = -0.35;
  sleigh.add(gift2);

  root.add(sleigh);

  const deer1 = createReindeer({ champagne: true, rudolph: true });
  deer1.scale.setScalar(0.84);
  deer1.position.set(2.05, -0.04, 0.34);
  root.add(deer1);

  const deer2 = createReindeer({ champagne: true, rudolph: false });
  deer2.scale.setScalar(0.84);
  deer2.position.set(2.05, -0.04, -0.34);
  root.add(deer2);

  for (const side of [-1, 1]) {
    const reinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.55, 0.62, side * 0.22),
      new THREE.Vector3(1.25, 0.48, side * 0.28),
      new THREE.Vector3(2.15, 0.72, side * 0.34),
    ]);
    const rein = new THREE.Mesh(new THREE.TubeGeometry(reinCurve, 12, 0.015, 6, false), sleighGold);
    root.add(rein);
  }

  const sleighLight = new THREE.PointLight(0xffd785, 3.2, 14, 1.5);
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
    this.props = [];
    this.blessingPulse = 0;
    // Fixed flanking group: follows tree height but not its rotation (window-display statues)
    this.flankGroup = new THREE.Group();
    this.scene.add(this.flankGroup);

    this.stripeTex = createCandyStripeTexture();
    this.heartGeom = createHeartGeometry(0.42);
    this.eruptionItems = []; // live 3D hearts, mini gifts, peace apples & stars erupting from Hero Gift Box or dropped by Santa!

    this._buildGiftBoxes();
    this._buildPeaceApples();
    this._buildStockings();
    this._buildCandyCanes();
    this._buildCompanionReindeer();
    this._buildFlyingSantaSleigh();
    this._buildSleighTrail();
    this._buildHeroGiftSpectacle();
  }

  _registerProp(mesh, treePos, galaxyPos, baseRotY = 0, baseScale = 1, kind = 'prop', parent = null) {
    mesh.position.copy(treePos);
    mesh.rotation.y = baseRotY;
    (parent || this.worldPivot).add(mesh);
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
      const box = createGiftBox(cfg.size.map((v) => v * 0.86), cfg.col, cfg.rib);
      const r = 2.5 + (cfg.r - 2.85) * 0.7; // tighter cluster hugging the tree base
      const treePos = new THREE.Vector3(Math.cos(cfg.a) * r, -5.82, Math.sin(cfg.a) * r);
      const gR = 11.4 + (i % 3) * 1.8;
      const gA = (i / configs.length) * Math.PI * 2;
      const galaxyPos = new THREE.Vector3(Math.cos(gA) * gR, -4.4 + (i % 2) * 1.4, Math.sin(gA) * gR);
      this._registerProp(box, treePos, galaxyPos, cfg.a + 0.5, 1.0, 'gift');
    });
  }

  _buildPeaceApples() {
    for (let i = 0; i < 6; i++) {
      const onBase = i < 3;
      const apple = createPeaceApple(onBase ? 1.18 : 0.88);
      let treePos;
      if (onBase) {
        const a = i * 2.1 + 0.55;
        treePos = new THREE.Vector3(Math.cos(a) * 3.3, -5.52, Math.sin(a) * 3.3);
      } else {
        const hNorm = 0.2 + ((i - 3) / 3) * 0.5;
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
    for (let i = 0; i < 4; i++) {
      const stocking = createChristmasStocking(0.9);
      const hNorm = 0.14 + (i / 4) * 0.5;
      const a = i * 1.72 + 1.1;
      const r = (1 - hNorm) * 4.42 + 0.32;
      const treePos = new THREE.Vector3(Math.cos(a) * r, -5.1 + hNorm * 10.1, Math.sin(a) * r);

      const gA = (i / 7) * Math.PI * 2 + 0.8;
      const galaxyPos = new THREE.Vector3(Math.cos(gA) * 13.0, 2.4 - (i % 2) * 4.6, Math.sin(gA) * 13.0);
      this._registerProp(stocking, treePos, galaxyPos, -a + Math.PI / 2, 1.0, 'stocking');
    }
  }

  _buildCandyCanes() {
    for (let i = 0; i < 4; i++) {
      const cane = createCandyCane(this.stripeTex, 0.95);
      const hNorm = 0.24 + (i / 4) * 0.5;
      const a = i * 2.15 + 0.2;
      const r = (1 - hNorm) * 4.35 + 0.26;
      const treePos = new THREE.Vector3(Math.cos(a) * r, -5.0 + hNorm * 10.0, Math.sin(a) * r);

      const gA = (i / 8) * Math.PI * 2 + 0.15;
      const galaxyPos = new THREE.Vector3(Math.cos(gA) * 11.8, i % 2 === 0 ? 3.8 : -2.2, Math.sin(gA) * 11.8);
      this._registerProp(cane, treePos, galaxyPos, -a, 1.0, 'cane');
    }
  }

  _buildCompanionReindeer() {
    // Symmetric flanking statues in front of the gift ring — never clip gifts or the viewport
    const deerLeft = createReindeer({ champagne: true, rudolph: true });
    const lp = new THREE.Vector3(-3.55, -5.82, 3.45);
    this._registerProp(deerLeft, lp, lp.clone(), -0.45, 1.05, 'reindeer', this.flankGroup);

    const deerRight = createReindeer({ champagne: true, rudolph: false });
    const rp = new THREE.Vector3(3.55, -5.82, 3.45);
    this._registerProp(deerRight, rp, rp.clone(), Math.PI + 0.45, 1.05, 'reindeer', this.flankGroup);
  }

  _buildFlyingSantaSleigh() {
    this.sleigh = createSantaSleighSquadron();
    this.sleigh.scale.setScalar(1.0);
    this.scene.add(this.sleigh);

    this.sleighAngle = 0.5;
    this.spiralTimer = 0; // > 0 means active top-to-bottom spiral around the Christmas tree!
    this.spiralDuration = 7.2;
    this.spiralDropAccumulator = 0;
  }

  _buildSleighTrail() {
    // Extra-long golden stardust ribbon (220 particles) to clearly draw Santa's top-to-bottom spiral!
    this.trailCount = 220;
    const positions = new Float32Array(this.trailCount * 3);
    const colors = new Float32Array(this.trailCount * 3);
    const gold = new THREE.Color('#ffda75');
    const warmWhite = new THREE.Color('#fff9e8');

    for (let i = 0; i < this.trailCount; i++) {
      positions[i * 3 + 1] = -999;
      const fade = Math.pow(1 - i / this.trailCount, 1.15);
      const c = gold.clone().lerp(warmWhite, fade * 0.55);
      colors[i * 3] = c.r * fade;
      colors[i * 3 + 1] = c.g * fade;
      colors[i * 3 + 2] = c.b * fade;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.36,
      map: createDotTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.sleighTrail = new THREE.Points(geom, mat);
    this.sleighTrail.frustumCulled = false;
    this.scene.add(this.sleighTrail);
    this.trailHistory = Array.from({ length: this.trailCount }, () => new THREE.Vector3(0, -999, 0));
  }

  _buildHeroGiftSpectacle() {
    this.heroGift = createHeroOpeningGiftBox();
    this.scene.add(this.heroGift);
    this.heroGiftTimer = 0;
    this.heroGiftDuration = 5.4;
    this.heroGiftErupted = false;

    this.eruptionGroup = new THREE.Group();
    this.scene.add(this.eruptionGroup);

    // 1,800-particle luxury swirling starlight magic fountain emerging from the open gift box!
    const pCount = 1800;
    const positions = new Float32Array(pCount * 3);
    const colors = new Float32Array(pCount * 3);
    const velocities = new Float32Array(pCount * 3);
    const seeds = new Float32Array(pCount);
    const sizes = new Float32Array(pCount);
    const ages = new Float32Array(pCount);
    const lives = new Float32Array(pCount);

    const palette = [
      new THREE.Color('#ffe499'), // champagne gold
      new THREE.Color('#fff5d6'), // luminous ivory
      new THREE.Color('#ff7fa8'), // rose blush
      new THREE.Color('#ff4d73'), // ruby sparkle
      new THREE.Color('#f7c35c'), // warm amber gold
    ];

    for (let i = 0; i < pCount; i++) {
      positions[i * 3 + 1] = -999;
      ages[i] = 999; // inactive initially
      lives[i] = 1.6 + Math.random() * 2.2;
      seeds[i] = Math.random();
      sizes[i] = 0.65 + Math.random() * 1.65;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    pGeom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    pGeom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));
    pGeom.setAttribute('aAlpha', new THREE.BufferAttribute(new Float32Array(pCount), 1));

    this.giftFountainUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    };

    const pMat = new THREE.ShaderMaterial({
      uniforms: this.giftFountainUniforms,
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute float aSeed;
        attribute float aAlpha;

        uniform float uTime;
        uniform float uPixelRatio;

        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          vColor = color;
          float twinkle = 0.58 + 0.42 * sin(uTime * (4.5 + aSeed * 5.0) + aSeed * 31.4);
          vAlpha = aAlpha * twinkle;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPos;
          gl_PointSize = aSize * 38.0 * uPixelRatio * (1.0 / max(-mvPos.z, 1.0));
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vAlpha;

        void main() {
          if (vAlpha <= 0.01) discard;
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;

          // Delicate crisp starlight core + subtle 4-point sparkle cross
          float core = exp(-d * d * 32.0);
          float crossGlow = exp(-abs(uv.x) * 20.0) * exp(-abs(uv.y) * 5.0) * 0.35
                          + exp(-abs(uv.y) * 20.0) * exp(-abs(uv.x) * 5.0) * 0.35;
          float alpha = clamp(core + crossGlow, 0.0, 1.0) * vAlpha;
          vec3 col = mix(vColor, vec3(1.0, 0.98, 0.9), core * 0.45);
          gl_FragColor = vec4(col * 1.12, alpha);
        }
      `,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.giftFountainPoints = new THREE.Points(pGeom, pMat);
    this.giftFountainPoints.frustumCulled = false;
    this.scene.add(this.giftFountainPoints);

    this.giftFountain = {
      count: pCount,
      geom: pGeom,
      velocities,
      ages,
      lives,
      seeds,
      cursor: 0,
    };
  }

  _emitGiftParticles(origin, emitCount, burstMode = false) {
    const gf = this.giftFountain;
    const posArr = gf.geom.attributes.position.array;
    const alphaArr = gf.geom.attributes.aAlpha.array;

    for (let k = 0; k < emitCount; k++) {
      const i = gf.cursor;
      gf.cursor = (gf.cursor + 1) % gf.count;

      const angle = Math.random() * Math.PI * 2;
      const spreadR = Math.random() * 0.65;
      posArr[i * 3] = origin.x + Math.cos(angle) * spreadR;
      posArr[i * 3 + 1] = origin.y + Math.random() * 0.18;
      posArr[i * 3 + 2] = origin.z + Math.sin(angle) * spreadR;

      const outSpeed = burstMode ? 1.4 + Math.random() * 4.8 : 0.7 + Math.random() * 2.5;
      const upSpeed = burstMode ? 4.2 + Math.random() * 6.8 : 2.8 + Math.random() * 4.8;
      gf.velocities[i * 3] = Math.cos(angle) * outSpeed;
      gf.velocities[i * 3 + 1] = upSpeed;
      gf.velocities[i * 3 + 2] = Math.sin(angle) * outSpeed;

      gf.ages[i] = 0;
      gf.lives[i] = burstMode ? 1.9 + Math.random() * 1.9 : 1.5 + Math.random() * 1.6;
      alphaArr[i] = 1.0;
    }
  }

  _spawnEruptionFountain(origin, count = 34, fromSanta = false) {
    const heartMatRuby = new THREE.MeshStandardMaterial({
      color: 0xff2e58,
      emissive: 0xc21038,
      emissiveIntensity: 0.9,
      roughness: 0.18,
      metalness: 0.35,
    });
    const heartMatRose = new THREE.MeshStandardMaterial({
      color: 0xff85a8,
      emissive: 0xb8325a,
      emissiveIntensity: 0.72,
      roughness: 0.2,
      metalness: 0.45,
    });
    const starMatGold = new THREE.MeshStandardMaterial({
      color: 0xffe28a,
      emissive: 0xd99b26,
      emissiveIntensity: 0.95,
      metalness: 0.9,
      roughness: 0.15,
    });
    const giftColors = [
      [0xd61f38, 0xffe08a],
      [0x1d8a5e, 0xffdf88],
      [0xf0b443, 0xc21833],
      [0x2a66a8, 0xfff0c4],
    ];

    for (let i = 0; i < count; i++) {
      let mesh;
      const roll = Math.random();

      if (fromSanta) {
        // Mini gifts & golden stars gently dropped by Santa as he spirals down the tree!
        if (roll < 0.55) {
          const [bc, rc] = giftColors[i % giftColors.length];
          mesh = createGiftBox([0.38, 0.36, 0.38], bc, rc);
        } else if (roll < 0.8) {
          mesh = createPeaceApple(0.75);
        } else {
          mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), starMatGold);
        }
      } else {
        // Dramatic Love 🤟 eruption: glowing 3D hearts + mini gift boxes + glossy peace apples + golden gems!
        if (roll < 0.46) {
          mesh = new THREE.Mesh(this.heartGeom, i % 2 === 0 ? heartMatRuby : heartMatRose);
          mesh.scale.setScalar(0.85 + Math.random() * 0.75);
        } else if (roll < 0.72) {
          const [bc, rc] = giftColors[i % giftColors.length];
          mesh = createGiftBox([0.46, 0.44, 0.46], bc, rc);
        } else if (roll < 0.88) {
          mesh = createPeaceApple(0.95);
        } else {
          mesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), starMatGold);
        }
      }

      mesh.position.copy(origin);
      this.eruptionGroup.add(mesh);

      const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.45;
      const horizSpeed = fromSanta ? 0.6 + Math.random() * 1.4 : 2.2 + Math.random() * 4.4;
      const upSpeed = fromSanta ? -0.4 + Math.random() * 1.2 : 6.2 + Math.random() * 5.2;

      this.eruptionItems.push({
        mesh,
        vel: new THREE.Vector3(Math.cos(angle) * horizSpeed, upSpeed, Math.sin(angle) * horizSpeed),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 4.5,
          (Math.random() - 0.5) * 5.5,
          (Math.random() - 0.5) * 4.5
        ),
        age: 0,
        life: fromSanta ? 2.6 + Math.random() * 0.8 : 3.6 + Math.random() * 1.1,
        gravity: fromSanta ? 2.6 : 4.2,
        baseScale: mesh.scale.x,
      });
    }
  }

  triggerSantaFlyby() {
    // Start a full sweeping top-to-bottom spiral around the Christmas tree!
    this.spiralTimer = this.spiralDuration;
    this.spiralDropAccumulator = 0;
  }

  triggerBlessingBurst() {
    // Launch the Hero 3D Opening Gift Box + Heart/Gift/Apple Eruption Fountain!
    this.blessingPulse = 1.0;
    this.heroGiftTimer = this.heroGiftDuration;
    this.heroGiftErupted = false;
    this.heroGift.visible = true;
    this.heroGift.position.set(0, -4.2, 6.2);
    this.heroGift.scale.setScalar(0.01);
  }

  update(dt, elapsed, morph, isFocused) {
    this.blessingPulse = Math.max(0, this.blessingPulse - dt * 0.35);
    const focusShrink = isFocused ? 0.58 : 1.0;
    this.flankGroup.position.copy(this.worldPivot.position);
    // Props gracefully vanish in photo-wall mode so the gallery stays clean
    const vanish = Math.max(0, 1 - morph * 1.8);

    // 1. Update morphable Christmas props (gifts, apples, stockings, candy canes, standing reindeer)
    const temp = new THREE.Vector3();
    for (const p of this.props) {
      temp.lerpVectors(p.treePos, p.galaxyPos, morph);
      const floatAmp = p.kind === 'gift' || p.kind === 'reindeer' ? morph * 0.35 : 0.06 + morph * 0.28;
      temp.y += Math.sin(elapsed * 1.45 + p.phase) * floatAmp;

      if (this.blessingPulse > 0.01 && (p.kind === 'gift' || p.kind === 'apple')) {
        temp.y += Math.abs(Math.sin(elapsed * 7.5 + p.phase)) * this.blessingPulse * 0.7;
      }

      p.currentPos.lerp(temp, 1 - Math.exp(-dt * 4.0));
      p.mesh.position.copy(p.currentPos);

      const scaleFactor =
        p.baseScale *
        focusShrink *
        vanish;
      p.mesh.scale.setScalar(Math.max(0.001, scaleFactor));
      p.mesh.visible = scaleFactor > 0.005;

      if (p.kind === 'stocking' || p.kind === 'cane') {
        p.mesh.rotation.z = Math.sin(elapsed * 1.8 + p.phase) * 0.14;
        p.mesh.rotation.y = p.baseRotY + morph * elapsed * 0.3;
      } else if (p.kind === 'apple') {
        p.mesh.rotation.y = p.baseRotY + elapsed * (0.4 + this.blessingPulse * 2.5);
      } else if (p.kind === 'gift') {
        p.mesh.rotation.y = p.baseRotY + morph * Math.sin(elapsed * 0.6 + p.phase) * 0.4;
      }
    }

    // 2. Update Flying Santa & Reindeer Sleigh — Top-to-Bottom Helical Spiral around the Christmas tree!
    let targetPos;
    let lookAhead;
    const isSpiraling = this.spiralTimer > 0;

    if (isSpiraling) {
      this.spiralTimer = Math.max(0, this.spiralTimer - dt);
      const u = 1 - this.spiralTimer / this.spiralDuration; // 0 -> 1
      const nextU = Math.min(1, u + 0.012);

      // Spiral 1.35 full turns clockwise around the tree from above the star topper (+7.2) down to the gifts (-4.1),
      // then gracefully soar back up into the starry night sky!
      const evalSpiral = (t) => {
        const startAngle = Math.PI * 0.35; // starts clearly visible in front-right upper sky
        const totalTurns = Math.PI * 2 * 1.35;
        const angle = startAngle - t * totalTurns;

        let y;
        let r;
        if (t < 0.84) {
          // Smooth descent hugging the conical Christmas tree silhouette from top to bottom
          const dNorm = t / 0.84;
          const eased = dNorm * dNorm * (3 - 2 * dNorm);
          y = THREE.MathUtils.lerp(7.1, -3.9, eased);
          r = THREE.MathUtils.lerp(2.7, 6.7, eased) + Math.sin(dNorm * Math.PI * 3) * 0.25;
        } else {
          // Joyful climb back up to high patrol orbit
          const cNorm = (t - 0.84) / 0.16;
          const eased = cNorm * cNorm * (3 - 2 * cNorm);
          y = THREE.MathUtils.lerp(-3.9, 5.4, eased);
          r = THREE.MathUtils.lerp(6.7, 9.6, eased);
        }

        return new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);
      };

      targetPos = evalSpiral(u);
      lookAhead = evalSpiral(nextU);
      this.sleigh.scale.setScalar(1.16);
      this.sleighAngle = Math.atan2(targetPos.z, targetPos.x);

      // Santa drops joyful mini gifts & apples down onto the tree while spiraling!
      if (u > 0.08 && u < 0.82) {
        this.spiralDropAccumulator += dt;
        if (this.spiralDropAccumulator >= 0.42) {
          this.spiralDropAccumulator = 0;
          this._spawnEruptionFountain(this.sleigh.position.clone(), 2, true);
        }
      }
    } else {
      // Gentle high-sky circular orbit above the tree
      this.sleighAngle -= dt * 0.26;
      const r = 9.4 + morph * 2.6;
      const evalOrbit = (ang) =>
        new THREE.Vector3(Math.cos(ang) * r, 5.1 + Math.sin(ang * 2) * 0.55, Math.sin(ang) * r);
      targetPos = evalOrbit(this.sleighAngle);
      lookAhead = evalOrbit(this.sleighAngle - 0.06);
      this.sleigh.scale.setScalar(0.88 * focusShrink);
    }

    this.sleigh.position.lerp(targetPos, 1 - Math.exp(-dt * 6.5));

    const dir = lookAhead.clone().sub(targetPos).normalize();
    const yaw = Math.atan2(-dir.z, dir.x);
    const pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -0.58, 0.58));
    this.sleigh.rotation.set(0, yaw, pitch * 0.72);

    const gallopSpeed = isSpiraling ? 12.0 : 6.0;
    for (const deer of this.sleigh.userData.reindeers) {
      const legs = deer.userData.legs;
      if (legs && legs.length === 4) {
        const swing = Math.sin(elapsed * gallopSpeed) * 0.6;
        legs[0].rotation.z = swing;
        legs[1].rotation.z = -swing * 0.85;
        legs[2].rotation.z = -swing;
        legs[3].rotation.z = swing * 0.85;
      }
    }
    const wavingArm = this.sleigh.userData.santa?.userData?.wavingArm;
    if (wavingArm) {
      wavingArm.rotation.z = Math.sin(elapsed * (isSpiraling ? 10.5 : 4.2)) * 0.45;
    }

    // Update long sparkling golden stardust trail behind sleigh
    const tailPos = new THREE.Vector3(-0.9, 0.14, 0).applyMatrix4(this.sleigh.matrixWorld);
    tailPos.x += (Math.random() - 0.5) * 0.18;
    tailPos.y += (Math.random() - 0.5) * 0.18;
    tailPos.z += (Math.random() - 0.5) * 0.18;

    this.trailHistory.pop();
    this.trailHistory.unshift(tailPos);

    const posAttr = this.sleighTrail.geometry.attributes.position;
    for (let i = 0; i < this.trailCount; i++) {
      const p = this.trailHistory[i];
      posAttr.setXYZ(i, p.x, p.y - i * 0.0025, p.z);
    }
    posAttr.needsUpdate = true;
    this.sleighTrail.material.size = isSpiraling ? 0.48 : 0.26;

    // 3. Update Hero 3D Opening Gift Box (🤟 Love Blessing — Pure Starlight Particle Fountain!)
    if (this.heroGiftTimer > 0) {
      this.heroGiftTimer = Math.max(0, this.heroGiftTimer - dt);
      const t = 1 - this.heroGiftTimer / this.heroGiftDuration; // 0 -> 1
      const { lidPivot, boxLight } = this.heroGift.userData;

      if (t < 0.16) {
        const p = t / 0.16;
        const easeOutBack = 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2);
        this.heroGift.scale.setScalar(Math.max(0.01, easeOutBack * 1.1));
        this.heroGift.position.set(0, THREE.MathUtils.lerp(-4.5, -1.75, p), 6.2);
        this.heroGift.rotation.set(0, p * Math.PI * 2 + Math.sin(t * 48) * 0.12, Math.sin(t * 54) * 0.09);
        lidPivot.rotation.x = 0;
        boxLight.intensity = 0.8 * p;
      } else if (t < 0.8) {
        const openP = Math.min(1, (t - 0.16) / 0.12);
        const easedOpen = 1 - Math.pow(1 - openP, 3);
        lidPivot.rotation.x = -easedOpen * 2.15;

        const burstOrigin = this.heroGift.position.clone().add(new THREE.Vector3(0, 1.32, 0));

        if (!this.heroGiftErupted && openP > 0.35) {
          this.heroGiftErupted = true;
          // Initial dazzling 650-particle starlight explosion + 3D hearts, mini gifts & peace apples!
          this._emitGiftParticles(burstOrigin, 650, true);
          this._spawnEruptionFountain(burstOrigin, 34, false);
        } else if (this.heroGiftErupted && t < 0.72) {
          // Continuous shimmering starlight particle fountain rising & swirling from the open box!
          this._emitGiftParticles(burstOrigin, 28, false);
        }

        const glowPulse = 0.88 + 0.12 * Math.sin(elapsed * 7.0);
        boxLight.intensity = easedOpen * 2.4 * glowPulse;
        this.heroGift.scale.setScalar(1.1);
        this.heroGift.position.set(0, -1.75 + Math.sin(elapsed * 2.6) * 0.12, 6.2);
        this.heroGift.rotation.set(0, Math.sin(elapsed * 0.9) * 0.25, 0);
      } else {
        const fadeP = (t - 0.8) / 0.2;
        lidPivot.rotation.x = -(1 - fadeP) * 2.15;
        boxLight.intensity = (1 - fadeP) * 1.8;
        this.heroGift.scale.setScalar(Math.max(0.01, (1 - fadeP) * 1.1));
        this.heroGift.position.y = -1.75 - fadeP * 1.8;
      }

      if (this.heroGiftTimer === 0) {
        this.heroGift.visible = false;
      }
    }

    // 3b. Update 1,800-particle swirling starlight gift fountain
    this.giftFountainUniforms.uTime.value = elapsed;
    const gf = this.giftFountain;
    const gfPos = gf.geom.attributes.position.array;
    const gfAlpha = gf.geom.attributes.aAlpha.array;
    let gfDirty = false;
    const swirlDrag = Math.pow(0.976, dt * 60);

    for (let i = 0; i < gf.count; i++) {
      if (gf.ages[i] >= gf.lives[i]) continue;
      gfDirty = true;
      gf.ages[i] += dt;
      const p = gf.ages[i] / gf.lives[i];
      if (p >= 1) {
        gfAlpha[i] = 0;
        gfPos[i * 3 + 1] = -999;
        continue;
      }

      // Gentle upward magic vortex swirl + light gravity float
      const vx = gf.velocities[i * 3] * swirlDrag;
      const vy = (gf.velocities[i * 3 + 1] - 1.55 * dt) * Math.pow(0.985, dt * 60);
      const vz = gf.velocities[i * 3 + 2] * swirlDrag;

      const swirl = (0.85 + gf.seeds[i] * 0.9) * dt;
      const rx = gfPos[i * 3] - this.heroGift.position.x;
      const rz = gfPos[i * 3 + 2] - this.heroGift.position.z;
      const cs = Math.cos(swirl);
      const sn = Math.sin(swirl);

      gf.velocities[i * 3] = vx;
      gf.velocities[i * 3 + 1] = vy;
      gf.velocities[i * 3 + 2] = vz;

      gfPos[i * 3] = this.heroGift.position.x + (rx * cs - rz * sn) + vx * dt;
      gfPos[i * 3 + 1] += vy * dt;
      gfPos[i * 3 + 2] = this.heroGift.position.z + (rx * sn + rz * cs) + vz * dt;

      // Soft sparkle fade-in and dreamy fade-out
      const fadeIn = Math.min(1, p * 8);
      const fadeOut = Math.pow(1 - p, 1.35);
      gfAlpha[i] = fadeIn * fadeOut * 0.95;
    }

    if (gfDirty) {
      gf.geom.attributes.position.needsUpdate = true;
      gf.geom.attributes.aAlpha.needsUpdate = true;
    }

    // 4. Update all live 3D erupting hearts, mini gifts, peace apples & stars
    for (let i = this.eruptionItems.length - 1; i >= 0; i--) {
      const item = this.eruptionItems[i];
      item.age += dt;
      const progress = item.age / item.life;
      if (progress >= 1) {
        this.eruptionGroup.remove(item.mesh);
        this.eruptionItems.splice(i, 1);
        continue;
      }

      item.vel.y -= item.gravity * dt;
      item.vel.multiplyScalar(Math.pow(0.985, dt * 60));
      item.mesh.position.addScaledVector(item.vel, dt);
      item.mesh.rotation.x += item.rotVel.x * dt;
      item.mesh.rotation.y += item.rotVel.y * dt;
      item.mesh.rotation.z += item.rotVel.z * dt;

      // Pop-in then gentle scale fade-out at end of life
      const popIn = Math.min(1, item.age * 6);
      const fadeOut = progress > 0.72 ? 1 - (progress - 0.72) / 0.28 : 1;
      item.mesh.scale.setScalar(Math.max(0.001, item.baseScale * popIn * fadeOut));
    }
  }
}
