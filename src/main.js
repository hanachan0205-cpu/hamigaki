import * as THREE from 'three';
import './style.css';
import { buildForestWorld } from './world.js';
import { buildCourse2World } from './course2.js';
import { buildCourse3World, createGoldenKeyMesh } from './course3.js';
import { buildCourse4World } from './course4.js';
import { buildCourse5World } from './course5.js';
import { buildCourse6World } from './course6.js';
import { buildCourse7World } from './course7.js';
import { buildCourse8World } from './course8.js';
import { buildCourse9World } from './course9.js';
import { buildCourse10World } from './course10.js';
import { buildCourse11World } from './course11.js';
import { RabbitPlayer } from './rabbit.js';
import { ParticleSystem } from './particles.js';
import { soundFX } from './audio.js';
import { createTouchControls } from './touchControls.js';
import { MultiplayerManager } from './multiplayer.js';
import { CpuRivalController, updateRivalNameplate } from './cpuRival.js';
import { BubbleTrapVisual, RaceBubbleManager } from './bubblePowerup.js';

// --- DOM要素 ---
const canvas = document.getElementById('game-canvas');
const fadeCurtain = document.getElementById('fade-curtain');
const reticleEl = document.getElementById('reticle');
const titleOverlay = document.getElementById('title-overlay');
const btnSoloCourse = document.getElementById('btn-solo-course');
const btnCpuCourse = document.getElementById('btn-cpu-course');
const btnVsCourse = document.getElementById('btn-vs-course');
const courseSelectOverlay = document.getElementById('course-select-overlay');
const courseSelectModeBadge = document.getElementById('course-select-mode-badge');
const btnSelectAllCourses = document.getElementById('btn-select-all-courses');
const btnSelectCourse1 = document.getElementById('btn-select-course1');
const btnSelectCourse2 = document.getElementById('btn-select-course2');
const btnSelectCourse3 = document.getElementById('btn-select-course3');
const btnSelectCourse4 = document.getElementById('btn-select-course4');
const btnSelectCourse5 = document.getElementById('btn-select-course5');
const btnSelectCourse6 = document.getElementById('btn-select-course6');
const btnSelectCourse7 = document.getElementById('btn-select-course7');
const btnSelectCourse8 = document.getElementById('btn-select-course8');
const btnSelectCourse9 = document.getElementById('btn-select-course9');
const btnSelectCourse10 = document.getElementById('btn-select-course10');
const btnSelectCourse11 = document.getElementById('btn-select-course11');
const hayGameHud = document.getElementById('hay-game-hud');
const hayOwnerBanner = document.getElementById('hay-owner-banner');
const hayOwnerCallEl = document.getElementById('hay-owner-call');
const hayOwnerSubEl = document.getElementById('hay-owner-sub');
const hayRemainFillEl = document.getElementById('hay-remain-fill');
const hayRemainPctEl = document.getElementById('hay-remain-pct');
const hayRivalRowEl = document.getElementById('hay-rival-row');
const hayRivalLabelEl = document.getElementById('hay-rival-label');
const hayRivalFillEl = document.getElementById('hay-rival-fill');
const hayRivalPctEl = document.getElementById('hay-rival-pct');
const hayPenaltyPopupEl = document.getElementById('hay-penalty-popup');
const hayMashBtn = document.getElementById('hay-mash-btn');
const ljGameHud = document.getElementById('lj-game-hud');
const ljSpeedFillEl = document.getElementById('lj-speed-fill');
const ljSpeedValEl = document.getElementById('lj-speed-val');
const ljBestAngleLabelEl = document.getElementById('lj-best-angle-label');
const ljRivalChipEl = document.getElementById('lj-rival-chip');
const ljRivalLabelEl = document.getElementById('lj-rival-label');
const ljCalloutBannerEl = document.getElementById('lj-callout-banner');
const ljProtractorWrapEl = document.getElementById('lj-protractor-wrap');
const ljBestWedgeEl = document.getElementById('lj-best-wedge');
const ljNeedleLineEl = document.getElementById('lj-needle-line');
const ljAngleBestBadgeEl = document.getElementById('lj-angle-best-badge');
const ljAngleNowEl = document.getElementById('lj-angle-now');
const ljBtnLeft = document.getElementById('lj-btn-left');
const ljBtnRight = document.getElementById('lj-btn-right');
const ljBtnJump = document.getElementById('lj-btn-jump');
const timerChipEl = document.querySelector('.hud-timer-chip');
const volleyScoreHud = document.getElementById('volley-score-hud');
const volleyMyScoreEl = document.getElementById('volley-my-score');
const volleyRivalScoreEl = document.getElementById('volley-rival-score');
const volleyRivalNameEl = document.getElementById('volley-rival-name');
const btnCourseBackTitle = document.getElementById('btn-course-back-title');
const titleBackBtn = document.getElementById('title-back-btn');
const timerEl = document.getElementById('stage-timer');
const courseProgressChip = document.getElementById('course-progress-chip');
const courseProgressEl = document.getElementById('course-progress-indicator');
const zoneEl = document.getElementById('zone-indicator');
const rankChip = document.getElementById('rank-chip');
const rankEl = document.getElementById('rank-indicator');
const ammoChip = document.getElementById('ammo-chip');
const ammoEl = document.getElementById('ammo-indicator');
const keyChip = document.getElementById('key-chip');
const canGameHud = document.getElementById('can-game-hud');
const canBoothLabel = document.getElementById('can-booth-label');
const canRoundLabel = document.getElementById('can-round-label');
const canRemainLabel = document.getElementById('can-remain-label');
const canResetBtn = document.getElementById('can-reset-btn');
const canExitBtn = document.getElementById('can-exit-btn');
const bearTalkBar = document.getElementById('bear-talk-bar');
const bearSpeechBubble = document.getElementById('bear-speech-bubble');
const bearTalkBtn = document.getElementById('bear-talk-btn');
const restartBtn = document.getElementById('restart-btn');
const bgmToggleBtn = document.getElementById('bgm-toggle-btn');
const bgmToggleIcon = document.getElementById('bgm-toggle-icon');
const mpOpenBtn = document.getElementById('mp-open-btn');
const mpModal = document.getElementById('mp-modal');
const mpCloseBtn = document.getElementById('mp-close-btn');
const mpTabHost = document.getElementById('mp-tab-host');
const mpTabJoin = document.getElementById('mp-tab-join');
const mpCodeInput = document.getElementById('mp-code-input');
const mpRandomBtn = document.getElementById('mp-random-btn');
const mpSubmitBtn = document.getElementById('mp-submit-btn');
const mpCopyBtn = document.getElementById('mp-copy-btn');
const mpStatusBadge = document.getElementById('mp-status-badge');
const mpSoloBtn = document.getElementById('mp-solo-btn');
const countdownOverlay = document.getElementById('countdown-overlay');
const countdownText = document.getElementById('countdown-text');
const checkpointToast = document.getElementById('checkpoint-toast');
const clearOverlay = document.getElementById('clear-overlay');
const clearSubBadge = document.getElementById('clear-sub-badge');
const clearLogo = document.getElementById('clear-logo');
const clearTimeText = document.getElementById('clear-time-text');
const nextCourseBtn = document.getElementById('next-course-btn');
const rematchBtn = document.getElementById('rematch-btn');
const replayBtn = document.getElementById('replay-btn');

// --- シーン・カメラ・レンダラー初期化 ---
const scene = new THREE.Scene();

const BASE_FOV = 54;
const camera = new THREE.PerspectiveCamera(
  BASE_FOV,
  window.innerWidth / window.innerHeight,
  0.1,
  360
);

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

// --- ワールド・キャラクター・パーティクル構築 ---
const ALL_COURSES_ORDER = [
  'course1',
  'course2',
  'course3',
  'course4',
  'course5',
  'course6',
  'course7',
  'course8',
  'course9',
  'course10',
  'course11'
];
let selectedCourseId = 'course1';
let pendingMode = 'solo'; // 'solo' | 'cpu' | 'multi'
let mpModalReturnTarget = 'playing'; // 'course-select' | 'playing' | 'title'
let isAllCoursesMode = false;
let allCoursesIndex = 0;
let allCoursesTotalTime = 0;
let allCoursesPlayerWins = 0;
let allCoursesRivalWins = 0;
let lastClearedCourseAddedTime = 0;
let world = buildForestWorld(scene);
const player = new RabbitPlayer(scene);
// 既存の4足うさぎ本体＆アニメーションをそのまま再利用し、ランチャーのみ非表示化
if (player.launcherRig) {
  player.launcherRig.visible = false;
}
// オンライン 1v1 用のライバルうさぎ（サクラピンク色＋頭上 RIVAL ネームプレート）
const rival = new RabbitPlayer(scene, {
  furColor: 0xffb8d9,
  showGuideRing: false,
  nameplate: 'RIVAL'
});
if (rival.launcherRig) {
  rival.launcherRig.visible = false;
}
rival.root.visible = false;

const particles = new ParticleSystem(scene);
const cpuRival = new CpuRivalController(rival, world, particles);
const playerBubbleTrap = new BubbleTrapVisual(player.root);
const rivalBubbleTrap = new BubbleTrapVisual(rival.root);
const raceBubbles = new RaceBubbleManager(scene);

// コース3用：獲得後にうさぎの後ろをふわふわ追従する「黄金のカギ」3Dメッシュ
const playerKeyVisual = createGoldenKeyMesh(0.85);
playerKeyVisual.visible = false;
scene.add(playerKeyVisual);

const rivalKeyVisual = createGoldenKeyMesh(0.85);
rivalKeyVisual.visible = false;
scene.add(rivalKeyVisual);

const COURSE_BUILDERS = {
  course1: buildForestWorld,
  course2: buildCourse2World,
  course3: buildCourse3World,
  course4: buildCourse4World,
  course5: buildCourse5World,
  course6: buildCourse6World,
  course7: buildCourse7World,
  course8: buildCourse8World,
  course9: buildCourse9World,
  course10: buildCourse10World,
  course11: buildCourse11World
};

function normalizeCourseId(rawId) {
  if (rawId === 10 || rawId === '10' || rawId === 'course10') return 'course10';
  if (rawId === 11 || rawId === '11' || rawId === 'course11') return 'course11';
  if (typeof rawId === 'number' && COURSE_BUILDERS[`course${rawId}`]) {
    return `course${rawId}`;
  }
  return COURSE_BUILDERS[rawId] ? rawId : 'course1';
}

function restorePlayerFromCloseUp() {
  document.body.classList.remove('in-hay-minigame');
  document.body.classList.remove('in-lj-minigame');
  if (hayGameHud) hayGameHud.classList.add('hidden');
  if (hayPenaltyPopupEl) hayPenaltyPopupEl.classList.add('hidden');
  if (ljGameHud) ljGameHud.classList.add('hidden');
  if (ljProtractorWrapEl) ljProtractorWrapEl.classList.add('hidden');
  if (ljCalloutBannerEl) ljCalloutBannerEl.classList.add('hidden');
  if (timerChipEl) timerChipEl.classList.remove('penalty-flash');

  player.bodyPivot.position.set(0, 0.46, 0);
  player.bodyPivot.rotation.set(0, 0, 0);
  player.bodyPivot.scale.set(1, 1, 1);
  player.headGroup.position.set(0, 0.25, 0.5);
  player.headGroup.rotation.set(0, 0, 0);
  player.noseMesh.position.set(0, -0.02, 0.39);
  player.noseMesh.scale.set(1.15, 0.85, 0.8);
  player.guideRing.visible = true;
}

// --- カメラ遮蔽回避（スプリングアーム）用コライダーキャッシュ ---
let cameraColliders = [];
const camOcclusionRaycaster = new THREE.Raycaster();
const camRayOrigin = new THREE.Vector3();
const camRayDir = new THREE.Vector3();
const camSideVec = new THREE.Vector3();
const camUpVec = new THREE.Vector3();
const camWorldUp = new THREE.Vector3(0, 1, 0);
const camResolvedPos = new THREE.Vector3();
const camFinalClampedPos = new THREE.Vector3();
const camTempScale = new THREE.Vector3();
const CAMERA_WALL_MARGIN = 0.58;
const CAMERA_MIN_DIST = 1.25;
const CAMERA_RAY_OFFSETS = [
  [0, 0],
  [0.32, 0],
  [-0.32, 0],
  [0, 0.28]
];

function isDescendantOfAny(obj, roots) {
  let cur = obj;
  while (cur) {
    if (roots.includes(cur)) return true;
    cur = cur.parent;
  }
  return false;
}

function isObjectChainVisible(obj) {
  let cur = obj;
  while (cur) {
    if (!cur.visible) return false;
    cur = cur.parent;
  }
  return true;
}

function isCameraIgnored(obj) {
  let cur = obj;
  while (cur) {
    if (cur.userData && cur.userData.ignoreCameraCollision) return true;
    cur = cur.parent;
  }
  return false;
}

function rebuildCameraColliders() {
  cameraColliders = [];
  const excludedRoots = [
    player.root,
    player.guideRing,
    rival.root,
    rival.guideRing,
    playerKeyVisual,
    rivalKeyVisual
  ];
  scene.updateMatrixWorld(true);
  scene.traverse((obj) => {
    if (!obj.isMesh) return;
    if (obj.name === 'toon-outline') return;
    if (isCameraIgnored(obj)) return;
    if (isDescendantOfAny(obj, excludedRoots)) return;
    const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
    if (!mat) return;
    // スカイドーム等の背面専用メッシュや薄い半透明装飾は除外
    if (mat.side === THREE.BackSide) return;
    if (mat.transparent && mat.opacity < 0.85) return;
    const geo = obj.geometry;
    if (!geo) return;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    if (!geo.boundingSphere) return;
    obj.getWorldScale(camTempScale);
    const maxScale = Math.max(
      Math.abs(camTempScale.x),
      Math.abs(camTempScale.y),
      Math.abs(camTempScale.z)
    );
    const worldRadius = geo.boundingSphere.radius * maxScale;
    // 極小の装飾（小花や細い飾り等）は除外し、視界を遮る大きなオブジェクトのみ対象にする
    if (worldRadius < 0.55 || worldRadius > 140) return;
    cameraColliders.push(obj);
  });
}

/**
 * 注視点 → 希望カメラ位置の間に大きなオブジェクトがある場合、
 * オブジェクトの外側ぎりぎり（マージン手前）にカメラを引き寄せる
 */
function resolveCameraOcclusion(lookTarget, desiredPos, outPos) {
  outPos.copy(desiredPos);
  if (cameraColliders.length === 0) return false;

  camRayDir.subVectors(desiredPos, lookTarget);
  const desiredDist = camRayDir.length();
  if (desiredDist <= CAMERA_MIN_DIST) return false;
  camRayDir.divideScalar(desiredDist);

  // カメラの右・上ベクトルを算出して4点オフセットレイを飛ばす
  camSideVec.crossVectors(camWorldUp, camRayDir);
  if (camSideVec.lengthSq() < 0.0001) {
    camSideVec.set(1, 0, 0);
  } else {
    camSideVec.normalize();
  }
  camUpVec.crossVectors(camRayDir, camSideVec).normalize();

  let closestHitDist = Infinity;
  const maxCheckDist = desiredDist + CAMERA_WALL_MARGIN;

  for (let i = 0; i < CAMERA_RAY_OFFSETS.length; i++) {
    const [ox, oy] = CAMERA_RAY_OFFSETS[i];
    camRayOrigin
      .copy(lookTarget)
      .addScaledVector(camSideVec, ox)
      .addScaledVector(camUpVec, oy);
    camOcclusionRaycaster.set(camRayOrigin, camRayDir);
    camOcclusionRaycaster.near = 0.25;
    camOcclusionRaycaster.far = maxCheckDist;

    const hits = camOcclusionRaycaster.intersectObjects(cameraColliders, false);
    for (let h = 0; h < hits.length; h++) {
      const hit = hits[h];
      if (!isObjectChainVisible(hit.object)) continue;
      if (hit.distance < closestHitDist) {
        closestHitDist = hit.distance;
      }
      break;
    }
  }

  if (closestHitDist < maxCheckDist) {
    const safeDist = Math.max(CAMERA_MIN_DIST, Math.min(desiredDist, closestHitDist - CAMERA_WALL_MARGIN));
    if (safeDist < desiredDist - 0.01) {
      outPos.copy(lookTarget).addScaledVector(camRayDir, safeDist);
      return true;
    }
  }
  return false;
}

rebuildCameraColliders();

function loadCourse(courseId) {
  const nextId = normalizeCourseId(courseId);
  selectedCourseId = nextId;
  if (world && world.id === nextId) return;
  if (world && (world.isHayMinigame || world.isLongJumpMinigame)) {
    restorePlayerFromCloseUp();
  }
  if (world && world.dispose) {
    world.dispose();
  }
  world = COURSE_BUILDERS[nextId](scene);
  cpuRival.setWorld(world);
  respawnPos = world.startSpawn.clone();
  rebuildCameraColliders();
}

// --- タイトル画面 & オンライン 1v1 レース状態 ---
let gameState = 'title'; // 'title' | 'intro-swoop' | 'playing'
let swoopTimer = 0;
const SWOOP_DURATION = 1.1;
const swoopStartPos = new THREE.Vector3();
const swoopStartLook = new THREE.Vector3();
const swoopEndPos = new THREE.Vector3();
const swoopEndLook = new THREE.Vector3();

let raceMode = 'solo'; // 'solo' | 'multi'
let lobbyTab = 'host'; // 'host' | 'join'
let countdownRemaining = 0;
let goBannerTimer = 0;
let lastCountdownNum = 0;
const rivalTargetQuat = new THREE.Quaternion();
const rivalNet = {
  targetPos: new THREE.Vector3(1.8, 0.05, 7.0),
  targetYaw: Math.PI,
  anim: 'idle',
  speed: 0,
  dive: false,
  stun: false,
  zone: 1,
  launcher: false,
  trapped: false,
  hasKey: false,
  tumbleX: 0,
  tumbleZ: 0
};

// --- バブルランチャー＆5秒バブルトラップ＆コース3屋台状態 ---
let playerAmmo = 0;
let isCanChallengeActive = false;
let playerHasKey = false;
let playerDoorUnlocked = false;
let doorToastCooldown = 0;
let iceBallSoundCooldown = 0;
let iceBallReminderCooldown = 0;
let volleyNetTimer = 0;
let hayBaseTime = 0;
let hayPenaltyPopupTimer = 0;
let hayTimerFlashTimer = 0;
let hayNetSyncTimer = 0;
let pendingHaySeed = null;
let pendingJumpSeed = null;
let activeJumpPointerId = null;
let ljSpaceHeld = false;
let lastLjCalloutKey = '';

function updateLongJumpBestWedge(bestDeg, halfWidth) {
  if (!ljBestWedgeEl) return;
  const cx = 28;
  const cy = 158;
  const r = 154;
  const a1 = Math.max(0, bestDeg - halfWidth) * (Math.PI / 180);
  const a2 = Math.min(90, bestDeg + halfWidth) * (Math.PI / 180);
  const x1 = cx + Math.cos(a1) * r;
  const y1 = cy - Math.sin(a1) * r;
  const x2 = cx + Math.cos(a2) * r;
  const y2 = cy - Math.sin(a2) * r;
  ljBestWedgeEl.setAttribute(
    'd',
    `M ${cx} ${cy} L ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 0 ${x2.toFixed(1)} ${y2.toFixed(1)} Z`
  );
}

