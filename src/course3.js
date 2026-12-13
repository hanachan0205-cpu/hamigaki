import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';
import {
  createSharedAssets,
  createSkyDome,
  createCanopyTree,
  createBoxPlatform,
  createBouncePad,
  createCheckpointGate,
  createGoalArch
} from './world.js';

/**
 * 頭上フローティングラベル用スプライト生成（太黒枠カートゥーン文字）
 */
function createFloatingBannerSprite(text, bgColor = '#ff8c32', width = 340) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  const w = Math.min(488, width);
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

  ctx.font = '900 35px "M PLUS Rounded 1c", Fredoka, sans-serif';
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
  sprite.scale.set(4.2, 1.05, 1);
  return sprite;
}

/**
 * 黄金のカギ 3Dメッシュ生成
 */
export function createGoldenKeyMesh(scale = 1.0) {
  const group = new THREE.Group();
  const goldMat = createToonMaterial(0xffd426, {
    emissive: 0x6b4400,
    emissiveIntensity: 0.35
  });
  const gemMat = createToonMaterial(0xff4f9a);

  const bow = createToonMesh(new THREE.TorusGeometry(0.36, 0.11, 10, 20), goldMat, {
    outline: 0.04,
    castShadow: false
  });
  bow.position.y = 0.52;
  group.add(bow);

  const gem = createToonMesh(new THREE.OctahedronGeometry(0.16, 0), gemMat, {
    outline: 0.03,
    castShadow: false
  });
  gem.position.y = 0.52;
  group.add(gem);

  const shaft = createToonMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.86, 10), goldMat, {
    outline: 0.035,
    castShadow: false
  });
  shaft.position.y = -0.08;
  group.add(shaft);

  for (const [ty, tw] of [
    [-0.32, 0.24],
    [-0.46, 0.32]
  ]) {
    const tooth = createToonMesh(new THREE.BoxGeometry(tw, 0.1, 0.12), goldMat, {
      outline: 0.03,
      castShadow: false
    });
    tooth.position.set(tw * 0.5, ty, 0);
    group.add(tooth);
  }

  group.scale.setScalar(scale);
  return group;
}

/**
 * お祭り屋台の店主くまさん（2つの屋台の中央でお出迎え）
 */
function createShopkeeperBear(parent, x, y, z) {
  const root = new THREE.Group();
  root.position.set(x, y, z);

  const furMat = createToonMaterial(0x9c5a2e);
  const bellyMat = createToonMaterial(0xf5d4a9);
  const innerEarMat = createToonMaterial(0xff94b8);
  const apronMat = createToonMaterial(0x2fb8ff);
  const headbandMat = createToonMaterial(0xff4757);
  const whiteMat = createToonMaterial(0xffffff);
  const noseMat = createToonMaterial(0x1f1a2b);
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x18151f });
  const eyeHiMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  for (const side of [-1, 1]) {
    const leg = createToonMesh(new THREE.CapsuleGeometry(0.32, 0.45, 8, 12), furMat, {
      outline: 0.045
    });
    leg.position.set(side * 0.48, 0.52, 0);
    bodyPivot.add(leg);
  }

  const torso = createToonMesh(new THREE.SphereGeometry(1.08, 18, 14), furMat, {
    outline: 0.055
  });
  torso.scale.set(1.0, 1.12, 0.92);
  torso.position.y = 1.62;
  bodyPivot.add(torso);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.78, 14, 12), bellyMat);
  belly.scale.set(0.95, 1.05, 0.55);
  belly.position.set(0, 1.6, 0.68);
  bodyPivot.add(belly);

  const apron = createToonMesh(
    new THREE.CylinderGeometry(0.96, 1.06, 0.95, 16, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
    apronMat,
    { outline: 0.035, castShadow: false }
  );
  apron.position.set(0, 1.32, 0.08);
  bodyPivot.add(apron);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 2.85, 0.08);
  bodyPivot.add(headGroup);

  const head = createToonMesh(new THREE.SphereGeometry(0.86, 18, 14), furMat, {
    outline: 0.05
  });
  head.scale.set(1.06, 0.96, 0.98);
  headGroup.add(head);

  const muzzle = createToonMesh(new THREE.SphereGeometry(0.38, 12, 10), bellyMat, {
    outline: 0.03,
    castShadow: false
  });
  muzzle.scale.set(1.15, 0.85, 0.85);
  muzzle.position.set(0, -0.14, 0.72);
  headGroup.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), noseMat);
  nose.scale.set(1.2, 0.85, 0.8);
  nose.position.set(0, -0.04, 1.02);
  headGroup.add(nose);

  for (const side of [-1, 1]) {
    const ear = createToonMesh(new THREE.SphereGeometry(0.32, 12, 10), furMat, {
      outline: 0.04
    });
    ear.position.set(side * 0.68, 0.66, -0.05);
    headGroup.add(ear);

    const inner = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), innerEarMat);
    inner.position.set(side * 0.68, 0.66, 0.14);
    headGroup.add(inner);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.095, 10, 10), eyeMat);
    eye.position.set(side * 0.32, 0.14, 0.78);
    headGroup.add(eye);

    const hi = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), eyeHiMat);
    hi.position.set(side * 0.29, 0.18, 0.86);
    headGroup.add(hi);
  }

  const headband = createToonMesh(new THREE.TorusGeometry(0.76, 0.09, 8, 20), headbandMat, {
    outline: 0.03,
    castShadow: false
  });
  headband.rotation.x = Math.PI / 2 - 0.12;
  headband.position.set(0, 0.42, 0.02);
  headGroup.add(headband);

  const knot = createToonMesh(new THREE.SphereGeometry(0.15, 8, 8), whiteMat, {
    outline: 0.025,
    castShadow: false
  });
  knot.position.set(0.55, 0.48, 0.56);
  headGroup.add(knot);

  const leftArm = createToonMesh(new THREE.CapsuleGeometry(0.26, 0.62, 8, 10), furMat, {
    outline: 0.04
  });
  leftArm.position.set(-1.12, 1.85, 0.12);
  leftArm.rotation.z = 0.42;
  bodyPivot.add(leftArm);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(1.02, 2.15, 0.12);
  bodyPivot.add(rightArmPivot);

  const rightArm = createToonMesh(new THREE.CapsuleGeometry(0.26, 0.62, 8, 10), furMat, {
    outline: 0.04
  });
  rightArm.position.set(0.28, 0.32, 0);
  rightArm.rotation.z = -0.75;
  rightArmPivot.add(rightArm);

  const promptSprite = createFloatingBannerSprite('🐻 店主くまさん（話しかける）', '#ff8c32', 450);
  promptSprite.position.set(0, 4.5, 0);
  root.add(promptSprite);

  parent.add(root);

  return {
    root,
    bodyPivot,
    headGroup,
    rightArmPivot,
    promptSprite,
    x,
    y,
    z,
    cheerTimer: 0
  };
}

