import * as THREE from 'three';
import './style.css';
import { buildForestWorld } from './world.js';
import { RabbitPlayer } from './rabbit.js';
import { GiantMonsterBearBoss } from './bear.js';
import { ParticleSystem } from './particles.js';
import { BubbleProjectileManager, SoapBottleManager } from './bubbles.js';
import { soundFX } from './audio.js';

// --- DOM要素 ---
const canvas = document.getElementById('game-canvas');
const reticleEl = document.getElementById('reticle');
const bossHpFill = document.getElementById('boss-hp-fill');
const bossHpText = document.getElementById('boss-hp-text');
const modePill = document.getElementById('mode-pill');
const emptyAlert = document.getElementById('empty-alert');
const weaponCard = document.getElementById('weapon-card');
const soapBarFill = document.getElementById('soap-bar-fill');
const soapAmmoCurrent = document.getElementById('soap-ammo-current');
const clearOverlay = document.getElementById('clear-overlay');
const replayBtn = document.getElementById('replay-btn');

// --- シーン・カメラ・レンダラー初期化 ---
const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
  54,
  window.innerWidth / window.innerHeight,
  0.1,
  240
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

// --- ワールド・キャラクター・ボス・シャボン玉・アイテム構築 ---
const world = buildForestWorld(scene);
const boss = new GiantMonsterBearBoss(scene);
const player = new RabbitPlayer(scene);
const particles = new ParticleSystem(scene);
const bubbleManager = new BubbleProjectileManager(scene);
const bottleManager = new SoapBottleManager(scene);

// --- ゲーム状態 ---
const MAX_SOAP = 100;
let soapAmmo = MAX_SOAP;
let isAimMode = false;
let isLeftMouseDown = false;
let isDraggingOrbit = false;
let lastMouseX = 0;
let lastMouseY = 0;
let fireCooldown = 0;
let continuousMoveTime = 0;
let reticleHitTimer = 0;
let emptyAlertTimer = 0;
let stageCleared = false;

// オービット＆エイムカメラ角度（camYaw = 0 のとき +Z 側から -Z のクマ方向を見る）
let camYaw = 0;
let camPitch = 0.24;

const currentCamPos = new THREE.Vector3(0, 4.5, 20.5);
const currentCamLook = new THREE.Vector3(0, 2.2, 6.0);
const targetCamPos = new THREE.Vector3();
const targetCamLook = new THREE.Vector3();
const camForward = new THREE.Vector3();
const camRight = new THREE.Vector3();
const moveDir = new THREE.Vector3();
const aimTargetPoint = new THREE.Vector3();
const shootDir = new THREE.Vector3();

const keys = new Set();

// --- 照準モード切り替え ---
function setAimMode(nextState) {
  if (stageCleared) return;
  if (isAimMode === nextState) return;
  isAimMode = nextState;
  soundFX.playAimToggle(isAimMode);

  reticleEl.classList.toggle('hidden', !isAimMode);
  canvas.classList.toggle('aiming', isAimMode);
  modePill.classList.toggle('aim-active', isAimMode);
  modePill.textContent = isAimMode
    ? '照準モード（左クリックで連射 / 右クリック・E で解除）'
    : '通常モード（右クリック / E で照準）';

  // 照準モード時は少し低い仰角に収める
  if (isAimMode) {
    camPitch = THREE.MathUtils.clamp(camPitch, -0.35, 0.42);
  }
}

// --- 入力イベント ---
window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
    e.preventDefault();
  }
  keys.add(e.code);

  if (e.code === 'Space' && player.isGrounded && !stageCleared) {
    player.velocity.y = 10.2;
    player.isGrounded = false;
    soundFX.playJump();
  }

  if ((e.code === 'KeyE' || e.code === 'KeyQ') && !e.repeat && !stageCleared) {
    setAimMode(!isAimMode);
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
});

