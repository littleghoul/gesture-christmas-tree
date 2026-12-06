import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { createDefaultPhotoDeck } from './photoTextures.js';
import { SnowSystem } from './snow.js';
import { FireworkSystem } from './fireworks.js';
import { ChristmasPropsSystem, createDotTexture } from './christmasProps.js';

const THEMES = [
  {
    id: 'emerald',
    name: '经典翡翠金',
    bgHex: 0x030711,
    treeTint: new THREE.Color('#ffffff'),
    ribbonTint: new THREE.Color('#ffd478'),
    rimLight: new THREE.Color('#47b599'),
    coreLight: new THREE.Color('#ffcb74'),
    haloColor: new THREE.Color('#1d5e48'),
  },
  {
    id: 'aurora',
    name: '极光冰雪蓝',
    bgHex: 0x020918,
    treeTint: new THREE.Color('#8be6ff'),
    ribbonTint: new THREE.Color('#d8f6ff'),
    rimLight: new THREE.Color('#4cc9f0'),
    coreLight: new THREE.Color('#90e0ef'),
    haloColor: new THREE.Color('#154d73'),
  },
  {
    id: 'rose',
    name: '微醺玫瑰粉金',
    bgHex: 0x11050d,
    treeTint: new THREE.Color('#ffbfd6'),
    ribbonTint: new THREE.Color('#ffe0ba'),
    rimLight: new THREE.Color('#ff7597'),
    coreLight: new THREE.Color('#ffb3c6'),
    haloColor: new THREE.Color('#6b1f3d'),
  },
];

export class ChristmasScene {
  constructor(container, callbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    this.mode = 'tree'; // 'tree' | 'gallery'
    this.morph = 0; // 0 = tree, 1 = gallery
    this.targetMorph = 0;

    // Cinematic 2-second "WHOA!" transition director
    this.transition = {
      active: false,
      type: null, // 'explode' (🖐) | 'implode' (✊)
      time: 0,
      duration: 1.5,
      ignitionTriggered: false,
    };
    this.baseFov = 44;
    this.baseBloomStrength = 0.42;
    this.cameraShake = 0;

    this.focusedCardIndex = -1;
    this.isPointerDragging = false;
    this.pointerMoved = false;
    this.lastPointer = { x: 0, y: 0 };
    this.activePointers = new Map();
    this.pinchStartDist = 0;
    this.pinchStartCameraDist = 18.8;
    this.wasPinching = false;

    // Smooth camera / rig controls
    this.targetYaw = 0;
    this.currentYaw = 0;
    this.targetPitch = 0.06;
    this.currentPitch = 0.06;
    this.isPortrait = window.innerHeight > window.innerWidth;
    this.targetDistance = this._getDefaultDistance('tree');
    this.currentDistance = this.targetDistance;
    this.autoRotateSpeed = 0.22;
    this.handControlActive = false;

    this.clock = new THREE.Clock();
    this.raycaster = new THREE.Raycaster();
    this.pointerNdc = new THREE.Vector2();
    this.themeIndex = 0;
    this.currentBgColor = new THREE.Color(THEMES[0].bgHex);

    this._initRenderer();
    this._initLights();
    this._initBackdropAura();
    this._initBackgroundStars();
    this._initFloorGlow();
    this._initShockwaveRing();
    this._initTreeParticles();
    this._initRibbonParticles();
    this._initOrnaments();
    this._initStarTopper();
    this._initPhotoWall();

    this.propsSystem = new ChristmasPropsSystem(this.worldPivot, this.scene);

    this.snow = new SnowSystem(3200);
    this.scene.add(this.snow.points);

    this.fireworks = new FireworkSystem(this.scene);

    this._bindEvents();
    this._animate();
  }

