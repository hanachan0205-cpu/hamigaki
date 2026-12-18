import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';
import {
  createSharedAssets,
  createSweeperBar,
  createGoalArch
} from './world.js';

/**
 * パステルスイーツ調の爽やかデザート空スカイドーム
 */
function createSweetSkyDome() {
  const geo = new THREE.SphereGeometry(290, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTopColor: { value: new THREE.Color('#64c8ff') },
      uMidColor: { value: new THREE.Color('#c8f4ff') },
      uBottomColor: { value: new THREE.Color('#ffe0ef') }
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
        vec3 col = mix(uBottomColor, uMidColor, smoothstep(-0.08, 0.26, h));
        col = mix(col, uTopColor, smoothstep(0.24, 0.80, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  return new THREE.Mesh(geo, mat);
}

/**
 * ワッフルコーン格子模様のCanvasTexture生成
 */
function createWaffleTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#e8a855';
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = '#b97328';
  ctx.lineWidth = 6;
  const step = 32;
  for (let i = -size; i < size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + size, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(i, size);
    ctx.lineTo(i + size, 0);
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(255, 232, 185, 0.45)';
  ctx.lineWidth = 2.5;
  for (let i = -size; i < size * 2; i += step) {
    ctx.beginPath();
    ctx.moveTo(i + 4, 0);
    ctx.lineTo(i + size + 4, size);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * フローティング案内スプライト（太黒枠カートゥーン文字）
 */
function createBannerSprite(text, bgColor = '#ff7eb8', width = 420) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const w = Math.min(490, width);
  const h = 76;
  const x = (512 - w) * 0.5;
  const y = 26;
  const r = 38;

  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#18151f';
  ctx.stroke();

  ctx.font = '900 34px "M PLUS Rounded 1c", Fredoka, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#18151f';
  ctx.strokeText(text, 256, y + h * 0.52);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(text, 256, y + h * 0.52);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(4.5, 1.12, 1);
  return sprite;
}

/**
 * ビスケット＆クリーム調プラットフォーム生成（オプションで落下防止の低いウエハース縁石ガード付き）
 */
function createSweetPlatform(parent, shared, boxPlatforms, guardCurbs, cfg) {
  const {
    cx,
    cz,
    w,
    h = 1.4,
    d,
    topY,
    topMat = shared.creamTopMat,
    trimMat = shared.pinkTrimMat,
    guardSides = null, // null | 'both' | 'left' | 'right'
    guardRatio = 0.88
  } = cfg;
  const group = new THREE.Group();
  group.position.set(cx, topY - h * 0.5, cz);

  // ウエハース＆ビスケット土台
  const base = createToonMesh(new THREE.BoxGeometry(w, h, d), shared.biscuitMat, {
    outline: 0.06
  });
  group.add(base);

  // クリーム上面プレート
  const topPlate = createToonMesh(new THREE.BoxGeometry(w + 0.14, 0.24, d + 0.14), topMat, {
    outline: 0.045
  });
  topPlate.position.y = h * 0.5 - 0.07;
  group.add(topPlate);

  // 左右エッジの見やすいパステルライン
  const railGeo = new THREE.BoxGeometry(0.24, 0.16, d + 0.08);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(railGeo, trimMat);
    rail.position.set(side * (w * 0.5 - 0.08), h * 0.5 + 0.06, 0);
    group.add(rail);
  }

  // 落下しやすいカーブや橋に付ける「低いウエハース＆クリーム縁石ガード」
  if (guardSides && guardCurbs) {
    const sides =
      guardSides === 'both' ? [-1, 1] : guardSides === 'left' ? [-1] : guardSides === 'right' ? [1] : [];
    const curbH = 0.54;
    const curbW = 0.36;
    const curbLen = d * guardRatio;

    for (const side of sides) {
      const curbGroup = new THREE.Group();
      const localX = side * (w * 0.5 - curbW * 0.45);
      curbGroup.position.set(localX, h * 0.5 + curbH * 0.5, 0);

      const waferBar = createToonMesh(
        new THREE.BoxGeometry(curbW, curbH, curbLen),
        shared.waffleMat,
        { outline: 0.035, castShadow: false }
      );
      curbGroup.add(waferBar);

      const icingCap = createToonMesh(
        new THREE.BoxGeometry(curbW + 0.06, 0.14, curbLen + 0.06),
        trimMat,
        { outline: 0.025, castShadow: false }
      );
      icingCap.position.y = curbH * 0.5 + 0.02;
      curbGroup.add(icingCap);

      curbGroup.userData.ignoreCameraCollision = true;
      group.add(curbGroup);

      guardCurbs.push({
        x: cx + localX,
        side, // -1: 左端(内側へ+X押し戻し), +1: 右端(内側へ-X押し戻し)
        innerX: cx + localX - side * (curbW * 0.5),
        zMin: cz - curbLen * 0.5,
        zMax: cz + curbLen * 0.5,
        baseY: topY,
        topY: topY + curbH
      });
    }
  }

  // 中央ドットガイドライン
  const dotCount = Math.max(1, Math.floor(d / 4.5));
  for (let i = 0; i < dotCount; i++) {
    const zOff = -d * 0.5 + ((i + 0.5) / dotCount) * d;
    const dot = new THREE.Mesh(shared.dotGeo, trimMat);
    dot.position.set(0, h * 0.5 + 0.06, zOff);
    dot.scale.set(1, 0.25, 1);
    group.add(dot);
  }

  parent.add(group);
  boxPlatforms.push({
    cx,
    cz,
    halfW: w * 0.5,
    halfD: d * 0.5,
    topY,
    bottomY: topY - h
  });
  return group;
}

/**
 * なだらかなクリームスロープ生成（左右に低い縁石ガード付きで大玉が横落ちしにくい）
 */
function createSweetRamp(parent, shared, ramps, guardCurbs, cfg) {
  const {
    cx,
    cz,
    w,
    d,
    yStart,
    yEnd,
    thickness = 1.2,
    topMat = shared.vanillaTopMat,
    withGuards = true
  } = cfg;
  const dy = yEnd - yStart;
  const slopeLen = Math.hypot(d, dy);
  const slopeAngle = Math.atan2(dy, d);
  const midY = (yStart + yEnd) * 0.5;

  const group = new THREE.Group();
  group.position.set(cx, midY - thickness * 0.5, cz);
  group.rotation.x = slopeAngle;

  const base = createToonMesh(new THREE.BoxGeometry(w, thickness, slopeLen), shared.biscuitMat, {
    outline: 0.055
  });
  group.add(base);

  const top = createToonMesh(new THREE.BoxGeometry(w + 0.12, 0.22, slopeLen + 0.12), topMat, {
    outline: 0.04
  });
  top.position.y = thickness * 0.5 - 0.06;
  group.add(top);

  for (let i = -1; i <= 1; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.5, 0.06, 0.42),
      shared.goldTrimMat
    );
    stripe.position.set(0, thickness * 0.5 + 0.08, i * (slopeLen * 0.26));
    group.add(stripe);
  }

  if (withGuards) {
    const curbH = 0.52;
    const curbW = 0.36;
    for (const side of [-1, 1]) {
      const localX = side * (w * 0.5 - curbW * 0.45);
      const curb = createToonMesh(
        new THREE.BoxGeometry(curbW, curbH, slopeLen * 0.94),
        shared.waffleMat,
        { outline: 0.03, castShadow: false }
      );
      curb.position.set(localX, thickness * 0.5 + curbH * 0.5, 0);
      curb.userData.ignoreCameraCollision = true;
      group.add(curb);

      if (guardCurbs) {
        guardCurbs.push({
          x: cx + localX,
          side,
          innerX: cx + localX - side * (curbW * 0.5),
          zMin: cz - d * 0.48,
          zMax: cz + d * 0.48,
          baseY: Math.min(yStart, yEnd),
          topY: Math.max(yStart, yEnd) + curbH
        });
      }
    }
  }

  parent.add(group);
  const rampData = {
    cx,
    cz,
    halfW: w * 0.5,
    halfD: d * 0.5,
    yStart,
    yEnd,
    axis: 'z',
    dir: -1,
    getHeightAt(x, z) {
      const t = THREE.MathUtils.clamp((cz + d * 0.5 - z) / d, 0, 1);
      return yStart + (yEnd - yStart) * t;
    }
  };
  ramps.push(rampData);
  return rampData;
}

/**
 * 低速の優しいマカロン・バンパー（大玉もプレイヤーもマイルドに弾く）
 */
function createSweetBumper(parent, shared, bumpers, cfg) {
  const { x, y, z, radius = 1.0, bounceSpeed = 8.5 } = cfg;
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const bot = createToonMesh(
    new THREE.CylinderGeometry(radius, radius * 0.94, 0.45, 16),
    shared.pinkTrimMat,
    { outline: 0.045 }
  );
  bot.position.y = 0.25;
  group.add(bot);

  const cream = createToonMesh(
    new THREE.CylinderGeometry(radius * 0.96, radius * 0.96, 0.34, 16),
    shared.creamTopMat,
    { outline: 0.035, castShadow: false }
  );
  cream.position.y = 0.62;
  group.add(cream);

  const top = createToonMesh(
    new THREE.SphereGeometry(radius, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    shared.pinkTrimMat,
    { outline: 0.05 }
  );
  top.position.y = 0.72;
  top.scale.set(1, 0.62, 1);
  group.add(top);

  parent.add(group);
  const data = { group, x, y: y + 0.75, z, radius, bounceSpeed, squashTimer: 0 };
  bumpers.push(data);
  return data;
}

/**
 * ゆっくり往復するクリームウエハース壁プッシャー（控えめな障害物）
 */
function createSlowPusher(parent, shared, pushers, cfg) {
  const { cx, cy, cz, w = 1.7, h = 1.7, d = 0.95, amp = 1.55, speed = 0.85, phase = 0 } = cfg;
  const mesh = createToonMesh(new THREE.BoxGeometry(w, h, d), shared.mintTrimMat, {
    outline: 0.055
  });
  mesh.position.set(cx, cy, cz);
  parent.add(mesh);

  const data = {
    mesh,
    cx,
    cy,
    cz,
    halfW: w * 0.5,
    halfH: h * 0.5,
    halfD: d * 0.5,
    axis: 'x',
    amp,
    speed,
    phase,
    currentX: cx,
    currentZ: cz,
    velX: 0,
    velZ: 0
  };
  pushers.push(data);
  return data;
}

/**
 * フレーバー別アイスクリーム大玉の3Dメッシュ（バレーフォール風）
 */
const FLAVOR_PRESETS = [
  {
    name: 'ストロベリー',
    emoji: '🍓',
    mainHex: 0xff82b2,
    swirlHex: 0xffb8d4,
    chipHex: 0xd9386a,
    ringHex: '#ff6aa8'
  },
  {
    name: 'チョコミント',
    emoji: '🍃',
    mainHex: 0x62ecc8,
    swirlHex: 0xaefae6,
    chipHex: 0x4d2c1d,
    ringHex: '#3de0b8'
  },
  {
    name: 'バニラキャラメル',
    emoji: '🍨',
    mainHex: 0xfff3c4,
    swirlHex: 0xffd27a,
    chipHex: 0xc97622,
    ringHex: '#ffc845'
  }
];

function createIceCreamBallVisual(radius, preset) {
  const root = new THREE.Group();
  root.userData.ignoreCameraCollision = true;
  const spinGroup = new THREE.Group();
  root.add(spinGroup);

  const mainMat = createToonMaterial(preset.mainHex);
  const swirlMat = createToonMaterial(preset.swirlHex);
  const chipMat = createToonMaterial(preset.chipHex);

  // 本体大玉（ぽよんとした球体）
  const body = createToonMesh(new THREE.SphereGeometry(radius, 22, 18), mainMat, {
    outline: 0.065
  });
  spinGroup.add(body);

  // 回転が一目でわかる帯＆チップ模様
  for (let i = 0; i < 3; i++) {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.99, radius * 0.075, 8, 24),
      swirlMat
    );
    band.rotation.y = (i * Math.PI) / 3;
    band.rotation.x = Math.PI * 0.25 * (i % 2 === 0 ? 1 : -1);
    spinGroup.add(band);
  }

  const chipGeo = new THREE.SphereGeometry(radius * 0.14, 8, 6);
  const chipDirs = [
    [1, 0.3, 0.2],
    [-1, 0.2, -0.3],
    [0.2, 1, 0.3],
    [-0.3, -1, 0.2],
    [0.3, -0.2, 1],
    [-0.2, 0.3, -1],
    [0.7, 0.7, -0.4],
    [-0.7, -0.5, 0.6],
    [0.6, -0.7, -0.5],
    [-0.6, 0.6, 0.6]
  ];
  for (const [dx, dy, dz] of chipDirs) {
    const v = new THREE.Vector3(dx, dy, dz).normalize().multiplyScalar(radius * 0.94);
    const chip = new THREE.Mesh(chipGeo, chipMat);
    chip.position.copy(v);
    chip.scale.set(1.1, 0.65, 1.1);
    chip.lookAt(v.clone().multiplyScalar(2));
    spinGroup.add(chip);
  }

  return { root, spinGroup };
}