/**
 * 1名に1つずつ用意される射的ブース（奥の壁なし！缶を台から落としてクリアするオープン構造）
 */
function createFestivalBooth(parent, assets, cfg) {
  const { stallX, stallY, stallZ, label, accentHex } = cfg;
  const group = new THREE.Group();
  group.position.set(stallX, stallY, stallZ);

  const accentMat = createToonMaterial(accentHex);
  const creamMat = createToonMaterial(0xfff6dd);
  const lanternMat = createToonMaterial(0xffb833, {
    emissive: 0xff6a00,
    emissiveIntensity: 0.45
  });

  // 手前の射撃カウンター（localZ = +3.2）
  const counter = createToonMesh(new THREE.BoxGeometry(7.2, 1.15, 1.1), assets.mat.wood, {
    outline: 0.05
  });
  counter.position.set(0, 0.58, 3.2);
  group.add(counter);

  const counterTop = createToonMesh(new THREE.BoxGeometry(7.5, 0.2, 1.35), creamMat, {
    outline: 0.04
  });
  counterTop.position.set(0, 1.2, 3.2);
  group.add(counterTop);

  // 缶タワーを載せる独立ターゲット台（奥の壁なし・奥行きに程よい余裕を持たせ、倒れた缶が台上に残りやすくする）
  const tableW = 6.0;
  const tableH = 1.45;
  const tableD = 2.65;
  const tableLocalZ = -2.6;

  // 台の脚柱（下が空に抜けて見えるオープンペデスタル）
  const pedestalLeg = createToonMesh(
    new THREE.CylinderGeometry(0.65, 0.85, tableH + 2.8, 10),
    assets.mat.woodDark,
    { outline: 0.05 }
  );
  pedestalLeg.position.set(0, (tableH - 2.8) * 0.5, tableLocalZ);
  group.add(pedestalLeg);

  const tableTop = createToonMesh(
    new THREE.BoxGeometry(tableW, 0.34, tableD),
    assets.mat.wood,
    { outline: 0.05 }
  );
  tableTop.position.set(0, tableH - 0.17, tableLocalZ);
  group.add(tableTop);

  const tableCloth = createToonMesh(
    new THREE.BoxGeometry(tableW + 0.12, 0.1, tableD + 0.12),
    accentMat,
    { outline: 0.035 }
  );
  tableCloth.position.set(0, tableH - 0.03, tableLocalZ);
  group.add(tableCloth);

  // 手前側の屋台門柱＆ストライプやぐら屋根（奥には壁を作らず完全に青空へ吹き抜け！）
  for (const px of [-3.4, 3.4]) {
    const post = createToonMesh(
      new THREE.CylinderGeometry(0.2, 0.23, 5.4, 8),
      assets.mat.woodDark,
      { outline: 0.04 }
    );
    post.position.set(px, 2.7, 3.2);
    group.add(post);
  }

  const stripeCount = 7;
  const stripeW = 7.4 / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    const sMesh = createToonMesh(
      new THREE.BoxGeometry(stripeW + 0.02, 0.28, 3.0),
      i % 2 === 0 ? accentMat : creamMat,
      { outline: 0.035, castShadow: false }
    );
    sMesh.position.set(-3.7 + stripeW * (i + 0.5), 5.45, 2.8);
    sMesh.rotation.x = 0.18;
    group.add(sMesh);
  }

  const lanterns = [];
  for (let i = -2; i <= 2; i++) {
    const lMesh = createToonMesh(
      new THREE.SphereGeometry(0.32, 12, 10),
      i % 2 === 0 ? lanternMat : accentMat,
      { outline: 0.03, castShadow: false }
    );
    lMesh.scale.set(0.88, 1.22, 0.88);
    lMesh.position.set(i * 1.45, 4.72, 3.65);
    group.add(lMesh);
    lanterns.push(lMesh);
  }

  const signSprite = createFloatingBannerSprite(label, accentHex === 0xff4757 ? '#e63956' : '#2694e8', 380);
  signSprite.position.set(0, 6.45, 3.2);
  signSprite.scale.set(4.4, 1.1, 1);
  group.add(signSprite);

  parent.add(group);

  return {
    group,
    lanterns,
    stallX,
    stallY,
    stallZ,
    tableWorldX: stallX,
    tableWorldY: stallY + tableH,
    tableWorldZ: stallZ + tableLocalZ,
    tableHalfW: tableW * 0.5,
    tableHalfD: tableD * 0.5,
    standPos: new THREE.Vector3(stallX, stallY + 0.05, stallZ + 4.55),
    // 専用ミニゲーム画面のカメラ基準位置＆注視点（1名に1画面で正面クローズアップ！）
    minigameCamPos: new THREE.Vector3(stallX, stallY + 2.55, stallZ + 5.75),
    minigameCamLook: new THREE.Vector3(stallX, stallY + tableH + 1.05, stallZ + tableLocalZ)
  };
}

