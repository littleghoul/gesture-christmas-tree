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

function isMobileBrowser() {
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) ||
    ('ontouchstart' in window && navigator.maxTouchPoints > 0 && Math.min(window.innerWidth, window.innerHeight) <= 1024);
}

export class HandGestureTracker {
  constructor({ videoEl, canvasEl, onGesture, onHandMove, onHandLost, onStatus, onTelemetry, onProgress }) {
    this.videoEl = videoEl;
    this.canvasEl = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.onGesture = onGesture;
    this.onHandMove = onHandMove;
    this.onHandLost = onHandLost;
    this.onStatus = onStatus;
    this.onTelemetry = onTelemetry;
    this.onProgress = onProgress;

    this.landmarker = null;
    this.activeDelegate = null;
    this.stream = null;
    this.running = false;
    this.rafId = null;
    this.lastVideoTime = -1;
    this.lastDetectTs = 0;
    this.consecutiveErrors = 0;

    // Stability & gesture debouncing
    this.xHistory = [];
    this.lastWaveTime = 0;
    this.lastPinchTime = 0;
    this.lastActionTime = { peace: 0, thumbs_up: 0, love: 0 };
    this.pendingPose = null;
    this.pendingPoseFrames = 0;
    this.stablePose = null;
    this.smoothedPalm = { x: 0.5, y: 0.5 };
    this.handPresent = false;
  }

  async _fetchWithProgress(url, onChunk) {
    const res = await fetch(url);
    if (!res.ok) {
      throw new Error(`资源下载失败 (${res.status}): ${url}`);
    }
    const contentLength = Number(res.headers.get('content-length') || 0);
    if (!res.body || !res.body.getReader) {
      const buf = new Uint8Array(await res.arrayBuffer());
      onChunk?.(buf.byteLength, buf.byteLength);
      return buf;
    }

    const reader = res.body.getReader();
    const chunks = [];
    let loaded = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      loaded += value.byteLength;
      onChunk?.(loaded, contentLength);
    }