function updateLongJumpHud() {
  if (!ljGameHud) return;
  const active = Boolean(world && world.isLongJumpMinigame && gameState !== 'title');
  ljGameHud.classList.toggle('hidden', !active);
  document.body.classList.toggle('in-lj-minigame', active);
  if (!active) return;

  const ls = world.ljState;
  const speedPct = Math.min(100, (ls.runSpeed / world.MAX_RUN_SPEED) * 100);
  if (ljSpeedFillEl) ljSpeedFillEl.style.width = `${speedPct.toFixed(1)}%`;
  if (ljSpeedValEl) ljSpeedValEl.textContent = ls.runSpeed.toFixed(1);
  if (ljBestAngleLabelEl) ljBestAngleLabelEl.textContent = `${ls.bestAngle}°`;
  if (ljAngleBestBadgeEl) ljAngleBestBadgeEl.textContent = `BEST: ${ls.bestAngle}°!`;
  updateLongJumpBestWedge(ls.bestAngle, world.BEST_ZONE_HALF_WIDTH);

  // 次に踏むと加速しやすい足ボタンをうっすらハイライト
  if (ljBtnLeft && ljBtnRight) {
    const inRun = ls.phase === 'run';
    ljBtnLeft.classList.toggle('next-step', inRun && ls.lastFoot === 'right');
    ljBtnRight.classList.toggle('next-step', inRun && ls.lastFoot === 'left');
  }

  // 半円分度器（Phase 3 のみ表示）
  const showProtractor = ls.phase === 'angle';
  if (ljProtractorWrapEl) {
    ljProtractorWrapEl.classList.toggle('hidden', !showProtractor);
    if (showProtractor) {
      const rad = ls.angle * (Math.PI / 180);
      const x2 = 28 + Math.cos(rad) * 148;
      const y2 = 158 - Math.sin(rad) * 148;
      if (ljNeedleLineEl) {
        ljNeedleLineEl.setAttribute('x2', x2.toFixed(1));
        ljNeedleLineEl.setAttribute('y2', y2.toFixed(1));
      }
      if (ljAngleNowEl) {
        ljAngleNowEl.textContent = `${Math.round(ls.angle)}°`;
      }
    }
  }

  // ライバル記録チップ（CPUバトル / お友達とバトル）
  const showRival = raceMode === 'cpu' || (raceMode === 'multi' && mp.connected);
  if (ljRivalChipEl && ljRivalLabelEl) {
    ljRivalChipEl.classList.toggle('hidden', !showRival);
    if (showRival) {
      const who = raceMode === 'cpu' ? 'CPU' : 'お友達';
      ljRivalLabelEl.textContent =
        ls.rivalDistanceMeters !== null
          ? `${who}: ${ls.rivalDistanceMeters.toFixed(1)}m`
          : `${who}: 助走中…`;
    }
  }

  // 判定・記録ポップアップバナー
  if (ljCalloutBannerEl) {
    if (ls.calloutTimer > 0 && ls.calloutText) {
      const key = `${ls.calloutKind}:${ls.calloutText}`;
      ljCalloutBannerEl.textContent = ls.calloutText;
      ljCalloutBannerEl.className = `lj-callout-banner kind-${ls.calloutKind || 'good'}`;
      if (key !== lastLjCalloutKey) {
        lastLjCalloutKey = key;
        ljCalloutBannerEl.style.animation = 'none';
        void ljCalloutBannerEl.offsetWidth;
        ljCalloutBannerEl.style.animation = '';
      }
    } else {
      ljCalloutBannerEl.classList.add('hidden');
      lastLjCalloutKey = '';
    }
  }
}

function evaluateLongJumpOutcome() {
  if (!world || !world.isLongJumpMinigame || stageCleared || gameState !== 'playing') return;
  const ls = world.ljState;
  if (!ls.landed) return;

  if (raceMode === 'solo') {
    triggerStageClear('solo', null);
    return;
  }

  if (ls.rivalFinished && ls.rivalDistanceMeters !== null) {
    const didWin = ls.distanceMeters >= ls.rivalDistanceMeters;
    triggerStageClear(didWin ? 'win' : 'lose', null);
  }
}

function triggerLjFoot(side, btnEl) {
  if (!world || !world.isLongJumpMinigame || gameState !== 'playing' || stageCleared || countdownRemaining > 0) {
    return;
  }
  if (btnEl) {
    btnEl.classList.add('pressed');
    setTimeout(() => btnEl.classList.remove('pressed'), 75);
  }
  world.pressFoot(side);
  updateLongJumpHud();
}

function triggerLjJumpDown() {
  if (!world || !world.isLongJumpMinigame || gameState !== 'playing' || stageCleared || countdownRemaining > 0) {
    return;
  }
  if (ljBtnJump) ljBtnJump.classList.add('pressed');
  world.startJumpHold();
  updateLongJumpHud();
}

function triggerLjJumpUp() {
  if (ljBtnJump) ljBtnJump.classList.remove('pressed');
  if (!world || !world.isLongJumpMinigame || gameState !== 'playing' || stageCleared) return;
  world.releaseJumpHold();
  updateLongJumpHud();
}

function updateHayHud() {
  if (!hayGameHud) return;
  const active = Boolean(world && world.isHayMinigame && gameState !== 'title');
  hayGameHud.classList.toggle('hidden', !active);
  document.body.classList.toggle('in-hay-minigame', active);
  if (!active) return;

  const hs = world.hayState;
  const isEat = hs.phase === 'eat';
  if (hayOwnerBanner) {
    hayOwnerBanner.classList.toggle('state-eat', isEat);
    hayOwnerBanner.classList.toggle('state-wait', !isEat);
  }
  if (hayOwnerCallEl) {
    hayOwnerCallEl.textContent = isEat ? '「よし！」' : '「まて！」';
  }
  if (hayOwnerSubEl) {
    hayOwnerSubEl.textContent = isEat
      ? '🌿 いまのうちに連打してもぐもぐ！'
      : '✋ ストップ！食べると＋5秒ペナルティ！';
  }

  const pct = Math.max(0, Math.ceil(hs.remainingPct));
  if (hayRemainFillEl) hayRemainFillEl.style.width = `${hs.remainingPct.toFixed(1)}%`;
  if (hayRemainPctEl) hayRemainPctEl.textContent = `${pct}%`;

  const showRival = raceMode === 'cpu' || (raceMode === 'multi' && mp.connected);
  if (hayRivalRowEl) {
    hayRivalRowEl.classList.toggle('hidden', !showRival);
    if (showRival) {
      const who = raceMode === 'cpu' ? 'CPU' : 'お友達';
      const rPct = Math.max(0, Math.ceil(hs.rivalRemainingPct));
      if (hayRivalLabelEl) {
        hayRivalLabelEl.textContent =
          hs.rivalPenaltySeconds > 0
            ? `${who} (+${hs.rivalPenaltySeconds.toFixed(0)}s)`
            : `${who} のこり`;
      }
      if (hayRivalFillEl) hayRivalFillEl.style.width = `${hs.rivalRemainingPct.toFixed(1)}%`;
      if (hayRivalPctEl) hayRivalPctEl.textContent = `${rPct}%`;
    }
  }
}

function evaluateHayMatchOutcome() {
  if (!world || !world.isHayMinigame || stageCleared || gameState !== 'playing') return;
  const hs = world.hayState;

  if (raceMode === 'solo') {
    if (hs.finished) {
      triggerStageClear('solo');
    }
    return;
  }

  const rivalCurrentEffectiveTime =
    hs.rivalFinishTime !== null ? hs.rivalFinishTime : hayBaseTime + hs.rivalPenaltySeconds;

  if (hs.finished && hs.finishTime !== null) {
    if (hs.rivalFinishTime !== null) {
      if (hs.finishTime <= hs.rivalFinishTime) {
        triggerStageClear('win');
      } else {
        triggerStageClear('lose', hs.rivalFinishTime);
      }
    } else if (rivalCurrentEffectiveTime >= hs.finishTime) {
      triggerStageClear('win');
    }
    return;
  }

  if (hs.rivalFinishTime !== null && courseTime > hs.rivalFinishTime) {
    triggerStageClear('lose', hs.rivalFinishTime);
  }
}

function triggerHayMash() {
  if (
    !world ||
    !world.isHayMinigame ||
    gameState !== 'playing' ||
    stageCleared ||
    countdownRemaining > 0
  ) {
    return;
  }

  if (hayMashBtn) {
    hayMashBtn.classList.add('pressed');
    setTimeout(() => hayMashBtn.classList.remove('pressed'), 75);
  }

  world.tryBite({
    onBite: () => {
      updateHud();
      updateHayHud();
    },
    onPenalty: (addedSec) => {
      courseTime += addedSec;
      hayPenaltyPopupTimer = 1.1;
      hayTimerFlashTimer = 0.42;
      if (hayPenaltyPopupEl) {
        hayPenaltyPopupEl.textContent = `+${addedSec.toFixed(1)}秒 ペナルティ！`;
        hayPenaltyPopupEl.classList.remove('hidden');
        hayPenaltyPopupEl.style.animation = 'none';
        void hayPenaltyPopupEl.offsetWidth;
        hayPenaltyPopupEl.style.animation = '';
      }
      if (timerChipEl) {
        timerChipEl.classList.add('penalty-flash');
      }
      updateHud();
      updateHayHud();
      if (raceMode === 'multi' && mp.connected) {
        mp.sendEvent({
          t: 'hayProgress',
          rem: world.hayState.remainingPct,
          pen: world.hayState.penaltySeconds
        });
      }
      evaluateHayMatchOutcome();
    },
    onComplete: () => {
      world.hayState.finishTime = courseTime;
      updateHud();
      updateHayHud();
      soundFX.playCheckpoint();
      particles.spawnPetalBurst(new THREE.Vector3(0, 1.05, 0.85), 26, 1.8);
      particles.spawnSparkleBurst(new THREE.Vector3(0, 0.82, 0.92), 18, 0.85);

      if (raceMode === 'multi' && mp.connected) {
        mp.sendEvent({
          t: 'hayFinish',
          finishTime: courseTime,
          pen: world.hayState.penaltySeconds
        });
      }

      evaluateHayMatchOutcome();
      if (!stageCleared && raceMode !== 'solo') {
        showToast(`🌿 完食！(${formatTime(courseTime)}) 相手のタイム判定中…`);
      }
    }
  });
}

function updateVolleyHud() {
  if (!volleyScoreHud) return;
  const active = Boolean(world && world.volley && gameState === 'playing');
  volleyScoreHud.classList.toggle('hidden', !active);
  if (!active) return;
  const isGuest = raceMode === 'multi' && mp.role === 'guest';
  const myScore = isGuest ? world.volley.farScore : world.volley.nearScore;
  const rivalScore = isGuest ? world.volley.nearScore : world.volley.farScore;
  if (volleyMyScoreEl) volleyMyScoreEl.textContent = String(myScore);
  if (volleyRivalScoreEl) volleyRivalScoreEl.textContent = String(rivalScore);
  if (volleyRivalNameEl) volleyRivalNameEl.textContent = raceMode === 'multi' ? 'お友達' : 'CPU';
}
let isAimMode = false;
let fireFlashTimer = 0;
let fireCooldown = 0;
let playerBubbleTrapTimer = 0;
let playerBubbleTrapBaseY = 0;
let rivalBubbleTrapTimer = 0;
let aimMouseInitialized = false;
const aimRayDir = new THREE.Vector3();
const aimTargetPoint = new THREE.Vector3();
const aimShootDir = new THREE.Vector3();
const minigameRaycaster = new THREE.Raycaster();
const minigameNdc = new THREE.Vector2();
const minigameTargetPlane = new THREE.Plane();
const minigamePlaneNormal = new THREE.Vector3(0, 0, 1);
const minigameHitPoint = new THREE.Vector3();
const minigameMuzzlePos = new THREE.Vector3();
const minigameCanMeshes = [];

function getMinigameCameraPose(booth, outPos, outLook) {
  outPos.copy(booth.minigameCamPos);
  outLook.copy(booth.minigameCamLook);
  // スマホ縦画面など幅が狭い画面では水平視野角が狭まるため、カメラを後方へ引いて台全体を収める
  const aspect = camera.aspect || window.innerWidth / Math.max(1, window.innerHeight);
  if (aspect < 1.15) {
    const extraBack = THREE.MathUtils.clamp((1.15 - aspect) * 6.8, 0, 4.4);
    outPos.z += extraBack;
    outPos.y += extraBack * 0.14;
  }
}

// --- ゲーム状態 ---
let elapsedTime = 0;
let courseTime = 0;
let currentZone = 1;
let stageCleared = false;
let respawnPos = world.startSpawn.clone();

let standingDisc = null;
let standingDynPlat = null;
let standingSlideRamp = null;
let speedRingCooldown = 0;
let canDive = false;
let isDiving = false;
let diveTimer = 0;
let diveRecoveryTimer = 0;
let bounceAirTimer = 0;
let knockbackCooldown = 0;
let knockbackStunTimer = 0;
let tumbleAngleX = 0;
let tumbleAngleZ = 0;
let tumbleVelX = 0;
let tumbleVelZ = 0;
let cameraShakeTimer = 0;
let hitStopTimer = 0;
let bounceCooldown = 0;
let toastTimer = 0;
let goalPetalTimer = 0;
let targetFov = BASE_FOV;

// オービットカメラ状態（PointerLock またはドラッグ両対応）
let isDraggingOrbit = false;
let lastMouseX = 0;
let lastMouseY = 0;
let camYaw = 0;
let camPitch = 0.28;

const currentCamPos = new THREE.Vector3(0, 5.2, 16.5);
const currentCamLook = new THREE.Vector3(0, 1.5, 4.0);
const targetCamPos = new THREE.Vector3();
const targetCamLook = new THREE.Vector3();
const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const moveDir = new THREE.Vector3();
const facingDir = new THREE.Vector3();
const rotDeltaQuat = new THREE.Quaternion();
const upAxis = new THREE.Vector3(0, 1, 0);

const keys = new Set();

