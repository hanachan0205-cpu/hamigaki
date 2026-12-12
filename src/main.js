import * as THREE from 'three';
import './style.css';
import { buildForestWorld } from './world.js';
import { buildCourse2World } from './course2.js';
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
const btnSelectCourse1 = document.getElementById('btn-select-course1');
const btnSelectCourse2 = document.getElementById('btn-select-course2');
const btnCourseBackTitle = document.getElementById('btn-course-back-title');
const titleBackBtn = document.getElementById('title-back-btn');
const timerEl = document.getElementById('stage-timer');
const zoneEl = document.getElementById('zone-indicator');
const rankChip = document.getElementById('rank-chip');
const rankEl = document.getElementById('rank-indicator');
const ammoChip = document.getElementById('ammo-chip');
const ammoEl = document.getElementById('ammo-indicator');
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
let selectedCourseId = 'course1';
let pendingMode = 'solo'; // 'solo' | 'cpu' | 'multi'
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

function loadCourse(courseId) {
  const nextId = courseId === 'course2' ? 'course2' : 'course1';
  selectedCourseId = nextId;
  if (world && world.id === nextId) return;
  if (world && world.dispose) {
    world.dispose();
  }
  world = nextId === 'course2' ? buildCourse2World(scene) : buildForestWorld(scene);
  cpuRival.setWorld(world);
  respawnPos = world.startSpawn.clone();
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
  tumbleX: 0,
  tumbleZ: 0
};

// --- バブルランチャー＆5秒バブルトラップ状態 ---
let playerAmmo = 0;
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

// --- ゲーム状態 ---
let elapsedTime = 0;
let courseTime = 0;
let currentZone = 1;
let stageCleared = false;
let respawnPos = world.startSpawn.clone();

let standingDisc = null;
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
  zoneEl.textContent = `Zone ${currentZone}/4`;
}

function updateLauncherHud() {
  const hasLauncher = playerAmmo > 0;
  if (player.launcherRig) {
    player.launcherRig.visible = hasLauncher;
  }
  ammoChip.classList.toggle('hidden', !hasLauncher);
  ammoChip.classList.toggle('aiming', hasLauncher && isAimMode);
  ammoEl.textContent = String(playerAmmo);

  const showReticle = hasLauncher && isAimMode && gameState === 'playing' && !stageCleared;
  reticleEl.classList.toggle('hidden', !showReticle);
  canvas.classList.toggle('aiming', showReticle);

  if (typeof touchControls !== 'undefined' && touchControls.setLauncherEquipped) {
    touchControls.setLauncherEquipped(hasLauncher && gameState === 'playing', isAimMode);
  }
}

function setAimMode(next) {
  const want = Boolean(next) && playerAmmo > 0 && gameState === 'playing' && !stageCleared && playerBubbleTrapTimer <= 0;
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
  if (playerAmmo <= 0 || gameState !== 'playing' || stageCleared || playerBubbleTrapTimer > 0) return;
  setAimMode(!isAimMode);
}

function firePlayerBubble() {
  if (
    gameState !== 'playing' ||
    stageCleared ||
    countdownRemaining > 0 ||
    playerBubbleTrapTimer > 0 ||
    playerAmmo <= 0 ||
    fireCooldown > 0
  ) {
    return;
  }

  fireCooldown = 0.28;
  fireFlashTimer = 0.25;
  playerAmmo = Math.max(0, playerAmmo - 1);

  // カメラ中央レティクル方向へ高速バブル弾を発射
  camera.getWorldDirection(aimRayDir);
  aimTargetPoint.copy(camera.position).addScaledVector(aimRayDir, 42);
  const muzzle = player.getMuzzleWorldPosition();
  aimShootDir.subVectors(aimTargetPoint, muzzle).normalize();

  raceBubbles.fire(muzzle, aimShootDir, 'player', 38);
  player.triggerRecoil();
  soundFX.playBubbleShot();
  particles.spawnBubblePop(muzzle, 4, 0.7);

  if (raceMode === 'multi' && mp.connected) {
    mp.sendEvent({
      t: 'bubbleShot',
      ox: muzzle.x,
      oy: muzzle.y,
      oz: muzzle.z,
      dx: aimShootDir.x,
      dy: aimShootDir.y,
      dz: aimShootDir.z
    });
  }

  if (playerAmmo <= 0) {
    isAimMode = false;
  }
  updateLauncherHud();
}