/**
 * チェックポイントに置く「アイスクリームの持ち手（ワッフルコーン）」＆完成トッピング＆目標ガイド矢印
 */
function createIceCreamConeStand(parent, shared, cfg) {
  const { id, zoneIndex, x, y, z, flavorIndex, isFinal = false } = cfg;
  const preset = FLAVOR_PRESETS[flavorIndex % FLAVOR_PRESETS.length];

  const group = new THREE.Group();
  group.position.set(x, y, z);

  // ワッフルコーン（逆円錐の持ち手）
  const coneH = 3.1;
  const coneR = 1.55;
  const coneGeo = new THREE.ConeGeometry(coneR, coneH, 18, 1, false);
  coneGeo.rotateX(Math.PI);
  const coneMesh = createToonMesh(coneGeo, shared.waffleMat, { outline: 0.06 });
  coneMesh.position.y = coneH * 0.5 + 0.18;
  group.add(coneMesh);

  // コーンを支えるかわいい台座カップ
  const cupBase = createToonMesh(
    new THREE.CylinderGeometry(1.35, 1.65, 0.42, 18),
    shared.creamTopMat,
    { outline: 0.05 }
  );
  cupBase.position.y = 0.21;
  group.add(cupBase);

  // コーンのフチを囲む光るターゲットリング
  const ringMat = createToonMaterial(0xffb833, {
    emissive: 0xff6a00,
    emissiveIntensity: 0.45
  });
  const rimRing = createToonMesh(new THREE.TorusGeometry(coneR + 0.12, 0.16, 10, 24), ringMat, {
    outline: 0.035,
    castShadow: false
  });
  rimRing.rotation.x = Math.PI / 2;
  rimRing.position.y = coneH + 0.22;
  group.add(rimRing);

  // 地面に広く光るキャッチ＆吸い寄せサークル（半径4.8mの広い判定エリアを視覚化）
  const zoneRingMat = new THREE.MeshBasicMaterial({
    color: 0xffdf45,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide
  });
  const groundZoneRing = new THREE.Mesh(new THREE.RingGeometry(3.6, 4.7, 32), zoneRingMat);
  groundZoneRing.rotation.x = -Math.PI / 2;
  groundZoneRing.position.y = 0.06;
  group.add(groundZoneRing);

  // 遠くからでも「次の目標コーン」が一目でわかる光柱ビーコン＆バウンス下向き3D矢印
  const guideGroup = new THREE.Group();
  guideGroup.userData.ignoreCameraCollision = true;
  group.add(guideGroup);

  const beaconMat = new THREE.MeshBasicMaterial({
    color: preset.mainHex,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const beaconPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.8, 2.6, 13.5, 18, 1, true),
    beaconMat
  );
  beaconPillar.position.y = 6.8;
  guideGroup.add(beaconPillar);

  const arrowGroup = new THREE.Group();
  arrowGroup.position.set(0, 8.2, 0);
  const arrowMat = createToonMaterial(0xffe135, {
    emissive: 0xff8800,
    emissiveIntensity: 0.55
  });
  const arrowHeadGeo = new THREE.ConeGeometry(0.95, 1.45, 8);
  arrowHeadGeo.rotateX(Math.PI);
  const arrowHead = createToonMesh(arrowHeadGeo, arrowMat, {
    outline: 0.05,
    castShadow: false
  });
  arrowGroup.add(arrowHead);

  const arrowShaft = createToonMesh(new THREE.CylinderGeometry(0.42, 0.42, 1.25, 8), arrowMat, {
    outline: 0.045,
    castShadow: false
  });
  arrowShaft.position.y = 1.2;
  arrowGroup.add(arrowShaft);
  guideGroup.add(arrowGroup);

  // 完成時にコーンの上へ収まるアイスクリーム玉＋フリルクリーム＋さくらんぼ🍒
  const scoopSeatY = coneH + 1.15;
  const completedGroup = new THREE.Group();
  completedGroup.position.set(0, scoopSeatY, 0);
  completedGroup.visible = false;
  group.add(completedGroup);

  const { root: placedBall } = createIceCreamBallVisual(1.42, preset);
  completedGroup.add(placedBall);

  const frillMat = createToonMaterial(preset.mainHex);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const puff = createToonMesh(new THREE.SphereGeometry(0.42, 10, 8), frillMat, {
      outline: 0.03,
      castShadow: false
    });
    puff.position.set(Math.cos(a) * 1.25, -0.78, Math.sin(a) * 1.25);
    completedGroup.add(puff);
  }

  const whip = createToonMesh(new THREE.ConeGeometry(0.46, 0.65, 12), shared.creamTopMat, {
    outline: 0.03,
    castShadow: false
  });
  whip.position.set(0, 1.55, 0);
  completedGroup.add(whip);

  const cherry = createToonMesh(
    new THREE.SphereGeometry(0.32, 12, 10),
    createToonMaterial(0xff2e55),
    { outline: 0.03, castShadow: false }
  );
  cherry.position.set(0, 1.98, 0);
  completedGroup.add(cherry);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 0.45, 6),
    createToonMaterial(0x3ba83f)
  );
  stem.position.set(0.08, 2.34, 0);
  stem.rotation.z = -0.35;
  completedGroup.add(stem);

  // 案内ラベル
  const labelText = isFinal
    ? `🍦 最終コーン(${id}/3) ゴール出現！`
    : `🍦 コーン ${id}/3（ここへ運ぼう！）`;
  const banner = createBannerSprite(labelText, isFinal ? '#ff5ca8' : '#ff9f2e', 470);
  banner.position.set(0, 6.1, 0);
  group.add(banner);

  parent.add(group);

  return {
    id,
    zoneIndex,
    flavorIndex,
    preset,
    isFinal,
    x,
    y,
    z,
    group,
    rimRing,
    ringMat,
    groundZoneRing,
    zoneRingMat,
    guideGroup,
    arrowGroup,
    completedGroup,
    banner,
    seatWorldPos: new THREE.Vector3(x, y + scoopSeatY, z),
    respawnPos: new THREE.Vector3(0, y + 0.15, z - 1.2),
    activated: false,
    completed: false,
    popScale: 0
  };
}