/**
 * Can Knockdown 3段階ピラミッド物理マネージャー（各プレイヤー1台ずつ独立インスタンス）
 * - Round 1: 下から 3, 2, 1 (6缶)
 * - Round 2: 下から 4, 3, 2, 1 (10缶)
 * - Round 3: 下から 5, 4, 3, 2, 1 (15缶)
 * - 成功判定：すべての缶を「台の上から完全に落としたら」クリア！
 */
class CanKnockdownManager {
  constructor(parent, boothInfo, ownerTag = 'player') {
    this.parent = parent;
    this.table = boothInfo;
    this.ownerTag = ownerTag; // 'player' | 'cpu'
    this.cans = [];
    this.round = 0;
    this.active = false;
    this.clearedAll = false;
    this.roundTransitionTimer = 0;

    this.canRadius = 0.33;
    this.canHeight = 0.74;

    this.bodyGeo = new THREE.CylinderGeometry(this.canRadius, this.canRadius, this.canHeight, 14);
    this.rimGeo = new THREE.CylinderGeometry(
      this.canRadius * 1.04,
      this.canRadius * 1.04,
      0.07,
      14
    );
    this.stripeGeo = new THREE.CylinderGeometry(
      this.canRadius * 1.02,
      this.canRadius * 1.02,
      0.22,
      14
    );

    const palette = [0xff4d6d, 0xffbe0b, 0x3a86ff, 0x7ae582, 0xff70a6];
    this.canMats = palette.map((hex) => createToonMaterial(hex));
    this.rimMat = createToonMaterial(0xeef4f8);
    this.stripeMat = createToonMaterial(0xffffff);
  }

  _clearMeshes() {
    for (const c of this.cans) {
      this.parent.remove(c.mesh);
    }
    this.cans.length = 0;
  }

  spawnRound(roundNum) {
    this._clearMeshes();
    this.round = roundNum;
    this.active = true;
    this.roundTransitionTimer = 0;

    const baseCount = roundNum + 2; // 1->3, 2->4, 3->5
    const spacingX = this.canRadius * 2.16;
    const baseZ = this.table.tableWorldZ;
    const baseY = this.table.tableWorldY;

    for (let tier = 0; tier < baseCount; tier++) {
      const countInRow = baseCount - tier;
      const rowStartX = this.table.tableWorldX - ((countInRow - 1) * spacingX) * 0.5;
      const centerY = baseY + this.canHeight * 0.5 + tier * (this.canHeight + 0.004);
      const mat = this.canMats[(tier + roundNum) % this.canMats.length];

      for (let col = 0; col < countInRow; col++) {
        const cx = rowStartX + col * spacingX;
        const group = new THREE.Group();
        group.position.set(cx, centerY, baseZ);

        const body = createToonMesh(this.bodyGeo, mat, { outline: 0.038 });
        group.add(body);

        const stripe = new THREE.Mesh(this.stripeGeo, this.stripeMat);
        group.add(stripe);

        const topRim = new THREE.Mesh(this.rimGeo, this.rimMat);
        topRim.position.y = this.canHeight * 0.5 - 0.02;
        group.add(topRim);

        const botRim = new THREE.Mesh(this.rimGeo, this.rimMat);
        botRim.position.y = -this.canHeight * 0.5 + 0.02;
        group.add(botRim);

        this.parent.add(group);
        this.cans.push({
          mesh: group,
          x: cx,
          y: centerY,
          z: baseZ,
          tier,
          col,
          vx: 0,
          vy: 0,
          vz: 0,
          rx: 0,
          rz: 0,
          vrx: 0,
          vrz: 0,
          awake: false,
          fallenOff: false
        });
      }
    }
  }

