import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';
import { soundFX } from './audio.js';

let sharedHayAssets = null;
let cachedNoiseBuffer = null;

/**
 * 共有 BufferGeometry & MeshToonMaterial インスタンス（一度だけ生成して再利用）
 */
function getSharedHayAssets() {
  if (sharedHayAssets) return sharedHayAssets;

  sharedHayAssets = {
    geo: {
      skyDome: new THREE.SphereGeometry(180, 20, 14),
      lawnPlane: new THREE.PlaneGeometry(140, 140),
      deckBoard: new THREE.CylinderGeometry(3.2, 3.35, 0.24, 28),
      rugInner: new THREE.CylinderGeometry(2.05, 2.05, 0.05, 28),
      rugBorder: new THREE.CylinderGeometry(2.25, 2.25, 0.035, 28),
      fencePost: new THREE.BoxGeometry(0.24, 2.1, 0.22),
      fenceRail: new THREE.BoxGeometry(22, 0.2, 0.14),
      bushSphere: new THREE.SphereGeometry(1.15, 12, 10),
      flowerPetal: new THREE.SphereGeometry(0.16, 8, 6),
      bowlOuter: new THREE.CylinderGeometry(0.62, 0.48, 0.36, 18),
      bowlHay: new THREE.CylinderGeometry(0.025, 0.03, 0.95, 6),
      // うさぎ口元クローズアップ補助（ぷっくりωマズル＆あご）
      muzzleCheek: new THREE.SphereGeometry(0.088, 12, 10),
      mouthPink: new THREE.SphereGeometry(0.048, 10, 8),
      // 1本の長いチモシー牧草（茎・節・細葉・ふさふさ穂先）
      hayStalkUnit: (() => {
        const g = new THREE.CylinderGeometry(0.022, 0.028, 1.0, 8);
        g.rotateX(Math.PI / 2);
        g.translate(0, 0, 0.5); // Z: 0(口元) -> 1.0(先端)
        return g;
      })(),
      hayNodeRing: (() => {
        const g = new THREE.CylinderGeometry(0.033, 0.031, 0.045, 8);
        g.rotateX(Math.PI / 2);
        return g;
      })(),
      hayLeafBlade: (() => {
        const g = new THREE.ConeGeometry(0.042, 0.28, 5);
        g.scale(0.42, 1, 1);
        g.translate(0, 0.14, 0);
        return g;
      })(),
      haySeedCore: (() => {
        const g = new THREE.CapsuleGeometry(0.052, 0.26, 6, 10);
        g.rotateX(Math.PI / 2);
        return g;
      })(),
      haySeedGrain: new THREE.SphereGeometry(0.032, 6, 5),
      crumbChip: new THREE.BoxGeometry(0.038, 0.018, 0.075)
    },
    mat: {
      lawn: createToonMaterial(0x74dc4e),
      deckWood: createToonMaterial(0xd99b5e),
      rugCream: createToonMaterial(0xfff8e6),
      rugMint: createToonMaterial(0x9bf0b8),
      fenceWhite: createToonMaterial(0xfffdf7),
      bushGreen: createToonMaterial(0x4fc447),
      bushLight: createToonMaterial(0x82e658),
      flowerPink: createToonMaterial(0xff82b2),
      flowerYellow: createToonMaterial(0xffe04d),
      bowlTerracotta: createToonMaterial(0xf08a5d),
      bunnyWhite: createToonMaterial(0xffffff),
      mouthRose: createToonMaterial(0xff6f9c),
      hayStem: createToonMaterial(0x8edb3e),
      hayNode: createToonMaterial(0xbbe858),
      hayLeaf: createToonMaterial(0x6dcc35),
      hayGoldHead: createToonMaterial(0xc8e34c),
      hayGoldGrain: createToonMaterial(0xe5ea6b),
      crumbMats: [
        createToonMaterial(0x7ad938),
        createToonMaterial(0xb8e852),
        createToonMaterial(0xe3e864)
      ]
    }
  };

  return sharedHayAssets;
}

/**
 * 陽だまりガーデン＆リビング風の暖かい背景スカイドーム
 */
