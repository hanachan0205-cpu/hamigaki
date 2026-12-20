import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';
import { createSharedAssets, createSkyDome, createCanopyTree } from './world.js';

export const VOLLEY_HALF_W = 8.0;
export const VOLLEY_HALF_D = 12.0;
export const VOLLEY_NET_HEIGHT = 2.65;
export const VOLLEY_BALL_RADIUS = 1.62;
export const VOLLEY_TARGET_SCORE = 5;

const BALL_GRAVITY = 15.6;
const HIT_COOLDOWN = 0.36;
const POINT_PAUSE_SEC = 1.45;
const UP_AXIS = new THREE.Vector3(0, 1, 0);

/**
 * ビーチボール風カートゥーン・バレーボールテクスチャ（CanvasTexture）
 */
function createVolleyBallTexture() {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  const stripes = ['#ff4f7a', '#fffbe6', '#ffd230', '#fffbe6', '#2ec9ff', '#fffbe6'];
  const sw = w / stripes.length;
  for (let i = 0; i < stripes.length; i++) {
    ctx.fillStyle = stripes[i];
    ctx.fillRect(i * sw, 0, sw + 1, h);
    ctx.fillStyle = '#18151f';
    ctx.fillRect(i * sw - 4, 0, 8, h);
  }

  // 赤道ライン＆星アクセント
  ctx.fillStyle = 'rgba(24, 21, 31, 0.22)';
  ctx.fillRect(0, h * 0.48, w, h * 0.04);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 3Dスタジアム巨大スコアボード（CanvasTexture）
 */
function createScoreboardMesh() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 240;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const draw = (myScore, rivalScore, rivalLabel = 'CPU', banner = '5点先取！') => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 外枠
    const pad = 12;
    const w = canvas.width - pad * 2;
    const h = canvas.height - pad * 2;
    const r = 34;
    ctx.beginPath();
    ctx.moveTo(pad + r, pad);
    ctx.lineTo(pad + w - r, pad);
    ctx.quadraticCurveTo(pad + w, pad, pad + w, pad + r);
    ctx.lineTo(pad + w, pad + h - r);
    ctx.quadraticCurveTo(pad + w, pad + h, pad + w - r, pad + h);
    ctx.lineTo(pad + r, pad + h);
    ctx.quadraticCurveTo(pad, pad + h, pad, pad + h - r);
    ctx.lineTo(pad, pad + r);
    ctx.quadraticCurveTo(pad, pad, pad + r, pad);
    ctx.closePath();
    ctx.fillStyle = '#192a48';
    ctx.fill();
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#18151f';
    ctx.stroke();

    // 上部リボン
    ctx.font = 'bold 34px "Fredoka", "M PLUS Rounded 1c", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffe13b';
    ctx.fillText(`VOLLEYBALL  •  ${banner}`, canvas.width / 2, 56);

    // ラベル＆スコア
    ctx.font = 'bold 42px "Fredoka", "M PLUS Rounded 1c", sans-serif';
    ctx.fillStyle = '#5ee8ff';
    ctx.fillText('YOU', 155, 114);
    ctx.fillStyle = '#ff79b0';
    ctx.fillText(rivalLabel, 485, 114);

    ctx.font = 'bold 88px "Fredoka", "M PLUS Rounded 1c", sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#18151f';

    ctx.strokeText(String(myScore), 155, 178);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(myScore), 155, 178);

    ctx.strokeText('-', canvas.width / 2, 168);
    ctx.fillStyle = '#ffe13b';
    ctx.fillText('-', canvas.width / 2, 168);

    ctx.strokeText(String(rivalScore), 485, 178);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(rivalScore), 485, 178);

    tex.needsUpdate = true;
  };

  draw(0, 0, 'CPU', '5点先取！');

  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(11.6, 4.35), mat);
  return { mesh, draw, tex };
}

/**
 * ネット網テクスチャ（透過メッシュ）
 */
function createNetTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineWidth = 8;
  const step = 32;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(9, 1.8);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 放物線から着地予測地点（y = targetY）を計算
 */
function predictBallLanding(pos, vel, targetY = VOLLEY_BALL_RADIUS) {
  const dy = pos.y - targetY;
  const disc = Math.max(0, vel.y * vel.y + 2 * BALL_GRAVITY * Math.max(0, dy));
  const t = Math.max(0, (vel.y + Math.sqrt(disc)) / BALL_GRAVITY);
  return {
    x: pos.x + vel.x * t,
    z: pos.z + vel.z * t,
    t
  };
}

/**
 * ネット越え保証つき・目標地点へのアーチ弾道計算
 */