  getRemainingCount() {
    let rem = 0;
    for (const c of this.cans) {
      if (!c.fallenOff) rem++;
    }
    return rem;
  }

  /**
   * 該当オーナーのバブル弾と缶の衝突判定（台の上に残っている寝た缶も気持ちよく吹き飛んで落ちる！）
   */
  checkBubbleHits(projectiles, scene, particles) {
    if (!this.active || this.cans.length === 0) return false;
    let anyHit = false;

    for (let pi = projectiles.length - 1; pi >= 0; pi--) {
      const p = projectiles[pi];
      if (p.owner !== this.ownerTag) continue;

      let hitCan = null;
      let bestDist = Infinity;
      for (const c of this.cans) {
        if (c.fallenOff) continue;
        const dx = p.mesh.position.x - c.x;
        const dy = p.mesh.position.y - c.y;
        const dz = p.mesh.position.z - c.z;
        const dist = Math.hypot(dx, dy, dz);
        // しっかり缶を狙って当てないと当たらない適正ヒット半径
        const hitR = p.radius + this.canRadius + 0.08;
        if (dist <= hitR && dist < bestDist) {
          bestDist = dist;
          hitCan = c;
        }
      }

      if (hitCan) {
        anyHit = true;
        const impactPos = p.mesh.position.clone();
        const dir = p.velocity.clone().normalize();

        // 缶にずっしりした重みを持たせる：直撃した缶はしっかり飛ぶが、周囲は少し揺れる・崩れる程度に抑える
        const offCenter = hitCan.x - impactPos.x;
        // 下段で上に缶が載っている缶はさらに重く踏ん張る
        const weightFactor = hitCan.awake ? 1.0 : hitCan.tier === 0 ? 0.72 : 0.88;
        this._wakeAndPushCan(
          hitCan,
          (dir.x * 4.8 + offCenter * 5.2) * weightFactor,
          (1.8 + Math.random() * 1.0) * weightFactor,
          Math.min(-5.8, dir.z * 8.6 - 0.8) * weightFactor
        );

        // 隣接缶への衝撃は「すぐ隣に接している缶（0.82m以内）」だけに限定し、爆発的な全壊を防ぐ
        for (const other of this.cans) {
          if (other === hitCan || other.fallenOff) continue;
          const d = Math.hypot(other.x - hitCan.x, other.y - hitCan.y, other.z - hitCan.z);
          if (d < 0.82) {
            const falloff = (1 - d / 0.82) * 0.42;
            const pushX = (other.x - hitCan.x) * 3.8 * falloff;
            const pushY = 0.9 * falloff;
            const pushZ = dir.z * 3.2 * falloff;
            this._wakeAndPushCan(other, pushX, pushY, pushZ);
          }
        }

        particles.spawnBubblePop(impactPos, 10, 1.15);
        particles.spawnSparkleBurst(impactPos, 8, 0.95);
        scene.remove(p.mesh);
        projectiles.splice(pi, 1);
      }
    }

    return anyHit;
  }

  _wakeAndPushCan(can, ix, iy, iz) {
    can.awake = true;
    can.vx += ix;
    can.vy += iy;
    can.vz += iz;
    can.vrx += (iz >= 0 ? 1 : -1) * Math.min(6.0, Math.abs(iz) * 0.75 + 1.2);
    can.vrz += (ix >= 0 ? -1 : 1) * Math.min(5.0, Math.abs(ix) * 0.75 + 1.0);
  }

