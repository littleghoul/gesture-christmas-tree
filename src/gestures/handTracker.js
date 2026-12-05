import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';

const HAND_CONNECTIONS = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

function dist2D(a, b) {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export class HandGestureTracker {
  constructor({ videoEl, canvasEl, onGesture, onHandMove, onHandLost, onStatus }) {
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.onGesture = onGesture;
    this.onHandMove = onHandMove;
    this.onHandLost = onHandLost;
    this.onStatus = onStatus;

    this.landmarker = null;
    this.stream = null;
    this.running = false;
    this.rafId = null;
    this.lastVideoTime = -1;

    // Stability & gesture debouncing
    this.xHistory = [];
    this.lastWaveTime = 0;
    this.lastPinchTime = 0;
    this.pendingPose = null;
    this.pendingPoseFrames = 0;
    this.stablePose = null;
    this.smoothedPalm = { x: 0.5, y: 0.5 };
    this.handPresent = false;
  }

  async start() {
    if (this.running) return;

    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      const message = '手机调用摄像头需要 HTTPS 安全链接，请使用 HTTPS 地址打开（触屏旋转与按钮可正常使用）';
      this.onStatus?.('error', message);
      throw new Error(message);
    }

    this.onStatus?.('loading', '正在加载本地手势模型…');

    try {
      if (!this.landmarker) {
        const baseUrl = new URL('./', document.baseURI).href;
        const wasmPath = `${baseUrl}mediapipe/wasm`;
        const modelPath = `${baseUrl}mediapipe/hand_landmarker.task`;
        const vision = await FilesetResolver.forVisionTasks(wasmPath);
        try {
          this.landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: modelPath,
              delegate: 'GPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.55,
            minHandPresenceConfidence: 0.55,
            minTrackingConfidence: 0.5,
          });
        } catch {
          // Graceful fallback to CPU delegate if WebGL GPU delegate unavailable
          this.landmarker = await HandLandmarker.createFromOptions(vision, {
            baseOptions: {
              modelAssetPath: modelPath,
              delegate: 'CPU',
            },
            runningMode: 'VIDEO',
            numHands: 1,
            minHandDetectionConfidence: 0.55,
            minHandPresenceConfidence: 0.55,
            minTrackingConfidence: 0.5,
          });
        }
      }

      this.onStatus?.('loading', '请求摄像头权限中…');
      const isPortrait = window.innerHeight > window.innerWidth;
      this.stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: isPortrait ? 480 : 640 },
          height: { ideal: isPortrait ? 640 : 480 },
          facingMode: 'user',
        },
        audio: false,
      });

      this.videoEl.srcObject = this.stream;
      this.videoEl.playsInline = true;
      this.videoEl.muted = true;
      await this.videoEl.play();

      this.canvasEl.width = this.videoEl.videoWidth || 640;
      this.canvasEl.height = this.videoEl.videoHeight || 480;

      this.running = true;
      this.onStatus?.('live', '手势追踪已就绪 · 请举起单手');
      this._loop();
    } catch (err) {
      this.stop();
      const message =
        err?.name === 'NotAllowedError'
          ? '摄像头权限被拒绝，请在浏览器地址栏允许访问'
          : err?.name === 'NotFoundError'
            ? '未检测到可用摄像头，可直接用鼠标/键盘体验'
            : `手势引擎启动失败：${err?.message || '请检查摄像头'}`;
      this.onStatus?.('error', message);
      throw err;
    }
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach((t) => t.stop());
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.srcObject = null;
    }
    this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
    this.xHistory = [];
    this.handPresent = false;
    this.onHandLost?.();
    this.onStatus?.('idle', '鼠标交互中 · 可开启摄像头');
  }

  _loop() {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(() => this._loop());

    if (this.videoEl.readyState < 2) return;
    if (this.videoEl.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = this.videoEl.currentTime;

    const now = performance.now();
    const result = this.landmarker.detectForVideo(this.videoEl, now);

    this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);

    if (result.landmarks && result.landmarks.length > 0) {
      const lm = result.landmarks[0];
      this.handPresent = true;
      this._drawGoldenSkeleton(lm);
      this._analyzeLandmarks(lm, now);
    } else {
      if (this.handPresent) {
        this.handPresent = false;
        this.xHistory = [];
        this.pendingPose = null;
        this.pendingPoseFrames = 0;
        this.onHandLost?.();
      }
    }
  }

  _analyzeLandmarks(lm, now) {
    const wrist = lm[0];
    const palmCenter = {
      x: (lm[0].x + lm[5].x + lm[9].x + lm[13].x + lm[17].x) / 5,
      y: (lm[0].y + lm[5].y + lm[9].y + lm[13].y + lm[17].y) / 5,
    };

    // Smooth palm coordinates for silky 3D camera orbit
    this.smoothedPalm.x += (palmCenter.x - this.smoothedPalm.x) * 0.24;
    this.smoothedPalm.y += (palmCenter.y - this.smoothedPalm.y) * 0.24;
    this.onHandMove?.(this.smoothedPalm.x, this.smoothedPalm.y);

    // 1. Wave detection (rapid horizontal motion / oscillation)
    this.xHistory.push({ x: palmCenter.x, t: now });
    while (this.xHistory.length > 0 && now - this.xHistory[0].t > 560) {
      this.xHistory.shift();
    }

    if (this.xHistory.length >= 6 && now - this.lastWaveTime > 1550) {
      let totalTravel = 0;
      let reversals = 0;
      let lastDir = 0;
      for (let i = 1; i < this.xHistory.length; i++) {
        const dx = this.xHistory[i].x - this.xHistory[i - 1].x;
        if (Math.abs(dx) > 0.012) {
          totalTravel += Math.abs(dx);
          const dir = Math.sign(dx);
          if (lastDir !== 0 && dir !== lastDir) {
            reversals++;
          }
          lastDir = dir;
        }
      }

      const span =
        Math.max(...this.xHistory.map((p) => p.x)) - Math.min(...this.xHistory.map((p) => p.x));
      if ((reversals >= 2 && totalTravel > 0.26) || (span > 0.36 && totalTravel > 0.4)) {
        this.lastWaveTime = now;
        this.xHistory = [];
        this.onGesture?.('wave');
        return;
      }
    }

    // 2. Finger extension count (orientation-invariant wrist-ratio check)
    const handScale = Math.max(dist2D(wrist, lm[9]), 0.06);
    const fingers = [
      { tip: 8, pip: 6 },
      { tip: 12, pip: 10 },
      { tip: 16, pip: 14 },
      { tip: 20, pip: 18 },
    ];

    let extended = 0;
    for (const f of fingers) {
      const tipDist = dist2D(lm[f.tip], wrist);
      const pipDist = dist2D(lm[f.pip], wrist);
      if (tipDist > pipDist * 1.16) extended++;
    }

    // Thumb check
    const thumbOpen = dist2D(lm[4], lm[17]) > dist2D(lm[3], lm[17]) * 1.12;
    if (thumbOpen) extended++;

    // 3. Pinch check (thumb tip & index tip close together, while middle/ring remain open)
    const pinchDist = dist2D(lm[4], lm[8]) / handScale;
    const isPinch = pinchDist < 0.34 && extended >= 2;

    if (isPinch) {
      if (now - this.lastPinchTime > 1200) {
        this.lastPinchTime = now;
        this.onGesture?.('pinch');
      }
      return;
    }

    // 4. Static pose: Fist vs Open Palm (debounced over 5 frames)
    let pose = null;
    if (extended <= 1) pose = 'fist';
    else if (extended >= 4) pose = 'open';

    if (pose && pose === this.pendingPose) {
      this.pendingPoseFrames++;
      if (this.pendingPoseFrames === 5 && this.stablePose !== pose) {
        this.stablePose = pose;
        this.onGesture?.(pose);
      }
    } else {
      this.pendingPose = pose;
      this.pendingPoseFrames = 1;
    }
  }

  _drawGoldenSkeleton(lm) {
    const ctx = this.ctx;
    const w = this.canvasEl.width;
    const h = this.canvasEl.height;

    ctx.save();
    // Luminous gold bones
    ctx.strokeStyle = 'rgba(250, 224, 154, 0.85)';
    ctx.lineWidth = 2.4;
    ctx.shadowColor = 'rgba(255, 206, 102, 0.85)';
    ctx.shadowBlur = 10;

    for (const [a, b] of HAND_CONNECTIONS) {
      ctx.beginPath();
      ctx.moveTo(lm[a].x * w, lm[a].y * h);
      ctx.lineTo(lm[b].x * w, lm[b].y * h);
      ctx.stroke();
    }

    // Joint dots with brighter fingertip auras
    const tips = new Set([4, 8, 12, 16, 20]);
    for (let i = 0; i < lm.length; i++) {
      const x = lm[i].x * w;
      const y = lm[i].y * h;
      const isTip = tips.has(i);
      ctx.fillStyle = isTip ? '#fff7dc' : '#f3c669';
      ctx.beginPath();
      ctx.arc(x, y, isTip ? 5.2 : 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