function createSunnyGardenSky(geo) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#74d2ff') },
      uMidColor: { value: new THREE.Color('#d8f7ff') },
      uBottomColor: { value: new THREE.Color('#fff4d2') }
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uTopColor;
      uniform vec3 uMidColor;
      uniform vec3 uBottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        vec3 col = mix(uBottomColor, uMidColor, smoothstep(-0.08, 0.25, h));
        col = mix(col, uTopColor, smoothstep(0.22, 0.78, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * シード付き擬似乱数（オンライン対戦でも「よし！／まて！」タイミングを公平同期）
 */
function createSeededRng(seedInput = 12345) {
  let a = (Number(seedInput) || 12345) >>> 0;
  return function nextRand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Web Audio API による専用効果音（src/audio.js を一切変更せず soundFX.ctx を安全に利用）
 */
function playCrunchSfx(progressRatio = 0) {
  if (soundFX.bgmMuted) return;
  soundFX.ensureContext();
  const ctx = soundFX.ctx;
  if (!ctx) return;

  const now = ctx.currentTime;

  // パリッ・シャクッとした牧草咀嚼ノイズバースト
  if (!cachedNoiseBuffer || cachedNoiseBuffer.sampleRate !== ctx.sampleRate) {
    const len = Math.floor(ctx.sampleRate * 0.09);
    cachedNoiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = cachedNoiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
    }
  }

  const noise = ctx.createBufferSource();
  noise.buffer = cachedNoiseBuffer;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1650 + Math.random() * 450 + progressRatio * 320, now);
  filter.Q.setValueAtTime(1.8, now);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.22, now);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

  noise.connect(filter);
  filter.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + 0.08);

  // 可愛らしいポップなモグモグ補助トーン
  const osc = ctx.createOscillator();
  const oGain = ctx.createGain();
  osc.type = 'triangle';
  const baseFreq = 340 + progressRatio * 180 + (Math.random() - 0.5) * 45;
  osc.frequency.setValueAtTime(baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.45, now + 0.055);
  oGain.gain.setValueAtTime(0.09, now);
  oGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(oGain);
  oGain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.065);
}

function playOwnerCueSfx(isEat) {
  if (soundFX.bgmMuted) return;
  soundFX.ensureContext();
  const ctx = soundFX.ctx;
  if (!ctx) return;
  const now = ctx.currentTime;

  if (isEat) {
    // 「よし！」明るい2音チャイム
    const notes = [587.33, 880.0];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  } else {
    // 「まて！」鋭い警告ホイッスル（ピピッ！）
    for (let i = 0; i < 2; i++) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const t = now + i * 0.085;
      osc.frequency.setValueAtTime(1320, t);
      osc.frequency.linearRampToValueAtTime(1480, t + 0.055);
      gain.gain.setValueAtTime(0.095, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.075);
    }
  }
}

function playPenaltyBuzzSfx() {
  if (soundFX.bgmMuted) return;
  soundFX.ensureContext();
  const ctx = soundFX.ctx;
  if (!ctx) return;
  const now = ctx.currentTime;

  for (let i = 0; i < 2; i++) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    const t = now + i * 0.12;
    osc.frequency.setValueAtTime(175, t);
    osc.frequency.linearRampToValueAtTime(130, t + 0.1);
    gain.gain.setValueAtTime(0.15, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.115);
  }
}

/**
 * コース10：牧草モグモグ・まてよし！（Hay Eating "Wait / Eat" Close-Up Minigame）
 */