  /**
   * 毎フレーム物理更新（成功条件：すべての缶が台から完全に落下すること！）
   * @returns {'round-clear' | 'all-clear' | null}
   */
  update(dt) {
    if (!this.active) return null;

    // 1. 下段の支えを失った上段の缶は「その場（台の上）へ崩れ落ちる」ようにし、勝手に奥へ飛び出さないようにする
    for (const c of this.cans) {
      if (c.awake || c.tier === 0) continue;
      let supports = 0;
      let supportSumX = 0;
      for (const low of this.cans) {
        if (low.tier === c.tier - 1 && !low.fallenOff) {
          const movedFar =
            Math.hypot(low.x - c.x, low.z - c.z) > this.canRadius * 1.95 ||
            low.y < c.y - this.canHeight * 1.35;
          if (!movedFar) {
            supports++;
            supportSumX += low.x;
          }
        }
      }
      if (supports === 0) {
        c.awake = true;
        c.vx += (Math.random() - 0.5) * 0.9;
        c.vz += (Math.random() - 0.5) * 0.8;
        c.vrx += (Math.random() - 0.5) * 2.4;
        c.vrz += (Math.random() - 0.5) * 2.4;
      } else if (supports === 1) {
        // 片側の支えだけ失った場合は空いた側へ傾いて台の上に崩れる
        const tiltDir = c.x >= supportSumX ? 1 : -1;
        c.awake = true;
        c.vx += tiltDir * 1.5;
        c.vz += (Math.random() - 0.5) * 0.6;
        c.vrz -= tiltDir * 3.2;
      }
    }

    // 2. 重力・缶同士の押し出し・テーブル面摩擦判定
    for (const c of this.cans) {
      if (!c.awake) continue;

      c.vy -= 23.0 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.rx += c.vrx * dt;
      c.rz += c.vrz * dt;

      for (const other of this.cans) {
        if (other === c || other.fallenOff) continue;
        const dx = other.x - c.x;
        const dy = other.y - c.y;
        const dz = other.z - c.z;
        const dist = Math.hypot(dx, dy, dz);
        const minDist = this.canRadius * 1.98;
        if (dist < minDist && dist > 0.001) {
          const nx = dx / dist;
          const nz = dz / dist;
          const overlap = minDist - dist;
          const cSpeed = Math.hypot(c.vx, c.vz);
          if (!other.awake && cSpeed > 2.4) {
            this._wakeAndPushCan(other, nx * cSpeed * 0.35, 0.6, nz * cSpeed * 0.35);
          } else if (other.awake) {
            c.x -= nx * overlap * 0.4;
            c.z -= nz * overlap * 0.4;
            other.x += nx * overlap * 0.4;
            other.z += nz * overlap * 0.4;
            other.vx += nx * 3.2 * dt;
            other.vz += nz * 3.2 * dt;
          }
        }
      }

      // テーブルの天板範囲内かどうか
      const onTableXZ =
        Math.abs(c.x - this.table.tableWorldX) <= this.table.tableHalfW &&
        Math.abs(c.z - this.table.tableWorldZ) <= this.table.tableHalfD;

      const halfH =
        Math.abs(Math.cos(c.rx) * Math.cos(c.rz)) * (this.canHeight * 0.5) +
        this.canRadius * 0.58;

      // 台の上ではしっかり摩擦がかかって止まる（台上に残った缶はもう一度狙って撃ち落とす必要がある！）
      if (!c.fallenOff && onTableXZ && c.y >= this.table.tableWorldY - 0.32) {
        if (c.y - halfH <= this.table.tableWorldY && c.vy <= 0) {
          c.y = this.table.tableWorldY + halfH;
          c.vy = Math.abs(c.vy) > 1.8 ? -c.vy * 0.2 : 0;
          const friction = Math.exp(-5.4 * dt);
          c.vx *= friction;
          c.vz *= friction;
          c.vrx *= friction;
          c.vrz *= friction;
          if (Math.hypot(c.vx, c.vz) < 0.08) {
            c.vx = 0;
            c.vz = 0;
            c.vrx *= 0.7;
            c.vrz *= 0.7;
          }
        }
      }

      // ★ クリア判定：テーブルの天板より下へ完全に落下したら「落とした！」とカウント
      if (!c.fallenOff) {
        if (!onTableXZ && c.y < this.table.tableWorldY + 0.05) {
          c.fallenOff = true;
        } else if (c.y < this.table.tableWorldY - 0.35) {
          c.fallenOff = true;
        }
      }

      // はるか下まで落ちたら非表示にして負荷軽減
      if (c.y < this.table.tableWorldY - 18) {
        c.mesh.visible = false;
      } else {
        c.mesh.position.set(c.x, c.y, c.z);
        c.mesh.rotation.set(c.rx, 0, c.rz);
      }
    }

    // 3. すべての缶が台から落ちたらラウンドクリア！
    if (this.cans.length > 0 && this.getRemainingCount() === 0) {
      if (this.roundTransitionTimer === 0) {
        this.roundTransitionTimer = 0.001;
        if (this.round < 3) {
          return 'round-clear';
        }
        this.active = false;
        this.clearedAll = true;
        this.round = 4;
        return 'all-clear';
      }
    }

    if (this.roundTransitionTimer > 0) {
      this.roundTransitionTimer += dt;
      if (this.roundTransitionTimer >= 0.95 && this.round < 3) {
        this.spawnRound(this.round + 1);
      }
    }

    return null;
  }

  reset() {
    this._clearMeshes();
    this.round = 0;
    this.active = false;
    this.clearedAll = false;
    this.roundTransitionTimer = 0;
    this.spawnRound(1);
    this.active = false;
  }
}

/**
 * ゴール前の「巨大な鍵穴つきロック大扉」を構築
 */
