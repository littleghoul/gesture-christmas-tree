import * as THREE from 'three';

const PALETTES = [
  [new THREE.Color('#ffcf4a'), new THREE.Color('#ff6b2b'), new THREE.Color('#fff1b8')],
  [new THREE.Color('#ff2e63'), new THREE.Color('#ff9a3c'), new THREE.Color('#ff7096')],
  [new THREE.Color('#00f5b8'), new THREE.Color('#38d9ff'), new THREE.Color('#d4fff5')],
  [new THREE.Color('#ffbe0b'), new THREE.Color('#ff006e'), new THREE.Color('#ffe599')],
];

export class FireworkSystem {
  constructor(scene) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.scene.add(this.group);

    this.rockets = [];
    this.bursts = [];
    this.pendingLaunches = [];

    this.flashLight = new THREE.PointLight(0xffdca0, 0, 42, 1.6);
    this.flashLight.position.set(0, 7, 0);
    this.scene.add(this.flashLight);

    this.spriteTex = this._createGlowTexture();
  }

  _createGlowTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.28, 'rgba(255,244,214,0.85)');
    grad.addColorStop(0.65, 'rgba(255,200,120,0.22)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(canvas);
    tex.needsUpdate = true;
    return tex;
  }

  launchSalvo(count = 5) {
    for (let i = 0; i < count; i++) {
      this.pendingLaunches.push({
        delay: i * 0.22 + Math.random() * 0.12,
      });
    }
  }

  _spawnRocket() {
    const startX = (Math.random() - 0.5) * 14;
    const startZ = (Math.random() - 0.5) * 10 - 2.5;
    const targetY = 5.0 + Math.random() * 5.8;

    const trailCount = 26;
    const positions = new Float32Array(trailCount * 3);
    for (let i = 0; i < trailCount; i++) {
      positions[i * 3] = startX;
      positions[i * 3 + 1] = -6.5;
      positions[i * 3 + 2] = startZ;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.45,
      map: this.spriteTex,
      color: 0xffe4a1,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geom, mat);
    this.group.add(points);

    this.rockets.push({
      points,
      geom,
      mat,
      pos: new THREE.Vector3(startX, -6.5, startZ),
      vel: new THREE.Vector3((Math.random() - 0.5) * 1.4, 15.5 + Math.random() * 3.5, (Math.random() - 0.5) * 1.4),
      targetY,
      history: Array.from({ length: trailCount }, () => new THREE.Vector3(startX, -6.5, startZ)),
    });
  }

  _explode(origin) {
    const palette = PALETTES[Math.floor(Math.random() * PALETTES.length)];
    const style = Math.random(); // spherical vs willow vs double-ring
    const count = 260;

    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const velocities = new Float32Array(count * 3);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = origin.x;
      positions[i * 3 + 1] = origin.y;
      positions[i * 3 + 2] = origin.z;

      let dir;
      let speed;

      if (style < 0.35) {
        // Golden ring + core burst
        if (i < count * 0.55) {
          const a = (i / (count * 0.55)) * Math.PI * 2;
          dir = new THREE.Vector3(Math.cos(a), (Math.random() - 0.5) * 0.18, Math.sin(a)).normalize();
          speed = 6.2 + Math.random() * 1.6;
        } else {
          dir = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
          speed = 2.5 + Math.random() * 3.2;
        }
      } else {
        // Full 3D chrysanthemum / willow sphere
        const u = Math.random();
        const v = Math.random();
        const theta = 2 * Math.PI * u;
        const phi = Math.acos(2 * v - 1);
        dir = new THREE.Vector3(
          Math.sin(phi) * Math.cos(theta),
          Math.cos(phi),
          Math.sin(phi) * Math.sin(theta)
        );
        speed = (style > 0.7 ? 4.4 : 5.8) + Math.random() * 4.4;
      }

      velocities[i * 3] = dir.x * speed;
      velocities[i * 3 + 1] = dir.y * speed;
      velocities[i * 3 + 2] = dir.z * speed;

      const c = palette[i % palette.length];
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.72,
      map: this.spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 1,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const points = new THREE.Points(geom, mat);
    this.group.add(points);

    // Flash illumination
    this.flashLight.position.copy(origin);
    this.flashLight.color.copy(palette[0]);
    this.flashLight.intensity = 9.5;

    this.bursts.push({
      points,
      geom,
      mat,
      velocities,
      age: 0,
      life: 2.1 + Math.random() * 0.6,
      gravity: style > 0.7 ? 4.5 : 3.2,
      drag: style > 0.7 ? 0.962 : 0.955,
    });
  }

  update(dt) {
    // Process queued launches
    for (let i = this.pendingLaunches.length - 1; i >= 0; i--) {
      this.pendingLaunches[i].delay -= dt;
      if (this.pendingLaunches[i].delay <= 0) {
        this.pendingLaunches.splice(i, 1);
        this._spawnRocket();
      }
    }

    // Update ascending rockets
    for (let i = this.rockets.length - 1; i >= 0; i--) {
      const r = this.rockets[i];
      r.pos.addScaledVector(r.vel, dt);
      r.vel.y -= 4.2 * dt;

      r.history.pop();
      r.history.unshift(r.pos.clone());

      const posAttr = r.geom.attributes.position;
      for (let j = 0; j < r.history.length; j++) {
        posAttr.setXYZ(j, r.history[j].x, r.history[j].y, r.history[j].z);
      }
      posAttr.needsUpdate = true;

      if (r.pos.y >= r.targetY || r.vel.y <= 1.2) {
        this._explode(r.pos.clone());
        this.group.remove(r.points);
        r.geom.dispose();
        r.mat.dispose();
        this.rockets.splice(i, 1);
      }
    }

    // Update bursts
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      const b = this.bursts[i];
      b.age += dt;
      const progress = b.age / b.life;

      if (progress >= 1) {
        this.group.remove(b.points);
        b.geom.dispose();
        b.mat.dispose();
        this.bursts.splice(i, 1);
        continue;
      }

      const posAttr = b.geom.attributes.position;
      const arr = posAttr.array;
      const vels = b.velocities;
      const dragFactor = Math.pow(b.drag, dt * 60);

      for (let j = 0; j < arr.length; j += 3) {
        vels[j] *= dragFactor;
        vels[j + 1] = vels[j + 1] * dragFactor - b.gravity * dt;
        vels[j + 2] *= dragFactor;

        arr[j] += vels[j] * dt;
        arr[j + 1] += vels[j + 1] * dt;
        arr[j + 2] += vels[j + 2] * dt;
      }
      posAttr.needsUpdate = true;

      // Glitter fade out
      const fade = Math.pow(1 - progress, 1.4);
      b.mat.opacity = fade * (0.86 + 0.14 * Math.sin(b.age * 28));
      b.mat.size = 0.78 * (1 - progress * 0.36);
    }

    // Decay flash light
    if (this.flashLight.intensity > 0.01) {
      this.flashLight.intensity *= Math.pow(0.86, dt * 60);
    }
  }
}