function formatTime(sec) {
  const mins = Math.floor(sec / 60);
  const secs = Math.floor(sec % 60);
  const centis = Math.floor((sec * 100) % 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function showToast(text) {
  checkpointToast.textContent = text;
  checkpointToast.classList.remove('hidden');
  toastTimer = 2.0;
}

function updateHud() {
  timerEl.textContent = formatTime(courseTime);
  if (world && world.isHayMinigame && world.hayState) {
    zoneEl.textContent =
      world.hayState.penaltyCount > 0
        ? `ペナルティ +${world.hayState.penaltySeconds.toFixed(0)}s`
        : `のこり ${Math.max(0, Math.ceil(world.hayState.remainingPct))}%`;
  } else if (world && world.isLongJumpMinigame && world.ljState) {
    const ls = world.ljState;
    zoneEl.textContent = ls.landed
      ? `${ls.distanceMeters.toFixed(1)}m`
      : ls.phase === 'flight'
      ? `${Math.max(0, ls.x).toFixed(1)}m`
      : `BEST ${ls.bestAngle}°`;
  } else {
    zoneEl.textContent = `Zone ${currentZone}/4`;
  }
}

function updateIceCreamHud() {
  if (!keyChip) return;
  const iconEl = keyChip.querySelector('.hud-key-icon');
  const valEl = keyChip.querySelector('.hud-key-value');
  if (world && world.iceCreamRun) {
    const done = world.iceCreamRun.getCompletedCount();
    const total = world.iceCreamRun.getTotalCount();
    if (iconEl) iconEl.textContent = done >= total ? '🎉' : '🍦';
    if (valEl) {
      valEl.textContent = done >= total ? 'ゴール出現！' : `アイス ${done}/${total}`;
    }
    keyChip.classList.remove('hidden');
  } else {
    if (iconEl) iconEl.textContent = '🔑';
    if (valEl && !playerHasKey) valEl.textContent = 'カギ所持';
    if (!playerHasKey) keyChip.classList.add('hidden');
  }
}

function updateCourseProgressHud() {
  if (!courseProgressChip || !courseProgressEl) return;
  if (!isAllCoursesMode) {
    courseProgressChip.classList.add('hidden');
    return;
  }
  const num = Math.min(ALL_COURSES_ORDER.length, allCoursesIndex + 1);
  const total = ALL_COURSES_ORDER.length;
  if (raceMode === 'cpu' || raceMode === 'multi') {
    courseProgressEl.textContent = `COURSE ${num}/${total} (${allCoursesPlayerWins}-${allCoursesRivalWins})`;
  } else {
    courseProgressEl.textContent = `COURSE ${num}/${total}`;
  }
  courseProgressChip.classList.remove('hidden');
}

function resetAllCoursesState(enabled = false) {
  isAllCoursesMode = Boolean(enabled);
  allCoursesIndex = 0;
  allCoursesTotalTime = 0;
  allCoursesPlayerWins = 0;
  allCoursesRivalWins = 0;
  lastClearedCourseAddedTime = 0;
  updateCourseProgressHud();
}

function hasLauncherAvailable() {
  return playerAmmo > 0 || isCanChallengeActive;
}

function updateLauncherHud() {
  const hasLauncher = hasLauncherAvailable();
  if (player.launcherRig) {
    player.launcherRig.visible = hasLauncher;
  }
  ammoChip.classList.toggle('hidden', !hasLauncher);
  ammoChip.classList.toggle('aiming', hasLauncher && isAimMode);
  ammoEl.textContent = isCanChallengeActive ? '∞' : String(playerAmmo);

  const showReticle = hasLauncher && isAimMode && gameState === 'playing' && !stageCleared;
  reticleEl.classList.toggle('hidden', !showReticle);
  canvas.classList.toggle('aiming', showReticle);

  if (typeof touchControls !== 'undefined' && touchControls.setLauncherEquipped) {
    touchControls.setLauncherEquipped(hasLauncher && gameState === 'playing', isAimMode);
  }
}

function setAimMode(next) {
  const want =
    Boolean(next) &&
    hasLauncherAvailable() &&
    gameState === 'playing' &&
    !stageCleared &&
    playerBubbleTrapTimer <= 0;
  if (want === isAimMode) {
    updateLauncherHud();
    return;
  }
  isAimMode = want;
  aimMouseInitialized = false;
  soundFX.playAimToggle(isAimMode);
  updateLauncherHud();
}

function toggleAimMode() {
  if (!hasLauncherAvailable() || gameState !== 'playing' || stageCleared || playerBubbleTrapTimer > 0) {
    return;
  }
  setAimMode(!isAimMode);
}

function getMyFestivalSlot() {
  if (!world.festival) return null;
  const isGuest = raceMode === 'multi' && mp.role === 'guest';
  const boothIdx = world.festival.getPlayerBoothIndex(isGuest);
  const otherIdx = boothIdx === 0 ? 1 : 0;
  const booth = world.festival.booths[boothIdx];
  const canGame = world.festival.canGames[boothIdx];
  canGame.ownerTag = 'player';
  if (world.festival.canGames[otherIdx]) {
    world.festival.canGames[otherIdx].ownerTag = 'cpu';
  }
  return { boothIdx, booth, canGame };
}

function resetReticleCenter() {
  reticleEl.style.left = '';
  reticleEl.style.top = '';
}

function exitBearCanChallenge() {
  isCanChallengeActive = false;
  document.body.classList.remove('in-can-minigame');
  canGameHud.classList.add('hidden');
  resetReticleCenter();
  if (typeof touchControls !== 'undefined' && touchControls.setMinigameMode) {
    touchControls.setMinigameMode(false);
  }
  camYaw = 0;
  camPitch = 0.28;
  setAimMode(false);
  updateLauncherHud();
}

function startBearCanChallenge() {
  if (!world.festival || gameState !== 'playing' || stageCleared || playerHasKey) return;
  const slot = getMyFestivalSlot();
  if (!slot) return;
  const { boothIdx, booth, canGame } = slot;
  const { bear } = world.festival;

  isCanChallengeActive = true;
  document.body.classList.add('in-can-minigame');
  if (typeof touchControls !== 'undefined' && touchControls.setMinigameMode) {
    touchControls.setMinigameMode(true);
  }

  const resumeRound = canGame.round >= 1 && canGame.round <= 3 ? canGame.round : 1;
  canGame.spawnRound(resumeRound);
  bear.cheerTimer = 1.6;
  bearTalkBar.classList.add('hidden');

  // 自分の専用射的ブース（1Pは左台、2Pゲストは右台）正面へ配置＆ランチャー即構え
  player.root.position.copy(booth.standPos);
  player.velocity.set(0, 0, 0);
  player.isGrounded = true;
  player.stanceBlend = 1.0;
  camYaw = 0;
  camPitch = 0.04;
  player.root.quaternion.setFromAxisAngle(upAxis, Math.PI);
  player.root.updateMatrixWorld(true);

  // カメラを専用射的視点へ即座にスナップ（開始直後の1発目から正確に狙えるようにする）
  const minigameFov = camera.aspect < 1.0 ? BASE_FOV : BASE_FOV - 6;
  targetFov = minigameFov;
  camera.fov = minigameFov;
  camera.updateProjectionMatrix();
  getMinigameCameraPose(booth, currentCamPos, currentCamLook);
  camera.position.copy(currentCamPos);
  camera.lookAt(currentCamLook);
  camera.updateMatrixWorld(true);

  if (canBoothLabel) {
    canBoothLabel.textContent =
      raceMode === 'solo' ? '専用ミニゲーム画面' : `${boothIdx + 1}P 専用ミニゲーム画面`;
  }

  resetReticleCenter();
  soundFX.playBottlePickup();
  setAimMode(true);
  updateCanGameHud();
  showToast('🎯 缶たおしスタート！すべての缶を台から落とそう！');
}

function updateCanGameHud() {
  if (!world.festival || !isCanChallengeActive) {
    canGameHud.classList.add('hidden');
    return;
  }
  const slot = getMyFestivalSlot();
  if (!slot) return;
  const { canGame } = slot;
  const descMap = {
    1: '下から 3-2-1 タワー',
    2: '下から 4-3-2-1 タワー',
    3: '下から 5-4-3-2-1 タワー'
  };
  const r = Math.min(3, Math.max(1, canGame.round));
  canRoundLabel.textContent = `🎯 ROUND ${r}/3（${descMap[r]}）`;
  canRemainLabel.textContent = `台の上：のこり ${canGame.getRemainingCount()} 缶`;
  canGameHud.classList.remove('hidden');
}

function firePlayerBubble(screenX = null, screenY = null) {
  if (
    gameState !== 'playing' ||
    stageCleared ||
    countdownRemaining > 0 ||
    playerBubbleTrapTimer > 0 ||
    !hasLauncherAvailable() ||
    fireCooldown > 0
  ) {
    return;
  }

  fireCooldown = isCanChallengeActive ? 0.32 : 0.24;
  fireFlashTimer = 0.25;
  if (!isCanChallengeActive) {
    playerAmmo = Math.max(0, playerAmmo - 1);
  }

  let muzzle = player.getMuzzleWorldPosition();

  if (isCanChallengeActive && world.festival) {
    // 専用ミニゲーム画面：canvas実表示領域基準で正確にレイキャスト（まず缶直接ヒット→次に台平面）
    const slot = getMyFestivalSlot();
    const booth = slot ? slot.booth : null;
    const rect = canvas.getBoundingClientRect();
    const cx = screenX !== null ? screenX : rect.left + rect.width * 0.5;
    const cy = screenY !== null ? screenY : rect.top + rect.height * 0.5;

    minigameNdc.x = ((cx - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    minigameNdc.y = -((cy - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    camera.updateMatrixWorld(true);
    minigameRaycaster.setFromCamera(minigameNdc, camera);

    // 発射口はブース正面の安定位置を使用（姿勢補間やうさぎ旋回による弾道ズレを防止）
    if (booth) {
      minigameMuzzlePos.set(
        booth.standPos.x + 0.2,
        booth.standPos.y + 1.08,
        booth.standPos.z - 0.65
      );
      muzzle = minigameMuzzlePos;
    }

    let resolvedTarget = false;
    if (slot && slot.canGame && slot.canGame.cans.length > 0) {
      minigameCanMeshes.length = 0;
      for (const c of slot.canGame.cans) {
        if (!c.fallenOff && c.mesh.visible) {
          minigameCanMeshes.push(c.mesh);
        }
      }
      if (minigameCanMeshes.length > 0) {
        const canHits = minigameRaycaster.intersectObjects(minigameCanMeshes, true);
        for (let hi = 0; hi < canHits.length; hi++) {
          if (canHits[hi].object && canHits[hi].object.name === 'toon-outline') continue;
          aimTargetPoint.copy(canHits[hi].point);
          resolvedTarget = true;
          break;
        }
      }
    }

    if (!resolvedTarget) {
      const tableZ = booth ? booth.tableWorldZ : -29.6;
      minigameTargetPlane.setFromNormalAndCoplanarPoint(
        minigamePlaneNormal,
        new THREE.Vector3(0, 0, tableZ)
      );
      if (minigameRaycaster.ray.intersectPlane(minigameTargetPlane, minigameHitPoint)) {
        aimTargetPoint.copy(minigameHitPoint);
      } else {
        aimTargetPoint
          .copy(minigameRaycaster.ray.origin)
          .addScaledVector(minigameRaycaster.ray.direction, 10);
      }
      // 異常な方向へ飛ばないようブース周辺の妥当範囲に安全クランプ
      if (booth) {
        aimTargetPoint.x = THREE.MathUtils.clamp(
          aimTargetPoint.x,
          booth.tableWorldX - 6.0,
          booth.tableWorldX + 6.0
        );
        aimTargetPoint.y = THREE.MathUtils.clamp(
          aimTargetPoint.y,
          booth.tableWorldY - 1.0,
          booth.tableWorldY + 7.5
        );
        aimTargetPoint.z = Math.min(aimTargetPoint.z, muzzle.z - 2.0);
      }
    }

    aimShootDir.subVectors(aimTargetPoint, muzzle).normalize();
    // 必ず前方（-Z）へ飛ぶよう最終保証し、うさぎの首振り角度も自然な範囲に制限
    if (aimShootDir.z > -0.25) {
      aimShootDir.z = -0.85;
      aimShootDir.normalize();
    }
    const aimYawOffset = THREE.MathUtils.clamp(
      Math.atan2(aimShootDir.x, -aimShootDir.z),
      -0.45,
      0.45
    );
    player.root.quaternion.setFromAxisAngle(upAxis, Math.PI - aimYawOffset);
  } else {
    // 通常コース：カメラ中央レティクル方向へ高速バブル弾を発射
    camera.getWorldDirection(aimRayDir);
    aimTargetPoint.copy(camera.position).addScaledVector(aimRayDir, 42);
    aimShootDir.subVectors(aimTargetPoint, muzzle).normalize();
  }

  raceBubbles.fire(muzzle, aimShootDir, 'player', isCanChallengeActive ? 40 : 38, {
    minigame: isCanChallengeActive
  });
  player.triggerRecoil();
  soundFX.playBubbleShot();
  particles.spawnBubblePop(muzzle, 4, 0.7);

  if (raceMode === 'multi' && mp.connected) {
    mp.sendEvent({
      t: 'bubbleShot',
      minigame: isCanChallengeActive,
      ox: muzzle.x,
      oy: muzzle.y,
      oz: muzzle.z,
      dx: aimShootDir.x,
      dy: aimShootDir.y,
      dz: aimShootDir.z
    });
  }

  if (!isCanChallengeActive && playerAmmo <= 0) {
    isAimMode = false;
  }
  updateLauncherHud();
}

function trapPlayerInBubble(duration = 5.0) {
  if (stageCleared || gameState !== 'playing' || isCanChallengeActive) return;
  playerBubbleTrapTimer = duration;
  playerBubbleTrapBaseY = player.root.position.y;
  player.velocity.set(0, 0, 0);
  standingDisc = null;
  isDiving = false;
  knockbackStunTimer = 0;
  setAimMode(false);
  soundFX.playBubblePop(true);
  particles.spawnBubblePop(player.root.position.clone().add(new THREE.Vector3(0, 0.8, 0)), 14, 1.3);
  showToast('🫧 バブルに閉じ込められた！(5秒)');
}

// --- 障害物ヒット時の大吹き飛びノックバック（Fall Guys風タンブル＆カメラ揺れ） ---
function applyHeavyKnockback(vx, vy, vz, hitPoint) {
  player.velocity.set(vx, vy, vz);
  player.isGrounded = false;
  standingDisc = null;
  isDiving = false;
  canDive = false;
  bounceAirTimer = 0;

  knockbackStunTimer = 0.88;
  knockbackCooldown = 0.65;
  hitStopTimer = 0.045;
  cameraShakeTimer = 0.34;
  tumbleAngleX = 0;
  tumbleAngleZ = 0;
  tumbleVelX = (Math.random() > 0.5 ? 1 : -1) * (13 + Math.random() * 5);
  tumbleVelZ = (Math.random() > 0.5 ? 1 : -1) * (11 + Math.random() * 5);

  soundFX.playBonk();
  particles.spawnSparkleBurst(hitPoint, 16, 1.15);
  particles.spawnSlamDust(hitPoint, 8);
}

// --- ジャンプ処理（Space キー ＆ モバイル JUMP ボタン共通） ---
function triggerJump() {
  if (
    gameState !== 'playing' ||
    isCanChallengeActive ||
    !player.isGrounded ||
    stageCleared ||
    diveRecoveryTimer > 0 ||
    knockbackStunTimer > 0 ||
    playerBubbleTrapTimer > 0 ||
    countdownRemaining > 0
  ) {
    return;
  }

  // 回転ターンテーブル上から跳ぶ時は接線速度を少し継承
  if (standingDisc) {
    const rx = player.root.position.x - standingDisc.cx;
    const rz = player.root.position.z - standingDisc.cz;
    player.velocity.x += rz * standingDisc.omega * 0.35;
    player.velocity.z -= rx * standingDisc.omega * 0.35;
  }
  player.velocity.y = 10.6;
  player.isGrounded = false;
  standingDisc = null;
  canDive = true;
  soundFX.playJump();
}

// --- ミッドエア・ダイブ（Shift / 右クリック / モバイル DIVE ボタン共通） ---
function triggerMidAirDive() {
  if (
    gameState !== 'playing' ||
    isCanChallengeActive ||
    stageCleared ||
    player.isGrounded ||
    !canDive ||
    isDiving ||
    knockbackStunTimer > 0 ||
    playerBubbleTrapTimer > 0 ||
    countdownRemaining > 0
  ) {
    return;
  }

  canDive = false;
  isDiving = true;
  diveTimer = 0.48;

  // 入力方向またはうさぎの正面方向へ水平ランジ
  if (moveDir.lengthSq() > 0.01) {
    facingDir.copy(moveDir).normalize();
  } else {
    facingDir.set(0, 0, 1).applyQuaternion(player.root.quaternion);
    facingDir.y = 0;
    if (facingDir.lengthSq() < 0.001) facingDir.set(0, 0, -1);
    facingDir.normalize();
  }

  player.velocity.x = facingDir.x * 12.2;
  player.velocity.z = facingDir.z * 12.2;
  player.velocity.y = Math.max(player.velocity.y, 4.4);
  player.rotateTowards(facingDir.x, facingDir.z, 0.16, 40);

  soundFX.playDive();
  particles.spawnRunDust(player.root.position, false);
}

// --- リスポーン＆フルリスタート ---
function respawnAtCheckpoint() {
  player.root.position.copy(respawnPos);
  player.root.quaternion.setFromAxisAngle(upAxis, Math.PI);
  player.velocity.set(0, 0, 0);
  player.isGrounded = false;
  standingDisc = null;
  standingDynPlat = null;
  standingSlideRamp = null;
  speedRingCooldown = 0;
  isDiving = false;
  canDive = false;
  diveTimer = 0;
  diveRecoveryTimer = 0;
  bounceAirTimer = 0;
  knockbackStunTimer = 0;
  knockbackCooldown = 0;
  cameraShakeTimer = 0;
  hitStopTimer = 0;
  tumbleAngleX = 0;
  tumbleAngleZ = 0;
  camYaw = 0;

  particles.spawnSparkleBurst(respawnPos, 10, 0.9);
}

function resetGame() {
  if (isAllCoursesMode && stageCleared && lastClearedCourseAddedTime > 0) {
    allCoursesTotalTime = Math.max(0, allCoursesTotalTime - lastClearedCourseAddedTime);
  }
  lastClearedCourseAddedTime = 0;
  stageCleared = false;
  courseTime = 0;
  currentZone = 1;
  countdownRemaining = 0;
  goBannerTimer = 0;
  countdownOverlay.classList.add('hidden');
  respawnPos = world.startSpawn.clone();
  if (raceMode === 'multi' && mp.connected) {
    respawnPos.x = mp.role === 'host' ? -1.8 : 1.8;
  }
  camYaw = 0;
  camPitch = 0.28;
  targetFov = BASE_FOV;
  camera.fov = BASE_FOV;
  camera.updateProjectionMatrix();

  clearOverlay.classList.add('hidden');
  checkpointToast.classList.add('hidden');
  toastTimer = 0;

  playerAmmo = 0;
  isCanChallengeActive = false;
  document.body.classList.remove('in-can-minigame');
  if (typeof touchControls !== 'undefined' && touchControls.setMinigameMode) {
    touchControls.setMinigameMode(false);
  }
  resetReticleCenter();
  playerHasKey = false;
  playerDoorUnlocked = false;
  doorToastCooldown = 0;
  isAimMode = false;
  fireFlashTimer = 0;
  fireCooldown = 0;
  playerBubbleTrapTimer = 0;
  rivalBubbleTrapTimer = 0;
  playerBubbleTrap.update(0, 0);
  rivalBubbleTrap.update(0, 0);
  playerKeyVisual.visible = false;
  rivalKeyVisual.visible = false;
  keyChip.classList.add('hidden');
  const keyIconEl = keyChip.querySelector('.hud-key-icon');
  const keyValEl = keyChip.querySelector('.hud-key-value');
  if (keyIconEl) keyIconEl.textContent = '🔑';
  if (keyValEl) keyValEl.textContent = 'カギ所持';
  iceBallSoundCooldown = 0;
  iceBallReminderCooldown = 0;
  volleyNetTimer = 0;
  hayBaseTime = 0;
  hayPenaltyPopupTimer = 0;
  hayTimerFlashTimer = 0;
  hayNetSyncTimer = 0;
  if (hayPenaltyPopupEl) hayPenaltyPopupEl.classList.add('hidden');
  if (timerChipEl) timerChipEl.classList.remove('penalty-flash');
  if (world && world.volley && world.resetMatch) {
    world.resetMatch(raceMode === 'multi' ? 'お友達' : 'CPU');
  }
  updateVolleyHud();
  canGameHud.classList.add('hidden');
  bearTalkBar.classList.add('hidden');
  raceBubbles.clearAll();

  world.reset();
  if (world && world.isHayMinigame && pendingHaySeed !== null) {
    world.setSeed(pendingHaySeed);
  }
  if (world && world.isLongJumpMinigame && pendingJumpSeed !== null) {
    world.setSeed(pendingJumpSeed);
  }
  if (world && !world.isHayMinigame && !world.isLongJumpMinigame) {
    restorePlayerFromCloseUp();
  }
  activeJumpPointerId = null;
  ljSpaceHeld = false;
  lastLjCalloutKey = '';
  soundFX.resetBgm();
  respawnAtCheckpoint();
  player.isGrounded = true;
  if (world && world.isHayMinigame) {
    rival.root.visible = false;
    if (typeof touchControls !== 'undefined' && touchControls.setMinigameMode) {
      touchControls.setMinigameMode(true);
    }
    world.applyBunnyCloseUpPose(player, elapsedTime);
  } else if (world && world.isLongJumpMinigame) {
    rival.root.visible = false;
    if (typeof touchControls !== 'undefined' && touchControls.setMinigameMode) {
      touchControls.setMinigameMode(true);
    }
    world.applyBunnySidePose(player, elapsedTime);
  }
  updateHud();
  updateIceCreamHud();
  updateHayHud();
  updateLongJumpHud();
  updateLauncherHud();
}

function triggerStageClear(outcome = 'solo', rivalFinishTime = null) {
  if (stageCleared) return;
  stageCleared = true;
  isDiving = false;
  if (document.pointerLockElement === canvas && document.exitPointerLock) {
    document.exitPointerLock();
  }
  soundFX.setBgmCleared(true);
  soundFX.playStageClear();
  particles.spawnPetalBurst(
    new THREE.Vector3(world.goal.x, world.goal.y + 3.5, world.goal.z),
    36,
    5.0
  );

  if (nextCourseBtn) nextCourseBtn.classList.add('hidden');
  rematchBtn.classList.add('hidden');
  rematchBtn.textContent = 'もういちど対戦';

  if (isAllCoursesMode) {
    const courseNum = allCoursesIndex + 1;
    const totalCourses = ALL_COURSES_ORDER.length;
    const isLastCourse = allCoursesIndex >= totalCourses - 1;

    if (outcome === 'solo') {
      allCoursesTotalTime += courseTime;
      lastClearedCourseAddedTime = courseTime;
      if (!isLastCourse) {
        clearSubBadge.textContent = `COURSE ${courseNum}/${totalCourses} CLEAR!`;
        clearLogo.textContent = 'STAGE CLEAR!';
        clearTimeText.textContent = `CLEAR TIME  ${formatTime(courseTime)}（合計 ${formatTime(allCoursesTotalTime)}）`;
        if (nextCourseBtn) {
          nextCourseBtn.textContent = `次のコースへ！（コース${courseNum + 1}）`;
          nextCourseBtn.classList.remove('hidden');
        }
        replayBtn.textContent = 'タイトルへ戻る';
      } else {
        clearSubBadge.textContent = `ALL ${totalCourses} COURSES CLEAR! 🏆`;
        clearLogo.textContent = 'GRAND CLEAR!';
        clearTimeText.textContent = `TOTAL TIME  ${formatTime(allCoursesTotalTime)}（コース${totalCourses}: ${formatTime(courseTime)}）`;
        rematchBtn.textContent = 'もういちど全コースあそぶ';
        rematchBtn.classList.remove('hidden');
        replayBtn.textContent = 'タイトルへ戻る';
      }
    } else if (outcome === 'slimed') {
      clearSubBadge.textContent = `COURSE ${courseNum}/${totalCourses} - SLIMED!`;
      clearLogo.textContent = 'SLIMED! TRY AGAIN';
      clearTimeText.textContent = `到達ゾーン  Zone ${currentZone}/4`;
      replayBtn.textContent = 'もういちどあそぶ (R)';
    } else {
      const didWin = outcome === 'win' || outcome === 'slimed-win';
      if (didWin) {
        allCoursesPlayerWins += 1;
      } else {
        allCoursesRivalWins += 1;
      }
      updateCourseProgressHud();
      const scoreText = `${allCoursesPlayerWins}勝 - ${allCoursesRivalWins}敗`;
      const who = raceMode === 'cpu' ? 'CPU' : 'お友達';

      if (!isLastCourse) {
        clearSubBadge.textContent = `COURSE ${courseNum}/${totalCourses}  【${scoreText}】`;
        if (didWin) {
          clearLogo.textContent = 'YOU WIN!（しょうり！）';
          clearTimeText.textContent =
            outcome === 'slimed-win'
              ? 'ライバルがスライムに飲まれた！'
              : `クリアタイム  ${formatTime(courseTime)}`;
        } else {
          clearLogo.textContent =
            outcome === 'slimed-lose' ? 'SLIMED!（だつらく…）' : 'YOU LOSE...（ざんねん！）';
          clearTimeText.textContent =
            outcome === 'slimed-lose'
              ? 'スライムに飲まれてしまった！'
              : rivalFinishTime != null
              ? `${who}のタイム  ${formatTime(rivalFinishTime)}`
              : `${who}が先にゴールしました！`;
        }
        if (nextCourseBtn) {
          nextCourseBtn.textContent = `次のコースへ！（コース${courseNum + 1}）`;
          nextCourseBtn.classList.remove('hidden');
        }
        replayBtn.textContent = 'タイトルへ戻る';
      } else {
        clearSubBadge.textContent = `全${totalCourses}コース終了！ 最終結果 ${scoreText}`;
        if (allCoursesPlayerWins > allCoursesRivalWins) {
          clearLogo.textContent = 'GRAND CHAMPION! 🏆';
        } else if (allCoursesPlayerWins < allCoursesRivalWins) {
          clearLogo.textContent = 'YOU LOSE...';
        } else {
          clearLogo.textContent = 'DRAW!（ひきわけ）';
        }
        clearTimeText.textContent = didWin
          ? outcome === 'slimed-win'
            ? `最終戦勝利！（${scoreText}）`
            : `最終戦タイム ${formatTime(courseTime)}（${scoreText}）`
          : outcome === 'slimed-lose'
          ? `最終戦はスライムに飲まれた！（${scoreText}）`
          : `${who}が最終戦を先着！（${scoreText}）`;
        rematchBtn.textContent = 'もういちど全コース対戦';
        rematchBtn.classList.remove('hidden');
        replayBtn.textContent = 'タイトルへ戻る';
      }
    }
  } else if (outcome === 'win' || outcome === 'slimed-win') {
    clearSubBadge.textContent = outcome === 'slimed-win' ? 'RIVAL SLIMED!' : '1位！';
    clearLogo.textContent = 'YOU WIN!（しょうり！）';
    if (world && world.volley) {
      const isGuest = raceMode === 'multi' && mp.role === 'guest';
      const myS = isGuest ? world.volley.farScore : world.volley.nearScore;
      const rivS = isGuest ? world.volley.nearScore : world.volley.farScore;
      clearTimeText.textContent = `スコア  ${myS} - ${rivS}（5点先取）`;
    } else if (world && world.isLongJumpMinigame) {
      const ls = world.ljState;
      const who = raceMode === 'cpu' ? 'CPU' : 'お友達';
      clearTimeText.textContent = `記録：${ls.distanceMeters.toFixed(1)} m！（ベスト角度誤差 ${ls.angleDiff}°） / ${who}：${(ls.rivalDistanceMeters ?? 0).toFixed(1)} m`;
    } else {
      clearTimeText.textContent =
        outcome === 'slimed-win'
          ? 'ライバルがスライムに飲まれた！'
          : `クリアタイム  ${formatTime(courseTime)}`;
    }
    rematchBtn.classList.remove('hidden');
    replayBtn.textContent = 'タイトルへ戻る';
  } else if (outcome === 'lose' || outcome === 'slimed-lose') {
    clearSubBadge.textContent = outcome === 'slimed-lose' ? 'SLIMED!' : '2位！';
    clearLogo.textContent =
      outcome === 'slimed-lose' ? 'SLIMED!（だつらく…）' : 'YOU LOSE...（ざんねん！）';
    const who = raceMode === 'cpu' ? 'CPU' : 'お友達';
    if (world && world.isLongJumpMinigame) {
      const ls = world.ljState;
      clearTimeText.textContent = `記録：${ls.distanceMeters.toFixed(1)} m！（ベスト角度誤差 ${ls.angleDiff}°） / ${who}：${(ls.rivalDistanceMeters ?? 0).toFixed(1)} m`;
    } else {
      clearTimeText.textContent =
        outcome === 'slimed-lose'
          ? 'スライムに飲まれてしまった！'
          : rivalFinishTime != null
          ? `${who}のタイム  ${formatTime(rivalFinishTime)}`
          : `${who}が先にゴールしました！`;
    }
    rematchBtn.classList.remove('hidden');
    replayBtn.textContent = 'タイトルへ戻る';
  } else if (outcome === 'slimed') {
    clearSubBadge.textContent = 'SLIMED!';
    clearLogo.textContent = 'SLIMED! TRY AGAIN';
    clearTimeText.textContent = `到達ゾーン  Zone ${currentZone}/4`;
    replayBtn.textContent = 'もういちどあそぶ (R)';
  } else if (world && world.isLongJumpMinigame) {
    const ls = world.ljState;
    clearSubBadge.textContent = ls.isBestAngleHit ? 'BEST ANGLE!! 🏆' : 'BIG JUMP!';
    clearLogo.textContent = `記録：${ls.distanceMeters.toFixed(1)} m！`;
    clearTimeText.textContent = `記録：${ls.distanceMeters.toFixed(1)} m！（ベスト角度誤差 ${ls.angleDiff}°）`;
    replayBtn.textContent = 'もういちどあそぶ (R)';
  } else {
    clearSubBadge.textContent = 'QUALIFIED!';
    clearLogo.textContent = 'STAGE CLEAR!';
    clearTimeText.textContent = `CLEAR TIME  ${formatTime(courseTime)}`;
    replayBtn.textContent = 'もういちどあそぶ (R)';
  }
  setAimMode(false);
  clearOverlay.classList.remove('hidden');
}

// --- オンライン 1v1 ロビー ＆ PeerJS 制御 ---
function setMpStatus(kind, msg) {
  mpStatusBadge.textContent = msg;
  mpStatusBadge.className = `mp-status-badge ${kind}`;
  mpCopyBtn.classList.toggle('hidden', kind !== 'waiting');
}

function enterTitleScreen() {
  mp.disconnect(true);
  pendingHaySeed = null;
  pendingJumpSeed = null;
  restorePlayerFromCloseUp();
  raceMode = 'solo';
  gameState = 'title';
  resetAllCoursesState(false);
  rival.root.visible = false;
  rankChip.classList.add('hidden');
  mpOpenBtn.classList.remove('connected');
  mpModal.classList.add('hidden');
  courseSelectOverlay.classList.add('hidden');
  if (nextCourseBtn) nextCourseBtn.classList.add('hidden');
  rematchBtn.classList.add('hidden');
  clearOverlay.classList.add('hidden');
  countdownOverlay.classList.add('hidden');
  fadeCurtain.classList.remove('visible');
  setMpStatus('idle', 'あいことばを決めてスタートしよう！');

  loadCourse('course1');
  resetGame();
  // タイトル画面：うさぎをカメラ正面（+Z方向、少し可愛く首を傾げた角度）に配置
  player.root.position.set(0, 0.05, 7.0);
  player.root.quaternion.setFromAxisAngle(upAxis, 0.22);
  player.velocity.set(0, 0, 0);
  player.isGrounded = true;

  currentCamPos.set(0.45, 1.08, 9.5);
  currentCamLook.set(0, 0.88, 7.35);
  camera.position.copy(currentCamPos);
  camera.lookAt(currentCamLook);

  document.body.classList.add('on-title');
  titleOverlay.classList.remove('hidden');
}

function openCourseSelect(mode) {
  soundFX.unlockBgm();
  pendingMode = mode;
  const labels = {
    solo: 'シングルプレイ',
    cpu: 'CPUバトル',
    multi: 'お友達とバトル'
  };
  courseSelectModeBadge.textContent = labels[mode] || 'シングルプレイ';
  titleOverlay.classList.add('hidden');
  courseSelectOverlay.classList.remove('hidden');
}

function closeMpModal() {
  mpModal.classList.add('hidden');
  if (!mp.connected && mp.peer) {
    mp.disconnect(true);
    setMpStatus('idle', 'あいことばを決めてスタートしよう！');
  }
  if (gameState === 'title') {
    if (mpModalReturnTarget === 'course-select') {
      courseSelectOverlay.classList.remove('hidden');
    } else {
      titleOverlay.classList.remove('hidden');
    }
  }
}

function handleCourseChosen(courseId) {
  if (courseId === 'all') {
    resetAllCoursesState(true);
    selectedCourseId = ALL_COURSES_ORDER[0];
  } else {
    resetAllCoursesState(false);
    selectedCourseId = courseId;
  }
  courseSelectOverlay.classList.add('hidden');
  if (pendingMode === 'solo') {
    if (selectedCourseId === 'course9') {
      // コース9：シングルプレイもCPU相手に対戦で5点先取！
      startCpuBattle('course9');
    } else {
      startSoloSwoop(selectedCourseId);
    }
  } else if (pendingMode === 'cpu') {
    startCpuBattle(selectedCourseId);
  } else {
    // お友達とバトル：PeerJS ルームモーダルを開く（ホスト作成時に courseId を送信）
    mpModalReturnTarget = 'course-select';
    mpModal.classList.remove('hidden');
  }
}

function startSoloCourseTransition(courseId = selectedCourseId, toastMsg = '') {
  soundFX.unlockBgm();
  clearOverlay.classList.add('hidden');
  courseSelectOverlay.classList.add('hidden');
  mpModal.classList.add('hidden');
  fadeCurtain.classList.add('visible');

  setTimeout(() => {
    loadCourse(courseId);
    raceMode = 'solo';
    gameState = 'playing';
    titleOverlay.classList.add('hidden');
    document.body.classList.remove('on-title');
    rival.root.visible = false;
    rankChip.classList.add('hidden');
    resetGame();
    updateCourseProgressHud();

    if (world.isHayMinigame) {
      world.getCloseUpCamera(camera.aspect, elapsedTime, currentCamPos, currentCamLook);
    } else if (world.isLongJumpMinigame) {
      world.getSideCamera(camera.aspect, currentCamPos, currentCamLook);
    } else {
      const orbitDist = 8.8;
      const cosP = Math.cos(camPitch);
      const sinP = Math.sin(camPitch);
      currentCamPos.set(
        respawnPos.x,
        respawnPos.y + 2.1 + sinP * orbitDist,
        respawnPos.z + orbitDist * cosP
      );
      currentCamLook.set(respawnPos.x, respawnPos.y + 1.35, respawnPos.z);
    }
    camera.position.copy(currentCamPos);
    camera.lookAt(currentCamLook);

    fadeCurtain.classList.remove('visible');
    if (toastMsg) {
      showToast(toastMsg);
    }
  }, 360);
}

function advanceToNextAllCourse() {
  if (!isAllCoursesMode) return;
  if (allCoursesIndex + 1 >= ALL_COURSES_ORDER.length) return;
  clearOverlay.classList.add('hidden');
  if (nextCourseBtn) nextCourseBtn.classList.add('hidden');
  allCoursesIndex += 1;
  const nextCourseId = ALL_COURSES_ORDER[allCoursesIndex];
  selectedCourseId = nextCourseId;

  if (raceMode === 'solo') {
    startSoloCourseTransition(
      nextCourseId,
      `🏁 COURSE ${allCoursesIndex + 1}/${ALL_COURSES_ORDER.length} スタート！`
    );
  } else if (raceMode === 'cpu') {
    startCpuBattle(nextCourseId);
  } else if (raceMode === 'multi' && mp.connected) {
    const newSeed = Math.floor(100000 + Math.random() * 900000);
    pendingHaySeed = newSeed;
    pendingJumpSeed = newSeed;
    mp.sendEvent({
      t: 'nextCourse',
      courseIndex: allCoursesIndex,
      courseId: nextCourseId === 'course10' ? 10 : nextCourseId === 'course11' ? 11 : nextCourseId,
      haySeed: newSeed,
      jumpSeed: newSeed
    });
    startMultiplayerCountdown(3200, nextCourseId);
  } else {
    enterTitleScreen();
  }
}

function startSoloSwoop(courseId = selectedCourseId) {
  soundFX.unlockBgm();
  loadCourse(courseId);
  resetGame();
  // タイトルうさぎ顔アップの基準位置からスウープ開始
  player.root.position.copy(world.startSpawn);
  player.root.quaternion.setFromAxisAngle(upAxis, 0.22);
  player.velocity.set(0, 0, 0);
  player.isGrounded = true;

  raceMode = 'solo';
  updateCourseProgressHud();
  stageCleared = false;
  courseTime = 0;
  currentZone = 1;
  camYaw = 0;
  camPitch = 0.28;

  titleOverlay.classList.add('hidden');
  courseSelectOverlay.classList.add('hidden');
  mpModal.classList.add('hidden');

  // 現在の顔アップ位置から、通常の背後TPSカメラ（コース10は口元クローズアップ位置）へ滑らかにスウープ遷移
  swoopStartPos.copy(currentCamPos);
  swoopStartLook.copy(currentCamLook);

  if (world.isHayMinigame) {
    world.getCloseUpCamera(camera.aspect, elapsedTime, swoopEndPos, swoopEndLook);
  } else if (world.isLongJumpMinigame) {
    world.getSideCamera(camera.aspect, swoopEndPos, swoopEndLook);
  } else {
    const orbitDist = 8.8;
    const cosP = Math.cos(camPitch);
    const sinP = Math.sin(camPitch);
    swoopEndPos.set(
      player.root.position.x + Math.sin(camYaw) * orbitDist * cosP,
      player.root.position.y + 2.1 + sinP * orbitDist,
      player.root.position.z + Math.cos(camYaw) * orbitDist * cosP
    );
    swoopEndLook.set(
      player.root.position.x,
      player.root.position.y + 1.35,
      player.root.position.z
    );
  }

  swoopTimer = 0;
  gameState = 'intro-swoop';
}

function startCpuBattle(courseId = selectedCourseId) {
  soundFX.unlockBgm();
  mp.disconnect(true);
  mpModal.classList.add('hidden');
  courseSelectOverlay.classList.add('hidden');
  fadeCurtain.classList.add('visible');

  setTimeout(() => {
    loadCourse(courseId);
    raceMode = 'cpu';
    gameState = 'playing';
    updateCourseProgressHud();
    titleOverlay.classList.add('hidden');
    document.body.classList.remove('on-title');
    rankChip.classList.remove('hidden');
    mpOpenBtn.classList.remove('connected');

    updateRivalNameplate(rival, 'CPU', '#ff9f2e');
    rival.root.visible = true;

    resetGame();
    if (world.isHayMinigame) {
      rival.root.visible = false;
      cpuRival.reset(1.8);
      world.getCloseUpCamera(camera.aspect, elapsedTime, currentCamPos, currentCamLook);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);
      updateHayHud();
    } else if (world.isLongJumpMinigame) {
      rival.root.visible = false;
      cpuRival.reset(1.8);
      world.getSideCamera(camera.aspect, currentCamPos, currentCamLook);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);
      updateLongJumpHud();
    } else if (world.volley) {
      respawnPos.set(0, 0.08, 6.2);
      player.root.position.copy(respawnPos);
      player.root.quaternion.setFromAxisAngle(upAxis, Math.PI);
      rival.root.position.set(0, 0.08, -6.2);
      rival.root.quaternion.setFromAxisAngle(upAxis, 0);
      rankChip.classList.add('hidden');
      currentCamPos.set(0, 12.2, 22.8);
      currentCamLook.set(0, 2.2, -1.5);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);
    } else {
      respawnPos.set(-1.8, world.startSpawn.y, world.startSpawn.z);
      player.root.position.copy(respawnPos);
      cpuRival.reset(1.8);

      // カメラをうさぎ背後へ即座にスナップ
      const orbitDist = 8.8;
      const cosP = Math.cos(camPitch);
      const sinP = Math.sin(camPitch);
      currentCamPos.set(
        respawnPos.x,
        respawnPos.y + 2.1 + sinP * orbitDist,
        respawnPos.z + orbitDist * cosP
      );
      currentCamLook.set(respawnPos.x, respawnPos.y + 1.35, respawnPos.z);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);
    }

    countdownRemaining = 3.2;
    goBannerTimer = 0;
    lastCountdownNum = 0;
    countdownOverlay.classList.remove('hidden');

    fadeCurtain.classList.remove('visible');
  }, 360);
}

function startMultiplayerCountdown(delayMs = 3200, courseId = selectedCourseId) {
  // 黒フェードアウト → スタートラインへ配置＆背後カメラ切替 → フェードイン＆3,2,1,GO!
  mpModal.classList.add('hidden');
  courseSelectOverlay.classList.add('hidden');
  fadeCurtain.classList.add('visible');

  setTimeout(() => {
    loadCourse(courseId);
    raceMode = 'multi';
    gameState = 'playing';
    updateCourseProgressHud();
    titleOverlay.classList.add('hidden');
    document.body.classList.remove('on-title');
    rankChip.classList.remove('hidden');
    mpOpenBtn.classList.add('connected');
    updateRivalNameplate(rival, 'お友達', '#ff6aa8');
    rival.root.visible = true;

    // ホストは手前(+Z)or左レーン、ゲストは奥(-Z)or右レーンに整列
    const isGuest = mp.role === 'guest';
    const myX = world.volley ? 0 : mp.role === 'host' ? -1.8 : 1.8;
    const rivalX = world.volley ? 0 : -myX;
    resetGame();
    if (world.isHayMinigame) {
      rival.root.visible = false;
      world.getCloseUpCamera(camera.aspect, elapsedTime, currentCamPos, currentCamLook);
      updateHayHud();
    } else if (world.isLongJumpMinigame) {
      rival.root.visible = false;
      world.getSideCamera(camera.aspect, currentCamPos, currentCamLook);
      updateLongJumpHud();
    } else if (world.volley) {
      respawnPos.set(0, 0.08, isGuest ? -6.2 : 6.2);
      camYaw = isGuest ? Math.PI : 0;
      rankChip.classList.add('hidden');
      const zSign = isGuest ? -1 : 1;
      currentCamPos.set(0, 12.2, zSign * 22.8);
      currentCamLook.set(0, 2.2, -zSign * 1.5);
    } else {
      respawnPos.set(myX, world.startSpawn.y, world.startSpawn.z);
      const orbitDist = 8.8;
      const cosP = Math.cos(camPitch);
      const sinP = Math.sin(camPitch);
      currentCamPos.set(
        respawnPos.x,
        respawnPos.y + 2.1 + sinP * orbitDist,
        respawnPos.z + orbitDist * cosP
      );
      currentCamLook.set(respawnPos.x, respawnPos.y + 1.35, respawnPos.z);
    }
    player.root.position.copy(respawnPos);
    camera.position.copy(currentCamPos);
    camera.lookAt(currentCamLook);

    rivalNet.targetPos.set(rivalX, world.startSpawn.y, world.startSpawn.z);
    rivalNet.targetYaw = Math.PI;
    rivalNet.anim = 'idle';
    rivalNet.speed = 0;
    rivalNet.dive = false;
    rivalNet.stun = false;
    rivalNet.zone = 1;
    rivalNet.launcher = false;
    rivalNet.trapped = false;
    rival.root.position.copy(rivalNet.targetPos);
    rival.root.quaternion.setFromAxisAngle(upAxis, Math.PI);

    countdownRemaining = Math.max(1.5, delayMs / 1000);
    goBannerTimer = 0;
    lastCountdownNum = 0;
    countdownOverlay.classList.remove('hidden');

    fadeCurtain.classList.remove('visible');
  }, 380);
}

const mp = new MultiplayerManager({
  onStatus(kind, msg) {
    setMpStatus(kind, msg);
  },
  onConnected() {
    showToast('お友達とつながりました！');
  },
  onRivalState(data) {
    rivalNet.targetPos.set(data.x, data.y, data.z);
    rivalNet.targetYaw = data.yaw;
    rivalNet.anim = data.anim || 'idle';
    rivalNet.speed = data.speed || 0;
    rivalNet.dive = Boolean(data.dive);
    rivalNet.stun = Boolean(data.stun);
    rivalNet.zone = data.zone || 1;
    rivalNet.launcher = Boolean(data.launcher);
    rivalNet.trapped = Boolean(data.trapped);
    rivalNet.hasKey = Boolean(data.hasKey);
  },
  onEvent(evt) {
    if (evt.t === 'start') {
      if (evt.allCourses) {
        resetAllCoursesState(true);
        allCoursesIndex = Math.min(ALL_COURSES_ORDER.length - 1, Math.max(0, evt.courseIndex || 0));
      } else {
        resetAllCoursesState(false);
      }
      pendingHaySeed = evt.haySeed || null;
      pendingJumpSeed = evt.jumpSeed || null;
      const targetCourse = normalizeCourseId(evt.courseId || selectedCourseId || 'course1');
      startMultiplayerCountdown(evt.delayMs || 3200, targetCourse);
    } else if (evt.t === 'nextCourse' && mp.connected) {
      isAllCoursesMode = true;
      allCoursesIndex = Math.min(ALL_COURSES_ORDER.length - 1, Math.max(0, evt.courseIndex || 0));
      pendingHaySeed = evt.haySeed || Date.now();
      pendingJumpSeed = evt.jumpSeed || Date.now();
      const targetCourse = normalizeCourseId(evt.courseId || ALL_COURSES_ORDER[allCoursesIndex]);
      startMultiplayerCountdown(3200, targetCourse);
    } else if (evt.t === 'jumpFinish' && raceMode === 'multi' && world && world.isLongJumpMinigame) {
      const m = Math.max(0, Number(evt.meters) || 0);
      world.ljState.rivalDistanceMeters = m;
      world.ljState.rivalFinished = true;
      world.updateRivalFlag(m);
      updateLongJumpHud();
      evaluateLongJumpOutcome();
      if (!stageCleared && !world.ljState.landed) {
        showToast(`⚡ お友達の記録：${m.toFixed(1)} m！`);
      }
    } else if (evt.t === 'hayProgress' && raceMode === 'multi' && world && world.isHayMinigame) {
      world.hayState.rivalRemainingPct = Math.max(0, Number(evt.rem) || 0);
      world.hayState.rivalPenaltySeconds = Math.max(0, Number(evt.pen) || 0);
      updateHayHud();
      evaluateHayMatchOutcome();
    } else if (evt.t === 'hayFinish' && raceMode === 'multi' && world && world.isHayMinigame) {
      world.hayState.rivalRemainingPct = 0;
      if (evt.pen != null) {
        world.hayState.rivalPenaltySeconds = Math.max(0, Number(evt.pen) || 0);
      }
      world.hayState.rivalFinishTime = Number(evt.finishTime);
      updateHayHud();
      evaluateHayMatchOutcome();
      if (!stageCleared && !world.hayState.finished) {
        showToast(
          `⚡ お友達が完食（${formatTime(world.hayState.rivalFinishTime)}）！追い抜くチャンス！`
        );
      }
    } else if (evt.t === 'goal' && raceMode === 'multi' && !stageCleared) {
      triggerStageClear('lose', evt.finishTime);
    } else if (evt.t === 'slimed' && raceMode === 'multi' && !stageCleared) {
      triggerStageClear('slimed-win');
    } else if (evt.t === 'bubbleHit' && raceMode === 'multi' && !stageCleared) {
      trapPlayerInBubble(evt.duration || 5.0);
    } else if (evt.t === 'bubbleShot' && raceMode === 'multi') {
      raceBubbles.fire(
        new THREE.Vector3(evt.ox, evt.oy, evt.oz),
        new THREE.Vector3(evt.dx, evt.dy, evt.dz),
        'remote',
        evt.minigame ? 40 : 38,
        { minigame: Boolean(evt.minigame) }
      );
      soundFX.playBubbleShot();
    } else if (evt.t === 'volley' && world && world.volley && mp.role === 'guest') {
      world.applyNetState(evt);
      updateVolleyHud();
    } else if (evt.t === 'volleyHit' && world && world.volley && mp.role === 'host') {
      world.applyGuestHit(evt.vx, evt.vy, evt.vz, evt.bx, evt.by, evt.bz);
      soundFX.playBounce();
    } else if (evt.t === 'volleyPoint' && world && world.volley && mp.role === 'guest') {
      world.applyNetState(evt);
      updateVolleyHud();
      const iScored = evt.for === 'far';
      showToast(iScored ? `🎉 POINT! ${evt.s2} - ${evt.s1}` : `💥 失点… ${evt.s2} - ${evt.s1}`);
      if (iScored) soundFX.playCheckpoint();
      else soundFX.playBonk();
    } else if (evt.t === 'volleyEnd' && world && world.volley && mp.role === 'guest' && !stageCleared) {
      world.applyNetState(evt);
      updateVolleyHud();
      triggerStageClear(evt.winner === 'far' ? 'win' : 'lose');
    } else if (evt.t === 'rematch' && mp.connected) {
      if (evt.allCourses) {
        resetAllCoursesState(true);
        allCoursesIndex = Math.min(ALL_COURSES_ORDER.length - 1, Math.max(0, evt.courseIndex || 0));
      }
      pendingHaySeed = evt.haySeed || Date.now();
      pendingJumpSeed = evt.jumpSeed || Date.now();
      startMultiplayerCountdown(3200, normalizeCourseId(evt.courseId || selectedCourseId));
    }
  },
  onDisconnect() {
    rival.root.visible = false;
    rankChip.classList.add('hidden');
    mpOpenBtn.classList.remove('connected');
    if (nextCourseBtn) nextCourseBtn.classList.add('hidden');
    rematchBtn.classList.add('hidden');
    showToast('お友達との通信が切れました');
  }
});

function setLobbyTab(tab) {
  lobbyTab = tab;
  mpTabHost.classList.toggle('active', tab === 'host');
  mpTabJoin.classList.toggle('active', tab === 'join');
  mpSubmitBtn.textContent = tab === 'host' ? 'へやを作って待つ' : 'このへやに参加する';
  mpRandomBtn.style.display = tab === 'host' ? '' : 'none';
}

btnSoloCourse.addEventListener('click', () => openCourseSelect('solo'));
btnCpuCourse.addEventListener('click', () => openCourseSelect('cpu'));
btnVsCourse.addEventListener('click', () => openCourseSelect('multi'));
if (btnSelectAllCourses) {
  btnSelectAllCourses.addEventListener('click', () => handleCourseChosen('all'));
}
btnSelectCourse1.addEventListener('click', () => handleCourseChosen('course1'));
btnSelectCourse2.addEventListener('click', () => handleCourseChosen('course2'));
if (btnSelectCourse3) {
  btnSelectCourse3.addEventListener('click', () => handleCourseChosen('course3'));
}
if (btnSelectCourse4) {
  btnSelectCourse4.addEventListener('click', () => handleCourseChosen('course4'));
}
if (btnSelectCourse5) {
  btnSelectCourse5.addEventListener('click', () => handleCourseChosen('course5'));
}
if (btnSelectCourse6) {
  btnSelectCourse6.addEventListener('click', () => handleCourseChosen('course6'));
}
if (btnSelectCourse7) {
  btnSelectCourse7.addEventListener('click', () => handleCourseChosen('course7'));
}
if (btnSelectCourse8) {
  btnSelectCourse8.addEventListener('click', () => handleCourseChosen('course8'));
}
if (btnSelectCourse9) {
  btnSelectCourse9.addEventListener('click', () => handleCourseChosen('course9'));
}
if (btnSelectCourse10) {
  btnSelectCourse10.addEventListener('click', () => handleCourseChosen('course10'));
}
if (btnSelectCourse11) {
  btnSelectCourse11.addEventListener('click', () => handleCourseChosen('course11'));
}
if (ljBtnLeft) {
  ljBtnLeft.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    triggerLjFoot('left', ljBtnLeft);
  });
}
if (ljBtnRight) {
  ljBtnRight.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    triggerLjFoot('right', ljBtnRight);
  });
}
if (ljBtnJump) {
  ljBtnJump.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    activeJumpPointerId = e.pointerId;
    triggerLjJumpDown();
  });
  window.addEventListener('pointerup', (e) => {
    if (activeJumpPointerId !== null && e.pointerId === activeJumpPointerId) {
      activeJumpPointerId = null;
      triggerLjJumpUp();
    }
  });
  window.addEventListener('pointercancel', (e) => {
    if (activeJumpPointerId !== null && e.pointerId === activeJumpPointerId) {
      activeJumpPointerId = null;
      triggerLjJumpUp();
    }
  });
}
if (hayMashBtn) {
  hayMashBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    triggerHayMash();
  });
  hayMashBtn.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
  });
}
if (bearTalkBtn) {
  bearTalkBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  bearTalkBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    startBearCanChallenge();
  });
}
if (canResetBtn) {
  canResetBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  canResetBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const slot = getMyFestivalSlot();
    if (slot && isCanChallengeActive) {
      slot.canGame.spawnRound(slot.canGame.round || 1);
      updateCanGameHud();
      soundFX.playAimToggle(true);
    }
  });
}
if (canExitBtn) {
  canExitBtn.addEventListener('pointerdown', (e) => e.stopPropagation());
  canExitBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    exitBearCanChallenge();
  });
}
btnCourseBackTitle.addEventListener('click', () => {
  courseSelectOverlay.classList.add('hidden');
  titleOverlay.classList.remove('hidden');
});
titleBackBtn.addEventListener('click', enterTitleScreen);

mpOpenBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  mpModalReturnTarget = gameState === 'title' ? 'title' : 'playing';
  mpModal.classList.remove('hidden');
});
mpCloseBtn.addEventListener('click', closeMpModal);
mpTabHost.addEventListener('click', () => setLobbyTab('host'));
mpTabJoin.addEventListener('click', () => setLobbyTab('join'));
mpRandomBtn.addEventListener('click', () => {
  mpCodeInput.value = MultiplayerManager.generateRandomCode();
});
mpSubmitBtn.addEventListener('click', () => {
  soundFX.unlockBgm();
  if (lobbyTab === 'host') {
    if (!mpCodeInput.value.trim()) {
      mpCodeInput.value = MultiplayerManager.generateRandomCode();
    }
    mp.hostRoom(mpCodeInput.value, selectedCourseId, isAllCoursesMode);
  } else {
    mp.joinRoom(mpCodeInput.value);
  }
});
mpCopyBtn.addEventListener('click', () => {
  if (!mp.roomCode) return;
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(mp.roomCode).catch(() => {});
  }
  mpCopyBtn.textContent = '✓ コピーしました！';
  setTimeout(() => {
    mpCopyBtn.textContent = '📋 あいことばをコピー';
  }, 1500);
});
mpSoloBtn.addEventListener('click', enterTitleScreen);
if (nextCourseBtn) {
  nextCourseBtn.addEventListener('click', advanceToNextAllCourse);
}
rematchBtn.addEventListener('click', () => {
  clearOverlay.classList.add('hidden');
  rematchBtn.classList.add('hidden');
  if (isAllCoursesMode) {
    resetAllCoursesState(true);
    selectedCourseId = ALL_COURSES_ORDER[0];
    if (raceMode === 'solo') {
      startSoloCourseTransition(selectedCourseId, '🏁 全コースチャレンジ 再スタート！');
    } else if (raceMode === 'cpu') {
      startCpuBattle(selectedCourseId);
    } else if (mp.connected) {
      mp.sendEvent({ t: 'rematch', courseId: selectedCourseId, allCourses: true, courseIndex: 0 });
      startMultiplayerCountdown(3200, selectedCourseId);
    } else {
      enterTitleScreen();
    }
    return;
  }
  if (raceMode === 'cpu') {
    startCpuBattle(selectedCourseId);
  } else if (mp.connected) {
    const newSeed = Math.floor(100000 + Math.random() * 900000);
    pendingHaySeed = newSeed;
    pendingJumpSeed = newSeed;
    const wireId =
      selectedCourseId === 'course10' ? 10 : selectedCourseId === 'course11' ? 11 : selectedCourseId;
    mp.sendEvent({ t: 'rematch', courseId: wireId, haySeed: newSeed, jumpSeed: newSeed });
    startMultiplayerCountdown(3200, selectedCourseId);
  } else {
    enterTitleScreen();
  }
});

