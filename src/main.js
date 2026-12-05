import './styles.css';
import { ChristmasScene } from './scene/christmasScene.js';
import { createUserPhotoTexture } from './scene/photoTextures.js';
import { HandGestureTracker } from './gestures/handTracker.js';
import { SoundEngine } from './audio/soundEngine.js';

const container = document.getElementById('canvas-container');
const modeBadge = document.getElementById('mode-badge');
const modeText = document.getElementById('mode-text');
const cameraStatus = document.getElementById('camera-status');
const cameraStatusText = document.getElementById('camera-status-text');
const btnCamera = document.getElementById('btn-camera');
const btnCameraLabel = document.getElementById('btn-camera-label');
const photoUpload = document.getElementById('photo-upload');
const uploadLabel = document.getElementById('upload-label');
const btnAudio = document.getElementById('btn-audio');
const btnAudioLabel = document.getElementById('btn-audio-label');
const musicPopover = document.getElementById('music-popover');
const btnMusicToggle = document.getElementById('btn-music-toggle');
const musicUpload = document.getElementById('music-upload');
const customTrackRow = document.getElementById('custom-track-row');
const customTrackNameEl = document.getElementById('custom-track-name');
const musicTrackBtns = Array.from(document.querySelectorAll('.music-track-btn'));
const btnClean = document.getElementById('btn-clean');
const btnExitClean = document.getElementById('btn-exit-clean');
const gestureToast = document.getElementById('gesture-toast');
const toastIcon = document.getElementById('toast-icon');
const toastText = document.getElementById('toast-text');
const focusHint = document.getElementById('focus-hint');
const focusTitle = document.getElementById('focus-title');
const btnCloseFocus = document.getElementById('btn-close-focus');
const webcamPanel = document.getElementById('webcam-panel');
const webcamVideo = document.getElementById('webcam-video');
const skeletonCanvas = document.getElementById('skeleton-canvas');
const detectedGestureEl = document.getElementById('detected-gesture');
const modelLoader = document.getElementById('model-loader');
const loaderStage = document.getElementById('loader-stage');
const loaderPercent = document.getElementById('loader-percent');
const loaderFill = document.getElementById('loader-fill');
const loaderDetail = document.getElementById('loader-detail');
const blessingBanner = document.getElementById('blessing-banner');
const blessingScript = document.getElementById('blessing-script');
const blessingSub = document.getElementById('blessing-sub');
const xmasCountdownEl = document.getElementById('xmas-countdown');
const gestureChips = Array.from(document.querySelectorAll('.gesture-chip'));

function updateChristmasCountdown() {
  if (!xmasCountdownEl) return;
  const now = new Date();
  let target = new Date(now.getFullYear(), 11, 25, 0, 0, 0);
  if (now > new Date(now.getFullYear(), 11, 26, 0, 0, 0)) {
    target = new Date(now.getFullYear() + 1, 11, 25, 0, 0, 0);
  }
  const diff = target - now;
  if (diff <= 0) {
    xmasCountdownEl.textContent = 'MERRY CHRISTMAS TODAY ✦';
    return;
  }
  const days = Math.floor(diff / 86400000);
  const hours = String(Math.floor((diff % 86400000) / 3600000)).padStart(2, '0');
  const mins = String(Math.floor((diff % 3600000) / 60000)).padStart(2, '0');
  const secs = String(Math.floor((diff % 60000) / 1000)).padStart(2, '0');
  xmasCountdownEl.textContent = `距圣诞还有 ${days}天 ${hours}:${mins}:${secs}`;
}
updateChristmasCountdown();
setInterval(updateChristmasCountdown, 1000);

const sound = new SoundEngine();
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
if (isTouchDevice) {
  cameraStatusText.textContent = '单指旋转 · 双指缩放';
  toastText.textContent = '单指旋转 · 双指缩放 · 开启手势控树';
}
let toastTimer = null;
let blessingTimer = null;
let currentThemeName = '翡翠金';

function showBlessing(scriptText, subText, duration = 3800) {
  blessingScript.textContent = scriptText;
  blessingSub.textContent = subText;
  blessingBanner.classList.add('is-visible');
  clearTimeout(blessingTimer);
  blessingTimer = setTimeout(() => {
    blessingBanner.classList.remove('is-visible');
  }, duration);
}