canvas.addEventListener('mousedown', (e) => {
  if (stageCleared) return;

  // 右クリックで照準モードをトグル切り替え
  if (e.button === 2) {
    setAimMode(!isAimMode);
    if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
      canvas.requestPointerLock();
    }
    return;
  }

  if (e.button === 0) {
    if (isAimMode) {
      isLeftMouseDown = true;
      if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
        canvas.requestPointerLock();
      }
    } else {
      // 通常モード中は左ドラッグでオービット回転（Pointer Lockも利用可）
      isDraggingOrbit = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    }
  }
});

window.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    isLeftMouseDown = false;
    isDraggingOrbit = false;
  }
});

window.addEventListener('mousemove', (e) => {
  if (stageCleared) return;

  const isLocked = document.pointerLockElement === canvas;
  if (isLocked) {
    const sens = isAimMode ? 0.0024 : 0.0032;
    camYaw -= e.movementX * sens;
    camPitch = THREE.MathUtils.clamp(
      camPitch + e.movementY * sens,
      isAimMode ? -0.45 : -0.15,
      isAimMode ? 0.52 : 0.78
    );
  } else if (isDraggingOrbit || isAimMode) {
    // Pointer Lock が使えない／解除中の場合もドラッグ＆照準モード移動で快適に操作可能
    const dx = e.movementX || e.clientX - lastMouseX;
    const dy = e.movementY || e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
    const sens = isAimMode ? 0.003 : 0.0055;
    camYaw -= dx * sens;
    camPitch = THREE.MathUtils.clamp(
      camPitch + dy * sens,
      isAimMode ? -0.45 : -0.15,
      isAimMode ? 0.52 : 0.78
    );
  }
});