export function buildCourse10World(scene) {
  const shared = getSharedHayAssets();
  const courseRoot = new THREE.Group();
  courseRoot.userData.ignoreCameraCollision = true;
  scene.add(courseRoot);

  scene.fog = new THREE.FogExp2(0xfff4dc, 0.008);
  courseRoot.add(createSunnyGardenSky(shared.geo.skyDome));

  // 暖かく明るい陽だまりライティング（白うさぎのほっぺと牧草が鮮やかに映える）
  const hemiLight = new THREE.HemisphereLight(0xfffdf2, 0xb8eb86, 1.25);
  hemiLight.position.set(0, 40, 0);
  courseRoot.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff8e0, 1.55);
  sunLight.position.set(6, 14, 10);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 40;
  const sd = 8;
  sunLight.shadow.camera.left = -sd;
  sunLight.shadow.camera.right = sd;
  sunLight.shadow.camera.top = sd;
  sunLight.shadow.camera.bottom = -sd;
  sunLight.shadow.bias = -0.0005;
  courseRoot.add(sunLight);
  courseRoot.add(sunLight.target);

  // --- 背景：陽だまりのリビングテラス＆ガーデン芝生 ---
  const lawn = new THREE.Mesh(shared.geo.lawnPlane, shared.mat.lawn);
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.set(0, -0.26, -12);
  courseRoot.add(lawn);

  // うさぎが乗る丸いウッドテラス＆パステルラグ
  const deck = createToonMesh(shared.geo.deckBoard, shared.mat.deckWood, { outline: 0.045 });
  deck.position.set(0, -0.12, 0.2);
  courseRoot.add(deck);

  const rugBorder = new THREE.Mesh(shared.geo.rugBorder, shared.mat.rugMint);
  rugBorder.position.set(0, 0.015, 0.15);
  courseRoot.add(rugBorder);

  const rugInner = new THREE.Mesh(shared.geo.rugInner, shared.mat.rugCream);
  rugInner.position.set(0, 0.025, 0.15);
  courseRoot.add(rugInner);

  // 横に置かれた可愛いテラコッタ牧草ボウル（雰囲気づくりの小道具）
  const bowlGroup = new THREE.Group();
  bowlGroup.position.set(-0.92, 0.2, 0.35);
  const bowlMesh = createToonMesh(shared.geo.bowlOuter, shared.mat.bowlTerracotta, {
    outline: 0.028
  });
  bowlGroup.add(bowlMesh);
  for (let i = 0; i < 6; i++) {
    const spareHay = createToonMesh(shared.geo.bowlHay, shared.mat.hayStem, {
      outline: 0.01,
      castShadow: false
    });
    spareHay.position.set((i - 2.5) * 0.08, 0.24, (i % 2 === 0 ? 1 : -1) * 0.06);
    spareHay.rotation.z = -0.38 + i * 0.13;
    spareHay.rotation.x = 0.22 * (i % 2 === 0 ? 1 : -1);
    bowlGroup.add(spareHay);
  }
  courseRoot.add(bowlGroup);

  // 背景の白いガーデンフェンス＆植え込み＆お花（クローズアップ背景を華やかに）
  const fenceGroup = new THREE.Group();
  fenceGroup.position.set(0, -0.25, -6.4);
  for (let x = -9; x <= 9; x += 1.8) {
    const post = createToonMesh(shared.geo.fencePost, shared.mat.fenceWhite, {
      outline: 0.035,
      castShadow: false
    });
    post.position.set(x, 1.0, 0);
    fenceGroup.add(post);
  }
  for (const ry of [0.7, 1.45]) {
    const rail = createToonMesh(shared.geo.fenceRail, shared.mat.fenceWhite, {
      outline: 0.03,
      castShadow: false
    });
    rail.position.set(0, ry, 0.08);
    fenceGroup.add(rail);
  }
  courseRoot.add(fenceGroup);

  for (let i = 0; i < 9; i++) {
    const bx = -7.2 + i * 1.8;
    const bz = -5.4 + (i % 2) * 0.45;
    const bush = createToonMesh(
      shared.geo.bushSphere,
      i % 2 === 0 ? shared.mat.bushGreen : shared.mat.bushLight,
      { outline: 0.045, castShadow: false }
    );
    bush.position.set(bx, 0.35 + (i % 3) * 0.12, bz);
    bush.scale.set(1.15, 0.88, 0.95);
    courseRoot.add(bush);

    const flower = new THREE.Mesh(
      shared.geo.flowerPetal,
      i % 2 === 0 ? shared.mat.flowerPink : shared.mat.flowerYellow
    );
    flower.position.set(bx + 0.25, 0.95, bz + 0.65);
    courseRoot.add(flower);
  }

  // --- うさぎの口元クローズアップ補助（ぷっくりωマズル＋パクパク動くお口） ---
  const mouthOverlayGroup = new THREE.Group();
  courseRoot.add(mouthOverlayGroup);

  const leftMuzzlePuff = createToonMesh(shared.geo.muzzleCheek, shared.mat.bunnyWhite, {
    outline: 0.014,
    castShadow: false
  });
  leftMuzzlePuff.scale.set(1.15, 0.88, 0.82);
  leftMuzzlePuff.position.set(-0.068, 0.012, 0);
  mouthOverlayGroup.add(leftMuzzlePuff);

  const rightMuzzlePuff = createToonMesh(shared.geo.muzzleCheek, shared.mat.bunnyWhite, {
    outline: 0.014,
    castShadow: false
  });
  rightMuzzlePuff.scale.set(1.15, 0.88, 0.82);
  rightMuzzlePuff.position.set(0.068, 0.012, 0);
  mouthOverlayGroup.add(rightMuzzlePuff);

  const cuteMouthMesh = new THREE.Mesh(shared.geo.mouthPink, shared.mat.mouthRose);
  cuteMouthMesh.scale.set(0.95, 0.55, 0.5);
  cuteMouthMesh.position.set(0, -0.042, -0.005);
  mouthOverlayGroup.add(cuteMouthMesh);

  // --- 1本の長いチモシー牧草（100% -> 0% で口元へ吸い込まれて短くなる！） ---
  const MAX_HAY_LENGTH = 1.38;
  const hayAnchor = new THREE.Group();
  courseRoot.add(hayAnchor);

  const haySwayGroup = new THREE.Group();
  // 口元から手前斜め右へ自然に伸びる角度（下部のUIと重ならず顔と牧草全体がくっきり見える）
  haySwayGroup.rotation.set(0.14, 0.34, -0.06);
  hayAnchor.add(haySwayGroup);

  const stalkMesh = createToonMesh(shared.geo.hayStalkUnit, shared.mat.hayStem, {
    outline: 0.012,
    castShadow: false
  });
  haySwayGroup.add(stalkMesh);

  // 茎の節（ノード）と小さな葉っぱ（口元まで食べ進むと順番に口の中へ消える）
  const stalkFeatures = [];
  const featureOffsetsFromTip = [0.28, 0.56, 0.84, 1.12]; // 穂先からの距離(m)
  featureOffsetsFromTip.forEach((distFromTip, idx) => {
    const nodeGroup = new THREE.Group();
    const ring = new THREE.Mesh(shared.geo.hayNodeRing, shared.mat.hayNode);
    nodeGroup.add(ring);

    const leaf = createToonMesh(shared.geo.hayLeafBlade, shared.mat.hayLeaf, {
      outline: 0.008,
      castShadow: false
    });
    const side = idx % 2 === 0 ? 1 : -1;
    leaf.rotation.z = -side * 0.72;
    leaf.rotation.x = 0.38;
    nodeGroup.add(leaf);

    haySwayGroup.add(nodeGroup);
    stalkFeatures.push({ group: nodeGroup, distFromTip });
  });

  // 先端のふさふさチモシー穂先（常に残り牧草の先端に位置する）
  const seedHeadGroup = new THREE.Group();
  const seedCore = createToonMesh(shared.geo.haySeedCore, shared.mat.hayGoldHead, {
    outline: 0.014,
    castShadow: false
  });
  seedHeadGroup.add(seedCore);

  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2;
    const zOff = -0.11 + (i % 4) * 0.072;
    const grain = new THREE.Mesh(shared.geo.haySeedGrain, shared.mat.hayGoldGrain);
    grain.position.set(Math.cos(ang) * 0.052, Math.sin(ang) * 0.052, zOff);
    grain.scale.set(0.9, 0.9, 1.35);
    seedHeadGroup.add(grain);
  }
  haySwayGroup.add(seedHeadGroup);

  // --- 牧草クズ（Crumb Particles）軽量オブジェクトプール ---
  const CRUMB_POOL_SIZE = 30;
  const crumbs = [];
  for (let i = 0; i < CRUMB_POOL_SIZE; i++) {
    const mesh = new THREE.Mesh(
      shared.geo.crumbChip,
      shared.mat.crumbMats[i % shared.mat.crumbMats.length]
    );
    mesh.visible = false;
    courseRoot.add(mesh);
    crumbs.push({
      mesh,
      vel: new THREE.Vector3(),
      rotVel: new THREE.Vector3(),
      life: 0,
      maxLife: 0.5
    });
  }
  let crumbCursor = 0;

  function spawnHayCrumbs(originPos, count = 4) {
    for (let i = 0; i < count; i++) {
      const c = crumbs[crumbCursor];
      crumbCursor = (crumbCursor + 1) % CRUMB_POOL_SIZE;
      c.mesh.visible = true;
      c.mesh.position.set(
        originPos.x + (Math.random() - 0.5) * 0.08,
        originPos.y + (Math.random() - 0.5) * 0.05,
        originPos.z + 0.03
      );
      c.mesh.scale.setScalar(0.8 + Math.random() * 0.55);
      c.vel.set(
        (Math.random() - 0.5) * 1.45,
        0.55 + Math.random() * 1.15,
        0.35 + Math.random() * 0.95
      );
      c.rotVel.set(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14
      );
      c.life = 0;
      c.maxLife = 0.42 + Math.random() * 0.22;
    }
  }

  // --- ゲームステート（よし！ vs まて！） ---
  const GRACE_WINDOW_SEC = 0.25;
  const PENALTY_SECONDS = 5.0;
  const PENALTY_COOLDOWN_SEC = 0.6;

  let rng = createSeededRng(Date.now());
  const hayState = {
    phase: 'eat', // 'eat' (「よし！」) | 'wait' (「まて！」)
    phaseTimer: 2.8,
    phaseElapsed: 0,
    remainingPct: 100,
    penaltySeconds: 0,
    penaltyCount: 0,
    penaltyCooldown: 0,
    chewAnimTimer: 0,
    chewPhase: 0,
    startleTimer: 0,
    happyHopTime: 0,
    finished: false,
    finishTime: null,
    rivalRemainingPct: 100,
    rivalPenaltySeconds: 0,
    rivalFinishTime: null
  };

  function nextPhaseDuration(nextPhase) {
    const r1 = rng();
    const r2 = rng();
    if (nextPhase === 'eat') {
      // 「よし！」: ~2.0s–4.5s（時々トリッキーな短いインターバル ~1.65s–2.0s も混ぜる）
      if (r1 < 0.24) {
        return 1.65 + r2 * 0.45;
      }
      return 2.05 + r2 * 2.45;
    }
    // 「まて！」: ~1.5s–3.5s（時々短いフェイント ~1.25s–1.55s）
    if (r1 < 0.25) {
      return 1.25 + r2 * 0.35;
    }
    return 1.55 + r2 * 1.95;
  }

  function updateHayVisualLength(elapsedTime) {
    const ratio = THREE.MathUtils.clamp(hayState.remainingPct / 100, 0, 1);
    if (ratio <= 0.001 || hayState.finished) {
      hayAnchor.visible = false;
      return;
    }
    hayAnchor.visible = true;

    const currentLen = Math.max(0.05, MAX_HAY_LENGTH * ratio);
    stalkMesh.scale.set(1, 1, currentLen);
    seedHeadGroup.position.set(0, 0, currentLen + 0.12);

    // 節と葉っぱを穂先基準の位置に配置し、口元に到達したものから口の中へ消える
    for (const feat of stalkFeatures) {
      const zPos = currentLen - feat.distFromTip;
      if (zPos > 0.05) {
        feat.group.visible = true;
        feat.group.position.set(0, 0, zPos);
      } else {
        feat.group.visible = false;
      }
    }

    // 噛んだ瞬間のプルンとした振動＋普段のそよ風揺れ
    const chewJiggle =
      hayState.chewAnimTimer > 0 ? Math.sin(hayState.chewPhase * 2.4) * 0.09 : 0;
    const idleBreeze = Math.sin(elapsedTime * 2.6) * 0.018;
    haySwayGroup.rotation.x = 0.14 + chewJiggle + idleBreeze;
    haySwayGroup.rotation.y = 0.34 - chewJiggle * 0.65;
  }

  const mouthWorldTmp = new THREE.Vector3(0, 0.63, 0.89);

  /**
   * プレイヤーの連打1回分の入力処理（「よし！」でモグモグ、「まて！」で＋5秒ペナルティ）
   */
  function tryBite(callbacks = {}) {
    if (hayState.finished) return { result: 'finished' };

    if (hayState.phase === 'eat') {
      // 「よし！」中：2.5%〜3.5%（約30〜40タップで完食）削る
      const biteAmount = 2.55 + Math.random() * 0.9;
      hayState.remainingPct = Math.max(0, hayState.remainingPct - biteAmount);
      hayState.chewAnimTimer = 0.2;
      hayState.chewPhase += 2.35;

      const eatenRatio = 1 - hayState.remainingPct / 100;
      playCrunchSfx(eatenRatio);
      spawnHayCrumbs(mouthWorldTmp, 4);

      if (callbacks.onBite) {
        callbacks.onBite(hayState.remainingPct);
      }

      if (hayState.remainingPct <= 0.001) {
        hayState.remainingPct = 0;
        hayState.finished = true;
        hayState.happyHopTime = 0.001;
        hayAnchor.visible = false;
        if (callbacks.onComplete) {
          callbacks.onComplete();
        }
        return { result: 'completed' };
      }
      return { result: 'bite', remainingPct: hayState.remainingPct };
    }

    // 「まて！」切り替わり直後 ~0.25s の反応猶予ウィンドウ
    if (hayState.phaseElapsed < GRACE_WINDOW_SEC) {
      return { result: 'grace' };
    }

    // ペナルティクールダウン中（~0.6s）は二重ペナルティを防ぐ
    if (hayState.penaltyCooldown > 0) {
      return { result: 'cooldown' };
    }

    hayState.penaltyCooldown = PENALTY_COOLDOWN_SEC;
    hayState.penaltySeconds += PENALTY_SECONDS;
    hayState.penaltyCount += 1;
    hayState.startleTimer = 0.65;
    hayState.chewAnimTimer = 0;
    playPenaltyBuzzSfx();

    if (callbacks.onPenalty) {
      callbacks.onPenalty(PENALTY_SECONDS, hayState.penaltySeconds);
    }
    return { result: 'penalty', penaltyAdded: PENALTY_SECONDS };
  }

  /**
   * 毎フレームのステート進行＆クズパーティクル更新
   */
  function updateHayGame(dt, elapsedTime, isRacing, callbacks = {}) {
    // 牧草クズパーティクルの物理更新
    for (const c of crumbs) {
      if (!c.mesh.visible) continue;
      c.life += dt;
      if (c.life >= c.maxLife) {
        c.mesh.visible = false;
        continue;
      }
      c.vel.y -= 5.8 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += c.rotVel.x * dt;
      c.mesh.rotation.y += c.rotVel.y * dt;
      c.mesh.rotation.z += c.rotVel.z * dt;
    }

    if (hayState.penaltyCooldown > 0) {
      hayState.penaltyCooldown = Math.max(0, hayState.penaltyCooldown - dt);
    }
    if (hayState.chewAnimTimer > 0) {
      hayState.chewAnimTimer = Math.max(0, hayState.chewAnimTimer - dt);
      hayState.chewPhase += dt * 42;
    }
    if (hayState.startleTimer > 0) {
      hayState.startleTimer = Math.max(0, hayState.startleTimer - dt);
    }
    if (hayState.finished) {
      hayState.happyHopTime += dt;
    }

    if (isRacing && !hayState.finished) {
      hayState.phaseElapsed += dt;
      hayState.phaseTimer -= dt;
      if (hayState.phaseTimer <= 0) {
        hayState.phase = hayState.phase === 'eat' ? 'wait' : 'eat';
        hayState.phaseElapsed = 0;
        hayState.phaseTimer = nextPhaseDuration(hayState.phase);
        playOwnerCueSfx(hayState.phase === 'eat');
        if (callbacks.onPhaseChange) {
          callbacks.onPhaseChange(hayState.phase);
        }
      }
    }

    updateHayVisualLength(elapsedTime);
  }

  /**
   * 既存の RabbitPlayer を非破壊でクローズアップ用「モグモグ／びっくりフリーズ／完食ハッピーホップ」姿勢にする
   */
  const headWorldPos = new THREE.Vector3();
  const headWorldQuat = new THREE.Quaternion();
  const mouthLocalOffset = new THREE.Vector3(0, -0.088, 0.375);

  function applyBunnyCloseUpPose(player, elapsedTime) {
    player.root.position.set(0, 0.03, 0);
    player.root.quaternion.set(0, 0, 0, 1); // カメラ正面(+Z)を向く
    player.guideRing.visible = false;
    if (player.launcherRig) {
      player.launcherRig.visible = false;
    }

    if (hayState.finished) {
      // 完食！嬉しいハッピーホップ！
      const hopPhase = hayState.happyHopTime * 8.5;
      const hopY = Math.abs(Math.sin(hopPhase)) * 0.28;
      player.bodyPivot.position.set(0, 0.56 + hopY, 0);
      player.bodyPivot.rotation.set(-0.42 - Math.sin(hopPhase) * 0.14, Math.sin(hopPhase * 0.5) * 0.18, 0);
      player.frontLeftLeg.rotation.x = -1.25 - Math.sin(hopPhase) * 0.35;
      player.frontRightLeg.rotation.x = -1.25 + Math.sin(hopPhase) * 0.35;
      player.ears[0].rotation.x = -0.08 + Math.sin(hopPhase) * 0.18;
      player.ears[1].rotation.x = -0.08 + Math.sin(hopPhase) * 0.18;
    } else if (hayState.startleTimer > 0) {
      // 「まて！」でお手つき！ビクッと固まってブルブル震えるびっくりフリーズ演出
      const shake = Math.sin(elapsedTime * 58) * 0.045 * (hayState.startleTimer / 0.65);
      player.bodyPivot.position.set(shake, 0.58, -0.08);
      player.bodyPivot.rotation.set(-0.62, 0, shake * 1.4);
      player.bodyPivot.scale.set(0.94, 1.08, 0.94);
      player.headGroup.rotation.x = 0.42;
      // 耳がピーンと直立！
      player.ears[0].rotation.x = 0.14;
      player.ears[1].rotation.x = 0.14;
      player.frontLeftLeg.rotation.x = -0.95;
      player.frontRightLeg.rotation.x = -0.95;
    } else {
      // ちょこんと上体を起こして前足で牧草を迎え、高速モグモグ！
      const isChewing = hayState.chewAnimTimer > 0;
      const chewWave = isChewing
        ? Math.sin(hayState.chewPhase)
        : Math.sin(elapsedTime * (hayState.phase === 'eat' ? 7.0 : 2.2)) * 0.25;
      const chewIntensity = isChewing ? 1.0 : hayState.phase === 'eat' ? 0.22 : 0.05;

      player.bodyPivot.position.set(0, 0.55 + Math.abs(chewWave) * 0.018 * chewIntensity, 0);
      player.bodyPivot.rotation.set(-0.48 + chewWave * 0.045 * chewIntensity, 0, chewWave * 0.025 * chewIntensity);
      player.headGroup.rotation.x = 0.44 + chewWave * 0.055 * chewIntensity;
      player.headGroup.rotation.z = Math.sin(elapsedTime * 1.8) * 0.035;

      // 鼻とほっぺが高速でモグモグ・ピクピク動く！
      const noseWiggle = chewWave * 0.032 * (isChewing ? 1.25 : 0.4);
      player.noseMesh.position.y = -0.015 + noseWiggle;
      player.noseMesh.scale.set(
        1.22 + Math.abs(chewWave) * 0.28 * chewIntensity,
        0.86 - Math.abs(chewWave) * 0.2 * chewIntensity,
        0.85
      );

      // 前足を口元の少し下にちょこんと添える可愛いポーズ
      const pawBob = chewWave * 0.12 * chewIntensity;
      player.frontLeftLeg.rotation.x = -0.82 + pawBob;
      player.frontRightLeg.rotation.x = -0.82 - pawBob;
      player.backLeftLeg.rotation.x = 0.55;
      player.backRightLeg.rotation.x = 0.55;

      // 「まて！」中は耳を少し伏せてじっと我慢、「よし！」中はご機嫌に揺れる
      const earBase = hayState.phase === 'wait' ? -0.32 : -0.08;
      player.ears[0].rotation.x = earBase + Math.sin(elapsedTime * 3.4) * 0.04 + pawBob * 0.35;
      player.ears[1].rotation.x = earBase + Math.cos(elapsedTime * 3.4) * 0.04 - pawBob * 0.35;
    }

    // 口元ぷっくりωマズル＆牧草アンカーをうさぎの頭にぴったり追従させる
    player.root.updateMatrixWorld(true);
    player.headGroup.getWorldPosition(headWorldPos);
    player.headGroup.getWorldQuaternion(headWorldQuat);

    mouthWorldTmp.copy(mouthLocalOffset).applyQuaternion(headWorldQuat).add(headWorldPos);
    mouthOverlayGroup.position.copy(mouthWorldTmp);
    mouthOverlayGroup.quaternion.copy(headWorldQuat);

    // モグモグに合わせてぷっくりマズル＆ピンクのお口も高速開閉！
    const jawOpen =
      hayState.chewAnimTimer > 0
        ? 0.5 + Math.abs(Math.sin(hayState.chewPhase)) * 0.95
        : hayState.startleTimer > 0
        ? 1.15
        : 0.45;
    const cheekPuff =
      hayState.chewAnimTimer > 0 ? 1.15 + Math.sin(hayState.chewPhase) * 0.16 : 1.15;
    leftMuzzlePuff.scale.set(cheekPuff, 0.88, 0.82);
    rightMuzzlePuff.scale.set(cheekPuff, 0.88, 0.82);
    cuteMouthMesh.scale.set(0.95, 0.45 * jawOpen, 0.5);

    hayAnchor.position.copy(mouthWorldTmp).add(new THREE.Vector3(0, -0.025, 0.015));
  }

  /**
   * クローズアップ専用カメラ座標（PC横画面でもスマホ縦画面でも顔アップ＆長い牧草が美しく収まる）
   */
  function getCloseUpCamera(aspect, elapsedTime, outPos, outLook) {
    const safeAspect = aspect || 1.5;
    const portraitPullBack =
      safeAspect < 1.15 ? THREE.MathUtils.clamp((1.15 - safeAspect) * 1.15, 0, 0.78) : 0;
    const subtleBreathX = Math.sin(elapsedTime * 0.85) * 0.025;
    const subtleBreathY = Math.cos(elapsedTime * 1.05) * 0.015;

    outPos.set(
      0.14 + subtleBreathX,
      0.85 + subtleBreathY + portraitPullBack * 0.06,
      2.3 + portraitPullBack
    );
    outLook.set(0.04, 0.63, 0.82);
  }

  function resetWithSeed(seedVal = Date.now()) {
    rng = createSeededRng(seedVal);
    hayState.phase = 'eat';
    hayState.phaseTimer = 2.4 + rng() * 1.1; // 初回は気持ちよく連打できる「よし！」から開始
    hayState.phaseElapsed = 0;
    hayState.remainingPct = 100;
    hayState.penaltySeconds = 0;
    hayState.penaltyCount = 0;
    hayState.penaltyCooldown = 0;
    hayState.chewAnimTimer = 0;
    hayState.chewPhase = 0;
    hayState.startleTimer = 0;
    hayState.happyHopTime = 0;
    hayState.finished = false;
    hayState.finishTime = null;
    hayState.rivalRemainingPct = 100;
    hayState.rivalPenaltySeconds = 0;
    hayState.rivalFinishTime = null;

    for (const c of crumbs) {
      c.mesh.visible = false;
    }
    updateHayVisualLength(0);
  }

  resetWithSeed(Date.now());

  const startSpawn = new THREE.Vector3(0, 0.03, 0);
  const goal = {
    x: 0,
    y: 0.7,
    z: 0.8,
    triggerZ: -999
  };

  return {
    id: 'course10',
    courseNumber: 10,
    name: 'コース10：牧草モグモグ・まてよし！',
    isHayMinigame: true,
    hayState,
    startSpawn,
    boxPlatforms: [{ cx: 0, cz: 0, halfW: 4, halfD: 4, topY: 0, bottomY: -1 }],
    ramps: [],
    turntables: [],
    sweepers: [],
    bouncePads: [],
    pendulums: [],
    dynamicPlatforms: [],
    speedRings: [],
    windZones: [],
    bumpers: [],
    rollers: [],
    pushers: [],
    slime: null,
    checkpoints: [],
    pickups: [],
    waypoints: [],
    goal,

    setSeed(seedVal) {
      resetWithSeed(seedVal);
    },

    tryBite,
    updateHayGame,
    applyBunnyCloseUpPose,
    getCloseUpCamera,

    getProgress() {
      return 100 - hayState.remainingPct;
    },

    isGoalReached() {
      return false; // 完食（remainingPct === 0）イベント側でクリア判定を行う
    },

    update() {
      // メイン更新は updateHayGame で一括実行
    },

    reset() {
      resetWithSeed(Date.now());
    },

    dispose() {
      scene.remove(courseRoot);
    }
  };
}
