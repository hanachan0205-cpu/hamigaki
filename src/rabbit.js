import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';

/**
 * ./rat.jpg の主人公足元にある淡い黄緑色の発光ハイライト円テクスチャ
 */
function createGuideRingTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const cx = size / 2;
  const cy = size / 2;
  const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.48);
  grad.addColorStop(0, 'rgba(182, 255, 112, 0.72)');
  grad.addColorStop(0.62, 'rgba(154, 255, 92, 0.52)');
  grad.addColorStop(0.84, 'rgba(175, 255, 118, 0.35)');
  grad.addColorStop(1, 'rgba(154, 255, 92, 0.0)');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(214, 255, 148, 0.55)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.41, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * 主人公：4足歩行うさぎ ＆ シャボン玉ランチャー（バブルガトリング）
 * - 通常移動時：4足歩行（アイドル／対角線歩き／ギャロップ走行）＋背中にランチャーを背負う
 * - 照準・発射時：後ろ足でグッと踏ん張って上体を起こし、ランチャーを前方へ構えて反動でブルブル震えながら連射！
 */
function createNameplateSprite(label) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');

  // 太黒枠カートゥーンピル背景
  const x = 18;
  const y = 16;
  const w = 220;
  const h = 62;
  const r = 31;
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();

  ctx.fillStyle = '#ff6aa8';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#18151f';
  ctx.stroke();

  ctx.font = '900 38px Fredoka, "M PLUS Rounded 1c", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#18151f';
  ctx.strokeText(label, 128, 48);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, 128, 48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.9, 0.72, 1);
  sprite.position.set(0, 1.85, 0);
  return sprite;
}

export class RabbitPlayer {
  constructor(scene, options = {}) {
    this.furColor = options.furColor ?? 0xffffff;
    this.showGuideRing = options.showGuideRing ?? true;
    this.root = new THREE.Group();
    this.root.position.set(0, 0, 12.5);
    this.root.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);
    scene.add(this.root);

    // 物理・移動状態
    this.velocity = new THREE.Vector3();
    this.isGrounded = true;
    this.radius = 0.58;

    // 4足歩行アニメーション位相・ブレンド状態（既存モーション完全維持）
    this.idleTime = 0;
    this.walkPhase = 0;
    this.gallopPhase = 0;
    this.prevGallopSin = 0;
    this.walkBlend = 0;
    this.runBlend = 0;
    this.airBlend = 0;

    // 照準・発射専用モーション状態
    this.stanceBlend = 0; // 0: 4足歩行＆背負い, 1: 後ろ足踏ん張り＆ランチャー構え
    this.recoilTime = 0;
    this.recoilKick = 0;
    this.muzzleWorld = new THREE.Vector3();

    // 耳のバネ揺れ
    this.earSpringAngle = 0;
    this.earSpringVel = 0;

    // 足元ガイドリング（地面に常時投影）
    const ringGeo = new THREE.CircleGeometry(1.32, 32);
    const ringMat = new THREE.MeshBasicMaterial({
      map: createGuideRingTexture(),
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2
    });
    this.guideRing = new THREE.Mesh(ringGeo, ringMat);
    this.guideRing.rotation.x = -Math.PI / 2;
    this.guideRing.position.y = 0.04;
    this.guideRing.visible = this.showGuideRing;
    scene.add(this.guideRing);

    this._targetQuat = new THREE.Quaternion();
    this._upAxis = new THREE.Vector3(0, 1, 0);

    this._buildModel();