function showToast(icon, message) {
  toastIcon.textContent = icon;
  toastText.textContent = message;
  gestureToast.classList.add('is-pulse');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    gestureToast.classList.remove('is-pulse');
  }, 1400);
}

function setActiveChip(action) {
  gestureChips.forEach((chip) => {
    chip.classList.toggle('is-active', chip.dataset.action === action);
  });
}

function flashChip(action) {
  const chip = gestureChips.find((c) => c.dataset.action === action);
  if (!chip) return;
  chip.classList.add('is-flash');
  setTimeout(() => chip.classList.remove('is-flash'), 480);
}

// 1. Initialize 3D Scene
const scene = new ChristmasScene(container, {
  onModeChange(mode) {
    if (mode === 'gallery') {
      modeBadge.classList.remove('is-tree');
      modeBadge.classList.add('is-gallery');
      modeText.textContent = `星空照片墙 · ${currentThemeName}`;
      setActiveChip('gallery');
      showToast('🖐', '张开手掌 · 圣诞树已绽放为 360° 星空照片墙');
      sound.playMorphChime(true);
    } else {
      modeBadge.classList.remove('is-gallery');
      modeBadge.classList.add('is-tree');
      modeText.textContent = `发光圣诞树 · ${currentThemeName}`;
      setActiveChip('tree');
      showToast('✊', '握拳聚合 · 星河已重新凝结为发光圣诞树');
      sound.playMorphChime(false);
    }
  },
  onThemeChange(theme) {
    currentThemeName = theme.name.replace(/^经典|^极光|^微醺/, '');
    modeText.textContent = `${scene.mode === 'gallery' ? '星空照片墙' : '发光圣诞树'} · ${currentThemeName}`;
    showToast('🎨', `光影主题已切换：${theme.name}`);
    sound.playThemeShift();
  },
  onFocusChange(title) {
    if (title) {
      focusTitle.textContent = `✦ ${title}`;
      focusHint.classList.remove('hidden');
      gestureToast.classList.add('is-hidden');
    } else {
      focusHint.classList.add('hidden');
      gestureToast.classList.remove('is-hidden');
    }
  },
});

function triggerSantaAction() {
  scene.triggerSantaSleigh();
  flashChip('peace');
  showToast('🎅', '圣诞老人驾驯鹿雪橇正环绕圣诞树从上到下派礼！');
  showBlessing('Merry Christmas', '圣诞老人环树送礼 · 好运降临', 4500);
  sound.playSleighBells();
}

function triggerThemeAction() {
  scene.cycleTheme();
  flashChip('thumbs_up');
}

function triggerLoveAction() {
  scene.triggerBlessingMagic();
  flashChip('love');
  showToast('🎁', '魔幻礼盒开启 · 3D 爱心、平安果与礼盒喷涌而出！');
  showBlessing('Merry Christmas', '愿平安喜乐 · 万事胜意', 4500);
  sound.playBlessingFanfare();
}

// 2. Initialize MediaPipe Hand Gesture Tracker
const tracker = new HandGestureTracker({
  videoEl: webcamVideo,
  canvasEl: skeletonCanvas,
  onGesture(gesture) {
    if (gesture === 'fist') {
      detectedGestureEl.textContent = '✊ FIST · TREE';
      scene.setMode('tree');
    } else if (gesture === 'open') {
      detectedGestureEl.textContent = '🖐 OPEN · GALLERY';
      scene.unfocusCard();
      scene.setMode('gallery');
    } else if (gesture === 'wave') {
      detectedGestureEl.textContent = '👋 WAVE · MAGIC';
      scene.triggerWaveMagic();
      flashChip('wave');
      showToast('🎆', '挥手魔法 · 漫天暴雪与跨年烟花已绽放');
      sound.playFireworkSparkle();
    } else if (gesture === 'pinch') {
      detectedGestureEl.textContent = '👌 PINCH · FOCUS';
      flashChip('pinch');
      if (scene.focusedCardIndex !== -1) {
        scene.unfocusCard();
      } else {
        scene.focusFrontCard();
      }
    } else if (gesture === 'peace') {
      detectedGestureEl.textContent = '✌️ PEACE · SANTA';
      triggerSantaAction();
    } else if (gesture === 'thumbs_up') {
      detectedGestureEl.textContent = '👍 THEME SHIFT';
      triggerThemeAction();
    } else if (gesture === 'love') {
      detectedGestureEl.textContent = '🤟 BLESSING';
      triggerLoveAction();
    }
  },
  onTelemetry(label) {
    detectedGestureEl.textContent = label;
  },
  onProgress({ visible, percent, stage, detail }) {
    if (!visible) {
      modelLoader.classList.add('hidden');
      return;
    }
    modelLoader.classList.remove('hidden');
    if (typeof percent === 'number') {
      const clamped = Math.max(0, Math.min(100, percent));
      loaderPercent.textContent = `${clamped}%`;
      loaderFill.style.width = `${clamped}%`;
      modelLoader.setAttribute('aria-valuenow', String(clamped));
    }
    if (stage) loaderStage.textContent = stage;
    if (detail) loaderDetail.textContent = detail;
  },
  onHandMove(normX, normY) {
    scene.setHandOrbit(normX, normY);
  },
  onHandLost() {
    detectedGestureEl.textContent = '举起单手…';
    scene.clearHandOrbit();
  },
  onStatus(state, text) {
    cameraStatus.className = 'status-pill';
    if (state === 'live') cameraStatus.classList.add('is-live');
    else if (state === 'error') cameraStatus.classList.add('is-error');
    else cameraStatus.classList.add('is-idle');
    cameraStatusText.textContent = text;
  },
});