    const combined = new Uint8Array(loaded);
    let offset = 0;
    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return combined;
  }

  async _createLandmarker(forceCpu = false) {
    const baseUrl = new URL('./', document.baseURI).href;
    const wasmPath = `${baseUrl}mediapipe/wasm`;
    const modelPath = `${baseUrl}mediapipe/hand_landmarker.task`;

    // Stage 1 (5% -> 58%): Pre-fetch WASM engine into browser cache with real byte progress
    this.onProgress?.({
      visible: true,
      percent: 6,
      stage: '1/3 下载手势识别引擎 (WASM)',
      detail: '连接服务器中…',
    });

    try {
      await this._fetchWithProgress(`${wasmPath}/vision_wasm_internal.wasm`, (loaded, total) => {
        const estTotal = total || 14936533;
        const frac = Math.min(loaded / estTotal, 1);
        const pct = Math.round(6 + frac * 52);
        const mbLoaded = (loaded / 1048576).toFixed(1);
        const mbTotal = (estTotal / 1048576).toFixed(1);
        this.onProgress?.({
          visible: true,
          percent: pct,
          stage: '1/3 下载手势识别引擎 (WASM)',
          detail: `${mbLoaded} / ${mbTotal} MB`,
        });
      });
    } catch {
      // Fallback cleanly if pre-fetch is interrupted; FilesetResolver will still fetch
    }

    // Stage 2 (58% -> 90%): Download hand_landmarker.task directly into memory buffer (no double fetch!)
    this.onProgress?.({
      visible: true,
      percent: 58,
      stage: '2/3 下载五指识别模型',
      detail: '0.0 / 7.5 MB',
    });

    const modelBuffer = await this._fetchWithProgress(modelPath, (loaded, total) => {
      const estTotal = total || 7819105;
      const frac = Math.min(loaded / estTotal, 1);
      const pct = Math.round(58 + frac * 32);
      const mbLoaded = (loaded / 1048576).toFixed(1);
      const mbTotal = (estTotal / 1048576).toFixed(1);
      this.onProgress?.({
        visible: true,
        percent: pct,
        stage: '2/3 下载五指识别模型',
        detail: `${mbLoaded} / ${mbTotal} MB`,
      });
    });

    // Stage 3 (90% -> 100%): Compile WASM & initialize HandLandmarker
    this.onProgress?.({
      visible: true,
      percent: 93,
      stage: '3/3 初始化手势推理引擎…',
      detail: '正在唤醒五指骨架追踪',
    });

    const vision = await FilesetResolver.forVisionTasks(wasmPath);

    // Mobile browsers frequently conflict when MediaPipe GPU delegate shares WebGL2 with Three.js bloom.
    // Flagship mobile CPUs run WASM SIMD single-hand inference at 30-60 FPS cleanly with zero WebGL conflict.
    const preferCpu = forceCpu || isMobileBrowser();
    const delegates = preferCpu ? ['CPU'] : ['GPU', 'CPU'];

    let lastErr = null;
    for (const delegate of delegates) {
      try {
        const instance = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetBuffer: modelBuffer,
            delegate,
          },
          runningMode: 'VIDEO',
          numHands: 1,
          minHandDetectionConfidence: 0.38,
          minHandPresenceConfidence: 0.38,
          minTrackingConfidence: 0.38,
        });
        this.activeDelegate = delegate;
        this.onProgress?.({
          visible: true,
          percent: 100,
          stage: '手势引擎已就绪',
          detail: `推理模式: ${delegate} · 请伸出手掌`,
        });
        setTimeout(() => this.onProgress?.({ visible: false }), 650);
        return instance;
      } catch (err) {
        lastErr = err;
      }
    }
    this.onProgress?.({ visible: false });
    throw lastErr || new Error('无法初始化手势模型');
  }

  async start(onCameraOpened) {
    if (this.running) return;

    if (!window.isSecureContext || !navigator.mediaDevices?.getUserMedia) {
      const message = '手机调用摄像头需要 HTTPS 安全链接（触屏旋转与按钮可正常使用）';
      this.onStatus?.('error', message);
      throw new Error(message);
    }

    try {
      // STEP 1: Open camera IMMEDIATELY inside user click gesture (critical for iOS Safari / Android Chrome!)
      this.onStatus?.('loading', '正在开启前置摄像头…');
      const isPortrait = window.innerHeight > window.innerWidth;

      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: isPortrait ? 480 : 640 },
            height: { ideal: isPortrait ? 640 : 480 },
            facingMode: { ideal: 'user' },
          },
          audio: false,
        });
      } catch {
        // Ultra-compatible fallback without resolution constraints
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user' },
          audio: false,
        });
      }

      this.videoEl.srcObject = this.stream;
      this.videoEl.playsInline = true;
      this.videoEl.muted = true;
      this.videoEl.setAttribute('playsinline', 'true');
      this.videoEl.setAttribute('webkit-playsinline', 'true');
      await this.videoEl.play();

      // Show PiP preview right away so user never feels stuck!
      onCameraOpened?.();

      // STEP 2: Load MediaPipe WASM + model while live camera is already visible
      if (!this.landmarker) {
        this.onStatus?.('loading', '摄像头已开 · 加载手势模型中…');
        this.onTelemetry?.('LOADING MODEL…');
        this.landmarker = await this._createLandmarker(false);
      }

      this._syncCanvasSize();
      this.running = true;
      this.consecutiveErrors = 0;
      this.lastVideoTime = -1;
      this.stablePose = null;
      this.onStatus?.('live', `手势追踪已就绪 (${this.activeDelegate}) · 请伸手`);
      this.onTelemetry?.('READY · 举起单手');
      this._loop();
    } catch (err) {
      this.onProgress?.({ visible: false });
      this.stop();
      const message =
        err?.name === 'NotAllowedError'
          ? '摄像头权限被拒绝，请在浏览器设置中允许访问摄像头'
          : err?.name === 'NotFoundError'
            ? '未检测到可用摄像头，可直接用触屏/鼠标体验'
            : `手势引擎启动失败：${err?.message || '请检查网络或摄像头权限'}`;
      this.onStatus?.('error', message);
      throw err;
    }
  }

  syncPose(mode) {
    this.stablePose = mode === 'gallery' ? 'open' : 'fist';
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
    this.stablePose = null;
    this.pendingPose = null;
    this.pendingPoseFrames = 0;
    this.onHandLost?.();
    this.onStatus?.('idle', isMobileBrowser() ? '单指旋转 · 双指缩放' : '鼠标交互中 · 可开启摄像头');
  }

  _syncCanvasSize() {
    const vw = this.videoEl.videoWidth;
    const vh = this.videoEl.videoHeight;
    if (vw > 0 && vh > 0 && (this.canvasEl.width !== vw || this.canvasEl.height !== vh)) {
      this.canvasEl.width = vw;
      this.canvasEl.height = vh;
    }
  }

  async _fallbackToCpu() {
    try {
      this.onStatus?.('loading', '切换兼容模式 (CPU)…');
      this.landmarker?.close?.();
      this.landmarker = await this._createLandmarker(true);
      this.consecutiveErrors = 0;
      this.onStatus?.('live', '手势追踪已就绪 (CPU) · 请伸手');
    } catch (err) {
      this.onStatus?.('error', `手势推理失败：${err?.message || '浏览器不支持'}`);
      this.stop();
    }
  }

  _loop() {
    if (!this.running) return;
    this.rafId = requestAnimationFrame(() => this._loop());

    if (!this.landmarker) return;
    if (this.videoEl.readyState < 2 || this.videoEl.videoWidth === 0 || this.videoEl.videoHeight === 0) return;

    this._syncCanvasSize();

    if (this.videoEl.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = this.videoEl.currentTime;

    // Strictly monotonic integer ms timestamp (required by MediaPipe VIDEO mode)
    const now = Math.max(Math.round(performance.now()), this.lastDetectTs + 1);
    this.lastDetectTs = now;

    let result;
    try {
      result = this.landmarker.detectForVideo(this.videoEl, now);
      this.consecutiveErrors = 0;
    } catch {
      this.consecutiveErrors++;
      if (this.consecutiveErrors >= 3 && this.activeDelegate !== 'CPU') {
        this.landmarker = null;
        this._fallbackToCpu();
      }
      return;
    }

    this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);

    if (result?.landmarks && result.landmarks.length > 0) {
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
        this.stablePose = null; // Reset so re-raising 5 fingers always triggers cleanly!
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
    while (this.xHistory.length > 0 && now - this.xHistory[0].t > 580) {
      this.xHistory.shift();
    }

    if (this.xHistory.length >= 5 && now - this.lastWaveTime > 1500) {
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
      if ((reversals >= 2 && totalTravel > 0.24) || (span > 0.34 && totalTravel > 0.38)) {
        this.lastWaveTime = now;
        this.xHistory = [];
        this.onTelemetry?.('👋 挥手 · 烟花');
        this.onGesture?.('wave');
        return;
      }
    }

    // 2. Per-finger extension status (tilt-tolerant for angled front phone cameras)
    const handScale = Math.max(dist2D(wrist, lm[9]), 0.05);
    const isFingerOpen = (tip, pip, mcp) => {
      const tipDist = dist2D(lm[tip], wrist);
      const pipDist = dist2D(lm[pip], wrist);
      const mcpDist = dist2D(lm[mcp], wrist);
      return tipDist > pipDist * 1.06 && tipDist > mcpDist * 1.15;
    };

    const indexOpen = isFingerOpen(8, 6, 5);
    const middleOpen = isFingerOpen(12, 10, 9);
    const ringOpen = isFingerOpen(16, 14, 13);
    const pinkyOpen = isFingerOpen(20, 18, 17);
    const thumbOpen = dist2D(lm[4], lm[17]) > dist2D(lm[3], lm[17]) * 1.08;
    const thumbUp =
      thumbOpen &&
      lm[4].y < lm[3].y - 0.012 &&
      lm[3].y < lm[2].y &&
      lm[4].y < lm[5].y - 0.032;

    const extended =
      (thumbOpen ? 1 : 0) +
      (indexOpen ? 1 : 0) +
      (middleOpen ? 1 : 0) +
      (ringOpen ? 1 : 0) +
      (pinkyOpen ? 1 : 0);

    // 3. Pinch check (👌 thumb & index touching while middle/ring remain open)
    const pinchDist = dist2D(lm[4], lm[8]) / handScale;
    const isPinch = pinchDist < 0.36 && (middleOpen || ringOpen) && extended >= 2 && extended <= 4;

    if (isPinch) {
      this.onTelemetry?.(`👌 捏合 (${extended}指)`);
      if (now - this.lastPinchTime > 1200) {
        this.lastPinchTime = now;
        this.onGesture?.('pinch');
      }
      return;
    }

    // 4. Expressive Action Gestures (zero-collision finger masks, 3-frame hold + cooldown)
    // ✌️ Peace: index + middle open, ring + pinky closed
    const isPeace = indexOpen && middleOpen && !ringOpen && !pinkyOpen && dist2D(lm[8], lm[12]) / handScale > 0.24;
    // 🤟 Love / ILY: thumb + index + pinky open, middle + ring closed
    const isLove = thumbOpen && indexOpen && pinkyOpen && !middleOpen && !ringOpen;
    // 👍 Thumbs Up: thumb pointing clearly upward, all four other fingers closed
    const isThumbsUp = thumbUp && !indexOpen && !middleOpen && !ringOpen && !pinkyOpen;

    let pose = null;
    if (isLove) {
      pose = 'love';
      this.onTelemetry?.('🤟 祝福礼盒');
    } else if (isPeace) {
      pose = 'peace';
      this.onTelemetry?.('✌️ 召唤圣诞老人');
    } else if (isThumbsUp) {
      pose = 'thumbs_up';
      this.onTelemetry?.('👍 切换光影主题');
    } else if (!indexOpen && !middleOpen && !ringOpen && !pinkyOpen) {
      pose = 'fist';
      this.onTelemetry?.(`✊ 握拳 (${extended}指)`);
    } else if (indexOpen && middleOpen && ringOpen && pinkyOpen) {
      pose = 'open';
      this.onTelemetry?.(`🖐 张掌 (${extended}指)`);
    } else {
      this.onTelemetry?.(`✋ 检测到 ${extended} 指`);
    }

    if (pose && pose === this.pendingPose) {
      this.pendingPoseFrames++;
      if (this.pendingPoseFrames >= 3) {
        if (pose === 'peace' || pose === 'thumbs_up' || pose === 'love') {
          const cooldown = pose === 'peace' ? 3200 : 1800;
          if (now - this.lastActionTime[pose] > cooldown) {
            this.lastActionTime[pose] = now;
            this.onGesture?.(pose);
          }
        } else if (this.stablePose !== pose) {
          this.stablePose = pose;
          this.onGesture?.(pose);
        }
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
    ctx.strokeStyle = 'rgba(250, 224, 154, 0.9)';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = 'rgba(255, 206, 102, 0.9)';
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
      ctx.arc(x, y, isTip ? 5.6 : 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
