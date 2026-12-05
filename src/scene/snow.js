import * as THREE from 'three';

export class SnowSystem {
  constructor(count = 3200) {
    this.count = count;
    this.blizzardIntensity = 0;

    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const speeds = new Float32Array(count);
    const phases = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 46;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 34 + 4;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 46;
      scales[i] = 0.55 + Math.random() * 1.45;
      speeds[i] = 0.75 + Math.random() * 1.45;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geometry.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geometry.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    this.uniforms = {
      uTime: { value: 0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
      uBlizzard: { value: 0 },
    };

    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: /* glsl */ `
        attribute float aScale;
        attribute float aSpeed;
        attribute float aPhase;

        uniform float uTime;
        uniform float uPixelRatio;
        uniform float uBlizzard;

        varying float vAlpha;
        varying float vWarmth;

        void main() {
          vec3 pos = position;
          float fallSpeed = aSpeed * (1.2 + uBlizzard * 3.6);
          pos.y = mod(pos.y - uTime * fallSpeed + 14.0, 34.0) - 12.0;

          // Swirling vortex during wave blizzard
          float swirlAngle = uBlizzard * 1.9 * sin(uTime * 0.9 + aPhase + pos.y * 0.14);
          float c = cos(swirlAngle);
          float s = sin(swirlAngle);
          vec2 swirled = vec2(pos.x * c - pos.z * s, pos.x * s + pos.z * c);
          pos.x = mix(pos.x, swirled.x, clamp(uBlizzard * 0.7, 0.0, 1.0));
          pos.z = mix(pos.z, swirled.y, clamp(uBlizzard * 0.7, 0.0, 1.0));

          pos.x += sin(uTime * 0.65 + aPhase) * (0.65 + uBlizzard * 1.9);
          pos.z += cos(uTime * 0.55 + aPhase * 1.3) * (0.65 + uBlizzard * 1.9);

          vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aScale * (44.0 + uBlizzard * 24.0) * uPixelRatio * (1.0 / -mvPosition.z);

          float twinkle = 0.62 + 0.38 * sin(uTime * 2.8 + aPhase * 3.0);
          vAlpha = twinkle * (0.58 + uBlizzard * 0.35);
          vWarmth = fract(aPhase * 1.73) * uBlizzard;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vAlpha;
        varying float vWarmth;

        void main() {
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float soft = pow(1.0 - dist * 2.0, 2.2);
          vec3 snowCol = mix(vec3(0.88, 0.95, 1.0), vec3(1.0, 0.9, 0.68), vWarmth * 0.65);
          gl_FragColor = vec4(snowCol, soft * vAlpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    this.points = new THREE.Points(geometry, material);
    this.points.frustumCulled = false;
  }

  triggerBlizzard() {
    this.blizzardIntensity = 1.0;
  }

  update(dt, elapsed) {
    this.blizzardIntensity = Math.max(0, this.blizzardIntensity - dt * 0.24);
    this.uniforms.uTime.value = elapsed;
    this.uniforms.uBlizzard.value = this.blizzardIntensity;
  }

  setPixelRatio(ratio) {
    this.uniforms.uPixelRatio.value = Math.min(ratio, 2);
  }
}