window.addEventListener('blur', () => {
  keys.clear();
  isLeftMouseDown = false;
  isDraggingOrbit = false;
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- UI更新 ---
function updateHud() {
  const hpPercent = (boss.hp / boss.maxHp) * 100;
  bossHpFill.style.width = `${hpPercent}%`;
  bossHpText.textContent = `${Math.ceil(boss.hp)} / ${boss.maxHp}`;

  const soapDisplay = Math.ceil(soapAmmo);
  soapBarFill.style.width = `${(soapAmmo / MAX_SOAP) * 100}%`;
  soapAmmoCurrent.textContent = String(soapDisplay);
  weaponCard.classList.toggle('empty', soapAmmo <= 0.01);

  const showEmpty = soapAmmo <= 0.01 || emptyAlertTimer > 0;
  emptyAlert.classList.toggle('hidden', !showEmpty);
}

function triggerVictory() {
  if (stageCleared) return;
  stageCleared = true;
  isLeftMouseDown = false;
  setAimMode(false);
  if (document.pointerLockElement === canvas && document.exitPointerLock) {
    document.exitPointerLock();
  }
  soundFX.playStageClear();
  clearOverlay.classList.remove('hidden');
}

function resetGame() {
  stageCleared = false;
  soapAmmo = MAX_SOAP;
  isAimMode = false;
  isLeftMouseDown = false;
  continuousMoveTime = 0;
  emptyAlertTimer = 0;
  camYaw = 0;
  camPitch = 0.24;

  clearOverlay.classList.add('hidden');
  reticleEl.classList.add('hidden');
  canvas.classList.remove('aiming');
  modePill.classList.remove('aim-active');
  modePill.textContent = '通常モード（右クリック / E で照準）';

  boss.reset();
  bubbleManager.clearAll();
  bottleManager.resetAll();

  player.root.position.set(0, 0, 12.5);
  player.root.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
  player.velocity.set(0, 0, 0);
  player.isGrounded = true;

  updateHud();
}

replayBtn.addEventListener('click', resetGame);

updateHud();

// --- メインゲームループ ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (emptyAlertTimer > 0) {
    emptyAlertTimer = Math.max(0, emptyAlertTimer - dt);
  }
  if (reticleHitTimer > 0) {
    reticleHitTimer = Math.max(0, reticleHitTimer - dt);
    reticleEl.classList.toggle('hit', reticleHitTimer > 0);
  }

  // 1. カメラ向き基準の移動入力（WASD / 矢印）
  let inputX = 0;
  let inputZ = 0;
  if (keys.has('KeyW') || keys.has('ArrowUp')) inputZ += 1;
  if (keys.has('KeyS') || keys.has('ArrowDown')) inputZ -= 1;
  if (keys.has('KeyD') || keys.has('ArrowRight')) inputX += 1;
  if (keys.has('KeyA') || keys.has('ArrowLeft')) inputX -= 1;

  // カメラの水平前方ベクトル（camYaw ベースで安定計算）
  camForward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw)).normalize();
  camRight.set(Math.cos(camYaw), 0, -Math.sin(camYaw)).normalize();

  moveDir.set(0, 0, 0);
  if (!stageCleared) {
    moveDir.addScaledVector(camForward, inputZ);
    moveDir.addScaledVector(camRight, inputX);
  }

  const isMovingInput = moveDir.lengthSq() > 0.001;
  if (isMovingInput && !isAimMode) {
    continuousMoveTime += dt;
  } else {
    continuousMoveTime = 0;
  }

  const shiftPressed = keys.has('ShiftLeft') || keys.has('ShiftRight');
  const isSprinting = !isAimMode && isMovingInput && (shiftPressed || continuousMoveTime >= 1.05);
  const maxSpeed = isAimMode ? 4.4 : isSprinting ? 9.6 : 6.2;

  if (isMovingInput) {
    moveDir.normalize();
    player.velocity.x = THREE.MathUtils.lerp(player.velocity.x, moveDir.x * maxSpeed, dt * 13);
    player.velocity.z = THREE.MathUtils.lerp(player.velocity.z, moveDir.z * maxSpeed, dt * 13);
  } else {
    player.velocity.x = THREE.MathUtils.lerp(player.velocity.x, 0, dt * 12);
    player.velocity.z = THREE.MathUtils.lerp(player.velocity.z, 0, dt * 12);
  }

  // うさぎの向き（照準モード中はカメラの照準方向へ向き、通常モード中は進行方向へ滑らかに旋回）
  if (!stageCleared) {
    if (isAimMode) {
      player.rotateTowards(camForward.x, camForward.z, dt, 18);
    } else if (isMovingInput) {
      player.rotateTowards(moveDir.x, moveDir.z, dt, 12.5);
    }
  }

  const currentHorizontalSpeed = Math.hypot(player.velocity.x, player.velocity.z);

  // 2. 重力・位置更新
  const gravity = 23.5;
  player.velocity.y -= gravity * dt;
  player.root.position.x += player.velocity.x * dt;
  player.root.position.z += player.velocity.z * dt;
  player.root.position.y += player.velocity.y * dt;

  // 3. 衝突判定（巨大クマ・森の障害物・広場外周）
  boss.resolvePlayerCollision(player.root.position, player.radius);

  for (const c of world.colliders) {
    const dx = player.root.position.x - c.x;
    const dz = player.root.position.z - c.z;
    const dist = Math.hypot(dx, dz);
    const minDist = c.radius + player.radius;
    if (dist < minDist && dist > 0.0001) {
      const push = minDist - dist;
      player.root.position.x += (dx / dist) * push;
      player.root.position.z += (dz / dist) * push;
    }
  }

  const distFromCenter = Math.hypot(player.root.position.x, player.root.position.z);
  if (distFromCenter > world.worldRadius) {
    const ratio = world.worldRadius / distFromCenter;
    player.root.position.x *= ratio;
    player.root.position.z *= ratio;
  }

  // 地面接地
  if (player.root.position.y <= 0) {
    player.root.position.y = 0;
    player.velocity.y = 0;
    player.isGrounded = true;
  } else {
    player.isGrounded = false;
  }

  // 4. カメラ位置・注視点更新（通常オービットモード <-> 肩越し照準モード）
  if (stageCleared) {
    const t = performance.now() * 0.0005;
    targetCamPos.set(
      boss.root.position.x + Math.sin(t) * 14,
      6.5,
      boss.root.position.z + Math.cos(t) * 14
    );
    targetCamLook.set(boss.root.position.x, 2.4, boss.root.position.z);
  } else if (isAimMode) {
    // 照準モード：うさぎの右肩越しへグッと寄り、レティクル方向を正面に見据える
    const shoulderDist = 4.2;
    const shoulderRight = 1.25;
    const shoulderHeight = 1.72;
    const cosP = Math.cos(camPitch);
    const sinP = Math.sin(camPitch);

    targetCamPos.set(
      player.root.position.x + Math.sin(camYaw) * shoulderDist * cosP + camRight.x * shoulderRight,
      Math.max(0.75, player.root.position.y + shoulderHeight + sinP * shoulderDist),
      player.root.position.z + Math.cos(camYaw) * shoulderDist * cosP + camRight.z * shoulderRight
    );

    // 照準方向（画面中央レティクルの3D目標点）
    aimTargetPoint.set(
      targetCamPos.x - Math.sin(camYaw) * cosP * 40,
      targetCamPos.y - sinP * 40,
      targetCamPos.z - Math.cos(camYaw) * cosP * 40
    );
    targetCamLook.copy(aimTargetPoint);
  } else {
    // 通常モード：うさぎの周囲を自由に回転するオービットカメラ
    const orbitDist = 8.6;
    const cosP = Math.cos(camPitch);
    const sinP = Math.sin(camPitch);

    targetCamPos.set(
      player.root.position.x + Math.sin(camYaw) * orbitDist * cosP,
      Math.max(1.1, player.root.position.y + 1.85 + sinP * orbitDist),
      player.root.position.z + Math.cos(camYaw) * orbitDist * cosP
    );
    targetCamLook.set(
      player.root.position.x,
      player.root.position.y + 1.35,
      player.root.position.z
    );
  }

  const camLerp = 1 - Math.exp(-(isAimMode ? 16 : 9.5) * dt);
  currentCamPos.lerp(targetCamPos, camLerp);
  currentCamLook.lerp(targetCamLook, camLerp);
  camera.position.copy(currentCamPos);
  camera.lookAt(currentCamLook);

  // 5. シャボン玉ランチャー発射処理（照準モード中の左クリック長押しフルオート連射）
  const wantsToFire = !stageCleared && isAimMode && isLeftMouseDown;
  let actuallyFiring = false;

  if (fireCooldown > 0) {
    fireCooldown -= dt;
  }

  if (wantsToFire) {
    if (soapAmmo > 0.01) {
      actuallyFiring = true;
      if (fireCooldown <= 0) {
        fireCooldown = 0.075; // 連射テンポ
        soapAmmo = Math.max(0, soapAmmo - 1.5);

        player.triggerRecoil();
        const muzzlePos = player.getMuzzleWorldPosition();
        shootDir.subVectors(aimTargetPoint, muzzlePos).normalize();
        bubbleManager.spawn(muzzlePos, shootDir, 2);
        soundFX.playBubbleShot();
        updateHud();
      }
    } else {
      // シャボン液切れ（空撃ち音＋警告表示）
      emptyAlertTimer = 0.6;
      soundFX.playEmptyClick();
      updateHud();
    }
  }

  weaponCard.classList.toggle('firing', actuallyFiring);

  // 6. うさぎアニメーション更新（4足歩行／ギャロップ走行 ＆ 新規発射・照準専用モーション）
  const shouldSpawnDust = player.updateVisuals(
    dt,
    currentHorizontalSpeed,
    isSprinting,
    isAimMode,
    actuallyFiring,
    -camPitch,
    0
  );
  if (shouldSpawnDust) {
    particles.spawnRunDust(player.root.position, true);
  }

  // 7. シャボン玉弾丸・泡ボトル回復アイテム・ボス・ワールド・パーティクル更新
  bubbleManager.update(dt, boss, world, particles, (isHeadshot) => {
    soundFX.playBubblePop(isHeadshot);
    reticleHitTimer = 0.1;
    updateHud();
    if (boss.isDefeated) {
      triggerVictory();
    }
  });

  const recovered = bottleManager.update(dt, player.root.position, particles);
  if (recovered > 0) {
    soapAmmo = Math.min(MAX_SOAP, soapAmmo + recovered);
    emptyAlertTimer = 0;
    soundFX.playBottlePickup();
    updateHud();
  }

  boss.update(dt, player.root.position, world.worldRadius, particles);
  world.update(dt);
  particles.update(dt);

  renderer.render(scene, camera);
}

animate();