function createLockedKeyholeGate(parent, assets, x, y, z) {
  const group = new THREE.Group();
  group.position.set(x, y, z);

  const stoneMat = createToonMaterial(0x7c748e);
  const doorWoodMat = createToonMaterial(0x8a4f2b);
  const goldMat = createToonMaterial(0xffcf26);
  const darkHoleMat = new THREE.MeshBasicMaterial({ color: 0x18151f });

  for (const side of [-1, 1]) {
    const pillar = createToonMesh(new THREE.BoxGeometry(1.5, 6.8, 1.6), stoneMat, {
      outline: 0.06
    });
    pillar.position.set(side * 4.05, 3.4, 0);
    group.add(pillar);
  }

  const lintel = createToonMesh(new THREE.BoxGeometry(9.8, 1.3, 1.8), stoneMat, {
    outline: 0.065
  });
  lintel.position.set(0, 6.65, 0);
  group.add(lintel);

  const leftPivot = new THREE.Group();
  leftPivot.position.set(-3.3, 0, 0);
  group.add(leftPivot);

  const leftLeaf = createToonMesh(new THREE.BoxGeometry(3.3, 5.9, 0.65), doorWoodMat, {
    outline: 0.055
  });
  leftLeaf.position.set(1.65, 2.95, 0);
  leftPivot.add(leftLeaf);

  const rightPivot = new THREE.Group();
  rightPivot.position.set(3.3, 0, 0);
  group.add(rightPivot);

  const rightLeaf = createToonMesh(new THREE.BoxGeometry(3.3, 5.9, 0.65), doorWoodMat, {
    outline: 0.055
  });
  rightLeaf.position.set(-1.65, 2.95, 0);
  rightPivot.add(rightLeaf);

  const lockPlateGroup = new THREE.Group();
  lockPlateGroup.position.set(3.3, 2.85, 0.38);
  leftPivot.add(lockPlateGroup);

  const escutcheon = createToonMesh(new THREE.CylinderGeometry(0.92, 0.92, 0.22, 18), goldMat, {
    outline: 0.045,
    castShadow: false
  });
  escutcheon.rotation.x = Math.PI / 2;
  lockPlateGroup.add(escutcheon);

  const holeTop = new THREE.Mesh(new THREE.CircleGeometry(0.26, 14), darkHoleMat);
  holeTop.position.set(0, 0.18, 0.13);
  lockPlateGroup.add(holeTop);

  const holeSlot = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.52), darkHoleMat);
  holeSlot.position.set(0, -0.15, 0.13);
  lockPlateGroup.add(holeSlot);

  const insertedKey = createGoldenKeyMesh(1.15);
  insertedKey.rotation.x = Math.PI / 2;
  insertedKey.position.set(0, 0.05, 0.52);
  insertedKey.visible = false;
  lockPlateGroup.add(insertedKey);

  const gateSprite = createFloatingBannerSprite('🔒 カギ穴つきの大扉', '#ffb830', 380);
  gateSprite.position.set(0, 8.1, 0);
  group.add(gateSprite);

  parent.add(group);

  return {
    group,
    x,
    y,
    z,
    halfWidth: 4.8,
    leftPivot,
    rightPivot,
    lockPlateGroup,
    insertedKey,
    gateSprite,
    unlocked: false,
    openBlend: 0
  };
}

/**
 * コース3用CPUウェイポイント（屋台手前は真っ直ぐ広場へ直行 → 右ブース2P台で独立射的 → 扉＆ゴールへ）
 */
export const COURSE3_WAYPOINTS = [
  { x: 1.8, y: 0, z: -4.0, narrow: false },
  { x: 4.2, y: 0, z: -15.0, narrow: false },
  // CPUは右側の専用ブース（booths[1], x = 6.2）に立って自分の缶タワーをすべて落とす！
  { x: 6.2, y: 0, z: -22.4, narrow: false, stallStop: true },
  // 吹き抜け穴を避けて右サイド通路（x = 12.2）を通って奥の扉ブリッジへ
  { x: 12.2, y: 0, z: -26.8, narrow: true },
  { x: 12.2, y: 0, z: -41.5, narrow: true },
  { x: 0, y: 0, z: -43.5, narrow: false },
  { x: 0, y: 0.4, z: -53.0, narrow: true },
  { x: 0, y: 0.4, z: -63.0, narrow: true },
  { x: 0, y: 0.8, z: -74.0, narrow: false },
  { x: 0, y: 1.0, z: -87.0, narrow: false }
];

/**
 * コース3：くまさん屋台のシューティング祭り
 * - 屋台手前のギミックなし（スタートからすぐお祭り屋台広場へ！）
 * - 1名に1つの専用ミニゲーム台（左ブース: 1P/ホスト用、右ブース: 2P/ゲスト/CPU用）
 * - 奥の壁なし・すべての缶を台から落としたらクリア！
 */