// --- 入力イベント ---
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !mpModal.classList.contains('hidden')) {
    closeMpModal();
    return;
  }
  if (document.activeElement === mpCodeInput) return;

  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
  keys.add(e.code);

  if (e.code === 'KeyR' && !e.repeat && gameState === 'playing') {
    if (raceMode === 'multi' && mp.connected) {
      if (!world.isHayMinigame && !world.isLongJumpMinigame) respawnAtCheckpoint();
    } else if (raceMode === 'cpu') {
      startCpuBattle();
    } else {
      resetGame();
    }
    return;
  }

  // コース11専用：←/A/Z 左足、→/D/X 右足、Space/↑ ジャンプ（長押し→離す）
  if (world && world.isLongJumpMinigame && gameState === 'playing' && !stageCleared) {
    if (!e.repeat) {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA' || e.code === 'KeyZ') {
        e.preventDefault();
        triggerLjFoot('left', ljBtnLeft);
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD' || e.code === 'KeyX') {
        e.preventDefault();
        triggerLjFoot('right', ljBtnRight);
      } else if (e.code === 'Space' || e.code === 'ArrowUp') {
        e.preventDefault();
        ljSpaceHeld = true;
        triggerLjJumpDown();
      }
    }
    return;
  }

  // コース10専用：Space / Z / Enter 連打でもぐもぐ
  if (world && world.isHayMinigame && gameState === 'playing' && !stageCleared) {
    if (
      !e.repeat &&
      (e.code === 'Space' ||
        e.code === 'KeyZ' ||
        e.code === 'Enter' ||
        e.code === 'NumpadEnter')
    ) {
      e.preventDefault();
      triggerHayMash();
    }
    return;
  }

  if (e.code === 'Space' && !e.repeat) {
    triggerJump();
  }

  if (e.code === 'KeyE' && !e.repeat && gameState === 'playing' && !stageCleared) {
    toggleAimMode();
  }

  if (e.code === 'KeyF' && !e.repeat && gameState === 'playing' && !stageCleared) {
    if (!bearTalkBar.classList.contains('hidden')) {
      startBearCanChallenge();
    }
  }

  if ((e.code === 'ShiftLeft' || e.code === 'ShiftRight') && !e.repeat && !stageCleared) {
    triggerMidAirDive();
  }
});