// 3. Camera Toggle Button
let cameraActive = false;
btnCamera.addEventListener('click', async () => {
  if (cameraActive) {
    tracker.stop();
    cameraActive = false;
    btnCamera.classList.remove('is-active');
    btnCameraLabel.textContent = '开启手势';
    webcamPanel.classList.add('hidden');
    showToast('🖱', isTouchDevice ? '已关闭摄像头，切回触屏交互' : '已关闭摄像头，切回鼠标拖拽交互');
    return;
  }

  btnCamera.disabled = true;
  btnCameraLabel.textContent = '启动中…';
  try {
    await tracker.start(() => {
      // Reveal live mirrored camera preview the instant getUserMedia succeeds
      webcamPanel.classList.remove('hidden');
      btnCameraLabel.textContent = '加载模型…';
    });
    cameraActive = true;
    btnCamera.classList.add('is-active');
    btnCameraLabel.textContent = '关闭手势';
    webcamPanel.classList.remove('hidden');
    showToast('✨', '手势模型就绪！张开五指散开照片墙，握拳收回');
  } catch (err) {
    btnCameraLabel.textContent = '开启手势';
    webcamPanel.classList.add('hidden');
    if (err?.message) {
      showToast('⚠️', err.message);
    }
  } finally {
    btnCamera.disabled = false;
  }
});

// 4. Custom Photo Upload (User's own memories for Douyin!)
photoUpload.addEventListener('change', async (e) => {
  const files = Array.from(e.target.files || []).filter((f) => f.type.startsWith('image/'));
  if (files.length === 0) return;

  uploadLabel.textContent = '导入中…';
  try {
    const deck = await Promise.all(files.slice(0, 16).map((file, idx) => createUserPhotoTexture(file, idx)));
    scene.replaceUserPhotos(deck);
    uploadLabel.textContent = `已换${deck.length}张`;
    scene.setMode('gallery');
    showToast('🖼️', `已将 ${deck.length} 张专属照片装入星空照片墙`);
  } catch {
    uploadLabel.textContent = '换照片';
    showToast('⚠️', '部分图片读取失败，请尝试常见 JPG/PNG 格式');
  } finally {
    photoUpload.value = '';
  }
});

// 5. Background Music Switcher (Default: Jingle Bells + 3 Built-ins + Local Audio Upload)
function syncMusicUI() {
  const playing = sound.musicPlaying;
  btnAudio.classList.toggle('is-active', playing);
  btnAudioLabel.textContent = playing ? '播放中' : '音乐';
  btnMusicToggle.textContent = playing ? '暂停' : '播放';
  musicTrackBtns.forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.track === sound.currentTrackId);
  });
}

btnAudio.addEventListener('click', (e) => {
  e.stopPropagation();
  const willOpen = musicPopover.classList.contains('hidden');
  musicPopover.classList.toggle('hidden', !willOpen);

  // First click starts default Jingle Bells automatically for instant festive delight!
  if (willOpen && !sound.musicPlaying) {
    sound.play();
    syncMusicUI();
    showToast('🎵', `正在播放：${sound.getTrackLabel()}`);
  }
});