/**
 * 背景の巨大キャンディ＆アイスクリームタワー装飾
 */
function createBackgroundCandyProp(shared, variant, scale) {
  const g = new THREE.Group();
  if (variant % 2 === 0) {
    const cone = createToonMesh(new THREE.ConeGeometry(2.6, 8.5, 12), shared.waffleMat, {
      outline: 0.08,
      castShadow: false,
      receiveShadow: false
    });
    cone.rotation.x = Math.PI;
    cone.position.y = 4.25;
    g.add(cone);

    const scoopMat =
      variant % 4 === 0 ? shared.pinkTrimMat : variant % 4 === 2 ? shared.mintTrimMat : shared.vanillaTopMat;
    const scoop = createToonMesh(new THREE.SphereGeometry(2.7, 14, 10), scoopMat, {
      outline: 0.09,
      castShadow: false,
      receiveShadow: false
    });
    scoop.position.y = 9.2;
    g.add(scoop);
  } else {
    const stick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 10.5, 8),
      shared.creamTopMat
    );
    stick.position.y = 5.25;
    g.add(stick);

    const candyMat = variant % 3 === 0 ? shared.pinkTrimMat : shared.skyTrimMat;
    const candy = createToonMesh(new THREE.CylinderGeometry(2.6, 2.6, 0.9, 18), candyMat, {
      outline: 0.08,
      castShadow: false,
      receiveShadow: false
    });
    candy.rotation.x = Math.PI / 2;
    candy.position.y = 11.2;
    g.add(candy);
  }
  g.scale.setScalar(scale);
  return g;
}

/**
 * コース7用CPUウェイポイント（緩和後のS字・高さ1.1mに対応）
 */
export const COURSE7_WAYPOINTS = [
  { x: 0, y: 0, z: -4.0, narrow: false },
  { x: 0, y: 0, z: -20.0, narrow: false },
  { x: 0, y: 0, z: -36.0, narrow: false },
  { x: 0, y: 0, z: -48.0, narrow: false },
  { x: -0.9, y: 0, z: -61.0, narrow: false },
  { x: 0, y: 0, z: -68.0, narrow: false },
  { x: 0.9, y: 0, z: -76.0, narrow: true },
  { x: 0, y: 0, z: -91.0, narrow: true },
  { x: 0, y: 0, z: -104.0, narrow: false },
  { x: 0, y: 0.55, z: -118.0, narrow: false },
  { x: 0, y: 1.1, z: -129.0, narrow: true },
  { x: 0, y: 1.1, z: -145.0, narrow: true },
  { x: 0, y: 1.1, z: -160.0, narrow: false },
  { x: 0, y: 1.1, z: -178.0, narrow: false }
];

/**
 * コース7：アイス大玉バレーラン（難易度バランス調整版）
 * - 押した方向へ素直に進み、適度にぽよんと弾んで暴れすぎない大玉物理
 * - 段階的に狭くなるスリルを残しつつ、ゆとりある道幅＋要所の低いウエハース縁石ガード＋中継踊り場
 * - 中間サブ復帰ポイントによる失敗時の巻き戻し軽減＆コーン吸着アシスト＆目標矢印ガイド
 */