function computeVolleyVelocity(fromPos, targetX, targetZ, flightTime, minClearNetY = VOLLEY_NET_HEIGHT + VOLLEY_BALL_RADIUS + 0.55) {
  const t = Math.max(0.68, flightTime);
  const vx = (targetX - fromPos.x) / t;
  const vz = (targetZ - fromPos.z) / t;
  let vy = (VOLLEY_BALL_RADIUS - fromPos.y + 0.5 * BALL_GRAVITY * t * t) / t;

  // ネット通過時刻にネット上端を確実に越えるよう補正
  const crossesNet = (fromPos.z > 0 && targetZ < 0) || (fromPos.z < 0 && targetZ > 0);
  if (crossesNet && Math.abs(vz) > 0.01) {
    const tNet = THREE.MathUtils.clamp(-fromPos.z / vz, 0.05, t - 0.05);
    const yAtNet = fromPos.y + vy * tNet - 0.5 * BALL_GRAVITY * tNet * tNet;
    if (yAtNet < minClearNetY) {
      vy += (minClearNetY - yAtNet) / tNet + 0.35;
    }
  }
  return { vx, vy, vz };
}

/**
 * コース9：バレーフォール（Fall Guys風 1v1 巨大バレーボール・5点先取！）
 */
export function buildCourse9World(scene) {
  const courseRoot = new THREE.Group();
  courseRoot.name = 'course9-root';
  scene.add(courseRoot);

  scene.background = new THREE.Color('#64ccff');
  scene.fog = new THREE.Fog('#c9f2ff', 68, 220);

  const sky = createSkyDome();
  courseRoot.add(sky);

  const hemiLight = new THREE.HemisphereLight('#f5fcff', '#4fb360', 0.98);
  courseRoot.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#fff8e6', 1.48);
  sunLight.position.set(20, 42, 22);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 110;
  const d = 28;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  courseRoot.add(sunLight);
  courseRoot.add(sunLight.target);

  const assets = createSharedAssets();

  // 下層のトロピカルな海＆森アイランドベース
  const oceanMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 340),
    createToonMaterial(0x1db4f0)
  );
  oceanMesh.rotation.x = -Math.PI / 2;
  oceanMesh.position.y = -4.8;
  courseRoot.add(oceanMesh);

  const islandBase = createToonMesh(
    new THREE.CylinderGeometry(24, 28, 4.6, 28),
    createToonMaterial(0xf2dd9b),
    { outline: 0.08, castShadow: false }
  );
  islandBase.position.y = -2.4;
  courseRoot.add(islandBase);

  const grassRim = createToonMesh(
    new THREE.CylinderGeometry(22.5, 23.2, 0.45, 28),
    assets.mat.mossLight,
    { outline: 0.06, castShadow: false }
  );
  grassRim.position.y = -0.24;
  courseRoot.add(grassRim);

  // 背景ツリー＆ふわふわ雲
  const treePositions = [
    [-16.5, -14.5, 1.45],
    [16.5, -14.5, 1.35],
    [-18.0, 2.0, 1.55],
    [18.0, 2.0, 1.4],
    [-15.5, 15.0, 1.3],
    [15.5, 15.0, 1.45]
  ];
  treePositions.forEach(([tx, tz, sc], idx) => {
    const t = createCanopyTree(assets, idx % 2 === 0, sc, idx);
    t.position.set(tx, -0.1, tz);
    courseRoot.add(t);
  });

  const clouds = [];
  for (let i = 0; i < 8; i++) {
    const cg = new THREE.Group();
    const m1 = new THREE.Mesh(assets.geo.cloudBlob, assets.mat.cloud);
    const m2 = new THREE.Mesh(assets.geo.cloudBlob, assets.mat.cloud);
    m2.position.set(-2.0, -0.25, 0.1);
    m2.scale.setScalar(0.8);
    const m3 = new THREE.Mesh(assets.geo.cloudBlob, assets.mat.cloud);
    m3.position.set(2.0, -0.2, -0.1);
    m3.scale.setScalar(0.85);
    cg.add(m1, m2, m3);
    const angle = (i / 8) * Math.PI * 2;
    const bx = Math.cos(angle) * 34;
    const bz = Math.sin(angle) * 34;
    cg.position.set(bx, 16 + (i % 3) * 3.5, bz);
    cg.scale.setScalar(1.65);
    courseRoot.add(cg);
    clouds.push({ mesh: cg, baseX: bx, phase: i * 1.1, speed: 0.12 });
  }

  // =========================================================================
  // バレーコート本体（手前：シアン / 奥：コーラルピンク）
  // =========================================================================
  const boxPlatforms = [];
  const courtThickness = 1.1;

  // 外枠の白ベースボード（物理判定にも使用）
  const basePlate = createToonMesh(
    new THREE.BoxGeometry(VOLLEY_HALF_W * 2 + 1.4, courtThickness, VOLLEY_HALF_D * 2 + 1.4),
    assets.mat.white,
    { outline: 0.065 }
  );
  basePlate.position.set(0, -courtThickness * 0.5 - 0.02, 0);
  courseRoot.add(basePlate);

  boxPlatforms.push({
    cx: 0,
    cz: 0,
    halfW: VOLLEY_HALF_W + 0.7,
    halfD: VOLLEY_HALF_D + 0.7,
    topY: 0
  });

  // 手前コート（Host / 1P: +Z）
  const nearFloor = createToonMesh(
    new THREE.BoxGeometry(VOLLEY_HALF_W * 2 - 0.2, 0.12, VOLLEY_HALF_D - 0.2),
    createToonMaterial(0x3ad1ff),
    { outline: 0.02, castShadow: false }
  );
  nearFloor.position.set(0, -0.04, VOLLEY_HALF_D * 0.5);
  courseRoot.add(nearFloor);

  // 奥コート（CPU / Guest: -Z）
  const farFloor = createToonMesh(
    new THREE.BoxGeometry(VOLLEY_HALF_W * 2 - 0.2, 0.12, VOLLEY_HALF_D - 0.2),
    createToonMaterial(0xff79b0),
    { outline: 0.02, castShadow: false }
  );
  farFloor.position.set(0, -0.04, -VOLLEY_HALF_D * 0.5);
  courseRoot.add(farFloor);

  // コート白線ボーダー
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const sideLineGeo = new THREE.BoxGeometry(0.28, 0.04, VOLLEY_HALF_D * 2 + 0.28);
  const endLineGeo = new THREE.BoxGeometry(VOLLEY_HALF_W * 2 + 0.28, 0.04, 0.28);
  for (const sx of [-1, 1]) {
    const sl = new THREE.Mesh(sideLineGeo, lineMat);
    sl.position.set(sx * VOLLEY_HALF_W, 0.025, 0);
    courseRoot.add(sl);
  }
  for (const sz of [-1, 0, 1]) {
    const el = new THREE.Mesh(endLineGeo, lineMat);
    el.position.set(0, 0.025, sz * VOLLEY_HALF_D);
    courseRoot.add(el);
  }

  // スタジアムのカラフルな応援バナー（周囲の盛り上がり演出）
  const archRing = createToonMesh(
    new THREE.TorusGeometry(13.8, 0.48, 8, 32, Math.PI),
    assets.mat.yellow,
    { outline: 0.06, castShadow: false }
  );
  archRing.position.set(0, 0, -14.8);
  courseRoot.add(archRing);

  // 3Dスコアボード（奥＆手前の両側に同じ内容を表示しないよう奥に大きく配置＋Guest用にも反対側へ）
  const scoreboard = createScoreboardMesh();
  scoreboard.mesh.position.set(0, 8.8, -14.5);
  courseRoot.add(scoreboard.mesh);

  const scoreboardBack = createScoreboardMesh();
  scoreboardBack.mesh.position.set(0, 8.8, 14.5);
  scoreboardBack.mesh.rotation.y = Math.PI;
  courseRoot.add(scoreboardBack.mesh);

  const updateAllScoreboards = (myScore, rivalScore, rivalLabel, banner) => {
    scoreboard.draw(myScore, rivalScore, rivalLabel, banner);
    scoreboardBack.draw(rivalScore, myScore, 'HOST', banner);
  };

  // =========================================================================
  // 中央バレーネット＆支柱
  // =========================================================================
  const postGeo = new THREE.CylinderGeometry(0.28, 0.34, VOLLEY_NET_HEIGHT + 0.7, 10);
  for (const side of [-1, 1]) {
    const post = createToonMesh(postGeo, assets.mat.yellow, { outline: 0.05 });
    post.position.set(side * (VOLLEY_HALF_W + 0.5), (VOLLEY_NET_HEIGHT + 0.7) * 0.5, 0);
    courseRoot.add(post);
  }

  const netTex = createNetTexture();
  const netMat = new THREE.MeshBasicMaterial({
    map: netTex,
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const netPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(VOLLEY_HALF_W * 2 + 0.8, VOLLEY_NET_HEIGHT - 0.35),
    netMat
  );
  netPlane.position.set(0, VOLLEY_NET_HEIGHT * 0.5 + 0.175, 0);
  courseRoot.add(netPlane);

  const topTape = createToonMesh(
    new THREE.BoxGeometry(VOLLEY_HALF_W * 2 + 1.1, 0.28, 0.28),
    assets.mat.white,
    { outline: 0.04, castShadow: false }
  );
  topTape.position.set(0, VOLLEY_NET_HEIGHT, 0);
  courseRoot.add(topTape);

  // =========================================================================
  // 巨大バレーボール＆着地予測リング影
  // =========================================================================
  const ballTex = createVolleyBallTexture();
  const ballGroup = new THREE.Group();
  const ballSphere = createToonMesh(
    new THREE.SphereGeometry(VOLLEY_BALL_RADIUS, 22, 18),
    new THREE.MeshToonMaterial({ map: ballTex, gradientMap: assets.mat.wood.gradientMap }),
    { outline: 0.06 }
  );
  ballGroup.add(ballSphere);
  ballGroup.position.set(0, 7.5, 5.2);
  courseRoot.add(ballGroup);

  // 落下予測ブルズアイリング
  const ringGroup = new THREE.Group();
  const outerRingMat = new THREE.MeshBasicMaterial({
    color: 0x00f0ff,
    transparent: true,
    opacity: 0.82,
    depthWrite: false
  });
  const outerRing = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.52, 28), outerRingMat);
  outerRing.rotation.x = -Math.PI / 2;
  const innerDiscMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.38,
    depthWrite: false
  });
  const innerDisc = new THREE.Mesh(new THREE.CircleGeometry(1.02, 24), innerDiscMat);
  innerDisc.rotation.x = -Math.PI / 2;
  ringGroup.add(innerDisc, outerRing);
  ringGroup.position.set(0, 0.06, 5.2);
  courseRoot.add(ringGroup);

  // =========================================================================
  // ゲーム状態（5点先取・CPUバレーAI・PeerJS同期対応）
  // =========================================================================
  const state = {
    nearScore: 0, // Host / 1P (+Zコート)
    farScore: 0, // CPU / Guest (-Zコート)
    rallyCount: 0,
    phase: 'play', // 'play' | 'pointPause' | 'done'
    pauseTimer: 0,
    serveToSide: 'near', // 'near' | 'far'
    lastHitterSide: 'near',
    matchWinner: null, // 'near' | 'far' | null
    rivalLabel: 'CPU',
    ballPos: new THREE.Vector3(0, 8.2, 5.5),
    ballVel: new THREE.Vector3(0, 1.4, 0),
    ballSpin: new THREE.Vector3(0.4, 0.2, 0.3),
    nearHitCooldown: 0,
    farHitCooldown: 0,
    powerShotTimer: 0,
    cpuReactTimer: 0,
    cpuTargetX: 0,
    cpuTargetZ: -6.2,
    cpuPrevPos: new THREE.Vector3(0, 0.05, -6.2),
    cpuVel: new THREE.Vector3(),
    cpuIsGrounded: true,
    cpuVy: 0,
    cpuJumpCooldown: 0
  };

  function spawnServe(toSide = 'near') {
    state.serveToSide = toSide;
    state.lastHitterSide = toSide === 'near' ? 'far' : 'near';
    state.rallyCount = 0;
    state.phase = 'play';
    state.pauseTimer = 0;
    state.nearHitCooldown = 0;
    state.farHitCooldown = 0;
    state.powerShotTimer = 0;
    const zSign = toSide === 'near' ? 1 : -1;
    state.ballPos.set((Math.random() - 0.5) * 3.0, 8.6, zSign * 5.8);
    state.ballVel.set(0, 1.2, 0);
    state.ballSpin.set(0.5, 0.3, 0.4);
  }

  function resetMatch(rivalLabel = 'CPU') {
    state.nearScore = 0;
    state.farScore = 0;
    state.matchWinner = null;
    state.rivalLabel = rivalLabel;
    state.cpuTargetX = 0;
    state.cpuTargetZ = -6.2;
    state.cpuReactTimer = 0;
    state.cpuVy = 0;
    state.cpuIsGrounded = true;
    state.cpuJumpCooldown = 0;
    spawnServe('near');
    updateAllScoreboards(0, 0, rivalLabel, '5点先取！');
  }

  /**
   * プレイヤーを自コート内に収める（ネット貫通＆場外落ち防止）
   */
  function clampPlayerToCourt(pos, vel, side = 'near') {
    const pad = 0.42;
    const minX = -VOLLEY_HALF_W + pad;
    const maxX = VOLLEY_HALF_W - pad;
    if (pos.x < minX) {
      pos.x = minX;
      if (vel && vel.x < 0) vel.x = 0;
    } else if (pos.x > maxX) {
      pos.x = maxX;
      if (vel && vel.x > 0) vel.x = 0;
    }
    if (side === 'near') {
      if (pos.z < 1.05) {
        pos.z = 1.05;
        if (vel && vel.z < 0) vel.z = 0;
      } else if (pos.z > VOLLEY_HALF_D - pad) {
        pos.z = VOLLEY_HALF_D - pad;
        if (vel && vel.z > 0) vel.z = 0;
      }
    } else {
      if (pos.z > -1.05) {
        pos.z = -1.05;
        if (vel && vel.z > 0) vel.z = 0;
      } else if (pos.z < -VOLLEY_HALF_D + pad) {
        pos.z = -VOLLEY_HALF_D + pad;
        if (vel && vel.z < 0) vel.z = 0;
      }
    }
  }

  /**
   * プレイヤー（またはCPU）がボールに触れた時のヒット打ち返し計算
   */
  function tryHitBall(actorPos, actorVel, actorGrounded, isDiving, side, hooks = {}) {
    if (state.phase !== 'play') return false;
    if (side === 'near' && state.nearHitCooldown > 0) return false;
    if (side === 'far' && state.farHitCooldown > 0) return false;

    const dx = state.ballPos.x - actorPos.x;
    const dy = state.ballPos.y - (actorPos.y + 0.95);
    const dz = state.ballPos.z - actorPos.z;
    const dist = Math.hypot(dx, dy, dz);
    const rangeBonus = side === 'far' && actorVel === state.cpuVel ? 0.68 : isDiving ? 1.28 : 1.08;
    const hitRange = VOLLEY_BALL_RADIUS + rangeBonus;
    if (dist > hitRange) return false;

    if (side === 'near') state.nearHitCooldown = HIT_COOLDOWN;
    else state.farHitCooldown = HIT_COOLDOWN;

    state.lastHitterSide = side;
    state.rallyCount += 1;

    // 相手コートの狙い座標（プレイヤーはコーナー打ち分け可、CPUはやさしめの中央寄り返球）
    const isCpuHit = side === 'far' && actorVel === state.cpuVel;
    const targetSignZ = side === 'near' ? -1 : 1;
    const maxSpreadX = isCpuHit ? 3.5 : 5.8;
    const aimOffsetX =
      THREE.MathUtils.clamp(
        dx * (isCpuHit ? 1.1 : 1.9) + (actorVel ? actorVel.x * (isCpuHit ? 0.16 : 0.34) : 0),
        -maxSpreadX,
        maxSpreadX
      ) +
      (Math.random() - 0.5) * (isCpuHit ? 1.6 : 1.2);
    const targetX = THREE.MathUtils.clamp(aimOffsetX, -VOLLEY_HALF_W + 1.5, VOLLEY_HALF_W - 1.5);
    const depthBoost = isDiving
      ? 2.4
      : !actorGrounded
      ? isCpuHit
        ? 0.8
        : 1.6
      : 0;
    const targetZ =
      targetSignZ *
      THREE.MathUtils.clamp(
        (isCpuHit ? 5.6 : 5.2) + depthBoost + (Math.random() - 0.5) * 2.2,
        3.6,
        9.9
      );

    const speedScale = isCpuHit
      ? Math.min(1.14, 1 + Math.max(0, state.rallyCount - 3) * 0.025)
      : Math.min(1.26, 1 + Math.max(0, state.rallyCount - 2) * 0.04);
    const isSpike = !actorGrounded || isDiving;
    const approachSpeed = actorVel ? Math.hypot(actorVel.x, actorVel.z) : 0;
    const isDivePower = !isCpuHit && isDiving;
    let baseFlight;
    if (isDivePower) {
      // 勢いのあるダイブほど超高速パワースパイク！（滞空時間 0.66〜0.86秒）
      const momentum = THREE.MathUtils.clamp(approachSpeed / 11.5, 0, 1);
      baseFlight = THREE.MathUtils.lerp(0.86, 0.66, momentum);
      state.powerShotTimer = 0.85;
    } else if (isCpuHit) {
      baseFlight = isSpike ? 1.58 : 1.92;
    } else {
      baseFlight = isSpike ? 1.12 : 1.48;
    }
    const flightTime = baseFlight / speedScale;

    const nextVel = computeVolleyVelocity(
      state.ballPos,
      targetX,
      targetZ,
      flightTime,
      isDivePower ? VOLLEY_NET_HEIGHT + VOLLEY_BALL_RADIUS + 0.32 : undefined
    );
    state.ballVel.set(nextVel.vx, nextVel.vy, nextVel.vz);
    state.ballSpin.set(
      isDivePower ? -11.5 : (Math.random() - 0.5) * 4.5,
      (Math.random() - 0.5) * 3.5,
      -nextVel.vx * (isDivePower ? 0.95 : 0.55)
    );

    if (hooks.onHit) {
      hooks.onHit(state.ballPos.clone(), isSpike, side, isDivePower);
    }
    return true;
  }

  /**
   * バレーフォール専用のフェアなCPUライバルAI（奥コート -Z側）
   */
  function updateCpuActor(dt, elapsedTime, rivalRabbit, isLocked) {
    const rPos = rivalRabbit.root.position;
    if (isLocked || state.phase !== 'play') {
      rivalRabbit.velocity.set(0, 0, 0);
      rivalRabbit.rotateTowards(0, 1, dt, 8);
      rivalRabbit.updateVisuals(dt, 0, false, false, false, 0, 0);
      return;
    }

    const pred = predictBallLanding(state.ballPos, state.ballVel);
    const ballComingToCpu =
      (state.ballVel.z < -0.25 && state.ballPos.z < 1.8) || state.ballPos.z < 0.1;

    state.cpuReactTimer -= dt;
    if (state.cpuReactTimer <= 0) {
      state.cpuReactTimer = 0.28;
      if (ballComingToCpu && pred.z < 0.5) {
        // 人間らしい反応遅れ＆位置ズレ（角や前後を狙えばしっかり決まる！）
        state.cpuTargetX = THREE.MathUtils.clamp(
          pred.x + (Math.random() - 0.5) * 1.9,
          -VOLLEY_HALF_W + 1.1,
          VOLLEY_HALF_W - 1.1
        );
        state.cpuTargetZ = THREE.MathUtils.clamp(
          pred.z + (Math.random() - 0.5) * 1.5,
          -VOLLEY_HALF_D + 1.2,
          -1.6
        );
      } else {
        // ホームポジションへ戻る
        state.cpuTargetX = Math.sin(elapsedTime * 0.9) * 1.4;
        state.cpuTargetZ = -6.2;
      }
    }

    const toX = state.cpuTargetX - rPos.x;
    const toZ = state.cpuTargetZ - rPos.z;
    const dist = Math.hypot(toX, toZ);
    const cpuSpeed = 5.45; // コーナー打ち分けで勝てるフェアな速度
    const vx = dist > 0.28 ? (toX / dist) * Math.min(cpuSpeed, dist * 4.2) : 0;
    const vz = dist > 0.28 ? (toZ / dist) * Math.min(cpuSpeed, dist * 4.2) : 0;

    rPos.x += vx * dt;
    rPos.z += vz * dt;
    state.cpuVel.set(vx, state.cpuVy, vz);

    // ボールが近づいてきたら時々ジャンプで返球
    if (state.cpuJumpCooldown > 0) state.cpuJumpCooldown -= dt;
    const distBallXZ = Math.hypot(state.ballPos.x - rPos.x, state.ballPos.z - rPos.z);
    if (
      state.cpuIsGrounded &&
      state.cpuJumpCooldown <= 0 &&
      ballComingToCpu &&
      distBallXZ < 1.9 &&
      state.ballPos.y > 2.6 &&
      state.ballPos.y < 5.0 &&
      state.ballVel.y < 0.8
    ) {
      if (Math.random() < 0.45) {
        state.cpuVy = 9.2;
        state.cpuIsGrounded = false;
      }
      state.cpuJumpCooldown = 1.7;
    }

    if (!state.cpuIsGrounded) {
      state.cpuVy -= 24.5 * dt;
      rPos.y += state.cpuVy * dt;
      if (rPos.y <= 0.05) {
        rPos.y = 0.05;
        state.cpuVy = 0;
        state.cpuIsGrounded = true;
      }
    } else {
      rPos.y = 0.05;
    }

    clampPlayerToCourt(rPos, state.cpuVel, 'far');
    rivalRabbit.velocity.copy(state.cpuVel);
    rivalRabbit.isGrounded = state.cpuIsGrounded;

    const spd = Math.hypot(vx, vz);
    if (spd > 0.4) {
      rivalRabbit.rotateTowards(vx / spd, vz / spd, dt, 12);
    } else {
      rivalRabbit.rotateTowards(0, 1, dt, 8);
    }
    rivalRabbit.updateVisuals(dt, spd, spd > 4.2, false, false, 0, 0);
  }

  /**
   * 毎フレーム更新（ホスト/シングル/CPU戦は物理進行、ゲストは同期状態反映）
   */
  function updateVolley(dt, elapsedTime, ctx, hooks = {}) {
    const {
      isAuthoritative = true,
      isLocked = false,
      playerPos,
      playerVel,
      playerGrounded = true,
      playerDiving = false,
      mySide = 'near',
      rivalRabbit = null,
      useCpuAi = false
    } = ctx;

    // 雲アニメーション
    for (const c of clouds) {
      c.mesh.position.x = c.baseX + Math.sin(elapsedTime * c.speed + c.phase) * 2.4;
    }

    if (state.nearHitCooldown > 0) state.nearHitCooldown = Math.max(0, state.nearHitCooldown - dt);
    if (state.farHitCooldown > 0) state.farHitCooldown = Math.max(0, state.farHitCooldown - dt);

    // CPU相手の場合は専用AI更新
    if (useCpuAi && rivalRabbit) {
      updateCpuActor(dt, elapsedTime, rivalRabbit, isLocked || state.phase === 'done');
    }

    if (!isLocked && state.phase === 'play' && playerPos) {
      clampPlayerToCourt(playerPos, playerVel, mySide);
    }

    if (isAuthoritative && !isLocked) {
      if (state.phase === 'pointPause') {
        state.pauseTimer -= dt;
        if (state.pauseTimer <= 0) {
          spawnServe(state.serveToSide);
          if (hooks.onServe) hooks.onServe(state.serveToSide);
        }
      } else if (state.phase === 'play') {
        // プレイヤーのヒット判定
        if (playerPos) {
          tryHitBall(playerPos, playerVel, playerGrounded, playerDiving, mySide, hooks);
        }
        // CPUライバルのヒット判定
        if (useCpuAi && rivalRabbit) {
          tryHitBall(
            rivalRabbit.root.position,
            state.cpuVel,
            state.cpuIsGrounded,
            false,
            'far',
            hooks
          );
        }

        // ボール重力＆移動
        state.ballVel.y -= BALL_GRAVITY * dt;
        state.ballPos.addScaledVector(state.ballVel, dt);

        // ネット上端の軽い衝突リバウンド
        if (
          Math.abs(state.ballPos.z) < VOLLEY_BALL_RADIUS * 0.52 &&
          state.ballPos.y < VOLLEY_NET_HEIGHT + VOLLEY_BALL_RADIUS * 0.45 &&
          Math.abs(state.ballPos.x) < VOLLEY_HALF_W + 0.5
        ) {
          state.ballVel.z = -state.ballVel.z * 0.55;
          state.ballPos.z = Math.sign(state.ballPos.z || 1) * (VOLLEY_BALL_RADIUS * 0.56);
        }

        // 着地＆得点判定！
        if (state.ballPos.y <= VOLLEY_BALL_RADIUS) {
          state.ballPos.y = VOLLEY_BALL_RADIUS;
          const inX = Math.abs(state.ballPos.x) <= VOLLEY_HALF_W + 0.35;
          const inZ = Math.abs(state.ballPos.z) <= VOLLEY_HALF_D + 0.35;

          let pointFor = 'near';
          if (inX && inZ) {
            pointFor = state.ballPos.z < 0 ? 'near' : 'far';
          } else {
            // アウト：最後に打った側の相手が得点！
            pointFor = state.lastHitterSide === 'near' ? 'far' : 'near';
          }

          if (pointFor === 'near') state.nearScore += 1;
          else state.farScore += 1;

          state.ballVel.set(0, 0, 0);
          state.serveToSide = pointFor === 'near' ? 'far' : 'near';
          updateAllScoreboards(
            state.nearScore,
            state.farScore,
            state.rivalLabel,
            `${VOLLEY_TARGET_SCORE}点先取！`
          );

          if (state.nearScore >= VOLLEY_TARGET_SCORE || state.farScore >= VOLLEY_TARGET_SCORE) {
            state.phase = 'done';
            state.matchWinner = state.nearScore >= VOLLEY_TARGET_SCORE ? 'near' : 'far';
            if (hooks.onMatchEnd) {
              hooks.onMatchEnd(state.matchWinner, state.nearScore, state.farScore);
            }
          } else {
            state.phase = 'pointPause';
            state.pauseTimer = POINT_PAUSE_SEC;
            if (hooks.onPoint) {
              hooks.onPoint(
                pointFor,
                state.nearScore,
                state.farScore,
                state.ballPos.clone(),
                !(inX && inZ)
              );
            }
          }
        }
      }
    } else if (!isAuthoritative && !isLocked && state.phase === 'play' && playerPos) {
      // Guest側：ローカルの見た目＆ヒット反応のためボール接触を通知
      if (tryHitBall(playerPos, playerVel, playerGrounded, playerDiving, mySide, hooks)) {
        if (hooks.onGuestHitSend) {
          hooks.onGuestHitSend(state.ballVel.clone(), state.ballPos.clone());
        }
      }
      state.ballVel.y -= BALL_GRAVITY * dt;
      state.ballPos.addScaledVector(state.ballVel, dt);
      if (state.ballPos.y < VOLLEY_BALL_RADIUS) state.ballPos.y = VOLLEY_BALL_RADIUS;
    }

    // ボールメッシュ＆着地予測リング影のビジュアル更新
    if (state.powerShotTimer > 0) {
      state.powerShotTimer = Math.max(0, state.powerShotTimer - dt);
      const pulseS = 1.0 + Math.sin(elapsedTime * 28.0) * 0.06;
      ballGroup.scale.setScalar(pulseS);
      ballSphere.material.emissive?.setHex?.(0xff7700);
      if (ballSphere.material.emissiveIntensity !== undefined) {
        ballSphere.material.emissiveIntensity = 0.55 * (state.powerShotTimer / 0.85);
      }
    } else {
      ballGroup.scale.setScalar(1);
      if (ballSphere.material.emissiveIntensity !== undefined) {
        ballSphere.material.emissiveIntensity = 0;
      }
    }
    ballGroup.position.copy(state.ballPos);
    ballSphere.rotation.x += state.ballSpin.x * dt;
    ballSphere.rotation.y += state.ballSpin.y * dt;
    ballSphere.rotation.z += state.ballSpin.z * dt;

    const pred = predictBallLanding(state.ballPos, state.ballVel);
    ringGroup.position.set(pred.x, 0.06, pred.z);
    const showRing = state.phase === 'play';
    ringGroup.visible = showRing;
    if (showRing) {
      const pulse = 0.85 + Math.sin(elapsedTime * 9.0) * 0.14;
      const hScale = THREE.MathUtils.clamp(1.25 - (state.ballPos.y - VOLLEY_BALL_RADIUS) * 0.055, 0.65, 1.3);
      ringGroup.scale.setScalar(pulse * hScale);
      outerRingMat.color.setHex(pred.z >= 0 ? 0x00f0ff : 0xff4fa0);
    }
  }

  function applyNetState(pkt) {
    if (!pkt) return;
    if (pkt.bx != null) state.ballPos.set(pkt.bx, pkt.by, pkt.bz);
    if (pkt.vx != null) state.ballVel.set(pkt.vx, pkt.vy, pkt.vz);
    if (pkt.s1 != null && pkt.s2 != null) {
      const changed = pkt.s1 !== state.nearScore || pkt.s2 !== state.farScore;
      state.nearScore = pkt.s1;
      state.farScore = pkt.s2;
      if (changed) {
        updateAllScoreboards(state.nearScore, state.farScore, state.rivalLabel, `${VOLLEY_TARGET_SCORE}点先取！`);
      }
    }
    if (pkt.phase) state.phase = pkt.phase;
  }

  function applyGuestHit(vx, vy, vz, bx, by, bz) {
    if (state.phase !== 'play') return;
    state.ballVel.set(vx, vy, vz);
    if (bx != null) state.ballPos.set(bx, by, bz);
    state.lastHitterSide = 'far';
    state.farHitCooldown = HIT_COOLDOWN;
    state.rallyCount += 1;
  }

  function getNetState() {
    return {
      t: 'volley',
      bx: Math.round(state.ballPos.x * 100) / 100,
      by: Math.round(state.ballPos.y * 100) / 100,
      bz: Math.round(state.ballPos.z * 100) / 100,
      vx: Math.round(state.ballVel.x * 100) / 100,
      vy: Math.round(state.ballVel.y * 100) / 100,
      vz: Math.round(state.ballVel.z * 100) / 100,
      s1: state.nearScore,
      s2: state.farScore,
      phase: state.phase
    };
  }

  function update(dt, elapsedTime) {
    // 共通updateはクラウド揺れ程度のみ（実ゲームループは updateVolley が駆動）
    for (const c of clouds) {
      c.mesh.position.x = c.baseX + Math.sin(elapsedTime * c.speed + c.phase) * 2.4;
    }
  }

  function reset() {
    resetMatch(state.rivalLabel);
  }

  function dispose() {
    scene.remove(courseRoot);
    courseRoot.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  }

  return {
    id: 'course9',
    name: 'コース9：バレーフォール',
    startSpawn: new THREE.Vector3(0, 0.08, 6.2),
    sunLight,
    boxPlatforms,
    turntables: [],
    sweepers: [],
    bouncePads: [],
    pendulums: [],
    checkpoints: [],
    pickups: [],
    goal: { x: 0, y: 0, z: -14.5, triggerZ: -999 },
    isGoalReached: () => false,
    slime: { enabled: false, riseEnabled: false, y: -999 },
    volley: state,
    resetMatch,
    updateVolley,
    clampPlayerToCourt,
    applyNetState,
    applyGuestHit,
    getNetState,
    updateAllScoreboards,
    update,
    checkPickup: () => 0,
    reset,
    dispose
  };
}