btnMusicToggle.addEventListener('click', () => {
  const playing = sound.toggleMusic();
  syncMusicUI();
  showToast('🎵', playing ? `继续播放：${sound.getTrackLabel()}` : '已暂停背景音乐');
});

musicTrackBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const trackId = btn.dataset.track;
    if (trackId === 'custom') {
      if (sound.customObjectUrl) {
        sound.currentTrackId = 'custom';
        sound.play();
        syncMusicUI();
        showToast('🎵', `已切换本地音乐：${sound.getTrackLabel()}`);
      }
      return;
    }
    sound.selectBuiltinTrack(trackId);
    syncMusicUI();
    showToast('🎵', `已切换背景音乐：${sound.getTrackLabel()}`);
  });
});

musicUpload.addEventListener('change', (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  const name = sound.loadCustomFile(file);
  customTrackNameEl.textContent = `🎵 ${name}`;
  customTrackRow.classList.remove('hidden');
  syncMusicUI();
  showToast('🎶', `已更换本地音乐：${name}`);
  musicUpload.value = '';
});

// Close music popover when clicking outside
document.addEventListener('click', (e) => {
  if (!musicPopover.classList.contains('hidden') && !musicPopover.contains(e.target) && !btnAudio.contains(e.target)) {
    musicPopover.classList.add('hidden');
  }
});

// 6. Clean Recording Mode for Douyin filming
function setCleanMode(enabled) {
  document.body.classList.toggle('clean-mode', enabled);
  btnExitClean.classList.toggle('hidden', !enabled);
}

btnClean.addEventListener('click', () => {
  setCleanMode(true);
});

btnExitClean.addEventListener('click', () => {
  setCleanMode(false);
});

btnCloseFocus.addEventListener('click', () => {
  scene.unfocusCard();
});

// 7. Gesture Dock Fallback Buttons
gestureChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    const action = chip.dataset.action;
    if (action === 'tree') {
      scene.setMode('tree');
      tracker.syncPose('tree');
    } else if (action === 'gallery') {
      const wasFocused = scene.focusedCardIndex !== -1;
      scene.unfocusCard();
      scene.setMode('gallery');
      tracker.syncPose('gallery');
      if (wasFocused) showToast('🖐', '已回到 360° 星空照片墙');
    } else if (action === 'wave') {
      scene.triggerWaveMagic();
      flashChip('wave');
      showToast('🎆', '漫天暴雪与圣诞烟花已绽放！');
      sound.playFireworkSparkle();
    } else if (action === 'pinch') {
      flashChip('pinch');
      if (scene.focusedCardIndex !== -1) {
        scene.unfocusCard();
      } else {
        scene.focusFrontCard();
      }
    } else if (action === 'peace') {
      triggerSantaAction();
    } else if (action === 'thumbs_up') {
      triggerThemeAction();
    } else if (action === 'love') {
      triggerLoveAction();
    }
  });
});

// 8. Keyboard Shortcuts (Handy during Douyin shoots)
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') return;
  const key = e.key.toLowerCase();

  if (key === '1') {
    scene.setMode('tree');
    tracker.syncPose('tree');
  } else if (key === '2') {
    scene.unfocusCard();
    scene.setMode('gallery');
    tracker.syncPose('gallery');
  } else if (key === ' ' || key === 'f') {
    e.preventDefault();
    scene.triggerWaveMagic();
    flashChip('wave');
    showToast('🎆', '烟花与暴雪已触发');
    sound.playFireworkSparkle();
  } else if (key === '3') {
    flashChip('pinch');
    if (scene.focusedCardIndex !== -1) scene.unfocusCard();
    else scene.focusFrontCard();
  } else if (key === '4') {
    triggerSantaAction();
  } else if (key === '5') {
    triggerThemeAction();
  } else if (key === '6') {
    triggerLoveAction();
  } else if (key === 'escape') {
    musicPopover.classList.add('hidden');
    scene.unfocusCard();
    if (document.body.classList.contains('clean-mode')) setCleanMode(false);
  } else if (key === 'h') {
    musicPopover.classList.add('hidden');
    setCleanMode(!document.body.classList.contains('clean-mode'));
  } else if (key === 'm') {
    const playing = sound.toggleMusic();
    syncMusicUI();
    showToast('🎵', playing ? `正在播放：${sound.getTrackLabel()}` : '已暂停背景音乐');
  }
});