  _initRenderer() {
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x030711, 0.0155);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 220);
    this.camera.position.set(0, 1.4, this.currentDistance);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setClearColor(0x030711, 1);

    this.container.appendChild(this.renderer.domElement);

    // Post-processing bloom for cinema-grade festive glow
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      0.42, // refined cinema bloom strength — preserves crisp star & emerald depth
      0.44, // tight warm halo radius
      0.52 // selective threshold so only brightest gold lights & fireworks bloom
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    // World pivot that rotates cleanly with hand or mouse
    this.worldPivot = new THREE.Group();
    this.worldPivot.position.y = this.isPortrait ? 0.25 : 0.0;
    this.scene.add(this.worldPivot);
  }

  _getDefaultDistance(mode = this.mode) {
    const w = this.container?.clientWidth || window.innerWidth;
    const h = this.container?.clientHeight || window.innerHeight;
    const aspect = w / Math.max(h, 1);

    if (aspect < 1) {
      // Flagship vertical phone framing: widen distance smoothly based on narrow aspect so full tree & photo ring stay unclipped
      const scale = THREE.MathUtils.clamp(0.76 / Math.max(aspect, 0.42), 1.15, 1.56);
      return mode === 'tree' ? 18.8 * scale : 15.8 * scale;
    }
    return mode === 'tree' ? 22.0 : 21.0;
  }

  _initLights() {
    const ambient = new THREE.AmbientLight(0xd9e4f5, 0.55);
    this.scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xffe6b8, 1.85);
    keyLight.position.set(8, 12, 10);
    this.scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x47b599, 0.95);
    rimLight.position.set(-10, 4, -8);
    this.scene.add(rimLight);
    this.rimLight = rimLight;

    this.treeCoreLight = new THREE.PointLight(0xffcb74, 4.2, 24, 1.5);
    this.treeCoreLight.position.set(0, 1.2, 0);
    this.worldPivot.add(this.treeCoreLight);

    this.topperLight = new THREE.PointLight(0xffe49e, 5.0, 18, 1.6);
    this.topperLight.position.set(0, 6.0, 0);
    this.worldPivot.add(this.topperLight);
  }

  _initBackdropAura() {
    // Subtle deep atmospheric volumetric halo behind the tree for luxury studio depth
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0.34)');
    grad.addColorStop(0.45, 'rgba(255, 255, 255, 0.12)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    const tex = new THREE.CanvasTexture(canvas);
    this.backdropAuraMat = new THREE.SpriteMaterial({
      map: tex,
      color: THEMES[0].haloColor.clone(),
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.backdropAura = new THREE.Sprite(this.backdropAuraMat);
    this.backdropAura.position.set(0, 0.2, -9.5);
    this.backdropAura.scale.set(22, 24, 1);
    this.scene.add(this.backdropAura);
  }

  _initBackgroundStars() {
    const count = 2400;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);

    const cWarm = new THREE.Color('#ffe8ba');
    const cIce = new THREE.Color('#b6deff');
    const cWhite = new THREE.Color('#ffffff');

    for (let i = 0; i < count; i++) {
      const r = 34 + Math.random() * 72;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.cos(phi);
      positions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);

      const pick = Math.random();
      const col = pick < 0.45 ? cWarm : pick < 0.78 ? cWhite : cIce;
      colors[i * 3] = col.r;
      colors[i * 3 + 1] = col.g;
      colors[i * 3 + 2] = col.b;
      sizes[i] = 0.7 + Math.random() * 2.2;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));

    this.bgStarUniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.bgStarUniforms,
      vertexShader: /* glsl */ `
        attribute float aSize;
        varying vec3 vColor;
        varying float vTwinkle;
        uniform float uTime;
        uniform float uPixelRatio;

        void main() {
          vColor = color;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPos;
          float phase = position.x * 0.27 + position.y * 0.31 + position.z * 0.19;
          vTwinkle = 0.52 + 0.48 * sin(uTime * 1.9 + phase);
          gl_PointSize = aSize * 34.0 * uPixelRatio * (1.0 / -mvPos.z);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float core = pow(1.0 - d * 2.0, 2.4);
          gl_FragColor = vec4(vColor, core * vTwinkle * 0.85);
        }
      `,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.bgStars = new THREE.Points(geom, mat);
    this.scene.add(this.bgStars);
  }

  _initFloorGlow() {
    const count = 1100;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);

    const gold = new THREE.Color('#f7d58b');
    const emerald = new THREE.Color('#2d9d74');

    for (let i = 0; i < count; i++) {
      const ring = Math.pow(Math.random(), 0.72) * 8.2;
      const angle = Math.random() * Math.PI * 2;
      positions[i * 3] = Math.cos(angle) * ring;
      positions[i * 3 + 1] = -5.85 + (Math.random() - 0.5) * 0.12;
      positions[i * 3 + 2] = Math.sin(angle) * ring;

      const c = Math.random() < 0.7 ? gold : emerald;
      const fade = 1 - ring / 9.2;
      colors[i * 3] = c.r * fade;
      colors[i * 3 + 1] = c.g * fade;
      colors[i * 3 + 2] = c.b * fade;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.17,
      map: createDotTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.floorRing = new THREE.Points(geom, mat);
    this.worldPivot.add(this.floorRing);
  }

  _initShockwaveRing() {
    // Cinema-grade additive shader shockwave ring (blasts outward on Open Palm & ripples snow floor on Fist lock-in!)
    const geom = new THREE.PlaneGeometry(2, 2);
    this.shockwaveUniforms = {
      uProgress: { value: 1.0 },
      uOpacity: { value: 0.0 },
      uColorA: { value: new THREE.Color('#ffe599') },
      uColorB: { value: new THREE.Color('#4be8b0') },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.shockwaveUniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv * 2.0 - 1.0;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform float uProgress;
        uniform float uOpacity;
        uniform vec3 uColorA;
        uniform vec3 uColorB;

        void main() {
          if (uOpacity <= 0.005) discard;
          float r = length(vUv);
          if (r > 1.0) discard;

          // Razor-sharp glowing leading edge + soft stardust inner wake
          float ringEdge = exp(-pow((r - 0.86) * 14.0, 2.0));
          float innerWake = smoothstep(0.42, 0.88, r) * (1.0 - smoothstep(0.88, 1.0, r)) * 0.45;
          float angle = atan(vUv.y, vUv.x);
          float shimmer = 0.78 + 0.22 * sin(angle * 18.0 + uProgress * 12.0);
          float alpha = (ringEdge + innerWake) * shimmer * uOpacity;
          vec3 col = mix(uColorB, uColorA, ringEdge);
          gl_FragColor = vec4(col * 1.45, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });

    this.shockwaveMesh = new THREE.Mesh(geom, mat);
    this.shockwaveMesh.rotation.x = -Math.PI / 2;
    this.shockwaveMesh.visible = false;
    this.scene.add(this.shockwaveMesh);
  }

  _triggerShockwave({ y = 0.2, maxScale = 18, colorA = '#ffe8a3', colorB = '#4be8b0', duration = 0.85, vertical = false } = {}) {
    this.shockwaveState = {
      active: true,
      time: 0,
      duration,
      maxScale,
    };
    this.shockwaveMesh.position.set(0, y, 0);
    // Vertical = camera-facing blast ring (never seen edge-on as a thin line)
    this.shockwaveMesh.rotation.set(vertical ? 0 : -Math.PI / 2, 0, 0);
    this.shockwaveMesh.scale.setScalar(0.5);
    this.shockwaveMesh.visible = true;
    this.shockwaveUniforms.uColorA.value.set(colorA);
    this.shockwaveUniforms.uColorB.value.set(colorB);
    this.shockwaveUniforms.uProgress.value = 0;
    this.shockwaveUniforms.uOpacity.value = 1;
  }

  _initTreeParticles() {
    const count = 11800;
    const treePos = new Float32Array(count * 3);
    const galaxyPos = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const seeds = new Float32Array(count);

    const pineDeep = new THREE.Color('#093b29');
    const pineLush = new THREE.Color('#18734f');
    const pineTip = new THREE.Color('#3cb882');
    const goldWarm = new THREE.Color('#f5be58');
    const goldBright = new THREE.Color('#ffe5a3');
    const rubyGlow = new THREE.Color('#f03854');

    const treeHeight = 11.2;
    const treeBottom = -5.5;
    const maxRadius = 4.55;

    for (let i = 0; i < count; i++) {
      // Tree layered conical silhouette
      const hNorm = Math.pow(Math.random(), 0.78); // slightly denser lower boughs
      const y = treeBottom + hNorm * treeHeight;

      // Subtle tiered pine bough scalloping
      const tiers = 7.0;
      const tierWave = 0.84 + 0.24 * Math.pow(1 - ((hNorm * tiers) % 1), 0.75);
      const coneRadius = (1 - hNorm) * maxRadius * tierWave;

      // Push most points toward outer lush canopy for crisp silhouette
      const radialShell = Math.pow(Math.random(), 0.34);
      const r = coneRadius * radialShell;
      const angle = Math.random() * Math.PI * 2 + hNorm * 11.0;

      treePos[i * 3] = Math.cos(angle) * r;
      treePos[i * 3 + 1] = y;
      treePos[i * 3 + 2] = Math.sin(angle) * r;

      // Starfield galaxy nebula layout for gallery mode
      const gRadius = 7.2 + Math.pow(Math.random(), 0.65) * 14.5;
      const gArm = (i % 3) * ((Math.PI * 2) / 3);
      const gAngle = gArm + gRadius * 0.24 + (Math.random() - 0.5) * 1.4;
      const gY = (Math.random() - 0.5) * (10.5 - gRadius * 0.22);

      galaxyPos[i * 3] = Math.cos(gAngle) * gRadius;
      galaxyPos[i * 3 + 1] = gY;
      galaxyPos[i * 3 + 2] = Math.sin(gAngle) * gRadius;

      // Color distribution: rich velvet pine canopy + selective fairy gold & ruby lights
      const roll = Math.random();
      let c;
      let sz;
      if (roll < 0.72) {
        c = pineDeep.clone().lerp(pineLush, radialShell);
        if (radialShell > 0.88) c.lerp(pineTip, 0.3);
        c.multiplyScalar(0.76); // lush velvet emerald pine depth without over-blooming
        sz = 0.82 + Math.random() * 1.15;
      } else if (roll < 0.9) {
        c = goldWarm.clone().lerp(goldBright, Math.random());
        sz = 0.8 + Math.random() * 1.25;
      } else if (roll < 0.96) {
        c = goldBright;
        sz = 1.0 + Math.random() * 1.35;
      } else {
        c = rubyGlow;
        sz = 1.05 + Math.random() * 1.3;
      }

      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
      sizes[i] = sz;
      seeds[i] = Math.random();
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(treePos, 3));
    geom.setAttribute('aTarget', new THREE.BufferAttribute(galaxyPos, 3));
    geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geom.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

    this.treeUniforms = {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uBurst: { value: 0 },
      uIgnitionY: { value: -20.0 },
      uIgnitionStrength: { value: 0.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uTint: { value: THEMES[0].treeTint.clone() },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.treeUniforms,
      vertexShader: /* glsl */ `
        attribute vec3 aTarget;
        attribute float aSize;
        attribute float aSeed;

        uniform float uTime;
        uniform float uMorph;
        uniform float uBurst;
        uniform float uIgnitionY;
        uniform float uIgnitionStrength;
        uniform float uPixelRatio;

        varying vec3 vColor;
        varying float vTwinkle;
        varying float vEnergy;

        void main() {
          vColor = color;

          // Allow negative anticipation inhale (-0.15) & dramatic supernova overshoot (1.12)
          float clampedM = clamp(uMorph, 0.0, 1.0);
          float t = smoothstep(0.0, 1.0, clampedM);

          vec3 mixed;
          if (uMorph < 0.0) {
            // Anticipation inhale: pull tightly inward toward core axis right before supernova burst!
            float compress = 1.0 + uMorph * 1.45;
            mixed = vec3(position.x * compress, position.y * (1.0 + uMorph * 0.25), position.z * compress);
          } else if (uMorph > 1.0) {
            // Radial supernova overshoot past galaxy ring before settling magnetically
            float over = (uMorph - 1.0) * (1.6 + aSeed * 1.4);
            mixed = aTarget * (1.0 + over);
          } else {
            mixed = mix(position, aTarget, t);
          }

          // High-energy vortex spiral swirl + outward shockwave expansion during burst/implosion
          float swirlAngle = uBurst * (3.6 + aSeed * 2.8);
          float cs = cos(swirlAngle);
          float sn = sin(swirlAngle);
          vec2 rotated = vec2(mixed.x * cs - mixed.z * sn, mixed.x * sn + mixed.z * cs);
          mixed.x = rotated.x;
          mixed.z = rotated.y;

          // Extra radial kinetic kick during peak burst
          float radialKick = abs(uBurst) * (0.28 + aSeed * 0.45);
          mixed.xz *= (1.0 + radialKick);

          // Subtle living breath
          float breath = sin(uTime * 1.4 + aSeed * 6.2831 + position.y * 0.5) * 0.06;
          mixed.x += mixed.x * breath * 0.14;
          mixed.z += mixed.z * breath * 0.14;
          mixed.y += sin(uTime * 1.1 + aSeed * 12.0) * (0.04 + t * 0.14);

          // Rising golden ignition wave sweeping bottom-to-top when Fist locks back into tree!
          float distToWave = abs(mixed.y - uIgnitionY);
          float waveGlow = exp(-distToWave * distToWave * 0.95) * uIgnitionStrength;
          mixed.xz *= (1.0 + waveGlow * 0.12);

          vec4 mvPos = modelViewMatrix * vec4(mixed, 1.0);
          gl_Position = projectionMatrix * mvPos;

          float twinkle = 0.65 + 0.35 * sin(uTime * (2.2 + aSeed * 3.4) + aSeed * 25.0);
          vTwinkle = twinkle;
          vEnergy = clamp(abs(uBurst) * 0.85 + waveGlow * 1.2, 0.0, 1.4);

          float sizeBoost = 1.0 + t * 0.18 + abs(uBurst) * 0.68 + waveGlow * 0.95;
          gl_PointSize = aSize * sizeBoost * 36.0 * uPixelRatio * (1.0 / max(-mvPos.z, 1.0));
        }
      `,
      fragmentShader: /* glsl */ `
        varying vec3 vColor;
        varying float vTwinkle;
        varying float vEnergy;
        uniform vec3 uTint;

        void main() {
          vec2 uv = gl_PointCoord - vec2(0.5);
          float d = length(uv);
          if (d > 0.5) discard;

          float core = exp(-d * d * 30.0);
          float halo = pow(1.0 - d * 2.0, 2.5) * 0.36;
          float alpha = clamp(core + halo, 0.0, 1.0) * (vTwinkle + vEnergy * 0.4) * 0.65;
          vec3 tinted = vColor * uTint;
          vec3 goldSurge = vec3(1.0, 0.93, 0.72);
          vec3 col = mix(tinted, goldSurge, clamp(core * 0.22 + vEnergy * 0.55, 0.0, 0.92));
          gl_FragColor = vec4(col * (0.88 + vEnergy * 0.52), alpha);
        }
      `,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.treePoints = new THREE.Points(geom, mat);
    this.worldPivot.add(this.treePoints);
  }

  _initRibbonParticles() {
    const count = 2200;
    const treePos = new Float32Array(count * 3);
    const galaxyPos = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      const t = i / count;
      const helix = i % 2;
      const turns = 4.6;
      const angle = t * Math.PI * 2 * turns + helix * Math.PI;
      const y = -5.3 + t * 10.9;
      const radius = (1 - t * 0.95) * 4.72 + 0.22;

      const jitter = (Math.random() - 0.5) * 0.22;
      treePos[i * 3] = Math.cos(angle) * (radius + jitter);
      treePos[i * 3 + 1] = y + (Math.random() - 0.5) * 0.16;
      treePos[i * 3 + 2] = Math.sin(angle) * (radius + jitter);

      // Celestial golden orbit ring in gallery mode
      const orbR = 11.4 + helix * 2.2 + (Math.random() - 0.5) * 0.6;
      const orbA = t * Math.PI * 2 * 2 + helix * Math.PI;
      const tilt = helix === 0 ? 0.22 : -0.22;
      galaxyPos[i * 3] = Math.cos(orbA) * orbR;
      galaxyPos[i * 3 + 1] = Math.sin(orbA) * orbR * tilt + (Math.random() - 0.5) * 0.4;
      galaxyPos[i * 3 + 2] = Math.sin(orbA) * orbR;

      sizes[i] = 0.8 + Math.random() * 1.45;
      phases[i] = t * 18.0 + Math.random() * 3.0;
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(treePos, 3));
    geom.setAttribute('aTarget', new THREE.BufferAttribute(galaxyPos, 3));
    geom.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
    geom.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.ribbonUniforms = {
      uTime: { value: 0 },
      uMorph: { value: 0 },
      uBurst: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uRibbonColor: { value: THEMES[0].ribbonTint.clone() },
    };

    const mat = new THREE.ShaderMaterial({
      uniforms: this.ribbonUniforms,
      vertexShader: /* glsl */ `
        attribute vec3 aTarget;
        attribute float aSize;
        attribute float aPhase;

        uniform float uTime;
        uniform float uMorph;
        uniform float uBurst;
        uniform float uPixelRatio;

        varying float vGlow;

        void main() {
          float t = smoothstep(0.0, 1.0, clamp(uMorph, 0.0, 1.0));
          vec3 pos = mix(position, aTarget, t);
          if (uMorph < 0.0) {
            pos.xz *= (1.0 + uMorph * 1.4);
          }

          float swirl = uBurst * 4.2;
          float cs = cos(swirl);
          float sn = sin(swirl);
          pos.xz = vec2(pos.x * cs - pos.z * sn, pos.x * sn + pos.z * cs);
          pos.y += sin(uTime * 1.8 + aPhase) * 0.08;

          vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPos;

          // Flowing golden shimmer wave climbing up the tree + surge on burst
          vGlow = 0.55 + 0.45 * sin(uTime * 3.6 - aPhase) + abs(uBurst) * 0.65;
          gl_PointSize = aSize * (36.0 + vGlow * 18.0) * uPixelRatio * (1.0 / max(-mvPos.z, 1.0));
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vGlow;
        uniform vec3 uRibbonColor;
        void main() {
          float d = length(gl_PointCoord - 0.5);
          if (d > 0.5) discard;
          float spark = exp(-d * d * 26.0);
          vec3 gold = mix(uRibbonColor * 0.88, vec3(1.0, 0.97, 0.88), spark);
          gl_FragColor = vec4(gold * 1.02, spark * (0.45 + vGlow * 0.32));
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.ribbonPoints = new THREE.Points(geom, mat);
    this.worldPivot.add(this.ribbonPoints);
  }

  _initOrnaments() {
    const count = 96;
    const geom = new THREE.SphereGeometry(0.19, 18, 18);
    const mat = new THREE.MeshStandardMaterial({
      metalness: 0.92,
      roughness: 0.14,
      emissive: new THREE.Color('#2b1804'),
      emissiveIntensity: 0.38,
    });

    this.ornamentMesh = new THREE.InstancedMesh(geom, mat, count);
    this.ornamentData = [];
    this._dummy = new THREE.Object3D();

    const palette = [
      new THREE.Color('#f7d07a'), // Champagne gold
      new THREE.Color('#d62839'), // Crimson velvet
      new THREE.Color('#fff1d0'), // Warm pearl
      new THREE.Color('#2a9d74'), // Jewel emerald
      new THREE.Color('#ffb74d'), // Amber
    ];

    for (let i = 0; i < count; i++) {
      const hNorm = 0.05 + Math.pow(Math.random(), 0.88) * 0.88;
      const y = -5.2 + hNorm * 10.4;
      const maxR = (1 - hNorm) * 4.35 + 0.16;
      const r = maxR * (0.76 + Math.random() * 0.28);
      const angle = Math.random() * Math.PI * 2;

      const treePos = new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r);

      const gR = 11.8 + Math.random() * 8.5;
      const gA = Math.random() * Math.PI * 2;
      const gY = (Math.random() - 0.5) * 9.5;
      const galaxyPos = new THREE.Vector3(Math.cos(gA) * gR, gY, Math.sin(gA) * gR);

      const scale = 0.55 + Math.random() * 0.6;
      const phase = Math.random() * Math.PI * 2;

      this.ornamentData.push({ treePos, galaxyPos, scale, phase });
      this.ornamentMesh.setColorAt(i, palette[i % palette.length]);
    }

    this.ornamentMesh.instanceColor.needsUpdate = true;
    this.worldPivot.add(this.ornamentMesh);
  }

  _initStarTopper() {
    // 5-point extruded star geometry
    const shape = new THREE.Shape();
    const spikes = 5;
    const outerR = 0.86;
    const innerR = 0.36;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (i / (spikes * 2)) * Math.PI * 2 + Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const extrudeGeom = new THREE.ExtrudeGeometry(shape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    });
    extrudeGeom.center();

    const starMat = new THREE.MeshStandardMaterial({
      color: 0xffdf8c,
      emissive: 0xe8a530,
      emissiveIntensity: 1.05,
      metalness: 0.88,
      roughness: 0.14,
    });

    this.starGroup = new THREE.Group();
    this.starGroup.position.set(0, 5.95, 0);

    this.starMesh = new THREE.Mesh(extrudeGeom, starMat);
    this.starGroup.add(this.starMesh);

    // Subtle crisp starlight radial sprite halo (won't wash out 5-point silhouette)
    const haloCanvas = document.createElement('canvas');
    haloCanvas.width = 128;
    haloCanvas.height = 128;
    const hctx = haloCanvas.getContext('2d');
    const hgrad = hctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    hgrad.addColorStop(0, 'rgba(255, 232, 168, 0.62)');
    hgrad.addColorStop(0.32, 'rgba(245, 186, 82, 0.24)');
    hgrad.addColorStop(1, 'rgba(245, 175, 65, 0)');
    hctx.fillStyle = hgrad;
    hctx.fillRect(0, 0, 128, 128);

    const haloTex = new THREE.CanvasTexture(haloCanvas);
    const haloMat = new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.starHalo = new THREE.Sprite(haloMat);
    this.starHalo.scale.set(2.3, 2.3, 1);
    this.starGroup.add(this.starHalo);

    this.worldPivot.add(this.starGroup);
  }

  _initPhotoWall() {
    this.photoDeck = createDefaultPhotoDeck();
    this.photoCards = [];
    this.photoMeshes = []; // for raycasting

    const count = this.photoDeck.length;
    const frameGeom = new THREE.BoxGeometry(1.86, 2.26, 0.055);
    const photoGeom = new THREE.PlaneGeometry(1.78, 2.18);

    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xd9b366,
      metalness: 0.82,
      roughness: 0.24,
      emissive: 0x3b2608,
      emissiveIntensity: 0.32,
    });

    for (let i = 0; i < count; i++) {
      const cardGroup = new THREE.Group();

      const frameMesh = new THREE.Mesh(frameGeom, frameMat);
      cardGroup.add(frameMesh);

      const frontMat = new THREE.MeshStandardMaterial({
        map: this.photoDeck[i].texture,
        color: 0xdcd5c9, // slightly toned down so UnrealBloom keeps photo crisp
        roughness: 0.45,
        metalness: 0.06,
        emissive: 0x221b12,
        emissiveIntensity: 0.24,
      });

      const frontPlane = new THREE.Mesh(photoGeom, frontMat);
      frontPlane.position.z = 0.032;
      frontPlane.userData.cardIndex = i;
      cardGroup.add(frontPlane);

      // Back photo plane so cards look great from 360 degrees
      const backPlane = new THREE.Mesh(photoGeom, frontMat);
      backPlane.position.z = -0.032;
      backPlane.rotation.y = Math.PI;
      backPlane.userData.cardIndex = i;
      cardGroup.add(backPlane);

      this.photoMeshes.push(frontPlane, backPlane);

      // Position in Tree mode: spiral mini memory ornaments tucked along the tree
      const tNorm = 0.14 + (i / count) * 0.72;
      const treeAngle = i * 1.48;
      const treeR = (1 - tNorm) * 4.55 + 0.58;
      const treePos = new THREE.Vector3(
        Math.cos(treeAngle) * treeR,
        -5.0 + tNorm * 9.8,
        Math.sin(treeAngle) * treeR
      );

      // Position in Gallery mode: sweeping two-tier 360° curved starfield photo wall
      const tier = i % 2;
      const ringIndex = Math.floor(i / 2);
      const perTier = Math.ceil(count / 2);
      const galAngle = (ringIndex / perTier) * Math.PI * 2 + tier * (Math.PI / perTier);
      const galRadius = tier === 0 ? 6.9 : 8.1;
      const galY = tier === 0 ? 1.45 : -1.45;
      const galaxyPos = new THREE.Vector3(
        Math.cos(galAngle) * galRadius,
        galY,
        Math.sin(galAngle) * galRadius
      );

      cardGroup.position.copy(treePos);
      this.worldPivot.add(cardGroup);

      this.photoCards.push({
        group: cardGroup,
        frontMat,
        title: this.photoDeck[i].title,
        treePos,
        treeAngle,
        galaxyPos,
        galAngle,
        phase: i * 0.75,
        currentPos: treePos.clone(),
        currentScale: 0.001,
      });
    }
  }

  replaceUserPhotos(items) {
    if (!items || items.length === 0) return;
    for (let i = 0; i < this.photoCards.length; i++) {
      const src = items[i % items.length];
      const card = this.photoCards[i];
      card.frontMat.map = src.texture;
      card.frontMat.needsUpdate = true;
      card.title = src.title;
    }
  }

  setMode(newMode) {
    if (this.mode === newMode) return;
    this.mode = newMode;
    this.targetMorph = newMode === 'gallery' ? 1 : 0;

    if (newMode === 'tree') {
      this.unfocusCard();
      this.targetDistance = this._getDefaultDistance('tree');
      // ✊ FIST: Launch high-energy Gravity Vortex Implosion + Bottom-to-Top Tree Ignition Wave!
      this.transition = {
        active: true,
        type: 'implode',
        time: 0,
        duration: 1.45,
        ignitionTriggered: false,
      };
      this.targetYaw -= 1.05; // Dramatic reverse-vortex rotational whip
      this.snow.triggerBlizzard();
    } else {
      this.targetDistance = this._getDefaultDistance('gallery');
      // 🖐 OPEN PALM: Launch Anticipation Inhale -> Supernova Shockwave Burst -> Staggered Polaroid Fan-Out!
      this.transition = {
        active: true,
        type: 'explode',
        time: 0,
        duration: 1.55,
        shockTriggered: false,
      };
      this.targetYaw += 1.15; // Sweeping heroic galaxy reveal spin
    }

    if (this.callbacks.onModeChange) {
      this.callbacks.onModeChange(newMode);
    }
  }

  triggerWaveMagic() {
    this.snow.triggerBlizzard();
    this.fireworks.launchSalvo(5);
  }

  triggerSantaSleigh() {
    this.propsSystem.triggerSantaFlyby();
  }

  cycleTheme() {
    this.themeIndex = (this.themeIndex + 1) % THEMES.length;
    const theme = THEMES[this.themeIndex];
    if (this.callbacks.onThemeChange) {
      this.callbacks.onThemeChange(theme);
    }
    return theme;
  }

  triggerBlessingMagic() {
    this.propsSystem.triggerBlessingBurst();
    this.fireworks.launchSalvo(3);
  }

  focusCard(index) {
    if (index < 0 || index >= this.photoCards.length) return;
    if (this.mode !== 'gallery') {
      this.setMode('gallery');
    }
    this.focusedCardIndex = index;
    if (this.callbacks.onFocusChange) {
      this.callbacks.onFocusChange(this.photoCards[index].title, index);
    }
  }

  focusFrontCard() {
    if (this.mode !== 'gallery') {
      this.setMode('gallery');
    }
    // Find card currently closest to camera
    let bestIdx = 0;
    let bestDist = Infinity;
    const worldPos = new THREE.Vector3();
    for (let i = 0; i < this.photoCards.length; i++) {
      this.photoCards[i].group.getWorldPosition(worldPos);
      const d = worldPos.distanceTo(this.camera.position);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    this.focusCard(bestIdx);
  }

  unfocusCard() {
    if (this.focusedCardIndex === -1) return;
    this.focusedCardIndex = -1;
    if (this.callbacks.onFocusChange) {
      this.callbacks.onFocusChange(null, -1);
    }
  }

  setHandOrbit(normX, normY) {
    this.handControlActive = true;
    // Map normalized palm position (0..1) into lush orbital control
    const mappedYaw = (0.5 - normX) * Math.PI * 2.4;
    const mappedPitch = (normY - 0.5) * 0.72;
    this.targetYaw = mappedYaw;
    this.targetPitch = THREE.MathUtils.clamp(mappedPitch, -0.34, 0.44);
  }

  clearHandOrbit() {
    this.handControlActive = false;
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      dom.setPointerCapture?.(e.pointerId);
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 1) {
        this.isPointerDragging = true;
        this.pointerMoved = false;
        this.wasPinching = false;
        this.lastPointer.x = e.clientX;
        this.lastPointer.y = e.clientY;
      } else if (this.activePointers.size === 2) {
        this.isPointerDragging = false;
        this.wasPinching = true;
        const pts = Array.from(this.activePointers.values());
        this.pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        this.pinchStartCameraDist = this.targetDistance;
      }
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (this.activePointers.size === 2) {
        const pts = Array.from(this.activePointers.values());
        const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
        if (this.pinchStartDist > 10) {
          const ratio = this.pinchStartDist / Math.max(dist, 10);
          this.targetDistance = THREE.MathUtils.clamp(this.pinchStartCameraDist * ratio, 10.5, 36);
        }
        return;
      }

      if (!this.isPointerDragging) return;
      const dx = e.clientX - this.lastPointer.x;
      const dy = e.clientY - this.lastPointer.y;
      if (Math.abs(dx) + Math.abs(dy) > 5) this.pointerMoved = true;

      const sensitivity = this.isPortrait ? 0.0085 : 0.0068;
      this.targetYaw += dx * sensitivity;
      this.targetPitch = THREE.MathUtils.clamp(this.targetPitch + dy * 0.0046, -0.35, 0.48);
      this.lastPointer.x = e.clientX;
      this.lastPointer.y = e.clientY;
    });

    const handlePointerEnd = (e) => {
      if (!this.activePointers.has(e.pointerId)) return;
      this.activePointers.delete(e.pointerId);

      if (this.activePointers.size === 1) {
        // Seamlessly continue single-finger orbit after lifting one pinch finger
        const remaining = Array.from(this.activePointers.values())[0];
        this.lastPointer.x = remaining.x;
        this.lastPointer.y = remaining.y;
        this.isPointerDragging = true;
        return;
      }

      if (this.activePointers.size === 0) {
        const shouldTap = this.isPointerDragging && !this.pointerMoved && !this.wasPinching;
        this.isPointerDragging = false;
        this.wasPinching = false;
        if (shouldTap) {
          this._handleCanvasClick(e.clientX, e.clientY);
        }
      }
    };

    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);

    dom.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        this.targetDistance = THREE.MathUtils.clamp(this.targetDistance + e.deltaY * 0.01, 10.5, 36);
      },
      { passive: false }
    );

    window.addEventListener('resize', () => this._onResize());
  }

  _handleCanvasClick(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.photoMeshes, false);

    if (hits.length > 0) {
      const idx = hits[0].object.userData.cardIndex;
      if (this.focusedCardIndex === idx) {
        this.unfocusCard();
      } else {
        this.focusCard(idx);
      }
    } else if (this.focusedCardIndex !== -1) {
      this.unfocusCard();
    }
  }

  _onResize() {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const prevPortrait = this.isPortrait;
    this.isPortrait = height > width;

    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();

    this.worldPivot.position.y = this.isPortrait ? 0.25 : 0.0;
    this.targetDistance = this._getDefaultDistance(this.mode);

    const ratio = Math.min(window.devicePixelRatio, 2);
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(ratio);
    this.composer.setSize(width, height);
    this.bloomPass.resolution.set(width, height);

    this.treeUniforms.uPixelRatio.value = ratio;
    this.ribbonUniforms.uPixelRatio.value = ratio;
    this.bgStarUniforms.uPixelRatio.value = ratio;
    this.snow.setPixelRatio(ratio);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;

    // --- CINEMATIC 2-SECOND "WHOA!" TRANSITION DIRECTOR ---
    let burstAmount = 0;
    let targetFov = this.baseFov;
    let targetBloom = this.baseBloomStrength;
    let ignitionY = -20.0;
    let ignitionStrength = 0.0;
    let starNovaBoost = 0.0;

    if (this.transition.active) {
      this.transition.time += dt;
      const p = Math.min(1, this.transition.time / this.transition.duration);

      if (this.transition.type === 'explode') {
        // 🖐 OPEN PALM: 0..0.11 Inhale anticipation -> 0.11..0.68 Supernova radial burst + overshoot -> 0.68..1.0 Settle
        if (p < 0.11) {
          const k = p / 0.11;
          this.morph = -0.14 * Math.sin(k * Math.PI * 0.5);
          targetFov = this.baseFov - 3.5 * k;
          targetBloom = this.baseBloomStrength + 0.35 * k;
          starNovaBoost = k * 0.55;
        } else {
          if (!this.transition.shockTriggered) {
            this.transition.shockTriggered = true;
            this.cameraShake = 0.34;
            this.treeCoreLight.intensity = 15.0;
            this._triggerShockwave({
              y: 0.25,
              vertical: true,
              maxScale: 15,
              colorA: '#fff2c2',
              colorB: '#5ef2be',
              duration: 0.9,
            });
          }
          const k = (p - 0.11) / 0.89;
          // Explosive ease-out with dramatic radial overshoot (peaks at 1.13 then settles cleanly to 1.0)
          const explodeEase = 1 - Math.pow(1 - k, 3.8);
          const overshoot = Math.sin(k * Math.PI) * Math.pow(1 - k, 1.3) * 0.22;
          this.morph = -0.14 * Math.pow(1 - k, 5) + explodeEase + overshoot;
          burstAmount = Math.sin(k * Math.PI) * Math.pow(1 - k, 0.7) * 1.35;
          targetFov = this.baseFov + Math.sin(k * Math.PI) * Math.pow(1 - k, 1.2) * 10.5;
          targetBloom = this.baseBloomStrength + Math.pow(1 - k, 2.2) * 0.68;
          starNovaBoost = Math.pow(1 - k, 2.0) * 0.8;
        }
      } else if (this.transition.type === 'implode') {
        // ✊ FIST: 0..0.46 Fast swirling black-hole suction -> 0.46..1.0 Lock-in ripple + bottom-to-top golden ignition wave!
        if (p < 0.46) {
          const k = p / 0.46;
          const pullEase = Math.pow(k, 2.25);
          this.morph = 1.0 - pullEase * 1.07; // slight tight squeeze at lock-in (-0.07)
          burstAmount = -Math.sin(k * Math.PI) * 1.5; // reverse high-speed spiral vortex!
          targetFov = this.baseFov - Math.sin(k * Math.PI * 0.5) * 5.8;
          targetBloom = this.baseBloomStrength + k * 0.28;
        } else {
          if (!this.transition.ignitionTriggered) {
            this.transition.ignitionTriggered = true;
            this.cameraShake = 0.28;
            this.treeCoreLight.intensity = 12.0;
            this.topperLight.intensity = 14.0;
            this._triggerShockwave({
              y: -5.65,
              maxScale: 14.5,
              colorA: '#ffe48f',
              colorB: '#f0b849',
              duration: 0.85,
            });
          }
          const k = (p - 0.46) / 0.54;
          // Crisp spring settle from -0.07 -> 0.0
          this.morph = -0.07 * Math.pow(1 - k, 2.4) * Math.cos(k * Math.PI * 1.5);
          // Rising golden energy wave sweeps bottom (-6.0) to Star Topper (+7.0)!
          ignitionY = THREE.MathUtils.lerp(-6.2, 7.2, Math.pow(k, 0.85));
          ignitionStrength = Math.sin(k * Math.PI) * 1.35;
          targetFov = this.baseFov + Math.sin(k * Math.PI) * Math.pow(1 - k, 1.5) * 4.2;
          targetBloom = this.baseBloomStrength + Math.sin(k * Math.PI) * 0.55;
          // Star topper flares brilliantly right as ignition wave reaches the apex!
          starNovaBoost = Math.exp(-Math.pow((k - 0.72) * 5.5, 2)) * 1.35;
        }
      }

      if (p >= 1) {
        this.transition.active = false;
        this.morph = this.targetMorph;
      }
    } else {
      this.morph = THREE.MathUtils.lerp(this.morph, this.targetMorph, 1 - Math.exp(-dt * 4.5));
    }

    // Smooth FOV speed-warp, Bloom surge, and light flash decay
    const nextFov = THREE.MathUtils.lerp(this.camera.fov, targetFov, 1 - Math.exp(-dt * 9.0));
    if (Math.abs(nextFov - this.camera.fov) > 0.01) {
      this.camera.fov = nextFov;
      this.camera.updateProjectionMatrix();
    }
    this.bloomPass.strength = THREE.MathUtils.lerp(this.bloomPass.strength, targetBloom, 1 - Math.exp(-dt * 8.0));
    this.treeCoreLight.intensity = THREE.MathUtils.lerp(this.treeCoreLight.intensity, 4.2, 1 - Math.exp(-dt * 4.2));
    this.topperLight.intensity = THREE.MathUtils.lerp(this.topperLight.intensity, 5.0 + starNovaBoost * 8.0, 1 - Math.exp(-dt * 6.0));
    this.cameraShake = Math.max(0, this.cameraShake - dt * 1.15);

    // Update 3D shockwave ring expansion
    if (this.shockwaveState?.active) {
      this.shockwaveState.time += dt;
      const sp = Math.min(1, this.shockwaveState.time / this.shockwaveState.duration);
      const easeOut = 1 - Math.pow(1 - sp, 3.0);
      this.shockwaveMesh.scale.setScalar(0.5 + easeOut * this.shockwaveState.maxScale);
      this.shockwaveUniforms.uProgress.value = sp;
      this.shockwaveUniforms.uOpacity.value = Math.pow(1 - sp, 1.7);
      if (sp >= 1) {
        this.shockwaveState.active = false;
        this.shockwaveMesh.visible = false;
      }
    }

    // Gentle auto rotation when neither dragging nor tracking hand nor focusing a photo
    if (!this.isPointerDragging && !this.handControlActive && this.focusedCardIndex === -1) {
      this.targetYaw += dt * (this.mode === 'tree' ? this.autoRotateSpeed : 0.14);
    }

    this.currentYaw = THREE.MathUtils.lerp(this.currentYaw, this.targetYaw, 1 - Math.exp(-dt * 5.2));
    this.currentPitch = THREE.MathUtils.lerp(this.currentPitch, this.targetPitch, 1 - Math.exp(-dt * 4.5));
    this.currentDistance = THREE.MathUtils.lerp(this.currentDistance, this.targetDistance, 1 - Math.exp(-dt * 4.4));

    this.worldPivot.rotation.y = this.currentYaw;
    const shakeX = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    const shakeY = this.cameraShake > 0 ? (Math.random() - 0.5) * this.cameraShake : 0;
    this.camera.position.set(
      shakeX,
      1.35 + Math.sin(this.currentPitch) * 7.2 + shakeY,
      this.currentDistance
    );
    this.camera.lookAt(0, 0.25, 0);

    // Update shaders
    this.treeUniforms.uTime.value = elapsed;
    this.treeUniforms.uMorph.value = this.morph;
    this.treeUniforms.uBurst.value = burstAmount;
    this.treeUniforms.uIgnitionY.value = ignitionY;
    this.treeUniforms.uIgnitionStrength.value = ignitionStrength;
    this.ribbonUniforms.uTime.value = elapsed;
    this.ribbonUniforms.uMorph.value = this.morph;
    this.ribbonUniforms.uBurst.value = burstAmount;
    this.bgStarUniforms.uTime.value = elapsed;
    this.bgStars.rotation.y = elapsed * 0.015;

    const clampedMorph = THREE.MathUtils.clamp(this.morph, 0, 1);

    // Floor glow fades softly when opening into starfield
    this.floorRing.material.opacity = 0.45 * (1 - clampedMorph * 0.8);
    this.floorRing.rotation.y = -elapsed * 0.12;

    // Update crowning star topper (flares brilliantly on supernova & tree ignition!)
    this.starGroup.position.y = THREE.MathUtils.lerp(5.95, 4.4, clampedMorph) + Math.sin(elapsed * 2.0) * 0.1;
    this.starMesh.rotation.y = elapsed * (0.9 + Math.abs(burstAmount) * 3.5);
    const starPulse = 1 + Math.sin(elapsed * 3.2) * 0.06 + starNovaBoost * 0.65;
    this.starMesh.scale.setScalar(starPulse * (1 - clampedMorph * 0.5));
    this.starHalo.scale.setScalar((2.3 + Math.sin(elapsed * 2.6) * 0.25 + starNovaBoost * 3.4) * (1 - clampedMorph * 0.5));

    // Update instanced metallic ornaments (swirl dynamically with burstAmount!)
    const tempPos = new THREE.Vector3();
    const ornamentFocusShrink = this.focusedCardIndex !== -1 ? 0.45 : 1.0;
    const ornSwirl = burstAmount * 1.9;
    const ornCs = Math.cos(ornSwirl);
    const ornSn = Math.sin(ornSwirl);
    for (let i = 0; i < this.ornamentData.length; i++) {
      const o = this.ornamentData[i];
      tempPos.lerpVectors(o.treePos, o.galaxyPos, clampedMorph);
      if (Math.abs(ornSwirl) > 0.01) {
        const ox = tempPos.x;
        const oz = tempPos.z;
        tempPos.x = (ox * ornCs - oz * ornSn) * (1 + Math.abs(burstAmount) * 0.18);
        tempPos.z = (ox * ornSn + oz * ornCs) * (1 + Math.abs(burstAmount) * 0.18);
      }
      tempPos.y += Math.sin(elapsed * 1.4 + o.phase) * (0.04 + clampedMorph * 0.14);
      this._dummy.position.copy(tempPos);
      this._dummy.scale.setScalar(o.scale * (1 - clampedMorph * 0.22) * ornamentFocusShrink);
      this._dummy.rotation.set(elapsed * 0.4 + o.phase, elapsed * 0.6, 0);
      this._dummy.updateMatrix();
      this.ornamentMesh.setMatrixAt(i, this._dummy.matrix);
    }
    this.ornamentMesh.instanceMatrix.needsUpdate = true;

    // Update 16 floating Polaroid photo cards (staggered magician-card fan-out & spiral swoop!)
    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);
    const camUp = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const focusDist = this.isPortrait ? 7.4 : 5.9;
    const focusLift = this.isPortrait ? 0.35 : 0.22;
    const focusLocalTarget = this.camera.position
      .clone()
      .addScaledVector(camDir, focusDist)
      .addScaledVector(camUp, focusLift);
    this.worldPivot.worldToLocal(focusLocalTarget);

    for (let i = 0; i < this.photoCards.length; i++) {
      const card = this.photoCards[i];
      const isFocused = i === this.focusedCardIndex;

      let targetPos;
      let targetScale;

      if (isFocused) {
        targetPos = focusLocalTarget;
        targetScale = this.isPortrait ? 1.04 : 1.12;
      } else {
        // Stagger each Polaroid slightly so the 16 cards sweep out like a cascading 3D fan!
        const stagger = (i / this.photoCards.length) * 0.22;
        const cardT = THREE.MathUtils.clamp((clampedMorph - stagger * 0.5) / (1 - stagger * 0.5), 0, 1);
        targetPos = tempPos.lerpVectors(card.treePos, card.galaxyPos, cardT).clone();

        // Add sweeping curved orbital arc mid-flight
        const flightArc = Math.sin(cardT * Math.PI);
        if (flightArc > 0.01) {
          const arcAngle = flightArc * 1.25 * (this.mode === 'gallery' ? 1 : -1);
          const ac = Math.cos(arcAngle);
          const as = Math.sin(arcAngle);
          const tx = targetPos.x;
          const tz = targetPos.z;
          targetPos.x = (tx * ac - tz * as) * (1 + flightArc * 0.24);
          targetPos.z = (tx * as + tz * ac) * (1 + flightArc * 0.24);
          targetPos.y += flightArc * 1.1 * (i % 2 === 0 ? 1 : -0.6);
        }

        targetPos.y += Math.sin(elapsed * 1.15 + card.phase) * (0.06 + clampedMorph * 0.22);
        // Photos hide inside the tree and burst out as the reveal (no edge-on slivers in tree mode)
        targetScale = Math.pow(cardT, 0.7) * (1 + flightArc * 0.16);
        if (this.focusedCardIndex !== -1) {
          targetScale *= 0.8;
        }
      }

      card.currentPos.lerp(targetPos, 1 - Math.exp(-dt * (isFocused ? 6.5 : 8.5)));
      card.currentScale = THREE.MathUtils.lerp(card.currentScale, targetScale, 1 - Math.exp(-dt * 8.0));

      card.group.position.copy(card.currentPos);
      card.group.scale.setScalar(Math.max(0.001, card.currentScale));
      card.group.visible = card.currentScale > 0.02;

      if (isFocused) {
        card.group.lookAt(this.camera.position);
      } else if (clampedMorph > 0.35) {
        card.group.lookAt(0, card.currentPos.y, 0);
        card.group.rotateY(Math.PI);
      } else {
        card.group.rotation.set(0.08, -card.treeAngle + Math.PI / 2, Math.sin(elapsed + card.phase) * 0.06);
      }
    }

    // Smooth theme color transitions
    const activeTheme = THEMES[this.themeIndex];
    const themeLerp = 1 - Math.exp(-dt * 3.2);
    this.treeUniforms.uTint.value.lerp(activeTheme.treeTint, themeLerp);
    this.ribbonUniforms.uRibbonColor.value.lerp(activeTheme.ribbonTint, themeLerp);
    this.rimLight.color.lerp(activeTheme.rimLight, themeLerp);
    this.treeCoreLight.color.lerp(activeTheme.coreLight, themeLerp);
    this.backdropAuraMat.color.lerp(activeTheme.haloColor, themeLerp);
    this.currentBgColor.lerp(new THREE.Color(activeTheme.bgHex), themeLerp);
    this.renderer.setClearColor(this.currentBgColor, 1);
    this.scene.fog.color.copy(this.currentBgColor);

    // Update 3D Christmas props, Santa sleigh, snow & fireworks
    this.propsSystem.update(dt, elapsed, clampedMorph, this.focusedCardIndex !== -1);
    this.snow.update(dt, elapsed);
    this.fireworks.update(dt);

    // Render with UnrealBloom post-processing
    this.composer.render();
  }
}