export function buildCourse7World(scene) {
  const courseRoot = new THREE.Group();
  scene.add(courseRoot);

  scene.fog = new THREE.FogExp2(0xffe8f4, 0.0038);
  courseRoot.add(createSweetSkyDome());

  const hemiLight = new THREE.HemisphereLight(0xfff5fb, 0xffc6de, 1.2);
  hemiLight.position.set(0, 60, 0);
  courseRoot.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfffaf0, 1.65);
  sunLight.position.set(22, 42, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 135;
  const d = 38;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  courseRoot.add(sunLight);
  courseRoot.add(sunLight.target);

  const assets = createSharedAssets();
  const waffleTex = createWaffleTexture();
  const gradientMap = createToonMaterial(0xffffff).gradientMap;

  const shared = {
    biscuitMat: createToonMaterial(0xd99b52),
    waffleMat: new THREE.MeshToonMaterial({ map: waffleTex, color: 0xffffff, gradientMap }),
    creamTopMat: createToonMaterial(0xfffaf0),
    strawberryTopMat: createToonMaterial(0xffe3ef),
    mintTopMat: createToonMaterial(0xdcfcf3),
    vanillaTopMat: createToonMaterial(0xfff5d1),
    pinkTrimMat: createToonMaterial(0xff6ea8),
    mintTrimMat: createToonMaterial(0x3de0b8),
    goldTrimMat: createToonMaterial(0xffcf33),
    skyTrimMat: createToonMaterial(0x52ccff),
    dotGeo: new THREE.CylinderGeometry(0.32, 0.32, 0.14, 10)
  };

  // 下方のパステルクリーム雲海フロア
  const cloudFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(360, 420),
    createToonMaterial(0xffd6ea)
  );
  cloudFloor.rotation.x = -Math.PI / 2;
  cloudFloor.position.set(0, -24, -90);
  courseRoot.add(cloudFloor);

  // 背景の巨大スイーツ＆パステル雲
  let seed = 7717;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 36; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const px = side * (24 + rand() * 34);
    const pz = 22 - (i / 36) * 220 + (rand() - 0.5) * 8;
    const prop = createBackgroundCandyProp(shared, i, 1.3 + rand() * 1.1);
    prop.position.set(px, -24, pz);
    prop.rotation.y = rand() * Math.PI * 2;
    courseRoot.add(prop);
  }

  const clouds = [];
  for (let i = 0; i < 10; i++) {
    const cGroup = new THREE.Group();
    for (const [ox, oy, oz, os] of [
      [0, 0, 0, 1.2],
      [-2.1, -0.3, 0.2, 0.85],
      [2.1, -0.2, -0.2, 0.9]
    ]) {
      const m = new THREE.Mesh(assets.geo.cloudBlob, assets.mat.cloud);
      m.position.set(ox, oy, oz);
      m.scale.setScalar(os);
      cGroup.add(m);
    }
    const cx = (i % 2 === 0 ? -1 : 1) * (25 + rand() * 28);
    const cy = 22 + rand() * 12;
    const cz = 18 - i * 22;
    cGroup.position.set(cx, cy, cz);
    cGroup.scale.setScalar(1.5 + rand() * 0.9);
    courseRoot.add(cGroup);
    clouds.push({ mesh: cGroup, baseX: cx, phase: rand() * Math.PI * 2, speed: 0.1 + rand() * 0.08 });
  }

  const boxPlatforms = [];
  const ramps = [];
  const guardCurbs = [];
  const turntables = [];
  const sweepers = [];
  const bouncePads = [];
  const pendulums = [];
  const bumpers = [];
  const pushers = [];
  const checkpoints = [];
  const pickups = [];

  // =========================================================================
  // SECTION 1: 広いスタート広場 → ゆとりあるストロベリーロード (14m -> 8.6m -> 6.8m)
  // =========================================================================
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0,
    cz: 0,
    w: 14,
    d: 20,
    topY: 0,
    topMat: shared.strawberryTopMat,
    trimMat: shared.pinkTrimMat
  });

  // スタートゲート
  for (const side of [-1, 1]) {
    const post = createToonMesh(assets.geo.gatePillar, shared.pinkTrimMat, { outline: 0.05 });
    post.position.set(side * 4.8, 2.5, 2.5);
    courseRoot.add(post);
  }
  const startBanner = createToonMesh(new THREE.BoxGeometry(10.8, 0.72, 0.72), shared.goldTrimMat, {
    outline: 0.05
  });
  startBanner.position.set(0, 5.15, 2.5);
  courseRoot.add(startBanner);

  // 中幅ストレート（幅 7.2m -> 8.6m、両脇に安心の低いウエハース縁石付き）
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0,
    cz: -18.0,
    w: 8.6,
    d: 16.5,
    topY: 0,
    topMat: shared.strawberryTopMat,
    trimMat: shared.pinkTrimMat,
    guardSides: 'both',
    guardRatio: 0.75
  });
  // 控えめな障害物1：少し端寄りのマカロンバンパー1個（中央ルートを広く確保）
  createSweetBumper(courseRoot, shared, bumpers, {
    x: 2.1,
    y: 0,
    z: -19.0,
    radius: 0.95,
    bounceSpeed: 8.2
  });

  // 少し狭くなる橋（幅 5.2m -> 6.8m）
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0,
    cz: -34.0,
    w: 6.8,
    d: 16.5,
    topY: 0,
    topMat: shared.strawberryTopMat,
    trimMat: shared.pinkTrimMat
  });

  // チェックポイント1広場（幅 13m）＆ コーン1（中央寄りで入れやすい x = 1.4）
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0,
    cz: -48.0,
    w: 13,
    d: 13.0,
    topY: 0,
    topMat: shared.creamTopMat,
    trimMat: shared.pinkTrimMat,
    guardSides: 'both',
    guardRatio: 0.82
  });
  const cone1 = createIceCreamConeStand(courseRoot, shared, {
    id: 1,
    zoneIndex: 2,
    x: 1.4,
    y: 0,
    z: -48.0,
    flavorIndex: 0,
    isFinal: false
  });
  checkpoints.push(cone1);

  // =========================================================================
  // SECTION 2: 緩やかS字＆中継踊り場つきチョコミントブリッジ (7.4m -> 8.2m -> 6.2m -> 5.4m)
  // =========================================================================
  // S字前半（幅 6.0m -> 7.4m、カーブ外側の左側に縁石ガード！）
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: -0.9,
    cz: -60.5,
    w: 7.4,
    d: 13.0,
    topY: 0,
    topMat: shared.mintTopMat,
    trimMat: shared.mintTrimMat,
    guardSides: 'left',
    guardRatio: 0.88
  });

  // S字の切り替え角落ちを防ぐ中継ワイド踊り場（新設！）
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0,
    cz: -68.2,
    w: 8.2,
    d: 4.8,
    topY: 0,
    topMat: shared.creamTopMat,
    trimMat: shared.mintTrimMat,
    guardSides: 'both',
    guardRatio: 0.9
  });

  // S字後半（幅 4.6m -> 6.2m、カーブ外側の右側に縁石ガード！）
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0.9,
    cz: -76.2,
    w: 6.2,
    d: 13.0,
    topY: 0,
    topMat: shared.mintTopMat,
    trimMat: shared.mintTrimMat,
    guardSides: 'right',
    guardRatio: 0.88
  });
  // 控えめな障害物2：小さくゆっくり動くクリームプッシャー1つ
  createSlowPusher(courseRoot, shared, pushers, {
    cx: 0.9,
    cy: 1.0,
    cz: -76.2,
    w: 1.7,
    h: 1.6,
    d: 0.9,
    amp: 1.55,
    speed: 0.85,
    phase: 0
  });

  // 狭めの直線橋（幅 3.8m -> 5.4m、入口側に短いガイド縁石）
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0,
    cz: -90.2,
    w: 5.4,
    d: 16.0,
    topY: 0,
    topMat: shared.mintTopMat,
    trimMat: shared.mintTrimMat,
    guardSides: 'both',
    guardRatio: 0.45
  });

  // チェックポイント2広場（幅 13m）＆ コーン2（中央寄り x = -1.4）
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0,
    cz: -104.0,
    w: 13,
    d: 13.0,
    topY: 0,
    topMat: shared.creamTopMat,
    trimMat: shared.mintTrimMat,
    guardSides: 'both',
    guardRatio: 0.82
  });
  const cone2 = createIceCreamConeStand(courseRoot, shared, {
    id: 2,
    zoneIndex: 3,
    x: -1.4,
    y: 0,
    z: -104.0,
    flavorIndex: 1,
    isFinal: false
  });
  checkpoints.push(cone2);

  // =========================================================================
  // SECTION 3: 緩やかスロープ＆スリムバニラロード (6.8m -> 7.0m -> 4.8m)
  // =========================================================================
  // 登りやすい緩やかスロープ（幅 5.2m -> 6.8m、高さ 1.4m -> 1.1m、両脇ガード付き）
  createSweetRamp(courseRoot, shared, ramps, guardCurbs, {
    cx: 0,
    cz: -117.0,
    w: 6.8,
    d: 13.5,
    yStart: 0,
    yEnd: 1.1,
    topMat: shared.vanillaTopMat,
    withGuards: true
  });

  // 踊り場＋短くゆっくり回るキャンディスイーパー1本（幅 5.4m -> 7.0m で脇を安全に通れる）
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0,
    cz: -129.0,
    w: 7.0,
    d: 11.8,
    topY: 1.1,
    topMat: shared.vanillaTopMat,
    trimMat: shared.goldTrimMat,
    guardSides: 'both',
    guardRatio: 0.85
  });
  createSweeperBar(courseRoot, assets, sweepers, {
    cx: 0,
    cz: -129.0,
    y: 1.85,
    halfLen: 2.1,
    radius: 0.32,
    omega: -0.72
  });

  // クライマックスのスリム橋（幅 3.1m -> 4.8m：細道の緊張感を残しつつしっかり運べる幅＋中央部分に短い縁石）
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0,
    cz: -144.0,
    w: 4.8,
    d: 19.0,
    topY: 1.1,
    topMat: shared.vanillaTopMat,
    trimMat: shared.goldTrimMat,
    guardSides: 'both',
    guardRatio: 0.38
  });

  // 最終チェックポイント3広場（幅 14m）＆ コーン3（正面ど真ん中 x = 0！）
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0,
    cz: -160.0,
    w: 14,
    d: 14.0,
    topY: 1.1,
    topMat: shared.creamTopMat,
    trimMat: shared.goldTrimMat,
    guardSides: 'both',
    guardRatio: 0.85
  });
  const cone3 = createIceCreamConeStand(courseRoot, shared, {
    id: 3,
    zoneIndex: 4,
    x: 0,
    y: 1.1,
    z: -160.0,
    flavorIndex: 2,
    isFinal: true
  });
  checkpoints.push(cone3);

  // =========================================================================
  // FINAL GOAL AREA: 最終チェックポイント通過後に出現するゴール広場＆ゴールアーチ
  // =========================================================================
  createSweetPlatform(courseRoot, shared, boxPlatforms, guardCurbs, {
    cx: 0,
    cz: -176.5,
    w: 13,
    d: 20.5,
    topY: 1.1,
    topMat: shared.creamTopMat,
    trimMat: shared.pinkTrimMat
  });

  const goal = createGoalArch(courseRoot, assets, 0, 1.1, -179.0);
  goal.group.userData.ignoreCameraCollision = true;
  goal.group.visible = false;
  goal.group.scale.set(0.01, 0.01, 0.01);

  const goalSealBanner = createBannerSprite('🔒 3つのアイス完成でゴール出現！', '#ff7eb8', 480);
  goalSealBanner.position.set(0, 4.9, -176.0);
  courseRoot.add(goalSealBanner);

  // =========================================================================
  // バレーフォール風「大玉（アイスクリームボール）」システム（操作性＆復帰改善版）
  // =========================================================================
  const BALL_RADIUS = 1.42;
  const STAGE_BALL_SPAWNS = [
    new THREE.Vector3(0, BALL_RADIUS + 0.28, 1.0), // Stage 0 (→ Cone 1)
    new THREE.Vector3(-0.6, BALL_RADIUS + 0.28, -53.2), // Stage 1 (→ Cone 2)
    new THREE.Vector3(0, BALL_RADIUS + 0.28, -109.2) // Stage 2 (→ Cone 3)
  ];

  // 各区間の中間サブ復帰ポイント（失敗してもセクション先頭まで巻き戻されない！）
  const STAGE_SUB_CHECKPOINTS = [
    {
      triggerZ: -25.5,
      ballSpawn: new THREE.Vector3(0, BALL_RADIUS + 0.28, -25.0),
      playerSpawn: new THREE.Vector3(0, 0.15, -21.8)
    },
    {
      triggerZ: -78.0,
      ballSpawn: new THREE.Vector3(0, BALL_RADIUS + 0.28, -79.5),
      playerSpawn: new THREE.Vector3(0.5, 0.15, -76.2)
    },
    {
      triggerZ: -132.5,
      ballSpawn: new THREE.Vector3(0, 1.1 + BALL_RADIUS + 0.28, -133.5),
      playerSpawn: new THREE.Vector3(0, 1.25, -130.2)
    }
  ];

  const ballVisuals = FLAVOR_PRESETS.map((preset) => {
    const vis = createIceCreamBallVisual(BALL_RADIUS, preset);
    vis.root.visible = false;
    courseRoot.add(vis.root);
    return vis;
  });

  // 床投影の着地リング＋「次のコーン方向」を指し示すガイド矢印ポインタ
  const ballShadowGroup = new THREE.Group();
  courseRoot.add(ballShadowGroup);

  const shadowRingMat = new THREE.MeshBasicMaterial({
    color: 0xff6ea8,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide
  });
  const ballShadowRing = new THREE.Mesh(
    new THREE.RingGeometry(BALL_RADIUS * 0.64, BALL_RADIUS * 1.04, 28),
    shadowRingMat
  );
  ballShadowRing.rotation.x = -Math.PI / 2;
  ballShadowGroup.add(ballShadowRing);

  const dirPointerGeo = new THREE.ConeGeometry(0.45, 0.85, 3);
  dirPointerGeo.rotateX(Math.PI / 2); // +Z先端を水平にし、lookAt/rotationで目標へ向ける
  const dirPointerMat = new THREE.MeshBasicMaterial({
    color: 0xffe135,
    side: THREE.DoubleSide
  });
  const ballDirPointer = new THREE.Mesh(dirPointerGeo, dirPointerMat);
  ballDirPointer.scale.set(1, 0.15, 1);
  ballDirPointer.position.set(0, 0.04, -BALL_RADIUS * 1.45);
  ballDirPointer.rotation.y = Math.PI;
  ballShadowGroup.add(ballDirPointer);

  const ball = {
    radius: BALL_RADIUS,
    pos: STAGE_BALL_SPAWNS[0].clone(),
    vel: new THREE.Vector3(0, 0, 0),
    stageIndex: 0,
    subCheckpointReached: false,
    currentSpawnPos: STAGE_BALL_SPAWNS[0].clone(),
    active: true,
    deliveringToCone: null,
    deliverTimer: 0,
    deliverStartPos: new THREE.Vector3(),
    squash: 0,
    hitCooldown: 0,
    activeVisual: ballVisuals[0]
  };

  let goalUnlocked = false;
  let goalRevealBlend = 0;

  function updateConeGuides() {
    for (let i = 0; i < checkpoints.length; i++) {
      const isCurrentTarget = !goalUnlocked && i === ball.stageIndex && !checkpoints[i].completed;
      checkpoints[i].guideGroup.visible = isCurrentTarget;
    }
  }

  function getFloorHeightAt(x, z, currBottomY) {
    let bestY = -Infinity;
    // 足場判定も少し広め（0.64）にして端で粘り強く残るようにする
    const r = BALL_RADIUS * 0.64;

    for (const box of boxPlatforms) {
      if (
        x >= box.cx - box.halfW - r &&
        x <= box.cx + box.halfW + r &&
        z >= box.cz - box.halfD - r &&
        z <= box.cz + box.halfD + r
      ) {
        if (currBottomY >= box.topY - 1.0 && box.topY > bestY) {
          bestY = box.topY;
        }
      }
    }
    for (const ramp of ramps) {
      if (
        x >= ramp.cx - ramp.halfW - r &&
        x <= ramp.cx + ramp.halfW + r &&
        z >= ramp.cz - ramp.halfD - r &&
        z <= ramp.cz + ramp.halfD + r
      ) {
        const ry = ramp.getHeightAt(x, z);
        if (currBottomY >= ry - 1.05 && ry > bestY) {
          bestY = ry;
        }
      }
    }
    return bestY;
  }

  function spawnStageBall(stageIdx, useSubCheckpoint = false) {
    ball.stageIndex = stageIdx;
    ball.deliveringToCone = null;
    ball.deliverTimer = 0;
    ball.hitCooldown = 0;
    if (!useSubCheckpoint) {
      ball.subCheckpointReached = false;
    }

    for (let i = 0; i < ballVisuals.length; i++) {
      ballVisuals[i].root.visible = i === stageIdx;
    }

    updateConeGuides();

    if (stageIdx >= STAGE_BALL_SPAWNS.length) {
      ball.active = false;
      ballShadowGroup.visible = false;
      return;
    }

    const subCfg = STAGE_SUB_CHECKPOINTS[stageIdx];
    const spawnPos =
      useSubCheckpoint && ball.subCheckpointReached && subCfg
        ? subCfg.ballSpawn
        : STAGE_BALL_SPAWNS[stageIdx];

    ball.currentSpawnPos.copy(spawnPos);
    ball.active = true;
    ball.activeVisual = ballVisuals[stageIdx];
    ball.pos.copy(spawnPos);
    ball.vel.set(0, 1.0, 0);
    ball.squash = 0.25;
    ball.activeVisual.root.position.copy(ball.pos);
    ball.activeVisual.spinGroup.quaternion.identity();
    shadowRingMat.color.set(FLAVOR_PRESETS[stageIdx].ringHex);
    ballShadowGroup.visible = true;
  }

  const tmpQuat = new THREE.Quaternion();
  const rollAxis = new THREE.Vector3();

  /**
   * 毎フレームの大玉物理・縁石ガード・コーン吸着・中間復帰更新
   */
  function updateVolleyBall(dt, time, playerInfo, callbacks = {}) {
    // 1. コーンへ吸い込まれるアイスクリーム完成アニメーション
    if (ball.deliveringToCone) {
      const cone = ball.deliveringToCone;
      ball.deliverTimer += dt;
      const dur = 0.5;
      const t = Math.min(1, ball.deliverTimer / dur);
      const eased = 1 - Math.pow(1 - t, 3);
      ball.pos.lerpVectors(ball.deliverStartPos, cone.seatWorldPos, eased);
      ball.pos.y += Math.sin(t * Math.PI) * 2.1;
      ball.activeVisual.root.position.copy(ball.pos);
      const s = 1 + Math.sin(t * Math.PI) * 0.14;
      ball.activeVisual.root.scale.set(s, 1 / s, s);
      ballShadowGroup.visible = false;

      if (t >= 1) {
        ball.activeVisual.root.visible = false;
        ball.activeVisual.root.scale.set(1, 1, 1);
        cone.completed = true;
        cone.activated = true;
        cone.completedGroup.visible = true;
        cone.guideGroup.visible = false;
        cone.popScale = 0.01;
        cone.ringMat.color.setHex(0x2ef5a3);
        cone.ringMat.emissive.setHex(0x0ad48c);
        cone.ringMat.emissiveIntensity = 0.65;
        cone.zoneRingMat.color.setHex(0x2ef5a3);
        cone.zoneRingMat.opacity = 0.35;

        const nextStage = ball.stageIndex + 1;
        ball.deliveringToCone = null;

        if (cone.isFinal || nextStage >= checkpoints.length) {
          goalUnlocked = true;
          goal.group.visible = true;
          goalSealBanner.visible = false;
          spawnStageBall(nextStage);
          if (callbacks.onConeComplete) {
            callbacks.onConeComplete(cone, true);
          }
        } else {
          spawnStageBall(nextStage);
          if (callbacks.onConeComplete) {
            callbacks.onConeComplete(cone, false);
          }
        }
      }
      return;
    }

    if (!ball.active) return;

    if (ball.hitCooldown > 0) ball.hitCooldown = Math.max(0, ball.hitCooldown - dt);
    if (ball.squash > 0) ball.squash = Math.max(0, ball.squash - dt * 3.8);

    // 2. プレイヤーうさぎとの接触（押した方向へ素直に進み、暴れにくい快適ドリブル＆トス）
    if (playerInfo && playerInfo.position) {
      const pPos = playerInfo.position;
      const pVel = playerInfo.velocity;
      const dx = ball.pos.x - pPos.x;
      const dy = ball.pos.y - (pPos.y + 0.65);
      const dz = ball.pos.z - pPos.z;
      const dist = Math.hypot(dx, dy, dz);
      const minDist = BALL_RADIUS + (playerInfo.radius || 0.58) + 0.14;

      if (dist < minDist) {
        const horizDist = Math.hypot(dx, dz);
        const nx = horizDist > 0.001 ? dx / horizDist : 0;
        const nz = horizDist > 0.001 ? dz / horizDist : -1;

        const overlap = minDist - dist;
        ball.pos.x += nx * overlap * 0.68;
        ball.pos.z += nz * overlap * 0.68;

        if (ball.hitCooldown <= 0) {
          const pSpeed = pVel ? Math.hypot(pVel.x, pVel.z) : 0;
          const isPowerHit = Boolean(playerInfo.isDiving || !playerInfo.isGrounded);

          // プレイヤーの移動方向を強く優先（0.72）して、横滑りせず狙った方向へ押しやすくする
          let pushX = nx;
          let pushZ = nz;
          if (pVel && pSpeed > 0.6) {
            pushX = nx * 0.28 + (pVel.x / pSpeed) * 0.72;
            pushZ = nz * 0.28 + (pVel.z / pSpeed) * 0.72;
            const plen = Math.hypot(pushX, pushZ) || 1;
            pushX /= plen;
            pushZ /= plen;
          }

          if (isPowerHit) {
            // ジャンプ／ダイブ時は気持ちよくトスできるが暴走しない適度なボレー弾道
            const power = Math.min(9.2, 5.8 + pSpeed * 0.42);
            ball.vel.x = pushX * power;
            ball.vel.z = pushZ * power;
            ball.vel.y = Math.max(ball.vel.y, 6.2);
            ball.squash = 0.52;
            ball.hitCooldown = 0.15;
            if (callbacks.onBallBounce) callbacks.onBallBounce(ball.pos, true);
          } else {
            // 地上接触は低く安定して転がり、わずかにぽよんと弾む扱いやすいドリブル感
            const pushSpeed = Math.min(8.2, Math.max(3.5, pSpeed * 0.92 + 1.3));
            ball.vel.x = THREE.MathUtils.lerp(ball.vel.x, pushX * pushSpeed, 0.84);
            ball.vel.z = THREE.MathUtils.lerp(ball.vel.z, pushZ * pushSpeed, 0.84);
            ball.vel.y = Math.max(ball.vel.y, pSpeed > 4.2 ? 2.6 : 1.3);
            ball.squash = 0.3;
            ball.hitCooldown = 0.09;
            if (callbacks.onBallBounce) callbacks.onBallBounce(ball.pos, false);
          }
        }
      }
    }

    // 3. 障害物とのマイルドな大玉バウンド（一撃で場外へ飛び出さない優しい反発）
    for (const bmp of bumpers) {
      const dx = ball.pos.x - bmp.x;
      const dz = ball.pos.z - bmp.z;
      const hDist = Math.hypot(dx, dz);
      if (hDist < BALL_RADIUS + bmp.radius && Math.abs(ball.pos.y - bmp.y) < 2.1) {
        const nx = hDist > 0.001 ? dx / hDist : 1;
        const nz = hDist > 0.001 ? dz / hDist : 0;
        ball.vel.x = nx * 5.6;
        ball.vel.z = nz * 5.6;
        ball.vel.y = Math.max(ball.vel.y, 3.8);
        ball.squash = 0.42;
        bmp.squashTimer = 0.3;
        if (callbacks.onBallBounce) callbacks.onBallBounce(ball.pos, false);
      }
    }

    for (const p of pushers) {
      if (
        Math.abs(ball.pos.x - p.currentX) < p.halfW + BALL_RADIUS * 0.85 &&
        Math.abs(ball.pos.y - p.cy) < p.halfH + BALL_RADIUS * 0.85 &&
        Math.abs(ball.pos.z - p.currentZ) < p.halfD + BALL_RADIUS * 0.85
      ) {
        const pushDir = Math.sign(ball.pos.x - p.currentX || p.velX || 1);
        ball.vel.x = pushDir * 4.4 + p.velX * 0.65;
        ball.vel.y = Math.max(ball.vel.y, 2.8);
        ball.squash = 0.35;
      }
    }

    for (const sw of sweepers) {
      if (Math.abs(ball.pos.y - sw.y) > sw.radius + BALL_RADIUS) continue;
      const dirX = Math.cos(sw.angle);
      const dirZ = -Math.sin(sw.angle);
      const relX = ball.pos.x - sw.cx;
      const relZ = ball.pos.z - sw.cz;
      const proj = THREE.MathUtils.clamp(relX * dirX + relZ * dirZ, -sw.halfLen, sw.halfLen);
      const cx = sw.cx + dirX * proj;
      const cz = sw.cz + dirZ * proj;
      const dx = ball.pos.x - cx;
      const dz = ball.pos.z - cz;
      const dist = Math.hypot(dx, dz);
      if (dist < sw.radius + BALL_RADIUS * 0.9) {
        const nx = dist > 0.001 ? dx / dist : -dirZ;
        const nz = dist > 0.001 ? dz / dist : dirX;
        ball.vel.x = nx * 4.6;
        ball.vel.z = nz * 4.6;
        ball.vel.y = Math.max(ball.vel.y, 3.6);
        ball.squash = 0.4;
      }
    }

    // 3.5 目標コーンへのマグネット吸引アシスト（半径8.8m以内に入ると摩擦に負けずコーンへスッと吸い寄せる！）
    const targetCone = checkpoints[ball.stageIndex];
    if (targetCone && !targetCone.completed) {
      const toConeX = targetCone.x - ball.pos.x;
      const toConeZ = targetCone.z - ball.pos.z;
      const distCone = Math.hypot(toConeX, toConeZ);
      if (distCone < 8.8 && distCone > 0.1 && Math.abs(ball.pos.y - BALL_RADIUS - targetCone.y) < 3.2) {
        const pullStrength = 8.5 + (1 - distCone / 8.8) * 18.0;
        ball.vel.x += (toConeX / distCone) * pullStrength * dt;
        ball.vel.z += (toConeZ / distCone) * pullStrength * dt;
      }
    }

    // 4. 落ち着いた重力・最高速度上限・減衰でコントロールしやすく更新
    const BALL_GRAVITY = 16.5;
    ball.vel.y -= BALL_GRAVITY * dt;

    const MAX_HORIZ_SPEED = 9.6;
    const hSpeed = Math.hypot(ball.vel.x, ball.vel.z);
    if (hSpeed > MAX_HORIZ_SPEED) {
      const k = MAX_HORIZ_SPEED / hSpeed;
      ball.vel.x *= k;
      ball.vel.z *= k;
    }

    ball.pos.x += ball.vel.x * dt;
    ball.pos.y += ball.vel.y * dt;
    ball.pos.z += ball.vel.z * dt;

    // 4.5 低いウエハース縁石ガード判定（低く転がる大玉のうっかり横落ちを優しく跳ね返して防ぐ）
    const ballBottomY = ball.pos.y - BALL_RADIUS;
    for (const curb of guardCurbs) {
      if (ball.pos.z < curb.zMin || ball.pos.z > curb.zMax) continue;
      // 縁石より高くジャンプしている大玉は乗り越える（適度な緊張感を維持）
      if (ballBottomY > curb.topY + 0.15 || ballBottomY < curb.baseY - 0.6) continue;

      if (curb.side === -1) {
        // 左端ガード：innerX より左へはみ出そうとしたら内側(+X)へ押し戻す
        const limitX = curb.innerX + BALL_RADIUS * 0.78;
        if (ball.pos.x < limitX && ball.pos.x > curb.x - BALL_RADIUS) {
          ball.pos.x = limitX;
          if (ball.vel.x < 0) ball.vel.x = -ball.vel.x * 0.45;
        }
      } else {
        // 右端ガード：innerX より右へはみ出そうとしたら内側(-X)へ押し戻す
        const limitX = curb.innerX - BALL_RADIUS * 0.78;
        if (ball.pos.x > limitX && ball.pos.x < curb.x + BALL_RADIUS) {
          ball.pos.x = limitX;
          if (ball.vel.x > 0) ball.vel.x = -ball.vel.x * 0.45;
        }
      }
    }
    // プレイヤーうさぎも低い縁石でうっかり足を滑らせにくくする（ジャンプ中は自由に越えられる）
    if (playerInfo && playerInfo.position && playerInfo.isGrounded) {
      const pPos = playerInfo.position;
      const pR = (playerInfo.radius || 0.58) * 0.75;
      for (const curb of guardCurbs) {
        if (pPos.z < curb.zMin || pPos.z > curb.zMax) continue;
        if (Math.abs(pPos.y - curb.baseY) > 0.45) continue;
        if (curb.side === -1 && pPos.x < curb.innerX + pR && pPos.x > curb.x - 0.8) {
          pPos.x = curb.innerX + pR;
        } else if (curb.side === 1 && pPos.x > curb.innerX - pR && pPos.x < curb.x + 0.8) {
          pPos.x = curb.innerX - pR;
        }
      }
    }

    // 床着地＆穏やかな反発＆しっかり止まれる転がり摩擦
    const floorY = getFloorHeightAt(ball.pos.x, ball.pos.z, ball.pos.y - BALL_RADIUS);
    const onFloor = floorY > -Infinity;
    if (onFloor && ball.pos.y - BALL_RADIUS <= floorY && ball.vel.y <= 0) {
      ball.pos.y = floorY + BALL_RADIUS;
      if (Math.abs(ball.vel.y) > 2.2) {
        ball.vel.y = -ball.vel.y * 0.42; // 暴れを抑えた心地よいぽよん反発（0.72 -> 0.42）
        ball.squash = Math.min(0.45, Math.abs(ball.vel.y) * 0.05);
        if (Math.abs(ball.vel.y) > 2.8 && callbacks.onBallBounce) {
          callbacks.onBallBounce(ball.pos, false);
        }
      } else {
        ball.vel.y = 0;
      }
      // 接地時は強めの転がり減衰で狭い橋でもピタッと扱いやすい（1.55 -> 2.85）
      const rollDrag = Math.exp(-2.85 * dt);
      ball.vel.x *= rollDrag;
      ball.vel.z *= rollDrag;

      // 中間サブ復帰ポイント到達判定（床の上で安定通過したら復帰地点を前進！）
      const subCfg = STAGE_SUB_CHECKPOINTS[ball.stageIndex];
      if (subCfg && !ball.subCheckpointReached && ball.pos.z <= subCfg.triggerZ) {
        ball.subCheckpointReached = true;
        ball.currentSpawnPos.copy(subCfg.ballSpawn);
        if (callbacks.onSubCheckpoint) {
          callbacks.onSubCheckpoint(subCfg.playerSpawn);
        }
      }
    } else {
      const airDrag = Math.exp(-0.95 * dt);
      ball.vel.x *= airDrag;
      ball.vel.z *= airDrag;
    }

    // 5. 転がりクォータニオン回転＆スクワッシュ演出
    const speedNow = Math.hypot(ball.vel.x, ball.vel.z);
    if (speedNow > 0.06) {
      rollAxis.set(ball.vel.z, 0, -ball.vel.x).normalize();
      tmpQuat.setFromAxisAngle(rollAxis, (speedNow * dt) / BALL_RADIUS);
      ball.activeVisual.spinGroup.quaternion.premultiply(tmpQuat);
    }

    const sPulse = Math.sin(ball.squash * Math.PI) * 0.22;
    ball.activeVisual.root.position.copy(ball.pos);
    ball.activeVisual.root.scale.set(1 + sPulse, 1 - sPulse * 1.1, 1 + sPulse);

    // 地面投影の着地リング＆「次のコーン方向ポインタ矢印」更新
    if (onFloor) {
      ballShadowGroup.visible = true;
      ballShadowGroup.position.set(ball.pos.x, floorY + 0.06, ball.pos.z);
      const height = Math.max(0, ball.pos.y - BALL_RADIUS - floorY);
      const ringScale = Math.max(0.55, 1.0 - height * 0.08);
      ballShadowRing.scale.setScalar(ringScale);

      if (targetCone && !targetCone.completed) {
        ballDirPointer.visible = true;
        const ang = Math.atan2(targetCone.x - ball.pos.x, targetCone.z - ball.pos.z);
        ballDirPointer.position.set(
          Math.sin(ang) * (BALL_RADIUS * 1.42),
          0.03,
          Math.cos(ang) * (BALL_RADIUS * 1.42)
        );
        ballDirPointer.rotation.y = ang;
      } else {
        ballDirPointer.visible = false;
      }
    } else {
      ballShadowGroup.visible = false;
    }

    // 6. チェックポイントのアイスクリームコーン到達判定（半径 3.6m -> 4.8m ＆ 広めの通過ライン！）
    if (targetCone && !targetCone.completed) {
      const distToConeXZ = Math.hypot(ball.pos.x - targetCone.x, ball.pos.z - targetCone.z);
      const passedCpLine =
        ball.pos.z <= targetCone.z + 2.6 &&
        ball.pos.z >= targetCone.z - 6.8 &&
        Math.abs(ball.pos.x) <= 6.8 &&
        ball.pos.y >= targetCone.y - 1.2;

      if (distToConeXZ < 4.8 || passedCpLine) {
        ball.deliveringToCone = targetCone;
        ball.deliverTimer = 0;
        ball.deliverStartPos.copy(ball.pos);
        ball.vel.set(0, 0, 0);
        return;
      }
    }

    // 7. 大玉が落ちたら待たせず直近の復帰ポイント（サブCPまたは直近コーン先）へ素早く復活！
    if (ball.pos.y < ball.currentSpawnPos.y - 4.2) {
      spawnStageBall(ball.stageIndex, true);
      if (callbacks.onBallRespawn) {
        callbacks.onBallRespawn(ball.pos);
      }
    }
  }

  // 初期状態：1つ目のストロベリー大玉を配置
  spawnStageBall(0);

  const startSpawn = new THREE.Vector3(0, 0.05, 6.8);

  return {
    id: 'course7',
    name: 'コース7：アイス大玉バレーラン',
    startSpawn,
    boxPlatforms,
    ramps,
    turntables,
    sweepers,
    bouncePads,
    pendulums,
    dynamicPlatforms: [],
    speedRings: [],
    windZones: [],
    bumpers,
    rollers: [],
    pushers,
    slime: null,
    checkpoints,
    pickups,
    waypoints: COURSE7_WAYPOINTS,
    goal,

    iceCreamRun: {
      ball,
      cones: checkpoints,
      getCompletedCount() {
        let n = 0;
        for (const c of checkpoints) if (c.completed) n++;
        return n;
      },
      getTotalCount() {
        return checkpoints.length;
      },
      isGoalUnlocked() {
        return goalUnlocked;
      },
      updateBall: updateVolleyBall
    },

    getProgress(pos, zone) {
      let completed = 0;
      for (const c of checkpoints) if (c.completed) completed++;
      return zone * 1000 + completed * 400 - pos.z;
    },

    isGoalReached(pos, allowWithoutPlayerBall = false) {
      const canFinish = goalUnlocked || allowWithoutPlayerBall;
      return (
        canFinish &&
        pos.z <= goal.triggerZ &&
        Math.abs(pos.x - goal.x) < 7.5 &&
        pos.y >= goal.y - 1.5
      );
    },

    update(dt, time, playerPos) {
      if (playerPos) {
        sunLight.position.set(playerPos.x + 20, playerPos.y + 38, playerPos.z + 18);
        sunLight.target.position.set(playerPos.x, playerPos.y, playerPos.z - 6);
        sunLight.target.updateMatrixWorld();
      }

      for (const sw of sweepers) {
        sw.angle += sw.omega * dt;
        sw.pivot.rotation.y = sw.angle;
      }

      for (const bmp of bumpers) {
        if (bmp.squashTimer > 0) {
          bmp.squashTimer = Math.max(0, bmp.squashTimer - dt);
          const s = 1 + Math.sin((bmp.squashTimer / 0.3) * Math.PI) * 0.25;
          bmp.group.scale.set(s, 1 / s, s);
        } else {
          bmp.group.scale.set(1, 1, 1);
        }
      }

      for (const p of pushers) {
        const prevX = p.currentX;
        p.currentX = p.cx + Math.sin(time * p.speed + p.phase) * p.amp;
        p.velX = dt > 0.0001 ? (p.currentX - prevX) / dt : 0;
        p.mesh.position.x = p.currentX;
      }

      // アイスクリームコーンのリング・目標ガイド矢印バウンス・完成アイスのポップアップ
      for (const cone of checkpoints) {
        cone.rimRing.scale.setScalar(1 + Math.sin(time * 3.4 + cone.id) * 0.045);
        cone.groundZoneRing.rotation.z = time * 0.65;
        if (cone.guideGroup.visible) {
          cone.arrowGroup.position.y = 8.0 + Math.sin(time * 4.2) * 0.65;
          cone.arrowGroup.rotation.y = time * 1.8;
        }
        if (cone.completed && cone.popScale < 1) {
          cone.popScale = Math.min(1, cone.popScale + dt * 3.2);
          const elastic =
            cone.popScale < 1
              ? 1 + Math.sin(cone.popScale * Math.PI * 1.4) * 0.24 * (1 - cone.popScale)
              : 1;
          cone.completedGroup.scale.setScalar(Math.max(0.01, cone.popScale * elastic));
        }
      }

      // ゴール出現アニメーション
      if (goalUnlocked && goalRevealBlend < 1) {
        goalRevealBlend = Math.min(1, goalRevealBlend + dt * 2.2);
        const eased = 1 - Math.pow(1 - goalRevealBlend, 3);
        const bounce = eased < 1 ? 1 + Math.sin(eased * Math.PI) * 0.16 : 1;
        goal.group.scale.setScalar(Math.max(0.01, eased * bounce));
      }

      goal.crownGroup.rotation.y = time * 1.4;
      goal.crownGroup.position.y = 3.2 + Math.sin(time * 2.8) * 0.35;

      for (const c of clouds) {
        c.mesh.position.x = c.baseX + Math.sin(time * c.speed + c.phase) * 4.5;
      }
    },

    reset() {
      goalUnlocked = false;
      goalRevealBlend = 0;
      goal.group.visible = false;
      goal.group.scale.set(0.01, 0.01, 0.01);
      goalSealBanner.visible = true;

      for (const cone of checkpoints) {
        cone.activated = false;
        cone.completed = false;
        cone.popScale = 0;
        cone.completedGroup.visible = false;
        cone.completedGroup.scale.set(1, 1, 1);
        cone.ringMat.color.setHex(0xffb833);
        cone.ringMat.emissive.setHex(0xff6a00);
        cone.ringMat.emissiveIntensity = 0.45;
        cone.zoneRingMat.color.setHex(0xffdf45);
        cone.zoneRingMat.opacity = 0.72;
      }

      for (const bmp of bumpers) {
        bmp.squashTimer = 0;
        bmp.group.scale.set(1, 1, 1);
      }

      spawnStageBall(0);
    },

    dispose() {
      scene.remove(courseRoot);
    }
  };
}