export function buildCourse3World(scene) {
  const courseRoot = new THREE.Group();
  scene.add(courseRoot);

  scene.fog = new THREE.FogExp2(0xa5e8d4, 0.0046);
  courseRoot.add(createSkyDome());

  const hemiLight = new THREE.HemisphereLight(0xfff0d4, 0x46a844, 1.15);
  hemiLight.position.set(0, 60, 0);
  courseRoot.add(hemiLight);

  const sunLight = new THREE.DirectionalLight(0xfff8e2, 1.65);
  sunLight.position.set(22, 42, 18);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 125;
  const d = 36;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0005;
  courseRoot.add(sunLight);
  courseRoot.add(sunLight.target);

  const assets = createSharedAssets();

  const canopyGround = new THREE.Mesh(
    new THREE.PlaneGeometry(320, 340),
    createToonMaterial(0x3ba83f)
  );
  canopyGround.rotation.x = -Math.PI / 2;
  canopyGround.position.set(0, -22, -55);
  courseRoot.add(canopyGround);

  let seed = 3377;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 48; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const tx = side * (26 + rand() * 38);
    const tz = 24 - (i / 48) * 155 + (rand() - 0.5) * 10;
    const tree = createCanopyTree(assets, i % 3 === 0, 1.5 + rand() * 1.3, i);
    tree.position.set(tx, -22, tz);
    tree.rotation.y = rand() * Math.PI * 2;
    courseRoot.add(tree);
  }

  const clouds = [];
  for (let i = 0; i < 8; i++) {
    const cGroup = new THREE.Group();
    for (const [ox, oy, oz, os] of [
      [0, 0, 0, 1.15],
      [-2.1, -0.3, 0.2, 0.85],
      [2.1, -0.2, -0.2, 0.88]
    ]) {
      const m = new THREE.Mesh(assets.geo.cloudBlob, assets.mat.cloud);
      m.position.set(ox, oy, oz);
      m.scale.setScalar(os);
      cGroup.add(m);
    }
    const cx = (i % 2 === 0 ? -1 : 1) * (26 + rand() * 28);
    const cy = 24 + rand() * 10;
    const cz = 14 - i * 19;
    cGroup.position.set(cx, cy, cz);
    cGroup.scale.setScalar(1.5 + rand() * 1.0);
    courseRoot.add(cGroup);
    clouds.push({ mesh: cGroup, baseX: cx, phase: rand() * Math.PI * 2, speed: 0.12 + rand() * 0.08 });
  }

  const boxPlatforms = [];
  const turntables = [];
  const sweepers = [];
  const bouncePads = [];
  const pendulums = [];
  const checkpoints = [];
  const pickups = [];

  // =========================================================================
  // ZONE 1 & 2: ギミックなしの真っ直ぐお祭り参道 → そのまま射的屋台広場へ直結！
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -2.0,
    w: 14,
    h: 1.6,
    d: 26,
    topY: 0
  });

  const redFestMat = createToonMaterial(0xff4757);
  const lanternGlowMat = createToonMaterial(0xffb833, {
    emissive: 0xff6a00,
    emissiveIntensity: 0.4
  });
  for (const side of [-1, 1]) {
    const post = createToonMesh(assets.geo.gatePillar, redFestMat, { outline: 0.05 });
    post.position.set(side * 4.6, 2.5, 0.5);
    courseRoot.add(post);

    // 参道脇のお祭り提灯ポール（ギミックなしの楽しいお祭り演出）
    for (const lz of [-5.5, -11.5]) {
      const pole = createToonMesh(
        new THREE.CylinderGeometry(0.14, 0.16, 3.6, 8),
        assets.mat.woodDark,
        { outline: 0.035 }
      );
      pole.position.set(side * 5.8, 1.8, lz);
      courseRoot.add(pole);

      const lant = createToonMesh(new THREE.SphereGeometry(0.42, 10, 8), lanternGlowMat, {
        outline: 0.035,
        castShadow: false
      });
      lant.scale.set(0.9, 1.2, 0.9);
      lant.position.set(side * 5.8, 3.65, lz);
      courseRoot.add(lant);
    }
  }
  const startBanner = createToonMesh(new THREE.BoxGeometry(10.6, 0.75, 0.75), assets.mat.gold, {
    outline: 0.05
  });
  startBanner.position.set(0, 5.15, 0.5);
  courseRoot.add(startBanner);

  // 広々としたお祭り屋台広場（左右2つの独立射的ブース＋中央にくまさん店主！）
  // ※ 缶が落ちる奥側（Z: -29付近）を吹き抜けにするため、前広場と左右の通路で構成
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -21.5,
    w: 28,
    h: 1.8,
    d: 14,
    topY: 0
  });

  // 左右の迂回通路（屋台の後ろの吹き抜け穴を避けて奥の橋へ繋がる通路）
  for (const side of [-1, 1]) {
    createBoxPlatform(courseRoot, assets, boxPlatforms, {
      cx: side * 12.2,
      cz: -33.5,
      w: 4.6,
      h: 1.6,
      d: 14,
      topY: 0
    });
  }
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -42.5,
    w: 28,
    h: 1.6,
    d: 7.5,
    topY: 0
  });

  // 1名に1つの専用射的ブース（Left = 1P / Host 用、Right = 2P / Guest / CPU 用）
  const boothLeft = createFestivalBooth(courseRoot, assets, {
    stallX: -6.2,
    stallY: 0,
    stallZ: -27.0,
    label: '🎯 1P 射的台（缶を落とせ！）',
    accentHex: 0xff4757
  });
  const boothRight = createFestivalBooth(courseRoot, assets, {
    stallX: 6.2,
    stallY: 0,
    stallZ: -27.0,
    label: '🎯 2P / RIVAL 射的台',
    accentHex: 0x2fb8ff
  });
  const booths = [boothLeft, boothRight];

  // 2つのブースの真ん中で出迎える店主のくまさん
  const bear = createShopkeeperBear(courseRoot, 0, 0, -24.2);

  // 各プレイヤー専用の独立 CanKnockdownManager（1名に1つ！）
  const canGames = [
    new CanKnockdownManager(courseRoot, boothLeft, 'player'),
    new CanKnockdownManager(courseRoot, boothRight, 'cpu')
  ];
  canGames[0].reset();
  canGames[1].reset();

  // =========================================================================
  // ZONE 3: ゴール前の「鍵穴つきの大扉」ブリッジ
  // =========================================================================
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 1,
    zoneIndex: 3,
    x: 0,
    y: 0,
    z: -44.0
  });

  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -58.5,
    w: 7.6,
    h: 1.5,
    d: 25,
    topY: 0.4,
    isWooden: false
  });
  const lockedGate = createLockedKeyholeGate(courseRoot, assets, 0, 0.4, -58.5);

  // =========================================================================
  // ZONE 4: 扉の先のご褒美アプローチ ＆ 黄金ニンジンクラウン・ゴールアーチ
  // =========================================================================
  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -74.5,
    w: 11,
    h: 1.5,
    d: 9,
    topY: 0.8
  });
  createCheckpointGate(courseRoot, assets, checkpoints, {
    id: 2,
    zoneIndex: 4,
    x: 0,
    y: 0.8,
    z: -74.0
  });

  createBoxPlatform(courseRoot, assets, boxPlatforms, {
    cx: 0,
    cz: -87.0,
    w: 15,
    h: 1.8,
    d: 16,
    topY: 1.0
  });
  const goal = createGoalArch(courseRoot, assets, 0, 1.0, -86.0);

  const startSpawn = new THREE.Vector3(0, 0.05, 7.0);

  return {
    id: 'course3',
    name: 'コース3：くまさん屋台のシューティング祭り',
    startSpawn,
    boxPlatforms,
    ramps: [],
    turntables,
    sweepers,
    bouncePads,
    pendulums,
    bumpers: [],
    rollers: [],
    pushers: [],
    slime: null,
    checkpoints,
    pickups,
    waypoints: COURSE3_WAYPOINTS,
    goal,

    festival: {
      bear,
      booths,
      canGames,
      lockedGate,
      getPlayerBoothIndex(isOnlineGuest = false) {
        return isOnlineGuest ? 1 : 0;
      }
    },

    getProgress(pos, zone, hasKey = false) {
      return zone * 1000 + (hasKey ? 800 : 0) - pos.z;
    },

    isGoalReached(pos, hasUnlockedDoor = lockedGate.unlocked) {
      return (
        hasUnlockedDoor &&
        pos.z <= goal.triggerZ &&
        Math.abs(pos.x - goal.x) < 7.5 &&
        pos.y >= goal.y - 1.5
      );
    },

    unlockGate() {
      if (lockedGate.unlocked) return;
      lockedGate.unlocked = true;
      lockedGate.insertedKey.visible = true;
    },

    update(dt, time, playerPos) {
      if (playerPos) {
        sunLight.position.set(playerPos.x + 20, playerPos.y + 38, playerPos.z + 18);
        sunLight.target.position.set(playerPos.x, playerPos.y, playerPos.z - 6);
        sunLight.target.updateMatrixWorld();
      }

      // くまさん店主の呼吸＆手振りアニメーション
      const cheerBoost = bear.cheerTimer > 0 ? 2.4 : 1.0;
      if (bear.cheerTimer > 0) bear.cheerTimer = Math.max(0, bear.cheerTimer - dt);
      bear.bodyPivot.position.y =
        Math.abs(Math.sin(time * 2.8 * cheerBoost)) * (bear.cheerTimer > 0 ? 0.28 : 0.06);
      bear.rightArmPivot.rotation.z = Math.sin(time * 4.5 * cheerBoost) * 0.42;
      bear.headGroup.rotation.z = Math.sin(time * 2.2) * 0.06;

      if (playerPos) {
        const dx = playerPos.x - bear.x;
        const dz = playerPos.z - bear.z;
        if (Math.hypot(dx, dz) < 16) {
          const targetYaw = Math.atan2(dx, dz);
          bear.root.rotation.y = THREE.MathUtils.lerp(
            bear.root.rotation.y,
            targetYaw,
            1 - Math.exp(-5 * dt)
          );
        }
      }

      for (const b of booths) {
        b.lanterns.forEach((l, idx) => {
          l.rotation.z = Math.sin(time * 2.4 + idx * 0.9) * 0.1;
        });
      }

      if (lockedGate.unlocked && lockedGate.openBlend < 1) {
        lockedGate.openBlend = Math.min(1, lockedGate.openBlend + dt * 2.1);
        const eased = 1 - Math.pow(1 - lockedGate.openBlend, 3);
        lockedGate.leftPivot.rotation.y = -eased * 1.48;
        lockedGate.rightPivot.rotation.y = eased * 1.48;
      }

      goal.crownGroup.rotation.y = time * 1.4;
      goal.crownGroup.position.y = 3.2 + Math.sin(time * 2.8) * 0.35;
      for (const c of clouds) {
        c.mesh.position.x = c.baseX + Math.sin(time * c.speed + c.phase) * 4.5;
      }
    },

    reset() {
      for (const cp of checkpoints) {
        cp.activated = false;
        cp.ringMat.color.setHex(0xffa45b);
        cp.ringMat.emissive.setHex(0x3b1808);
        cp.ringMat.emissiveIntensity = 0.25;
      }
      canGames[0].reset();
      canGames[1].reset();
      lockedGate.unlocked = false;
      lockedGate.openBlend = 0;
      lockedGate.leftPivot.rotation.y = 0;
      lockedGate.rightPivot.rotation.y = 0;
      lockedGate.insertedKey.visible = false;
      bear.cheerTimer = 0;
    },

    dispose() {
      scene.remove(courseRoot);
    }
  };
}