function trapPlayerInBubble(duration = 5.0) {
  if (stageCleared || gameState !== 'playing') return;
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
  isAimMode = false;
  fireFlashTimer = 0;
  fireCooldown = 0;
  playerBubbleTrapTimer = 0;
  rivalBubbleTrapTimer = 0;
  playerBubbleTrap.update(0, 0);
  rivalBubbleTrap.update(0, 0);
  raceBubbles.clearAll();

  world.reset();
  soundFX.resetBgm();
  respawnAtCheckpoint();
  player.isGrounded = true;
  updateHud();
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

  if (outcome === 'win' || outcome === 'slimed-win') {
    clearSubBadge.textContent = outcome === 'slimed-win' ? 'RIVAL SLIMED!' : '1位！';
    clearLogo.textContent = 'YOU WIN!（しょうり！）';
    clearTimeText.textContent =
      outcome === 'slimed-win'
        ? 'ライバルがスライムに飲まれた！'
        : `クリアタイム  ${formatTime(courseTime)}`;
    rematchBtn.classList.remove('hidden');
    replayBtn.textContent = 'タイトルへ戻る';
  } else if (outcome === 'lose' || outcome === 'slimed-lose') {
    clearSubBadge.textContent = outcome === 'slimed-lose' ? 'SLIMED!' : '2位！';
    clearLogo.textContent =
      outcome === 'slimed-lose' ? 'SLIMED!（だつらく…）' : 'YOU LOSE...（ざんねん！）';
    const who = raceMode === 'cpu' ? 'CPU' : 'お友達';
    clearTimeText.textContent =
      outcome === 'slimed-lose'
        ? 'スライムに飲まれてしまった！'
        : rivalFinishTime != null
        ? `${who}のタイム  ${formatTime(rivalFinishTime)}`
        : `${who}が先にゴールしました！`;
    rematchBtn.classList.remove('hidden');
    replayBtn.textContent = 'タイトルへ戻る';
  } else if (outcome === 'slimed') {
    clearSubBadge.textContent = 'SLIMED!';
    clearLogo.textContent = 'SLIMED! TRY AGAIN';
    clearTimeText.textContent = `到達ゾーン  Zone ${currentZone}/4`;
    rematchBtn.classList.add('hidden');
    replayBtn.textContent = 'もういちどあそぶ (R)';
  } else {
    clearSubBadge.textContent = 'QUALIFIED!';
    clearLogo.textContent = 'STAGE CLEAR!';
    clearTimeText.textContent = `CLEAR TIME  ${formatTime(courseTime)}`;
    rematchBtn.classList.add('hidden');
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
  raceMode = 'solo';
  gameState = 'title';
  rival.root.visible = false;
  rankChip.classList.add('hidden');
  mpOpenBtn.classList.remove('connected');
  mpModal.classList.add('hidden');
  courseSelectOverlay.classList.add('hidden');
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

function handleCourseChosen(courseId) {
  selectedCourseId = courseId;
  courseSelectOverlay.classList.add('hidden');
  if (pendingMode === 'solo') {
    startSoloSwoop(courseId);
  } else if (pendingMode === 'cpu') {
    startCpuBattle(courseId);
  } else {
    // お友達とバトル：PeerJS ルームモーダルを開く（ホスト作成時に courseId を送信）
    mpModal.classList.remove('hidden');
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
  stageCleared = false;
  courseTime = 0;
  currentZone = 1;
  camYaw = 0;
  camPitch = 0.28;

  titleOverlay.classList.add('hidden');
  courseSelectOverlay.classList.add('hidden');
  mpModal.classList.add('hidden');

  // 現在の顔アップ位置から、通常の背後TPSカメラ位置へ滑らかにスウープ遷移
  swoopStartPos.copy(currentCamPos);
  swoopStartLook.copy(currentCamLook);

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
    titleOverlay.classList.add('hidden');
    document.body.classList.remove('on-title');
    rankChip.classList.remove('hidden');
    mpOpenBtn.classList.remove('connected');

    updateRivalNameplate(rival, 'CPU', '#ff9f2e');
    rival.root.visible = true;

    resetGame();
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
    titleOverlay.classList.add('hidden');
    document.body.classList.remove('on-title');
    rankChip.classList.remove('hidden');
    mpOpenBtn.classList.add('connected');
    updateRivalNameplate(rival, 'お友達', '#ff6aa8');
    rival.root.visible = true;

    // ホストは左レーン、ゲストは右レーンに整列
    const myX = mp.role === 'host' ? -1.8 : 1.8;
    const rivalX = -myX;
    resetGame();
    respawnPos.set(myX, world.startSpawn.y, world.startSpawn.z);
    player.root.position.copy(respawnPos);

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
  },
  onEvent(evt) {
    if (evt.t === 'start') {
      const targetCourse = evt.courseId || selectedCourseId || 'course1';
      startMultiplayerCountdown(evt.delayMs || 3200, targetCourse);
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
        38
      );
      soundFX.playBubbleShot();
    } else if (evt.t === 'rematch' && mp.connected) {
      startMultiplayerCountdown(3200, evt.courseId || selectedCourseId);
    }
  },
  onDisconnect() {
    rival.root.visible = false;
    rankChip.classList.add('hidden');
    mpOpenBtn.classList.remove('connected');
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
btnSelectCourse1.addEventListener('click', () => handleCourseChosen('course1'));
btnSelectCourse2.addEventListener('click', () => handleCourseChosen('course2'));
btnCourseBackTitle.addEventListener('click', () => {
  courseSelectOverlay.classList.add('hidden');
  titleOverlay.classList.remove('hidden');
});
titleBackBtn.addEventListener('click', enterTitleScreen);

mpOpenBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  mpModal.classList.remove('hidden');
});
mpCloseBtn.addEventListener('click', () => mpModal.classList.add('hidden'));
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
    mp.hostRoom(mpCodeInput.value, selectedCourseId);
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
rematchBtn.addEventListener('click', () => {
  if (raceMode === 'cpu') {
    startCpuBattle(selectedCourseId);
  } else if (mp.connected) {
    mp.sendEvent({ t: 'rematch', courseId: selectedCourseId });
    startMultiplayerCountdown(3200, selectedCourseId);
  } else {
    enterTitleScreen();
  }
});

// --- 入力イベント ---
window.addEventListener('keydown', (e) => {
  if (document.activeElement === mpCodeInput) return;

  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
  keys.add(e.code);

  if (e.code === 'KeyR' && !e.repeat && gameState === 'playing') {
    if (raceMode === 'multi' && mp.connected) {
      respawnAtCheckpoint();
    } else if (raceMode === 'cpu') {
      startCpuBattle();
    } else {
      resetGame();
    }
    return;
  }

  if (e.code === 'Space' && !e.repeat) {
    triggerJump();
  }

  if (e.code === 'KeyE' && !e.repeat && gameState === 'playing' && !stageCleared) {
    toggleAimMode();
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
    if (stageCleared || gameState !== 'playing') return;
    const sens = isAimMode ? 0.0042 : 0.0055;
    camYaw -= dx * sens;
    camPitch = THREE.MathUtils.clamp(camPitch + dy * sens, -0.32, 0.82);
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

canvas.addEventListener('mousedown', (e) => {
  if (stageCleared || gameState !== 'playing') return;

  if (e.button === 2) {
    if (playerAmmo > 0) {
      toggleAimMode();
    } else {
      triggerMidAirDive();
    }
    return;
  }

  if (e.button === 0) {
    if (isAimMode && playerAmmo > 0) {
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
        if (prevY >= ry - 0.85 && currY <= ry + 0.35 && ry > bestY) {
          bestY = ry;
          bestDisc = null;
          bestPad = null;
        }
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
        }
      }
    }
  }

  return { supportY: bestY, disc: bestDisc, pad: bestPad };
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
    courseTime += dt;
    updateHud();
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

  const isRacing = gameState === 'playing' && !stageCleared && countdownRemaining <= 0;

  // 1. ワールドギミック更新（回転花・スイーパー・蔓バネ・ドングリ振り子・スライム・ピックアップ）
  world.update(dt, elapsedTime, player.root.position, isRacing);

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
  if (gameState === 'playing' && !stageCleared && countdownRemaining <= 0 && !isPlayerTrapped) {
    moveDir.addScaledVector(camForward, inputZ);
    moveDir.addScaledVector(camRight, inputX);
  }

  const moveMag = Math.min(1, moveDir.length());
  const isMovingInput = moveMag > 0.02;
  const maxSpeed = isAimMode ? 6.4 : 9.4;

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
    const { supportY, disc, pad } = findSupportBelow(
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
      if (isDiving) {
        // ダイブ着地後の素早いリカバリーホップ
        isDiving = false;
        diveRecoveryTimer = 0.24;
        player.velocity.y = 4.4;
        player.velocity.x *= 0.45;
        player.velocity.z *= 0.45;
        player.isGrounded = false;
        standingDisc = null;
        particles.spawnRunDust(player.root.position, true);
      } else {
        player.velocity.y = 0;
        player.isGrounded = true;
        standingDisc = disc;
        canDive = true;
        bounceAirTimer = 0;
      }
    } else {
      player.isGrounded = false;
      standingDisc = null;
    }
  } else {
    player.isGrounded = false;
    standingDisc = null;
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

  // 8. 固定チェックポイントリング通過判定（通過で鮮やかなエメラルドグリーン発光に変化）
  if (!stageCleared) {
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
    ? world.isGoalReached(player.root.position)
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

  // 11. ダイナミック三人称カメラ（TPS照準時は肩越しズーム／大ジャンプ時は広角FOV）
  if (isAimMode && !stageCleared && gameState === 'playing') {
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

    const camLerp = 1 - Math.exp(-9.5 * dt);
    currentCamPos.lerp(targetCamPos, camLerp);
    currentCamLook.lerp(targetCamLook, camLerp);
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
      launcher: playerAmmo > 0,
      trapped: playerBubbleTrapTimer > 0
    });

    if (rival.launcherRig) {
      rival.launcherRig.visible = rivalNet.launcher;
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
      ? world.getProgress(player.root.position, currentZone)
      : currentZone * 1000 - player.root.position.z;
    const rivalProgress = world.getProgress
      ? world.getProgress(rivalNet.targetPos, rivalNet.zone)
      : rivalNet.zone * 1000 - rivalNet.targetPos.z;
    const isFirst = myProgress >= rivalProgress;
    rankEl.textContent = isFirst ? '1st' : '2nd';
    rankChip.classList.toggle('second', !isFirst);
  } else if (raceMode === 'cpu' && gameState === 'playing') {
    const cpuResult = cpuRival.update(
      dt,
      elapsedTime,
      courseTime,
      player.root.position,
      countdownRemaining > 0 || stageCleared,
      {
        playerZone: currentZone,
        playerTrapped: playerBubbleTrapTimer > 0,
        onBubblePop: () => soundFX.playBubblePop(true),
        onFireBubble: (origin, dir) => {
          raceBubbles.fire(origin, dir, 'cpu', 28);
          soundFX.playBubbleShot();
        }
      }
    );
    rivalBubbleTrap.update(cpuRival.bubbleTrapTimer, elapsedTime);

    if (cpuResult === 'goal' && !stageCleared) {
      triggerStageClear('lose', cpuRival.finishTime);
    } else if (cpuResult === 'slimed' && !stageCleared) {
      triggerStageClear('slimed-win');
    }

    const myProgress = world.getProgress
      ? world.getProgress(player.root.position, currentZone)
      : currentZone * 1000 - player.root.position.z;
    const cpuProgress = world.getProgress
      ? world.getProgress(rival.root.position, cpuRival.zone)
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