// --- モバイル・バーチャルパッド＆マルチタッチカメラ初期化 ---
const touchControls = createTouchControls({
  canvas,
  onJump: triggerJump,
  onDive: triggerMidAirDive,
  onAimToggle: toggleAimMode,
  onFire: firePlayerBubble,
  onCameraDelta(dx, dy) {
    if (
      stageCleared ||
      gameState !== 'playing' ||
      isCanChallengeActive ||
      (world && (world.isHayMinigame || world.isLongJumpMinigame))
    ) {
      return;
    }
    const sens = isAimMode ? 0.0042 : 0.0055;
    camYaw -= dx * sens;
    camPitch = THREE.MathUtils.clamp(camPitch + dy * sens, -0.32, 0.82);
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
  if (
    world &&
    world.isLongJumpMinigame &&
    ljSpaceHeld &&
    (e.code === 'Space' || e.code === 'ArrowUp')
  ) {
    ljSpaceHeld = false;
    triggerLjJumpUp();
  }
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

canvas.addEventListener('pointerdown', (e) => {
  if (world && world.isLongJumpMinigame) return;
  if (world && world.isHayMinigame && !stageCleared && gameState === 'playing') {
    if (!e.isPrimary) return;
    if (e.pointerType === 'touch' || e.button === 0) {
      e.preventDefault();
      triggerHayMash();
    }
    return;
  }
  if (!isCanChallengeActive || stageCleared || gameState !== 'playing') return;
  if (!e.isPrimary) return;
  if (e.pointerType === 'touch' || e.button === 0) {
    e.preventDefault();
    e.stopPropagation();
    reticleEl.style.left = `${e.clientX}px`;
    reticleEl.style.top = `${e.clientY}px`;
    firePlayerBubble(e.clientX, e.clientY);
  }
});

canvas.addEventListener('mousedown', (e) => {
  if (stageCleared || gameState !== 'playing') return;
  if (isCanChallengeActive || (world && (world.isHayMinigame || world.isLongJumpMinigame))) return;

  if (e.button === 2) {
    if (hasLauncherAvailable()) {
      toggleAimMode();
    } else {
      triggerMidAirDive();
    }
    return;
  }

  if (e.button === 0) {
    if (isAimMode && hasLauncherAvailable()) {
      firePlayerBubble();
      return;
    }
    isDraggingOrbit = true;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  }
});

canvas.addEventListener('dblclick', () => {
  if (
    gameState === 'playing' &&
    !stageCleared &&
    !(world && (world.isHayMinigame || world.isLongJumpMinigame)) &&
    document.pointerLockElement !== canvas &&
    canvas.requestPointerLock
  ) {
    canvas.requestPointerLock();
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    isDraggingOrbit = false;
  }
});

window.addEventListener('mousemove', (e) => {
  if (stageCleared || gameState !== 'playing') return;
  if (isCanChallengeActive) {
    reticleEl.style.left = `${e.clientX}px`;
    reticleEl.style.top = `${e.clientY}px`;
    return;
  }

  const isLocked = document.pointerLockElement === canvas;
  if (isLocked) {
    const sens = isAimMode ? 0.0022 : 0.0028;
    camYaw -= e.movementX * sens;
    camPitch = THREE.MathUtils.clamp(camPitch + e.movementY * sens, -0.32, 0.82);
  } else if (isDraggingOrbit || isAimMode) {
    if (isAimMode && !aimMouseInitialized && !isDraggingOrbit) {
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
      aimMouseInitialized = true;
      return;
    }
    const dx = e.movementX || e.clientX - lastMouseX;
    const dy = e.movementY || e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    const sens = isAimMode ? 0.0038 : 0.0052;
    camYaw -= dx * sens;
    camPitch = THREE.MathUtils.clamp(camPitch + dy * sens, -0.32, 0.82);
  }
});

window.addEventListener('blur', () => {
  keys.clear();
  isDraggingOrbit = false;
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

restartBtn.addEventListener('click', () => {
  if (raceMode === 'cpu') {
    startCpuBattle();
  } else {
    resetGame();
  }
});
replayBtn.addEventListener('click', () => {
  if (raceMode !== 'solo') {
    enterTitleScreen();
  } else if (isAllCoursesMode && stageCleared && replayBtn.textContent === 'タイトルへ戻る') {
    enterTitleScreen();
  } else {
    resetGame();
  }
});

// ブラウザ自動再生ポリシー準拠：初回ユーザー操作で BGM 再生開始
const unlockAudioOnce = () => {
  soundFX.unlockBgm();
};
window.addEventListener('keydown', unlockAudioOnce, { passive: true });
window.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
window.addEventListener('touchstart', unlockAudioOnce, { passive: true });

bgmToggleBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  const muted = soundFX.toggleBgmMute();
  bgmToggleIcon.textContent = muted ? '🔇' : '🔊';
  bgmToggleBtn.classList.toggle('muted', muted);
  bgmToggleBtn.setAttribute('aria-pressed', String(muted));
});

// 初期状態：タイトル画面（うさぎ顔アップ）で起動
enterTitleScreen();

/**
 * プレイヤーの真下にある床（静的ボックス・回転花ディスク・バウンドパッド）を探索
 */
function findSupportBelow(x, z, prevY, currY) {
  let bestY = -Infinity;
  let bestDisc = null;
  let bestPad = null;
  let bestDynPlat = null;
  let bestSlideRamp = null;
  const r = player.radius * 0.72;

  // 1. 静的ボックス足場
  for (const box of world.boxPlatforms) {
    if (
      x >= box.cx - box.halfW - r &&
      x <= box.cx + box.halfW + r &&
      z >= box.cz - box.halfD - r &&
      z <= box.cz + box.halfD + r
    ) {
      if (prevY >= box.topY - 0.55 && currY <= box.topY + 0.16) {
        if (box.topY > bestY) {
          bestY = box.topY;
          bestDisc = null;
          bestPad = null;
          bestDynPlat = null;
          bestSlideRamp = null;
        }
      }
    }
  }

  // 1.5 登りスロープ（Course 2 傾斜足場）
  if (world.ramps) {
    for (const ramp of world.ramps) {
      if (
        x >= ramp.cx - ramp.halfW - r &&
        x <= ramp.cx + ramp.halfW + r &&
        z >= ramp.cz - ramp.halfD - r &&
        z <= ramp.cz + ramp.halfD + r
      ) {
        const ry = ramp.getHeightAt(x, z);
        const snapUp = ramp.isDashFloor ? 0.95 : 0.4;
        if (prevY >= ry - 0.95 && currY <= ry + snapUp && ry > bestY) {
          bestY = ry;
          bestDisc = null;
          bestPad = null;
          bestDynPlat = null;
          bestSlideRamp = ramp.isSlide ? ramp : null;
        }
      }
    }
  }

  // 1.8 動的足場（Course 4 風車パドル・消える紅葉、Course 5 昇降リフト、Course 6 点滅キノコ）
  if (world.dynamicPlatforms) {
    for (const plat of world.dynamicPlatforms) {
      if (!plat.active) continue;
      const hit =
        plat.shape === 'disc'
          ? Math.hypot(x - plat.cx, z - plat.cz) <= plat.radius + r * 0.6
          : x >= plat.cx - plat.halfW - r &&
            x <= plat.cx + plat.halfW + r &&
            z >= plat.cz - plat.halfD - r &&
            z <= plat.cz + plat.halfD + r;
      if (hit && prevY >= plat.topY - 0.75 && currY <= plat.topY + 0.35 && plat.topY > bestY) {
        bestY = plat.topY;
        bestDisc = null;
        bestPad = null;
        bestDynPlat = plat;
        bestSlideRamp = null;
      }
    }
  }

  // 2. 回転花ターンテーブル
  for (const disc of world.turntables) {
    const dist = Math.hypot(x - disc.cx, z - disc.cz);
    if (dist <= disc.radius + r * 0.55) {
      if (prevY >= disc.topY - 0.55 && currY <= disc.topY + 0.16) {
        if (disc.topY > bestY) {
          bestY = disc.topY;
          bestDisc = disc;
          bestPad = null;
          bestDynPlat = null;
          bestSlideRamp = null;
        }
      }
    }
  }

  // 3. 蔓バネ・バウンドパッド（着地判定をやや広めに取って爽快に連鎖させる）
  for (const pad of world.bouncePads) {
    const dist = Math.hypot(x - pad.x, z - pad.z);
    if (dist <= pad.radius + r * 0.75) {
      if (prevY >= pad.y - 0.75 && currY <= pad.y + 0.35) {
        if (pad.y > bestY) {
          bestY = pad.y;
          bestDisc = null;
          bestPad = pad;
          bestDynPlat = null;
          bestSlideRamp = null;
        }
      }
    }
  }

  return {
    supportY: bestY,
    disc: bestDisc,
    pad: bestPad,
    dynPlat: bestDynPlat,
    slideRamp: bestSlideRamp
  };
}

/**
 * 足元ガイドリング用に真下の最寄りの床高さを取得
 */
function findShadowFloorY(x, y, z) {
  let floorY = -Infinity;
  const r = player.radius * 0.5;

  for (const box of world.boxPlatforms) {
    if (
      x >= box.cx - box.halfW - r &&
      x <= box.cx + box.halfW + r &&
      z >= box.cz - box.halfD - r &&
      z <= box.cz + box.halfD + r &&
      box.topY <= y + 0.4
    ) {
      floorY = Math.max(floorY, box.topY);
    }
  }
  if (world.ramps) {
    for (const ramp of world.ramps) {
      if (
        x >= ramp.cx - ramp.halfW - r &&
        x <= ramp.cx + ramp.halfW + r &&
        z >= ramp.cz - ramp.halfD - r &&
        z <= ramp.cz + ramp.halfD + r
      ) {
        const ry = ramp.getHeightAt(x, z);
        if (ry <= y + 0.5) {
          floorY = Math.max(floorY, ry);
        }
      }
    }
  }
  for (const disc of world.turntables) {
    if (Math.hypot(x - disc.cx, z - disc.cz) <= disc.radius + r && disc.topY <= y + 0.4) {
      floorY = Math.max(floorY, disc.topY);
    }
  }
  for (const pad of world.bouncePads) {
    if (Math.hypot(x - pad.x, z - pad.z) <= pad.radius + r && pad.y <= y + 0.5) {
      floorY = Math.max(floorY, pad.y);
    }
  }
  if (world.dynamicPlatforms) {
    for (const plat of world.dynamicPlatforms) {
      if (!plat.active || plat.topY > y + 0.5) continue;
      const hit =
        plat.shape === 'disc'
          ? Math.hypot(x - plat.cx, z - plat.cz) <= plat.radius + r
          : x >= plat.cx - plat.halfW - r &&
            x <= plat.cx + plat.halfW + r &&
            z >= plat.cz - plat.halfD - r &&
            z <= plat.cz + plat.halfD + r;
      if (hit) {
        floorY = Math.max(floorY, plat.topY);
      }
    }
  }
  return floorY;
}

// --- メインゲームループ ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const rawDt = Math.min(clock.getDelta(), 0.05);

  // インパクト時の短いヒットストップ演出
  if (hitStopTimer > 0) {
    hitStopTimer = Math.max(0, hitStopTimer - rawDt);
    renderer.render(scene, camera);
    return;
  }

  const dt = rawDt;
  elapsedTime += dt;

  // 同期スタートカウントダウン（3, 2, 1, GO!）
  if (countdownRemaining > 0) {
    countdownRemaining = Math.max(0, countdownRemaining - dt);
    const num = Math.ceil(countdownRemaining);
    if (num > 0 && num !== lastCountdownNum) {
      lastCountdownNum = num;
      countdownText.textContent = String(num);
      soundFX.playAimToggle(true);
    }
    if (countdownRemaining === 0) {
      countdownText.textContent = 'GO!';
      goBannerTimer = 0.7;
      soundFX.playCheckpoint();
    }
  } else if (goBannerTimer > 0) {
    goBannerTimer = Math.max(0, goBannerTimer - dt);
    if (goBannerTimer === 0) {
      countdownOverlay.classList.add('hidden');
    }
  }

  if (gameState === 'playing' && !stageCleared && countdownRemaining <= 0) {
    if (world && world.isHayMinigame) {
      hayBaseTime += dt;
      if (!world.hayState.finished) {
        courseTime += dt;
      }
      evaluateHayMatchOutcome();
    } else {
      courseTime += dt;
    }
    updateHud();
  }
  if (hayPenaltyPopupTimer > 0) {
    hayPenaltyPopupTimer = Math.max(0, hayPenaltyPopupTimer - dt);
    if (hayPenaltyPopupTimer === 0 && hayPenaltyPopupEl) {
      hayPenaltyPopupEl.classList.add('hidden');
    }
  }
  if (hayTimerFlashTimer > 0) {
    hayTimerFlashTimer = Math.max(0, hayTimerFlashTimer - dt);
    if (hayTimerFlashTimer === 0 && timerChipEl) {
      timerChipEl.classList.remove('penalty-flash');
    }
  }
  soundFX.setBgmUrgency(
    gameState === 'playing' && !stageCleared && (currentZone >= 3 || courseTime >= 45)
  );
  soundFX.updateBgm(dt);

  if (toastTimer > 0) {
    toastTimer = Math.max(0, toastTimer - dt);
    if (toastTimer === 0) {
      checkpointToast.classList.add('hidden');
    }
  }
  if (knockbackCooldown > 0) knockbackCooldown = Math.max(0, knockbackCooldown - dt);
  if (knockbackStunTimer > 0) {
    knockbackStunTimer = Math.max(0, knockbackStunTimer - dt);
    tumbleAngleX += tumbleVelX * dt;
    tumbleAngleZ += tumbleVelZ * dt;
  }
  if (cameraShakeTimer > 0) cameraShakeTimer = Math.max(0, cameraShakeTimer - dt);
  if (bounceCooldown > 0) bounceCooldown = Math.max(0, bounceCooldown - dt);
  if (diveRecoveryTimer > 0) diveRecoveryTimer = Math.max(0, diveRecoveryTimer - dt);
  if (bounceAirTimer > 0) bounceAirTimer = Math.max(0, bounceAirTimer - dt);
  if (fireCooldown > 0) fireCooldown = Math.max(0, fireCooldown - dt);
  if (fireFlashTimer > 0) fireFlashTimer = Math.max(0, fireFlashTimer - dt);
  if (rivalBubbleTrapTimer > 0) rivalBubbleTrapTimer = Math.max(0, rivalBubbleTrapTimer - dt);
  if (speedRingCooldown > 0) speedRingCooldown = Math.max(0, speedRingCooldown - dt);

  const isRacing = gameState === 'playing' && !stageCleared && countdownRemaining <= 0;

  // --- コース11専用：ビシバシ風 2.5D サイドビュー「スーパーうさぎ大ジャンプ」更新 ---
  if (world.isLongJumpMinigame) {
    world.updateLongJump(dt, elapsedTime, isRacing, {
      onLanded: (meters) => {
        updateHud();
        updateLongJumpHud();
        if (raceMode === 'multi' && mp.connected) {
          mp.sendEvent({
            t: 'jumpFinish',
            meters,
            angleDiff: world.ljState.angleDiff,
            bestAngle: world.ljState.bestAngle
          });
        }
        evaluateLongJumpOutcome();
        if (!stageCleared && raceMode !== 'solo') {
          showToast(`記録：${meters.toFixed(1)} m！ 相手の記録待ち…`);
        }
      }
    });

    if (raceMode === 'cpu' && isRacing) {
      const cpuLj = cpuRival.updateLongJumpMinigame(dt, world.ljState);
      if (cpuLj.finished && cpuLj.meters !== null) {
        world.ljState.rivalDistanceMeters = cpuLj.meters;
        world.ljState.rivalFinished = true;
        world.updateRivalFlag(cpuLj.meters);
        if (cpuLj.justFinished && !world.ljState.landed) {
          showToast(`⚡ CPUの記録：${cpuLj.meters.toFixed(1)} m！`);
        }
        const isFirst =
          world.ljState.landed ? world.ljState.distanceMeters >= cpuLj.meters : false;
        rankEl.textContent = isFirst ? '1st' : '2nd';
        rankChip.classList.toggle('second', !isFirst);
        evaluateLongJumpOutcome();
      }
    } else if (raceMode === 'multi' && mp.connected && isRacing) {
      const rivalM = world.ljState.rivalDistanceMeters;
      const isFirst =
        world.ljState.landed && rivalM !== null
          ? world.ljState.distanceMeters >= rivalM
          : rivalM === null;
      rankEl.textContent = isFirst ? '1st' : '2nd';
      rankChip.classList.toggle('second', !isFirst);
      evaluateLongJumpOutcome();
    }

    updateLongJumpHud();

    targetFov = BASE_FOV - 2;
    const nextLjFov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
    if (Math.abs(nextLjFov - camera.fov) > 0.02) {
      camera.fov = nextLjFov;
      camera.updateProjectionMatrix();
    }

    if (gameState === 'intro-swoop') {
      swoopTimer = Math.min(SWOOP_DURATION, swoopTimer + dt);
      const rawT = swoopTimer / SWOOP_DURATION;
      const eased = rawT * rawT * (3 - 2 * rawT);
      currentCamPos.lerpVectors(swoopStartPos, swoopEndPos, eased);
      currentCamLook.lerpVectors(swoopStartLook, swoopEndLook, eased);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);
      if (swoopTimer >= SWOOP_DURATION) {
        gameState = 'playing';
        document.body.classList.remove('on-title');
        updateHud();
        updateLongJumpHud();
      }
    } else if (gameState === 'playing') {
      world.getSideCamera(camera.aspect, targetCamPos, targetCamLook);
      const camLerp = 1 - Math.exp(-7.5 * dt);
      currentCamPos.lerp(targetCamPos, camLerp);
      currentCamLook.lerp(targetCamLook, camLerp);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);
    }

    player.updateVisuals(dt, 0, false, false, false, 0, 0);
    world.applyBunnySidePose(player, elapsedTime);
    rival.root.visible = false;
    particles.update(dt);
    renderer.render(scene, camera);
    return;
  }

  // --- コース10専用：クローズアップ「牧草モグモグ・まてよし！」更新（通常移動物理をスキップ） ---
  if (world.isHayMinigame) {
    world.updateHayGame(dt, elapsedTime, isRacing, {
      onPhaseChange: () => {
        updateHayHud();
      }
    });

    if (raceMode === 'cpu' && isRacing) {
      const cpuHay = cpuRival.updateHayMinigame(dt, hayBaseTime, world.hayState);
      world.hayState.rivalRemainingPct = cpuHay.remainingPct;
      const prevFinish = world.hayState.rivalFinishTime;
      world.hayState.rivalPenaltySeconds = cpuHay.penaltySec;
      world.hayState.rivalFinishTime = cpuHay.finishTime;
      if (cpuHay.justPenalized) {
        showToast('⚡ CPUが「まて！」でお手つき！（CPU +5秒）');
      }
      if (prevFinish === null && cpuHay.finishTime !== null && !world.hayState.finished) {
        showToast(`⚡ CPUが完食（${formatTime(cpuHay.finishTime)}）！`);
      }
      const isFirst = world.hayState.remainingPct <= cpuHay.remainingPct;
      rankEl.textContent = isFirst ? '1st' : '2nd';
      rankChip.classList.toggle('second', !isFirst);
      updateHayHud();
      evaluateHayMatchOutcome();
    } else if (raceMode === 'multi' && mp.connected && isRacing) {
      hayNetSyncTimer += dt;
      if (hayNetSyncTimer >= 0.1) {
        hayNetSyncTimer = 0;
        mp.sendEvent({
          t: 'hayProgress',
          rem: Number(world.hayState.remainingPct.toFixed(1)),
          pen: world.hayState.penaltySeconds
        });
      }
      const isFirst = world.hayState.remainingPct <= world.hayState.rivalRemainingPct;
      rankEl.textContent = isFirst ? '1st' : '2nd';
      rankChip.classList.toggle('second', !isFirst);
      updateHayHud();
      evaluateHayMatchOutcome();
    } else {
      updateHayHud();
    }

    targetFov = BASE_FOV - 4;
    const nextHayFov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-6 * dt));
    if (Math.abs(nextHayFov - camera.fov) > 0.02) {
      camera.fov = nextHayFov;
      camera.updateProjectionMatrix();
    }

    if (gameState === 'intro-swoop') {
      swoopTimer = Math.min(SWOOP_DURATION, swoopTimer + dt);
      const rawT = swoopTimer / SWOOP_DURATION;
      const eased = rawT * rawT * (3 - 2 * rawT);
      currentCamPos.lerpVectors(swoopStartPos, swoopEndPos, eased);
      currentCamLook.lerpVectors(swoopStartLook, swoopEndLook, eased);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);
      if (swoopTimer >= SWOOP_DURATION) {
        gameState = 'playing';
        document.body.classList.remove('on-title');
        updateHud();
        updateHayHud();
      }
    } else if (gameState === 'playing') {
      world.getCloseUpCamera(camera.aspect, elapsedTime, targetCamPos, targetCamLook);
      const camLerp = 1 - Math.exp(-10 * dt);
      currentCamPos.lerp(targetCamPos, camLerp);
      currentCamLook.lerp(targetCamLook, camLerp);
      camera.position.copy(currentCamPos);
      camera.lookAt(currentCamLook);
    }

    player.updateVisuals(dt, 0, false, false, false, 0, 0);
    world.applyBunnyCloseUpPose(player, elapsedTime);
    rival.root.visible = false;
    particles.update(dt);
    renderer.render(scene, camera);
    return;
  }

  // 1. ワールドギミック更新（回転花・スイーパー・蔓バネ・ドングリ振り子・スライム・ピックアップ）
  world.update(dt, elapsedTime, player.root.position, isRacing);

  // 1.2 コース8：一筆書き光るタイル判定＆ゲート開閉
  if (world.updatePuzzlePlayer) {
    world.updatePuzzlePlayer(dt, elapsedTime, player.root.position, player.isGrounded, isRacing, {
      onTileLit: (count, total, pos) => {
        const pitchStep = 1 + Math.min(count / total, 1) * 0.45;
        soundFX.playAimToggle(true);
        particles.spawnSparkleBurst(pos, 6, 0.7 * pitchStep);
      },
      onStageClear: (stageId, stageName, gatePos) => {
        soundFX.playCheckpoint();
        showToast(`✨ STAGE ${stageId}（${stageName}）クリア！ゲート開通！`);
        particles.spawnPetalBurst(gatePos, 24, 3.2);
        particles.spawnSparkleBurst(gatePos, 18, 1.3);
      },
      onBuzz: (_stage, reason) => {
        soundFX.playBonk();
        showToast(
          reason === 'fall'
            ? '⚠️ 落ちちゃった！タイルをやり直し！'
            : '⚠️ 光ったマスは踏めないよ！やり直し！'
        );
      },
      onTeleportTo: (entryPos) => {
        respawnPos.copy(entryPos);
        player.root.position.copy(entryPos);
        player.velocity.set(0, 0, 0);
        player.isGrounded = true;
        particles.spawnBubblePop(entryPos.clone().add(new THREE.Vector3(0, 0.5, 0)), 10, 0.9);
      }
    });
  }
  if (world.clampAgainstGates && isRacing) {
    world.clampAgainstGates(player.root.position, player.radius);
  }

  // 1.3 コース9：バレーフォール（1v1 巨大バレーボール・5点先取）
  if (world.updateVolley) {
    const isMultiGuest = raceMode === 'multi' && mp.connected && mp.role === 'guest';
    const isAuthoritative = !isMultiGuest;
    const mySide = isMultiGuest ? 'far' : 'near';
    const useCpuAi = raceMode === 'cpu';

    world.updateVolley(
      dt,
      elapsedTime,
      {
        isAuthoritative,
        isLocked: !isRacing,
        playerPos: player.root.position,
        playerVel: player.velocity,
        playerGrounded: player.isGrounded,
        playerDiving: isDiving,
        mySide,
        rivalRabbit: useCpuAi ? rival : null,
        useCpuAi
      },
      {
        onHit: (hitPos, isSpike, _side, isDivePower) => {
          soundFX.playBounce();
          if (isDivePower) {
            soundFX.playDive();
            particles.spawnSparkleBurst(hitPos, 22, 1.65);
            particles.spawnBubblePop(hitPos, 10, 1.15);
            cameraShakeTimer = 0.14;
            hitStopTimer = 0.035;
          } else {
            particles.spawnSparkleBurst(hitPos, isSpike ? 14 : 8, isSpike ? 1.35 : 0.95);
            if (isSpike) cameraShakeTimer = 0.08;
          }
          if (raceMode === 'multi' && mp.connected && isAuthoritative) {
            mp.sendEvent(world.getNetState());
          }
        },
        onGuestHitSend: (vel, pos) => {
          if (raceMode === 'multi' && mp.connected) {
            mp.sendEvent({
              t: 'volleyHit',
              vx: vel.x,
              vy: vel.y,
              vz: vel.z,
              bx: pos.x,
              by: pos.y,
              bz: pos.z
            });
          }
        },
        onPoint: (pointFor, s1, s2, landPos, wasOut) => {
          updateVolleyHud();
          const iScored = pointFor === mySide;
          particles.spawnPetalBurst(landPos.clone().add(new THREE.Vector3(0, 0.4, 0)), 18, 2.8);
          if (iScored) {
            soundFX.playCheckpoint();
            showToast(wasOut ? `🎉 OUT! 得点！ ${s1} - ${s2}` : `🎉 POINT! ${s1} - ${s2}`);
          } else {
            soundFX.playBonk();
            showToast(wasOut ? `💦 OUT… 失点 ${s1} - ${s2}` : `💥 失点… ${s1} - ${s2}`);
          }
          if (raceMode === 'multi' && mp.connected && isAuthoritative) {
            mp.sendEvent({ ...world.getNetState(), t: 'volleyPoint', for: pointFor });
          }
        },
        onServe: () => {
          if (raceMode === 'multi' && mp.connected && isAuthoritative) {
            mp.sendEvent(world.getNetState());
          }
        },
        onMatchEnd: (winner, s1, s2) => {
          updateVolleyHud();
          const iWon = winner === mySide;
          if (raceMode === 'multi' && mp.connected && isAuthoritative) {
            mp.sendEvent({ ...world.getNetState(), t: 'volleyEnd', winner });
          }
          showToast(iWon ? `🏆 ${s1} - ${s2} で勝利！` : `😢 ${s1} - ${s2} で敗北…`);
          triggerStageClear(iWon ? 'win' : 'lose');
        }
      }
    );

    if (raceMode === 'multi' && mp.connected && isAuthoritative) {
      volleyNetTimer += dt;
      if (volleyNetTimer >= 0.05) {
        volleyNetTimer = 0;
        mp.sendEvent(world.getNetState());
      }
    }
    updateVolleyHud();
  }

  // 1.5 プレイヤーが5秒バブルトラップ拘束中の処理
  const isPlayerTrapped = playerBubbleTrapTimer > 0 && gameState === 'playing' && !stageCleared;
  if (isPlayerTrapped) {
    playerBubbleTrapTimer = Math.max(0, playerBubbleTrapTimer - dt);
    player.root.position.y = playerBubbleTrapBaseY + 0.85 + Math.sin(elapsedTime * 5.0) * 0.16;
    player.velocity.set(0, 0, 0);
    player.isGrounded = false;
    if (playerBubbleTrapTimer === 0) {
      soundFX.playBubblePop(true);
      particles.spawnBubblePop(
        player.root.position.clone().add(new THREE.Vector3(0, 0.8, 0)),
        16,
        1.35
      );
      showToast('🫧 バブルから脱出した！');
    }
  }

  // 2. 回転花ターンテーブル上の「真の回転物理継承」
  //    うさぎがディスクに接地している間、公転位置とY軸ヨー角の両方を物理的に継承！
  if (player.isGrounded && standingDisc && !stageCleared) {
    const dAngle = standingDisc.omega * dt;
    const rx = player.root.position.x - standingDisc.cx;
    const rz = player.root.position.z - standingDisc.cz;
    const cosA = Math.cos(dAngle);
    const sinA = Math.sin(dAngle);

    player.root.position.x = standingDisc.cx + rx * cosA + rz * sinA;
    player.root.position.z = standingDisc.cz - rx * sinA + rz * cosA;

    rotDeltaQuat.setFromAxisAngle(upAxis, dAngle);
    player.root.quaternion.premultiply(rotDeltaQuat);
  } else if (player.isGrounded && standingDynPlat && standingDynPlat.active && !stageCleared) {
    player.root.position.x += standingDynPlat.dx || 0;
    player.root.position.z += standingDynPlat.dz || 0;
    player.root.position.y = standingDynPlat.topY;
  }

  // 3. カメラ向き基準の移動入力（WASD / 矢印 ＋ モバイル3Dアナログスティック）
  let inputX = 0;
  let inputZ = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) inputZ += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) inputZ -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1;

  if (touchControls.stick.magnitude > 0) {
    inputX += touchControls.stick.x;
    inputZ += touchControls.stick.y;
  }

  camForward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw)).normalize();
  camRight.set(Math.cos(camYaw), 0, -Math.sin(camYaw)).normalize();

  moveDir.set(0, 0, 0);
  if (
    gameState === 'playing' &&
    !stageCleared &&
    countdownRemaining <= 0 &&
    !isPlayerTrapped &&
    !isCanChallengeActive
  ) {
    moveDir.addScaledVector(camForward, inputZ);
    moveDir.addScaledVector(camRight, inputX);
  }

  const moveMag = Math.min(1, moveDir.length());
  const isMovingInput = moveMag > 0.02;
  const onSlideChute = player.isGrounded && standingSlideRamp && !isAimMode;
  const onDashFloor = Boolean(onSlideChute && standingSlideRamp.isDashFloor);
  const maxSpeed = isAimMode ? 6.4 : onDashFloor ? 19.5 : onSlideChute ? 13.8 : 9.4;

  if (isPlayerTrapped) {
    player.velocity.set(0, 0, 0);
  } else if (knockbackStunTimer > 0) {
    // 吹き飛びスタン中は通常操作をロックして豪快な放物線飛行
    const drag = player.isGrounded ? 4.5 : 0.45;
    player.velocity.x *= Math.exp(-drag * dt);
    player.velocity.z *= Math.exp(-drag * dt);
  } else if (isDiving) {
    diveTimer = Math.max(0, diveTimer - dt);
    // ダイブ中はわずかに空気抵抗＋微調整ステアリング
    player.velocity.x *= Math.exp(-1.2 * dt);
    player.velocity.z *= Math.exp(-1.2 * dt);
  } else if (onDashFloor && isRacing) {
    // ★ ダッシュ床：キー入力なしでも前方へ自動高速ダッシュ！左右ステアリングも自在
    const dashBoost = 1 - Math.exp(-12.0 * dt);
    const steerX = isMovingInput ? moveDir.normalize().x * 11.5 : 0;
    player.velocity.x = THREE.MathUtils.lerp(player.velocity.x, steerX, dashBoost);
    player.velocity.z = THREE.MathUtils.lerp(
      player.velocity.z,
      standingSlideRamp.dashSpeedZ || -19.5,
      dashBoost
    );
    player.rotateTowards(player.velocity.x, player.velocity.z, dt, 18.0);
    targetFov = BASE_FOV + 11;
    bounceAirTimer = Math.max(bounceAirTimer, 0.35);
    if (speedRingCooldown <= 0) {
      speedRingCooldown = 0.55;
      soundFX.playDive();
      particles.spawnSparkleBurst(player.root.position.clone(), 8, 0.9);
    }
  } else if (isMovingInput) {
    moveDir.normalize();
    // アナログスティックの傾きに応じて歩き〜フルギャロップ走行へ滑らかに変速
    const targetSpeed = maxSpeed * (moveMag >= 0.65 ? 1.0 : 0.35 + moveMag * 0.85);
    // 空中（特に蔓バネ大ジャンプ中）もレスポンス良くステアリング可能
    const accel = player.isGrounded ? 13.5 : bounceAirTimer > 0 ? 5.6 : 6.8;
    player.velocity.x = THREE.MathUtils.lerp(player.velocity.x, moveDir.x * targetSpeed, 1 - Math.exp(-accel * dt));
    player.velocity.z = THREE.MathUtils.lerp(player.velocity.z, moveDir.z * targetSpeed, 1 - Math.exp(-accel * dt));
    player.rotateTowards(moveDir.x, moveDir.z, dt, 13.5);
  } else if (player.isGrounded) {
    const decel = 1 - Math.exp(-13 * dt);
    player.velocity.x = THREE.MathUtils.lerp(player.velocity.x, 0, decel);
    player.velocity.z = THREE.MathUtils.lerp(player.velocity.z, 0, decel);
  } else {
    // 空中慣性減衰はごく緩やか
    player.velocity.x *= Math.exp(-0.65 * dt);
    player.velocity.z *= Math.exp(-0.65 * dt);
  }

  // 3.5 コース4固有ギミック：下り苔丸太スライダー自然加速・横風ゾーン・スピードブーストリング
  if (!stageCleared && !isPlayerTrapped && !isCanChallengeActive && isRacing) {
    if (onSlideChute && standingSlideRamp) {
      player.velocity.z = Math.max(-14.6, player.velocity.z + standingSlideRamp.slideAccelZ * 0.48 * dt);
    }
    if (world.windZones) {
      const pPos = player.root.position;
      for (const wz of world.windZones) {
        if (
          pPos.x >= wz.minX &&
          pPos.x <= wz.maxX &&
          pPos.z >= wz.minZ &&
          pPos.z <= wz.maxZ &&
          pPos.y >= wz.minY &&
          pPos.y <= wz.maxY
        ) {
          player.velocity.x += wz.forceX * 1.65 * dt;
          pPos.x += wz.forceX * 0.35 * dt;
        }
      }
    }
    if (speedRingCooldown <= 0 && world.speedRings) {
      const pPos = player.root.position;
      for (const sr of world.speedRings) {
        if (Math.hypot(pPos.x - sr.x, pPos.y + 0.65 - sr.y, pPos.z - sr.z) <= sr.radius + 0.75) {
          player.velocity.z = Math.min(player.velocity.z, sr.boostVz);
          player.velocity.y = Math.max(player.velocity.y, 2.8);
          speedRingCooldown = 0.45;
          bounceAirTimer = Math.max(bounceAirTimer, 0.7);
          targetFov = BASE_FOV + 10;
          soundFX.playDive();
          particles.spawnSparkleBurst(new THREE.Vector3(sr.x, sr.y, sr.z), 12, 1.1);
          break;
        }
      }
    }
  }

  // 4. 重力・位置更新（バウンド大ジャンプ中はふわっと気持ちいい放物線）
  const prevY = player.root.position.y;
  if (!isPlayerTrapped) {
    const gravity = bounceAirTimer > 0 && player.velocity.y > -2 ? 21.0 : 24.5;
    player.velocity.y -= gravity * dt;

    player.root.position.x += player.velocity.x * dt;
    player.root.position.z += player.velocity.z * dt;
    player.root.position.y += player.velocity.y * dt;
  }

  // 5. 足場着地＆蔓バネ・バウンドパッド判定
  if (!isPlayerTrapped && player.velocity.y <= 0.6) {
    const { supportY, disc, pad, dynPlat, slideRamp } = findSupportBelow(
      player.root.position.x,
      player.root.position.z,
      prevY,
      player.root.position.y
    );

    if (pad && bounceCooldown <= 0) {
      // 蔓バネ・トランポリンで大ジャンプ！
      player.root.position.y = pad.y + 0.08;
      player.velocity.y = pad.bounceVy;

      if (pad.boostX !== 0 || pad.boostZ !== 0) {
        player.velocity.x = THREE.MathUtils.lerp(player.velocity.x, pad.boostX, 0.72);
        player.velocity.z = THREE.MathUtils.lerp(player.velocity.z, pad.boostZ, 0.78);
      } else {
        // 水平方向にも軽く前進ブースト
        player.velocity.z = Math.min(player.velocity.z, -4.5);
      }

      player.isGrounded = false;
      standingDisc = null;
      standingDynPlat = null;
      standingSlideRamp = null;
      isDiving = false;
      canDive = true;
      bounceAirTimer = 1.45;
      bounceCooldown = 0.16;
      pad.squashTimer = 0.42;
      targetFov = BASE_FOV + 11;

      soundFX.playBounce();
      particles.spawnBounceRing(new THREE.Vector3(pad.x, pad.y, pad.z), 14);
    } else if (supportY > -Infinity) {
      player.root.position.y = supportY;
      if (dynPlat && dynPlat.onStep) {
        dynPlat.onStep();
      }
      if (isDiving) {
        // ダイブ着地後の素早いリカバリーホップ
        isDiving = false;
        diveRecoveryTimer = 0.24;
        player.velocity.y = 4.4;
        player.velocity.x *= 0.45;
        player.velocity.z *= 0.45;
        player.isGrounded = false;
        standingDisc = null;
        standingDynPlat = null;
        standingSlideRamp = null;
        particles.spawnRunDust(player.root.position, true);
      } else {
        player.velocity.y = 0;
        player.isGrounded = true;
        standingDisc = disc;
        standingDynPlat = dynPlat;
        standingSlideRamp = slideRamp;
        canDive = true;
        bounceAirTimer = 0;
      }
    } else {
      player.isGrounded = false;
      standingDisc = null;
      standingDynPlat = null;
      standingSlideRamp = null;
    }
  } else {
    player.isGrounded = false;
    standingDisc = null;
    standingDynPlat = null;
    standingSlideRamp = null;
  }

  // 6. 回転スイーパーバーとの接触ノックバック判定
  if (!stageCleared && knockbackCooldown <= 0) {
    const px = player.root.position.x;
    const py = player.root.position.y + 0.48;
    const pz = player.root.position.z;

    for (const sw of world.sweepers) {
      if (Math.abs(py - sw.y) > sw.radius + 0.65) continue;
      // バーはローカルX軸に沿い、Y軸まわりに sw.angle 回転している
      const dirX = Math.cos(sw.angle);
      const dirZ = -Math.sin(sw.angle);
      const relX = px - sw.cx;
      const relZ = pz - sw.cz;
      const proj = THREE.MathUtils.clamp(relX * dirX + relZ * dirZ, -sw.halfLen, sw.halfLen);
      const closestX = sw.cx + dirX * proj;
      const closestZ = sw.cz + dirZ * proj;
      const dx = px - closestX;
      const dz = pz - closestZ;
      const dist = Math.hypot(dx, dz);

      if (dist < sw.radius + player.radius) {
        // バーの回転接線速度＋外側法線方向へ豪快に大吹き飛び！
        const nx = dist > 0.001 ? dx / dist : -dirZ;
        const nz = dist > 0.001 ? dz / dist : dirX;
        const barSpeed = Math.max(4.5, Math.abs(proj * sw.omega));
        const sweepDirX = -Math.sin(sw.angle) * Math.sign(sw.omega * (proj || 1));
        const sweepDirZ = -Math.cos(sw.angle) * Math.sign(sw.omega * (proj || 1));
        const launchX = nx * 10.5 + sweepDirX * (13.5 + barSpeed * 1.1);
        const launchZ = nz * 10.5 + sweepDirZ * (13.5 + barSpeed * 1.1);

        applyHeavyKnockback(
          launchX,
          14.6,
          launchZ,
          new THREE.Vector3(closestX, sw.y, closestZ)
        );
        break;
      }
    }
  }

  // 7. スイング巨大ドングリとの接触ノックバック判定
  if (!stageCleared && knockbackCooldown <= 0) {
    const pCenterY = player.root.position.y + 0.5;
    for (const pen of world.pendulums) {
      const dx = player.root.position.x - pen.worldPos.x;
      const dy = pCenterY - pen.worldPos.y;
      const dz = player.root.position.z - pen.worldPos.z;
      const dist = Math.hypot(dx, dy, dz);
      if (dist < pen.bobRadius + player.radius) {
        const horizDist = Math.hypot(dx, dz);
        const nx = horizDist > 0.001 ? dx / horizDist : Math.sign(pen.worldVel.x || 1);
        const nz = horizDist > 0.001 ? dz / horizDist : 0;
        const swingBoostX = pen.worldVel.x * 1.45;
        const launchX = nx * 13.5 + swingBoostX;
        const launchZ = nz * 12.0;

        applyHeavyKnockback(
          launchX,
          14.2,
          launchZ,
          pen.worldPos.clone().lerp(player.root.position, 0.5)
        );
        break;
      }
    }
  }

  // 7.5 コース2専用ギミック（キノコバンパー・丸太ローラー・フラワープッシャー壁）
  if (!stageCleared && !isPlayerTrapped && gameState === 'playing') {
    const px = player.root.position.x;
    const py = player.root.position.y + 0.5;
    const pz = player.root.position.z;

    if (world.bumpers) {
      for (const bmp of world.bumpers) {
        const dx = px - bmp.x;
        const dy = py - bmp.y;
        const dz = pz - bmp.z;
        const hDist = Math.hypot(dx, dz);
        if (hDist < bmp.radius + player.radius && Math.abs(dy) < 1.35) {
          const nx = hDist > 0.001 ? dx / hDist : 1;
          const nz = hDist > 0.001 ? dz / hDist : 0;
          player.velocity.x = nx * bmp.bounceSpeed;
          player.velocity.z = nz * bmp.bounceSpeed;
          player.velocity.y = Math.max(player.velocity.y, 7.6);
          player.isGrounded = false;
          bmp.squashTimer = 0.3;
          soundFX.playBounce();
          particles.spawnSparkleBurst(new THREE.Vector3(bmp.x, bmp.y + 0.4, bmp.z), 8, 0.8);
        }
      }
    }

    if (knockbackCooldown <= 0 && world.rollers) {
      for (const r of world.rollers) {
        if (Math.abs(px - r.x) < r.halfLen + player.radius) {
          const dist = Math.hypot(py - r.y, pz - r.z);
          if (dist < r.radius + player.radius) {
            applyHeavyKnockback(
              (Math.random() - 0.5) * 6,
              11.2,
              10.5,
              new THREE.Vector3(px, r.y, r.z)
            );
            break;
          }
        }
      }
    }

    if (knockbackCooldown <= 0 && world.pushers) {
      for (const p of world.pushers) {
        if (
          Math.abs(px - p.currentX) < p.halfW + player.radius &&
          Math.abs(py - p.cy) < p.halfH + 0.5 &&
          Math.abs(pz - p.currentZ) < p.halfD + player.radius
        ) {
          applyHeavyKnockback(
            p.velX * 1.9 + (p.axis === 'x' ? Math.sign(px - p.currentX || 1) * 7.5 : 0),
            10.2,
            p.velZ * 1.9 + (p.axis === 'z' ? Math.sign(pz - p.currentZ || 1) * 7.5 : 0),
            new THREE.Vector3(p.currentX, p.cy, p.currentZ)
          );
          break;
        }
      }
    }
  }

  // 7.8 バブルランチャー・ピックアップ取得判定
  if (!stageCleared && gameState === 'playing' && world.pickups) {
    for (const pk of world.pickups) {
      if (!pk.active) continue;
      const d = Math.hypot(
        player.root.position.x - pk.x,
        player.root.position.y - pk.y,
        player.root.position.z - pk.z
      );
      if (d < 2.2) {
        pk.active = false;
        pk.floatGroup.visible = false;
        pk.respawnTimer = 11.0;
        playerAmmo = 5;
        soundFX.playBottlePickup();
        particles.spawnSparkleBurst(new THREE.Vector3(pk.x, pk.y + 1.2, pk.z), 14, 1.1);
        particles.spawnBubblePop(new THREE.Vector3(pk.x, pk.y + 1.2, pk.z), 10, 1.0);
        showToast('🫧 バブルランチャー装備！(5発 / 右クリック or E で照準)');
        updateLauncherHud();
        break;
      }
    }
  }

  // 7.9 バブル弾丸の飛翔＆命中判定
  raceBubbles.update(
    dt,
    [
      { id: 'player', root: player.root, radius: player.radius, visible: gameState === 'playing' },
      { id: 'rival', root: rival.root, radius: rival.radius, visible: rival.root.visible }
    ],
    particles,
    (targetId, owner) => {
      soundFX.playBubblePop(true);
      if (targetId === 'rival' && owner === 'player') {
        reticleEl.classList.add('hit');
        setTimeout(() => reticleEl.classList.remove('hit'), 180);
        if (raceMode === 'cpu') {
          cpuRival.trapInBubble(5.0);
          showToast('🫧 CPUを5秒間バブルに閉じ込めた！');
        } else if (raceMode === 'multi' && mp.connected) {
          mp.sendEvent({ t: 'bubbleHit', duration: 5.0 });
          rivalBubbleTrapTimer = 5.0;
          showToast('🫧 お友達を5秒間バブルに閉じ込めた！');
        }
      } else if (targetId === 'player' && owner === 'cpu') {
        trapPlayerInBubble(5.0);
      }
    }
  );

  // 7.95 コース3専用：店主くまさん会話・1名1台の専用射的ミニゲーム・黄金のカギ・鍵穴つきの大扉
  if (doorToastCooldown > 0) doorToastCooldown = Math.max(0, doorToastCooldown - dt);
  if (world.festival && gameState === 'playing' && !stageCleared) {
    const { bear, canGames, lockedGate } = world.festival;
    const slot = getMyFestivalSlot();
    const myBooth = slot.booth;
    const myCanGame = slot.canGame;
    const pPos = player.root.position;

    // (A) くまさん＆自分の射的台への接近判定 -> 会話プロンプト表示
    const distToBear = Math.hypot(pPos.x - bear.x, pPos.z - bear.z);
    const distToBooth = Math.hypot(pPos.x - myBooth.standPos.x, pPos.z - myBooth.standPos.z);
    const nearStall = distToBear < 7.2 || distToBooth < 5.8;

    if (
      !isCanChallengeActive &&
      !playerHasKey &&
      !myCanGame.clearedAll &&
      nearStall &&
      countdownRemaining <= 0
    ) {
      bearSpeechBubble.textContent =
        '🐻「いらっしゃい！3つの缶タワー（3-2-1 → 4-3-2-1 → 5-4-3-2-1）をすべて台から落としたらゴールのカギをあげるよ！」';
      bearTalkBar.classList.remove('hidden');
    } else {
      bearTalkBar.classList.add('hidden');
    }

    // (B-1) プレイヤーの専用ミニゲーム台（1名に1画面）の缶衝突＆物理更新
    if (isCanChallengeActive) {
      const hitAnyCan = myCanGame.checkBubbleHits(raceBubbles.projectiles, scene, particles);
      if (hitAnyCan) {
        soundFX.playBonk();
        soundFX.playBubblePop(false);
        reticleEl.classList.add('hit');
        setTimeout(() => reticleEl.classList.remove('hit'), 150);
      }
      const canResult = myCanGame.update(dt);
      updateCanGameHud();

      if (canResult === 'round-clear') {
        bear.cheerTimer = 1.8;
        soundFX.playCheckpoint();
        const nextRound = Math.min(3, myCanGame.round + 1);
        const nextDesc = nextRound === 2 ? '4-3-2-1タワー' : '5-4-3-2-1タワー';
        showToast(`🎯 全部落とした！次は ROUND ${nextRound}/3（${nextDesc}）だ！`);
        particles.spawnSparkleBurst(
          new THREE.Vector3(myBooth.tableWorldX, myBooth.tableWorldY + 1.4, myBooth.tableWorldZ),
          16,
          1.2
        );
      } else if (canResult === 'all-clear') {
        playerHasKey = true;
        keyChip.classList.remove('hidden');
        exitBearCanChallenge();

        bear.cheerTimer = 3.5;
        soundFX.playStageClear();
        particles.spawnPetalBurst(new THREE.Vector3(bear.x, bear.y + 3.2, bear.z), 28, 3.8);
        particles.spawnSparkleBurst(pPos.clone().add(new THREE.Vector3(0, 1.5, 0)), 18, 1.3);
        showToast('🔑 3つのタワー完全制覇！くまさんから「黄金のカギ」をもらった！扉へ進もう！');
      }
    }

    // (B-2) CPUバトル時：右側2Pブース（canGames[1]）でのCPU独立缶たおし物理更新
    if (raceMode === 'cpu' && canGames[1] && canGames[1].active) {
      canGames[1].checkBubbleHits(raceBubbles.projectiles, scene, particles);
      canGames[1].update(dt);
    }

    // (C) ゴール前の「鍵穴つきの大扉」ロック衝突 ＆ カギでの解錠アニメーション
    if (!playerDoorUnlocked) {
      const inGateX = Math.abs(pPos.x - lockedGate.x) < lockedGate.halfWidth;
      const inGateY = pPos.y > lockedGate.y - 1.5 && pPos.y < lockedGate.y + 8.5;
      if (inGateX && inGateY && pPos.z < lockedGate.z + 1.65 && pPos.z > lockedGate.z - 2.6) {
        if (playerHasKey) {
          playerDoorUnlocked = true;
          world.unlockGate();
          const keyValEl = keyChip.querySelector('.hud-key-value');
          if (keyValEl) keyValEl.textContent = '扉を解錠！';
          soundFX.playCheckpoint();
          soundFX.playBottlePickup();
          particles.spawnPetalBurst(
            new THREE.Vector3(lockedGate.x, lockedGate.y + 3.4, lockedGate.z),
            32,
            4.2
          );
          particles.spawnSparkleBurst(
            new THREE.Vector3(lockedGate.x, lockedGate.y + 2.8, lockedGate.z + 0.4),
            20,
            1.4
          );
          showToast('🔓 カギが開いた！ゴールの王冠へ進もう！');
        } else {
          pPos.z = lockedGate.z + 1.65;
          if (player.velocity.z < 0) player.velocity.z = 3.5;
          if (doorToastCooldown <= 0) {
            doorToastCooldown = 1.8;
            soundFX.playBonk();
            showToast('🔒 カギがかかっている！手前のくまさんの屋台でカギをもらおう！');
          }
        }
      }
    }
  } else {
    bearTalkBar.classList.add('hidden');
    if (isCanChallengeActive) {
      exitBearCanChallenge();
    }
  }

  // 黄金のカギ 3D追従ビジュアル更新
  if (world.festival && playerHasKey && !playerDoorUnlocked && gameState === 'playing') {
    playerKeyVisual.visible = true;
    playerKeyVisual.position.set(
      player.root.position.x + Math.sin(elapsedTime * 2.2) * 0.25,
      player.root.position.y + 1.95 + Math.sin(elapsedTime * 4.2) * 0.16,
      player.root.position.z + 0.55
    );
    playerKeyVisual.rotation.y = elapsedTime * 2.8;
  } else {
    playerKeyVisual.visible = false;
  }

  // 7.98 コース7専用：バレーフォール風大玉物理・アイスクリームコーン完成・ゴール出現
  if (iceBallSoundCooldown > 0) iceBallSoundCooldown = Math.max(0, iceBallSoundCooldown - dt);
  if (iceBallReminderCooldown > 0) {
    iceBallReminderCooldown = Math.max(0, iceBallReminderCooldown - dt);
  }
  if (world.iceCreamRun && gameState === 'playing' && !stageCleared) {
    world.iceCreamRun.updateBall(
      dt,
      elapsedTime,
      {
        position: player.root.position,
        velocity: player.velocity,
        radius: player.radius,
        isGrounded: player.isGrounded,
        isDiving
      },
      {
        onBallBounce(pos, isPower) {
          if (iceBallSoundCooldown <= 0) {
            iceBallSoundCooldown = 0.14;
            if (isPower) {
              soundFX.playBounce();
              particles.spawnSparkleBurst(pos.clone(), 10, 1.0);
            } else {
              soundFX.playBubblePop(false);
            }
          }
        },
        onConeComplete(cone, unlockedGoal) {
          respawnPos.copy(cone.respawnPos);
          if (cone.zoneIndex > currentZone) {
            currentZone = cone.zoneIndex;
          }
          updateHud();
          updateIceCreamHud();
          soundFX.playCheckpoint();
          particles.spawnPetalBurst(cone.seatWorldPos.clone(), 28, 3.6);
          particles.spawnSparkleBurst(cone.seatWorldPos.clone(), 18, 1.3);

          if (unlockedGoal) {
            soundFX.playStageClear();
            particles.spawnPetalBurst(
              new THREE.Vector3(world.goal.x, world.goal.y + 3.8, world.goal.z),
              36,
              4.6
            );
            showToast('🎉 3つのアイスクリーム完成！ゴールが出現したよ！！');
          } else {
            showToast(
              `🍦 ${cone.preset.emoji} ${cone.preset.name}アイス完成！(${cone.id}/3) 次の大玉を運ぼう！`
            );
          }
        },
        onBallRespawn(pos) {
          soundFX.playBubblePop(true);
          particles.spawnSparkleBurst(pos.clone(), 12, 1.1);
          showToast('🍦 大玉が落ちた！すぐ手前に復活したよ！');
        },
        onSubCheckpoint(nextPlayerRespawn) {
          if (nextPlayerRespawn && nextPlayerRespawn.z < respawnPos.z) {
            respawnPos.copy(nextPlayerRespawn);
          }
        }
      }
    );

    // 大玉を運ばずに未完成コーンを通り過ぎようとしたときの親切ヒント
    if (iceBallReminderCooldown <= 0 && !world.iceCreamRun.isGoalUnlocked()) {
      const targetCone = world.iceCreamRun.cones[world.iceCreamRun.ball.stageIndex];
      if (targetCone && !targetCone.completed && !world.iceCreamRun.ball.deliveringToCone) {
        if (player.root.position.z < targetCone.z - 2.0) {
          iceBallReminderCooldown = 3.5;
          showToast(`🍦 大玉をコーン(${targetCone.id}/3)まで運んでアイスを完成させよう！`);
        }
      }
    }
  }

  // 8. 固定チェックポイントリング通過判定（通過で鮮やかなエメラルドグリーン発光に変化）
  if (!stageCleared && !world.iceCreamRun) {
    for (const cp of world.checkpoints) {
      if (cp.activated) continue;
      const distXZ = Math.hypot(player.root.position.x - cp.x, player.root.position.z - cp.z);
      const dy = player.root.position.y - cp.y;
      if (distXZ < 4.2 && dy > -1.2 && dy < 5.5) {
        cp.activated = true;
        cp.ringMat.color.setHex(0x2ef5a3);
        cp.ringMat.emissive.setHex(0x0ad48c);
        cp.ringMat.emissiveIntensity = 0.65;
        respawnPos.copy(cp.respawnPos);
        if (cp.zoneIndex > currentZone) {
          currentZone = cp.zoneIndex;
        }
        updateHud();
        soundFX.playCheckpoint();
        showToast(`CHECKPOINT!  ZONE ${currentZone}/4`);
        const burstOrigin = new THREE.Vector3(cp.x, cp.y + 2.6, cp.z);
        particles.spawnPetalBurst(burstOrigin, 22, 3.0);
        particles.spawnSparkleBurst(burstOrigin, 14, 1.15);
      }
    }
  }

  // 9. ゴール通過判定
  const reachedGoal = world.isGoalReached
    ? world.isGoalReached(
        player.root.position,
        world.festival ? playerDoorUnlocked : world.iceCreamRun ? false : true
      )
    : player.root.position.z <= world.goal.triggerZ &&
      Math.abs(player.root.position.x - world.goal.x) < 7.5 &&
      player.root.position.y >= world.goal.y - 1.5;

  if (!stageCleared && reachedGoal) {
    currentZone = 4;
    updateHud();
    if (raceMode === 'multi' && mp.connected) {
      mp.sendEvent({ t: 'goal', finishTime: courseTime });
      triggerStageClear('win');
    } else if (raceMode === 'cpu') {
      triggerStageClear('win');
    } else {
      triggerStageClear('solo');
    }
  }

  // ゴールクリア後の継続花びらパーティクル
  if (stageCleared) {
    goalPetalTimer += dt;
    if (goalPetalTimer >= 0.45) {
      goalPetalTimer = 0;
      particles.spawnPetalBurst(
        new THREE.Vector3(world.goal.x, world.goal.y + 4.2, world.goal.z - 1.5),
        10,
        4.5
      );
    }
  }

  // 10. コース2の上昇スライム接触＆落下リスポーン判定
  if (!stageCleared && gameState === 'playing') {
    const slimeRising = Boolean(world.slime && world.slime.enabled && world.slime.riseEnabled);
    const touchedSlime = Boolean(
      world.slime && world.slime.enabled && player.root.position.y < world.slime.y + 0.25
    );
    if (slimeRising && touchedSlime) {
      soundFX.playBubblePop(true);
      soundFX.playBonk();
      particles.spawnBubblePop(player.root.position.clone(), 18, 1.5);
      if (raceMode === 'solo') {
        // スライムより高い安全チェックポイントがあれば即リスポーン、無ければリトライ画面
        let safeCp = null;
        for (const cp of world.checkpoints) {
          if (cp.activated && cp.y > world.slime.y + 0.9) {
            if (!safeCp || cp.y > safeCp.y) safeCp = cp;
          }
        }
        if (safeCp) {
          respawnPos.copy(safeCp.respawnPos);
          respawnAtCheckpoint();
          showToast('🟣 SLIMED! チェックポイントへ復帰！');
        } else {
          triggerStageClear('slimed');
        }
      } else if (raceMode === 'cpu') {
        triggerStageClear('slimed-lose');
      } else if (raceMode === 'multi' && mp.connected) {
        mp.sendEvent({ t: 'slimed' });
        triggerStageClear('slimed-lose');
      }
    } else if (touchedSlime || player.root.position.y < respawnPos.y - 11.5) {
      if (touchedSlime) {
        soundFX.playBubblePop(true);
        particles.spawnBubblePop(player.root.position.clone(), 12, 1.2);
      }
      respawnAtCheckpoint();
    }
  }

  // 11. ダイナミック三人称カメラ（専用ミニゲーム画面／TPS照準／通常オービット）
  if (isCanChallengeActive && !stageCleared && gameState === 'playing') {
    targetFov = camera.aspect < 1.0 ? BASE_FOV : BASE_FOV - 6;
  } else if (isAimMode && !stageCleared && gameState === 'playing') {
    targetFov = BASE_FOV - 8;
  } else if (bounceAirTimer <= 0.25) {
    targetFov = BASE_FOV;
  }
  const nextFov = THREE.MathUtils.lerp(camera.fov, targetFov, 1 - Math.exp(-5.5 * dt));
  if (Math.abs(nextFov - camera.fov) > 0.02) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }

  if (gameState === 'title') {
    // タイトル画面：うさぎの顔アップ（アイレベル＋わずかな呼吸揺らぎ、背景に森コース）
    targetCamPos.set(
      0.45 + Math.sin(elapsedTime * 0.7) * 0.11,
      1.08 + Math.cos(elapsedTime * 0.9) * 0.035,
      9.48
    );
    targetCamLook.set(0, 0.88, 7.35);
    const titleLerp = 1 - Math.exp(-6 * dt);
    currentCamPos.lerp(targetCamPos, titleLerp);
    currentCamLook.lerp(targetCamLook, titleLerp);
    camera.position.copy(currentCamPos);
    camera.lookAt(currentCamLook);
  } else if (gameState === 'intro-swoop') {
    // シングルコース開始：顔アップから背後TPSカメラへ滑らかに1.1秒スウープ遷移
    swoopTimer = Math.min(SWOOP_DURATION, swoopTimer + dt);
    const rawT = swoopTimer / SWOOP_DURATION;
    const eased = rawT * rawT * (3 - 2 * rawT);

    currentCamPos.lerpVectors(swoopStartPos, swoopEndPos, eased);
    currentCamPos.y += Math.sin(eased * Math.PI) * 0.55;
    currentCamLook.lerpVectors(swoopStartLook, swoopEndLook, eased);
    camera.position.copy(currentCamPos);
    camera.lookAt(currentCamLook);

    // うさぎもコース進行方向（-Z）へクルッと振り向く
    player.rotateTowards(0, -1, dt, 7.2);

    if (swoopTimer >= SWOOP_DURATION) {
      gameState = 'playing';
      document.body.classList.remove('on-title');
      updateHud();
    }
  } else {
    if (stageCleared) {
      const orbitT = elapsedTime * 0.7;
      targetCamPos.set(
        world.goal.x + Math.sin(orbitT) * 11.5,
        world.goal.y + 5.2,
        world.goal.z - 1.5 + Math.cos(orbitT) * 11.5
      );
      targetCamLook.set(world.goal.x, world.goal.y + 2.6, world.goal.z - 2.0);
    } else if (isCanChallengeActive && world.festival) {
      // ★ 専用タワー射的ミニゲーム画面カメラ（自分の1台だけを正面クローズアップ！）
      const slot = getMyFestivalSlot();
      getMinigameCameraPose(slot.booth, targetCamPos, targetCamLook);
    } else if (world.volley && !stageCleared) {
      // ★ コース9：バレーフォール俯瞰アリーナカメラ（自コート〜ネット〜相手コート＆ボールを一望！）
      const zSign = raceMode === 'multi' && mp.role === 'guest' ? -1 : 1;
      const bPos = world.volley.ballPos;
      targetCamPos.set(
        player.root.position.x * 0.36 + bPos.x * 0.14,
        12.4,
        zSign * 22.8
      );
      targetCamLook.set(
        player.root.position.x * 0.25 + bPos.x * 0.22,
        1.8 + Math.min(bPos.y * 0.18, 1.8),
        -zSign * 1.4
      );
    } else if (isAimMode) {
      // TPS肩越し照準カメラ（うさぎの右肩後方から中央レティクル方向を覗く）
      const aimDist = 4.15;
      const cosP = Math.cos(camPitch);
      const sinP = Math.sin(camPitch);
      const shoulderRight = 0.92;
      const rightX = Math.cos(camYaw) * shoulderRight;
      const rightZ = -Math.sin(camYaw) * shoulderRight;
      const fwdX = -Math.sin(camYaw) * cosP;
      const fwdY = -sinP;
      const fwdZ = -Math.cos(camYaw) * cosP;

      targetCamPos.set(
        player.root.position.x + rightX - fwdX * aimDist,
        player.root.position.y + 1.62 - fwdY * aimDist,
        player.root.position.z + rightZ - fwdZ * aimDist
      );
      targetCamLook.set(
        player.root.position.x + rightX + fwdX * 18,
        player.root.position.y + 1.45 + fwdY * 18,
        player.root.position.z + rightZ + fwdZ * 18
      );

      // 照準中はうさぎ本体もカメラ正面を向く
      if (!isPlayerTrapped) {
        player.rotateTowards(-Math.sin(camYaw), -Math.cos(camYaw), dt, 18);
      }
    } else {
      const orbitDist = bounceAirTimer > 0 ? 10.2 : 8.8;
      const cosP = Math.cos(camPitch);
      const sinP = Math.sin(camPitch);

      targetCamPos.set(
        player.root.position.x + Math.sin(camYaw) * orbitDist * cosP,
        player.root.position.y + 2.1 + sinP * orbitDist,
        player.root.position.z + Math.cos(camYaw) * orbitDist * cosP
      );
      targetCamLook.set(
        player.root.position.x,
        player.root.position.y + 1.35,
        player.root.position.z
      );
    }

    let camOccluded = false;
    if (!stageCleared && !isCanChallengeActive && !world.volley) {
      camOccluded = resolveCameraOcclusion(targetCamLook, targetCamPos, camResolvedPos);
      targetCamPos.copy(camResolvedPos);
    }

    const camLerp = camOccluded ? Math.max(1 - Math.exp(-26 * dt), 0.72) : 1 - Math.exp(-9.5 * dt);
    currentCamPos.lerp(targetCamPos, camLerp);
    currentCamLook.lerp(targetCamLook, 1 - Math.exp(-11.0 * dt));

    // 最終安全クランプ：補間途中のカメラも大きなオブジェクト内部へ侵入させない
    if (!stageCleared && !isCanChallengeActive && !world.volley) {
      if (resolveCameraOcclusion(currentCamLook, currentCamPos, camFinalClampedPos)) {
        currentCamPos.copy(camFinalClampedPos);
      }
    }

    camera.position.copy(currentCamPos);
    if (cameraShakeTimer > 0) {
      const intensity = (cameraShakeTimer / 0.34) * 0.42;
      camera.position.x += (Math.random() - 0.5) * intensity * 2;
      camera.position.y += (Math.random() - 0.5) * intensity * 2;
      camera.position.z += (Math.random() - 0.5) * intensity * 1.4;
    }
    camera.lookAt(currentCamLook);
  }

  // 12. 既存うさぎアニメーション更新（4足歩行／ギャロップ／耳揺れ＋足元ハイライト円）
  const horizSpeed = Math.hypot(player.velocity.x, player.velocity.z);
  const isGalloping = horizSpeed > 5.8 && player.isGrounded;
  const shadowFloorY = findShadowFloorY(
    player.root.position.x,
    player.root.position.y,
    player.root.position.z
  );
  const hasFloorBelow = shadowFloorY > -Infinity;

  const shouldSpawnDust = player.updateVisuals(
    dt,
    horizSpeed,
    isGalloping,
    isAimMode && !isPlayerTrapped,
    fireFlashTimer > 0,
    camPitch,
    hasFloorBelow ? shadowFloorY : player.root.position.y - 20
  );
  player.guideRing.visible = hasFloorBelow && !isPlayerTrapped;

  // バブルトラップ拘束中のうさぎバタバタ揺れ＋巨大虹色バブル＆5..4..3..2..1表示
  playerBubbleTrap.update(playerBubbleTrapTimer, elapsedTime);
  if (isPlayerTrapped) {
    player.bodyPivot.rotation.z = Math.sin(elapsedTime * 9.5) * 0.28;
    player.bodyPivot.rotation.x = Math.cos(elapsedTime * 7.2) * 0.18;
    const flail = Math.sin(elapsedTime * 18) * 0.85;
    player.frontLeftLeg.rotation.x = -0.6 + flail;
    player.frontRightLeg.rotation.x = -0.6 - flail;
    player.backLeftLeg.rotation.x = 0.6 - flail;
    player.backRightLeg.rotation.x = 0.6 + flail;
  } else if (knockbackStunTimer > 0) {
    player.bodyPivot.rotation.x = tumbleAngleX;
    player.bodyPivot.rotation.z = tumbleAngleZ;
    const flail = Math.sin(elapsedTime * 28) * 1.1;
    player.frontLeftLeg.rotation.x = -0.9 + flail;
    player.frontRightLeg.rotation.x = -0.9 - flail;
    player.backLeftLeg.rotation.x = 0.9 - flail;
    player.backRightLeg.rotation.x = 0.9 + flail;
    player.ears[0].rotation.x = -0.8 + flail * 0.4;
    player.ears[1].rotation.x = -0.8 - flail * 0.4;
  } else if (isDiving) {
    // ミッドエア・ダイブ中のスーパーマン（4足前方ストレッチ）ポーズを非破壊で上書き
    player.bodyPivot.rotation.x = 0.42;
    player.bodyPivot.scale.set(0.88, 0.84, 1.34);
    player.frontLeftLeg.rotation.x = -1.35;
    player.frontRightLeg.rotation.x = -1.35;
    player.backLeftLeg.rotation.x = 1.25;
    player.backRightLeg.rotation.x = 1.25;
    player.ears[0].rotation.x = -0.95;
    player.ears[1].rotation.x = -0.95;
  }

  if (shouldSpawnDust) {
    particles.spawnRunDust(player.root.position, true);
  }

  // 13. オンライン 1v1：20Hzステート送信・ライバル滑らか補間・リアルタイム順位更新
  if (raceMode === 'multi' && mp.connected) {
    facingDir.set(0, 0, 1).applyQuaternion(player.root.quaternion);
    const playerYaw = Math.atan2(facingDir.x, facingDir.z);
    const animState = !player.isGrounded
      ? 'air'
      : isGalloping
      ? 'run'
      : horizSpeed > 0.35
      ? 'walk'
      : 'idle';

    mp.sendState({
      x: player.root.position.x,
      y: player.root.position.y,
      z: player.root.position.z,
      yaw: playerYaw,
      anim: animState,
      speed: horizSpeed,
      dive: isDiving,
      stun: knockbackStunTimer > 0,
      zone: currentZone,
      launcher: hasLauncherAvailable(),
      trapped: playerBubbleTrapTimer > 0,
      hasKey: playerHasKey
    });

    if (rival.launcherRig) {
      rival.launcherRig.visible = rivalNet.launcher;
    }
    if (world.festival && rivalNet.hasKey && rival.root.visible) {
      rivalKeyVisual.visible = true;
      rivalKeyVisual.position.set(
        rival.root.position.x,
        rival.root.position.y + 1.95 + Math.sin(elapsedTime * 4.2) * 0.16,
        rival.root.position.z + 0.55
      );
      rivalKeyVisual.rotation.y = elapsedTime * 2.8;
    } else {
      rivalKeyVisual.visible = false;
    }
    rivalBubbleTrap.update(
      rivalBubbleTrapTimer > 0 ? rivalBubbleTrapTimer : rivalNet.trapped ? 1 : 0,
      elapsedTime
    );

    const netLerp = 1 - Math.exp(-16 * dt);
    rival.root.position.lerp(rivalNet.targetPos, netLerp);
    rivalTargetQuat.setFromAxisAngle(upAxis, rivalNet.targetYaw);
    rival.root.quaternion.slerp(rivalTargetQuat, netLerp);

    rival.isGrounded = rivalNet.anim !== 'air';
    rival.velocity.y = rivalNet.anim === 'air' ? 2.5 : 0;
    rival.updateVisuals(
      dt,
      rivalNet.speed,
      rivalNet.anim === 'run',
      false,
      false,
      0,
      rival.root.position.y
    );

    if (rivalNet.stun) {
      rivalNet.tumbleX += 14 * dt;
      rivalNet.tumbleZ += 12 * dt;
      rival.bodyPivot.rotation.x = rivalNet.tumbleX;
      rival.bodyPivot.rotation.z = rivalNet.tumbleZ;
    } else if (rivalNet.dive) {
      rival.bodyPivot.rotation.x = 0.42;
      rival.bodyPivot.scale.set(0.88, 0.84, 1.34);
      rival.frontLeftLeg.rotation.x = -1.35;
      rival.frontRightLeg.rotation.x = -1.35;
      rival.backLeftLeg.rotation.x = 1.25;
      rival.backRightLeg.rotation.x = 1.25;
    }

    const myProgress = world.getProgress
      ? world.getProgress(player.root.position, currentZone, playerHasKey)
      : currentZone * 1000 - player.root.position.z;
    const rivalProgress = world.getProgress
      ? world.getProgress(rivalNet.targetPos, rivalNet.zone, rivalNet.hasKey)
      : rivalNet.zone * 1000 - rivalNet.targetPos.z;
    const isFirst = myProgress >= rivalProgress;
    rankEl.textContent = isFirst ? '1st' : '2nd';
    rankChip.classList.toggle('second', !isFirst);
  } else if (raceMode === 'cpu' && gameState === 'playing' && !world.volley) {
    const cpuResult = cpuRival.update(
      dt,
      elapsedTime,
      courseTime,
      player.root.position,
      countdownRemaining > 0 || stageCleared,
      {
        playerZone: currentZone,
        playerHasKey,
        playerTrapped: playerBubbleTrapTimer > 0,
        onBubblePop: () => soundFX.playBubblePop(true),
        onFireStallBubble: (origin, dir) => {
          raceBubbles.fire(origin, dir, 'cpu', 34);
        },
        onFireBubble: (origin, dir) => {
          raceBubbles.fire(origin, dir, 'cpu', 28);
          soundFX.playBubbleShot();
        }
      }
    );
    rivalBubbleTrap.update(cpuRival.bubbleTrapTimer, elapsedTime);
    if (world.festival && cpuRival.hasKey && rival.root.visible) {
      rivalKeyVisual.visible = true;
      rivalKeyVisual.position.set(
        rival.root.position.x,
        rival.root.position.y + 1.95 + Math.sin(elapsedTime * 4.2) * 0.16,
        rival.root.position.z + 0.55
      );
      rivalKeyVisual.rotation.y = elapsedTime * 2.8;
    } else {
      rivalKeyVisual.visible = false;
    }

    if (cpuResult === 'goal' && !stageCleared) {
      triggerStageClear('lose', cpuRival.finishTime);
    } else if (cpuResult === 'slimed' && !stageCleared) {
      triggerStageClear('slimed-win');
    }

    const myProgress = world.getProgress
      ? world.getProgress(player.root.position, currentZone, playerHasKey)
      : currentZone * 1000 - player.root.position.z;
    const cpuProgress = world.getProgress
      ? world.getProgress(rival.root.position, cpuRival.zone, cpuRival.hasKey)
      : cpuRival.zone * 1000 - rival.root.position.z;
    const isFirst = myProgress >= cpuProgress;
    rankEl.textContent = isFirst ? '1st' : '2nd';
    rankChip.classList.toggle('second', !isFirst);
  } else {
    rivalBubbleTrap.update(0, elapsedTime);
  }

  particles.update(dt);
  renderer.render(scene, camera);
}

animate();