    if (options.nameplate) {
      this.nameplate = createNameplateSprite(options.nameplate);
      this.root.add(this.nameplate);
    }
  }

  _buildModel() {
    const whiteMat = createToonMaterial(this.furColor);
    const innerEarMat = createToonMaterial(0xff9ec4);
    const pinkMat = createToonMaterial(0xff7aa8);
    const cheekMat = createToonMaterial(0xffa3c2);
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x18151f });
    const eyeHiMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // 胴体全体の重心ピボット
    this.bodyPivot = new THREE.Group();
    this.bodyPivot.position.set(0, 0.46, 0);
    this.root.add(this.bodyPivot);

    // 横長の丸みのある俵型胴体
    const torso = createToonMesh(new THREE.CapsuleGeometry(0.35, 0.46, 10, 16), whiteMat, {
      outline: 0.036
    });
    torso.rotation.x = Math.PI / 2;
    torso.scale.set(1.06, 1.0, 0.96);
    this.bodyPivot.add(torso);

    // お尻のふわふわ丸いしっぽ
    this.tailPivot = new THREE.Group();
    this.tailPivot.position.set(0, 0.14, -0.56);
    this.bodyPivot.add(this.tailPivot);

    const tail = createToonMesh(new THREE.SphereGeometry(0.19, 12, 10), whiteMat, {
      outline: 0.03
    });
    this.tailPivot.add(tail);

    // 前方の少し大きめで丸い頭
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.25, 0.5);
    this.bodyPivot.add(this.headGroup);

    const head = createToonMesh(new THREE.SphereGeometry(0.38, 16, 14), whiteMat, {
      outline: 0.036
    });
    head.scale.set(1.06, 0.96, 1.02);
    this.headGroup.add(head);

    // つぶらな瞳＆チーク
    for (const side of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), eyeMat);
      eye.position.set(side * 0.17, 0.05, 0.33);
      eye.scale.set(0.88, 1.15, 0.6);
      this.headGroup.add(eye);

      const hi = new THREE.Mesh(new THREE.SphereGeometry(0.023, 8, 8), eyeHiMat);
      hi.position.set(side * 0.155, 0.085, 0.368);
      this.headGroup.add(hi);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), cheekMat);
      cheek.position.set(side * 0.25, -0.045, 0.295);
      cheek.scale.set(1.15, 0.65, 0.45);
      this.headGroup.add(cheek);
    }

    // ピクピク動くピンクの鼻
    this.noseMesh = createToonMesh(new THREE.SphereGeometry(0.052, 10, 8), pinkMat, {
      outline: 0.014,
      castShadow: false
    });
    this.noseMesh.position.set(0, -0.02, 0.39);
    this.noseMesh.scale.set(1.15, 0.85, 0.8);
    this.headGroup.add(this.noseMesh);

    // 長い耳2本（根元ピボット付き）
    this.ears = [];
    for (const side of [-1, 1]) {
      const earPivot = new THREE.Group();
      earPivot.position.set(side * 0.15, 0.3, -0.06);
      earPivot.rotation.z = -side * 0.16;
      this.headGroup.add(earPivot);

      const outerEar = createToonMesh(new THREE.CapsuleGeometry(0.11, 0.48, 8, 12), whiteMat, {
        outline: 0.032
      });
      outerEar.scale.set(0.92, 1.0, 0.6);
      outerEar.position.y = 0.28;
      earPivot.add(outerEar);

      const innerEar = new THREE.Mesh(new THREE.CapsuleGeometry(0.064, 0.35, 6, 10), innerEarMat);
      innerEar.scale.set(0.88, 1.0, 0.34);
      innerEar.position.set(0, 0.27, 0.052);
      earPivot.add(innerEar);

      this.ears.push(earPivot);
    }

    // 4本の足（肩・股関節ピボット付き）
    this.frontLeftLeg = this._createFrontLeg(whiteMat, -0.24, -0.08, 0.3);
    this.frontRightLeg = this._createFrontLeg(whiteMat, 0.24, -0.08, 0.3);
    this.backLeftLeg = this._createBackLeg(whiteMat, -0.28, -0.03, -0.3);
    this.backRightLeg = this._createBackLeg(whiteMat, 0.28, -0.03, -0.3);

    this.bodyPivot.add(
      this.frontLeftLeg,
      this.frontRightLeg,
      this.backLeftLeg,
      this.backRightLeg
    );

    // --- カートゥーン調のポップな「シャボン玉ランチャー（バブルガトリング）」 ---
    this._buildBubbleLauncher();
  }

  _buildBubbleLauncher() {
    this.launcherRig = new THREE.Group();
    this.bodyPivot.add(this.launcherRig);

    const bodyBlueMat = createToonMaterial(0x2fc2ff);
    const accentPinkMat = createToonMaterial(0xff62ad);
    const accentYellowMat = createToonMaterial(0xffdf45);
    const darkGripMat = createToonMaterial(0x3a324d);
    const tankGlassMat = createToonMaterial(0x9ff4ff, {
      transparent: true,
      opacity: 0.72
    });

    // ランチャー本体レシーバー
    const receiver = createToonMesh(new THREE.CapsuleGeometry(0.18, 0.42, 8, 12), bodyBlueMat, {
      outline: 0.032
    });
    receiver.rotation.x = Math.PI / 2;
    receiver.position.set(0, 0, 0.05);
    this.launcherRig.add(receiver);

    // 後部ピンクキャップ＆グリップ
    const backCap = createToonMesh(new THREE.SphereGeometry(0.185, 10, 8), accentPinkMat, {
      outline: 0.03
    });
    backCap.scale.set(1, 1, 0.75);
    backCap.position.set(0, 0, -0.22);
    this.launcherRig.add(backCap);

    const grip = createToonMesh(new THREE.CapsuleGeometry(0.06, 0.16, 6, 8), darkGripMat, {
      outline: 0.022
    });
    grip.position.set(0, -0.2, -0.05);
    grip.rotation.x = 0.25;
    this.launcherRig.add(grip);

    // 上部の透明シャボン液タンク（残量が見えるポップなデザイン）
    const tank = createToonMesh(new THREE.SphereGeometry(0.19, 12, 10), tankGlassMat, {
      outline: 0.028
    });
    tank.scale.set(0.95, 0.85, 1.15);
    tank.position.set(0, 0.24, 0.02);
    this.launcherRig.add(tank);

    const tankCap = createToonMesh(new THREE.CylinderGeometry(0.08, 0.09, 0.07, 10), accentYellowMat, {
      outline: 0.022
    });
    tankCap.position.set(0, 0.4, 0.02);
    this.launcherRig.add(tankCap);

    // 回転するバブルガトリングのマルチバレル（6連砲身）
    this.barrelGroup = new THREE.Group();
    this.barrelGroup.position.set(0, 0, 0.56);
    this.launcherRig.add(this.barrelGroup);

    const barrelGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.62, 8);
    barrelGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const bMat = i % 2 === 0 ? accentYellowMat : accentPinkMat;
      const b = createToonMesh(barrelGeo, bMat, { outline: 0.02 });
      b.position.set(Math.cos(ang) * 0.105, Math.sin(ang) * 0.105, 0);
      this.barrelGroup.add(b);
    }

    // 先端の大きなシャボン吹きリング（マズルガード）
    const muzzleRing = createToonMesh(new THREE.TorusGeometry(0.16, 0.042, 8, 16), bodyBlueMat, {
      outline: 0.024
    });
    muzzleRing.position.set(0, 0, 0.28);
    this.barrelGroup.add(muzzleRing);

    // 発射口マーカー
    this.muzzleMarker = new THREE.Object3D();
    this.muzzleMarker.position.set(0, 0, 0.92);
    this.launcherRig.add(this.muzzleMarker);

    // 背負い姿勢・構え姿勢の基準トランスフォーム
    this._stowedPos = new THREE.Vector3(-0.02, 0.44, -0.08);
    this._stowedEuler = new THREE.Euler(-0.22, 0.42, 0.18);
    this._aimPos = new THREE.Vector3(0.32, 0.02, 0.52);
    this._aimEuler = new THREE.Euler(0.62, 0, 0);

    this.launcherRig.position.copy(this._stowedPos);
    this.launcherRig.rotation.copy(this._stowedEuler);
  }

  _createFrontLeg(mat, x, y, z) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    const limb = createToonMesh(new THREE.CapsuleGeometry(0.092, 0.2, 6, 10), mat, {
      outline: 0.025
    });
    limb.position.set(0, -0.17, 0);
    pivot.add(limb);

    const paw = createToonMesh(new THREE.SphereGeometry(0.105, 10, 8), mat, {
      outline: 0.025
    });
    paw.scale.set(0.95, 0.72, 1.25);
    paw.position.set(0, -0.31, 0.04);
    pivot.add(paw);

    return pivot;
  }

  _createBackLeg(mat, x, y, z) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    const thigh = createToonMesh(new THREE.SphereGeometry(0.185, 12, 10), mat, {
      outline: 0.03
    });
    thigh.scale.set(0.84, 1.05, 1.18);
    thigh.position.set(0, -0.08, -0.02);
    pivot.add(thigh);

    const shin = createToonMesh(new THREE.CapsuleGeometry(0.088, 0.14, 6, 10), mat, {
      outline: 0.024
    });
    shin.position.set(0, -0.25, -0.02);
    pivot.add(shin);

    const foot = createToonMesh(new THREE.CapsuleGeometry(0.088, 0.18, 6, 10), mat, {
      outline: 0.025
    });
    foot.rotation.x = Math.PI / 2;
    foot.scale.set(0.95, 1.0, 0.72);
    foot.position.set(0, -0.35, 0.09);
    pivot.add(foot);

    return pivot;
  }

  /**
   * 進行方向へ Quaternion.slerp で滑らかに旋回
   */
  rotateTowards(dirX, dirZ, dt, speed = 12.5) {
    const targetYaw = Math.atan2(dirX, dirZ);
    this._targetQuat.setFromAxisAngle(this._upAxis, targetYaw);
    const t = 1 - Math.exp(-speed * dt);
    this.root.quaternion.slerp(this._targetQuat, t);
  }

  /**
   * 発射時の反動キックをトリガー
   */
  triggerRecoil() {
    this.recoilKick = 1.0;
  }

  /**
   * ランチャー発射口のワールド座標を取得
   */
  getMuzzleWorldPosition() {
    this.root.updateMatrixWorld(true);
    this.muzzleMarker.getWorldPosition(this.muzzleWorld);
    return this.muzzleWorld;
  }

  /**
   * 4足歩行（アイドル／歩き／ギャロップ走行）＆ 新規「発射・照準専用モーション」の統合更新
   * @returns {boolean} ギャロップ蹴り出し時に砂ぼこりを出すタイミングなら true
   */
  updateVisuals(dt, moveSpeed, isSprinting, isAiming, isFiring, aimPitch, floorHeight) {
    this.idleTime += dt;

    // 照準中 or 発射中は「後ろ足踏ん張り＆上体起こし発射モーション」へ滑らかに切り替え
    const wantStance = isAiming || isFiring ? 1 : 0;
    this.stanceBlend = THREE.MathUtils.lerp(
      this.stanceBlend,
      wantStance,
      1 - Math.exp(-14 * dt)
    );

    // 反動のブルブル震え減衰
    if (isFiring) {
      this.recoilTime += dt * 42;
      this.barrelGroup.rotation.z += dt * 18;
    }
    this.recoilKick = Math.max(0, this.recoilKick - dt * 8.5);
    const rumble = isFiring ? Math.sin(this.recoilTime) * 0.045 : 0;
    const kickBack = this.recoilKick * 0.14;

    // 4足歩行ブレンド（通常移動モーションを維持）
    const isMoving = moveSpeed > 0.25;
    const allowQuadruped = 1 - this.stanceBlend * 0.85;
    const targetWalk = this.isGrounded && isMoving && !isSprinting ? 1 : 0;
    const targetRun = this.isGrounded && isMoving && isSprinting && !isAiming ? 1 : 0;
    const targetAir = this.isGrounded ? 0 : 1;

    const blendRate = 1 - Math.exp(-10 * dt);
    this.walkBlend = THREE.MathUtils.lerp(this.walkBlend, targetWalk, blendRate);
    this.runBlend = THREE.MathUtils.lerp(this.runBlend, targetRun, blendRate);
    this.airBlend = THREE.MathUtils.lerp(this.airBlend, targetAir, blendRate);
    const idleBlend = Math.max(0, 1 - this.walkBlend - this.runBlend - this.airBlend);

    this.walkPhase += dt * (7.5 + moveSpeed * 1.15);
    this.gallopPhase += dt * (11.5 + moveSpeed * 0.55);

    // ギャロップ蹴り出し砂ぼこり判定
    const gallopSin = Math.sin(this.gallopPhase);
    let triggerRunDust = false;
    if (this.runBlend > 0.45 && this.stanceBlend < 0.35 && this.isGrounded) {
      if (this.prevGallopSin < 0 && gallopSin >= 0) {
        triggerRunDust = true;
      }
    }
    this.prevGallopSin = gallopSin;

    // 1. アイドル（呼吸＆鼻ピクピク）
    const breath = Math.sin(this.idleTime * 2.8);
    const idleY = breath * 0.025;
    const idleScaleY = 1 + breath * 0.022;
    const idleScaleZ = 1 - breath * 0.015;

    const twitchCycle = Math.max(0, Math.sin(this.idleTime * 1.6));
    const noseTwitch = Math.sin(this.idleTime * 24) * twitchCycle * 0.016;
    this.noseMesh.position.y = -0.02 + noseTwitch;
    this.noseMesh.scale.set(1.15 + noseTwitch * 2.5, 0.85 - noseTwitch * 2.0, 0.8);

    // 2. 歩き（対角線スイング＋お尻＆頭のプリプリ揺れ）
    const wSin = Math.sin(this.walkPhase);
    const walkFL = -wSin * 0.62;
    const walkFR = wSin * 0.62;
    const walkBL = wSin * 0.58;
    const walkBR = -wSin * 0.58;
    const walkY = Math.abs(wSin) * 0.065;
    const walkRoll = wSin * 0.075;
    const walkYaw = wSin * 0.09;

    // 3. 走り（ピョンピョン跳ねるギャロップ）
    const gSin = gallopSin;
    const gCos = Math.cos(this.gallopPhase);
    const hopHeight = Math.max(0, gSin) * 0.34;
    const runFront = -Math.sin(this.gallopPhase - 0.55) * 0.95;
    const runBack = Math.sin(this.gallopPhase + 0.35) * 1.05;
    const runPitch = -gCos * 0.24;
    const runStretchZ = 1 + gSin * 0.13;
    const runStretchY = 1 - gSin * 0.11;

    // 4. ジャンプ中ポーズ
    const jumpUp = THREE.MathUtils.clamp(this.velocity.y / 10, -1, 1);
    // 離陸・着地の検出（スクワッシュ＆ストレッチ用）
    if (this._prevGrounded === undefined) this._prevGrounded = true;
    if (this._landSquash === undefined) this._landSquash = 0;
    if (this._airTime === undefined) this._airTime = 0;
    if (this._prevGrounded && !this.isGrounded) this._airTime = 0;
    if (!this.isGrounded) {
      this._airTime += dt;
      this._lastAirVy = this.velocity.y;
    }
    if (!this._prevGrounded && this.isGrounded) {
      this._landSquash = THREE.MathUtils.clamp(-(this._lastAirVy || 0) / 13, 0.35, 1);
    }
    this._prevGrounded = this.isGrounded;
    this._landSquash = Math.max(0, this._landSquash - dt * 4.2);
    const landS = Math.sin(Math.min(1, this._landSquash) * Math.PI * 0.5) * this._landSquash;

    // 上昇：前足を前に伸ばし後足を蹴り伸ばす／頂点：丸まる／下降：着地に備え足を前へ
    const rising = THREE.MathUtils.smoothstep(this.velocity.y, 1.5, 6);
    const falling = THREE.MathUtils.smoothstep(-this.velocity.y, 1.5, 7);
    const apex = Math.max(0, 1 - rising - falling);
    const airFront = -1.15 * rising - 1.0 * apex - 0.35 * falling;
    const airBack = 1.05 * rising + 0.55 * apex + 0.2 * falling - 0.0;
    const airPitch = -rising * 0.3 + falling * 0.22 + apex * 0.04;

    // --- 4足歩行ベース姿勢 ---
    const quadY = idleBlend * idleY + this.walkBlend * walkY + this.runBlend * hopHeight;
    const quadPitch = this.runBlend * runPitch + this.airBlend * airPitch;
    const quadRoll = this.walkBlend * walkRoll;
    const quadYaw = this.walkBlend * walkYaw;

    // --- 新規：後ろ足でグッと踏ん張って上体を起こす発射専用姿勢 ---
    const stanceY = 0.19 + (isMoving ? Math.abs(wSin) * 0.04 : 0) - kickBack * 0.22;
    const stancePitch = -0.66 - kickBack * 0.45 + rumble * 0.9; // 上体を後ろへグッと起こし反動でブルブル
    const stanceRoll = rumble * 1.3;

    this.bodyPivot.position.y = 0.46 + THREE.MathUtils.lerp(quadY, stanceY, this.stanceBlend);
    this.bodyPivot.rotation.x = THREE.MathUtils.lerp(quadPitch, stancePitch, this.stanceBlend);
    this.bodyPivot.rotation.z = THREE.MathUtils.lerp(quadRoll, stanceRoll, this.stanceBlend);
    this.bodyPivot.rotation.y = quadYaw * allowQuadruped;

    const quadScaleY =
      idleBlend * idleScaleY +
      this.walkBlend * 1.0 +
      this.runBlend * runStretchY +
      this.airBlend * (1 - Math.abs(jumpUp) * 0.06);
    const quadScaleZ =
      idleBlend * idleScaleZ +
      this.walkBlend * 1.0 +
      this.runBlend * runStretchZ +
      this.airBlend * (1 + Math.abs(jumpUp) * 0.08);

    // 空中ストレッチ（上昇で縦に伸び、頂点で丸まる）＋着地スクワッシュ
    const airStretch = this.airBlend * (rising * 0.14 - apex * 0.05 + falling * 0.06);
    const squashY = 1 + airStretch - landS * 0.26;
    const squashXZ = 1 - airStretch * 0.45 + landS * 0.13;
    this.bodyPivot.position.y -= landS * 0.09;

    this.bodyPivot.scale.set(
      (1 + kickBack * 0.18 * this.stanceBlend) * squashXZ,
      THREE.MathUtils.lerp(quadScaleY, 1.04 - kickBack * 0.15, this.stanceBlend) * squashY,
      THREE.MathUtils.lerp(quadScaleZ, 0.96 - kickBack * 0.25, this.stanceBlend) * squashXZ
    );

    // 4本の足ピボット回転（発射構え時は後ろ足が地面を踏みしめ、前足でランチャーを抱える）
    const landBend = landS * 0.5; // 着地で足を曲げて衝撃を吸収
    const qFL = this.walkBlend * walkFL + this.runBlend * runFront + this.airBlend * airFront - landBend;
    const qFR = this.walkBlend * walkFR + this.runBlend * runFront + this.airBlend * airFront - landBend;
    const qBL = this.walkBlend * walkBL + this.runBlend * runBack + this.airBlend * airBack + landBend;
    const qBR = this.walkBlend * walkBR + this.runBlend * runBack + this.airBlend * airBack + landBend;

    const stanceFrontL = -0.35 + rumble * 1.8;
    const stanceFrontR = -0.45 - rumble * 1.8;
    const stanceBackL = 0.62 + (isMoving ? wSin * 0.28 : 0);
    const stanceBackR = 0.62 - (isMoving ? wSin * 0.28 : 0);

    this.frontLeftLeg.rotation.x = THREE.MathUtils.lerp(qFL, stanceFrontL, this.stanceBlend);
    this.frontRightLeg.rotation.x = THREE.MathUtils.lerp(qFR, stanceFrontR, this.stanceBlend);
    this.backLeftLeg.rotation.x = THREE.MathUtils.lerp(qBL, stanceBackL, this.stanceBlend);
    this.backRightLeg.rotation.x = THREE.MathUtils.lerp(qBR, stanceBackR, this.stanceBlend);

    // 頭の向き（上体が起き上がってもターゲット正面を見据え、上下ピッチにも連動）
    const clampedPitch = THREE.MathUtils.clamp(aimPitch, -0.45, 0.55);
    const quadHeadX =
      -this.bodyPivot.rotation.x * 0.45 + idleBlend * Math.sin(this.idleTime * 2.8 - 0.5) * 0.03;
    const stanceHeadX = 0.62 - clampedPitch * 0.65 + rumble * 0.6;
    this.headGroup.rotation.x = THREE.MathUtils.lerp(quadHeadX, stanceHeadX, this.stanceBlend);
    this.headGroup.rotation.y = -this.walkBlend * walkYaw * 0.85 * allowQuadruped;

    // しっぽ
    this.tailPivot.rotation.y = this.walkBlend * wSin * 0.28 * allowQuadruped;
    this.tailPivot.rotation.x = THREE.MathUtils.lerp(
      this.runBlend * gSin * 0.35,
      0.35 + rumble * 2.2,
      this.stanceBlend
    );

    // 長い耳のバネ揺れ（走行なびき＋反動ブルブル＋アイドルピクピク）
    const speedStream = -THREE.MathUtils.clamp(moveSpeed * 0.085, 0, 0.85) * allowQuadruped;
    const jumpTilt = -THREE.MathUtils.clamp(this.velocity.y * 0.045, -0.5, 0.45);
    const gallopFlop = this.runBlend * (-0.25 - gSin * 0.26) * allowQuadruped;
    const recoilFlop = this.stanceBlend * (-0.18 - kickBack * 0.45 + rumble * 2.0);
    const targetEarTilt = speedStream + jumpTilt + gallopFlop + recoilFlop;

    const force = (targetEarTilt - this.earSpringAngle) * 62;
    this.earSpringVel += force * dt;
    this.earSpringVel *= Math.exp(-8.5 * dt);
    this.earSpringAngle += this.earSpringVel * dt;

    const earIdleFlickL =
      idleBlend * Math.pow(Math.max(0, Math.sin(this.idleTime * 2.1)), 12) * 0.22;
    const earIdleFlickR =
      idleBlend * Math.pow(Math.max(0, Math.sin(this.idleTime * 2.1 - 0.35)), 12) * 0.2;

    this.ears[0].rotation.x =
      this.earSpringAngle + earIdleFlickL + this.walkBlend * wSin * 0.06 * allowQuadruped;
    this.ears[1].rotation.x =
      this.earSpringAngle + earIdleFlickR - this.walkBlend * wSin * 0.06 * allowQuadruped;

    // --- シャボン玉ランチャーの背負い <-> 前方構え＆反動ブルブル ---
    this.launcherRig.position.lerpVectors(this._stowedPos, this._aimPos, this.stanceBlend);
    this.launcherRig.position.z -= kickBack * 0.26 * this.stanceBlend;
    this.launcherRig.position.x += rumble * 0.65 * this.stanceBlend;
    this.launcherRig.position.y += rumble * 0.45 * this.stanceBlend;

    // 上体の起こし角度を打ち消して、さらにエイム上下ピッチに向ける
    const aimLauncherPitch = 0.66 - clampedPitch + kickBack * 0.2 + rumble;
    this.launcherRig.rotation.set(
      THREE.MathUtils.lerp(this._stowedEuler.x, aimLauncherPitch, this.stanceBlend),
      THREE.MathUtils.lerp(this._stowedEuler.y, 0, this.stanceBlend),
      THREE.MathUtils.lerp(this._stowedEuler.z, rumble * 1.4, this.stanceBlend)
    );

    // 足元の発光ハイライト円
    this.guideRing.position.set(this.root.position.x, floorHeight + 0.04, this.root.position.z);
    const heightAboveFloor = Math.max(0, this.root.position.y - floorHeight + quadY * allowQuadruped);
    const ringScale = Math.max(0.55, 1.0 - heightAboveFloor * 0.12);
    this.guideRing.scale.setScalar(ringScale);

    return triggerRunDust;
  }
}
