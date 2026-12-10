import * as THREE from 'three';
import { createToonMaterial, createToonMesh, getOutlineMaterial } from './toon.js';
import { soundFX } from './audio.js';

/**
 * 立ち上がった巨大な魔物クマ（ボス）
 * - 2本足でドッシリ立ち上がり、うさぎの方へゆっくり向き直りながらのしのし歩行＆腕振り下ろし攻撃
 * - シャボン玉命中時：ブルッと震え＋一瞬白く光る＋ノックバック＋白い泡が体に付着
 * - HP0で派手な泡エフェクトとともに倒れ込み（目がバッテン×に変化）
 */
export class GiantMonsterBearBoss {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.position.set(0, 0, -6.5);
    scene.add(this.root);

    this.maxHp = 1000;
    this.hp = this.maxHp;
    this.isDefeated = false;
    this.collisionRadius = 3.5;

    // 行動AI状態
    this.walkPhase = 0;
    this.attackCooldown = 3.2;
    this.attackState = 'idle'; // 'idle' | 'windup' | 'slam' | 'recover'
    this.attackTimer = 0;
    this.slamTriggered = false;

    // 被弾リアクション状態
    this.hitShakeTimer = 0;
    this.hitFlashTimer = 0;
    this.knockbackVel = new THREE.Vector3();
    this.defeatProgress = 0;

    // 体に付着する白い泡リスト
    this.attachedFoams = [];
    this.foamGeo = new THREE.SphereGeometry(0.42, 10, 8);
    this.foamMat = createToonMaterial(0xffffff);
    this.foamOutlineMat = getOutlineMaterial(0.055, 0x18151f);

    // フラッシュ対象マテリアル一覧
    this.flashMaterials = [];

    this._buildStandingBear();
  }

  _registerMat(colorHex) {
    const mat = createToonMaterial(colorHex);
    this.flashMaterials.push(mat);
    return mat;
  }

  _buildStandingBear() {
    const furDarkMat = this._registerMat(0x4a3d85);
    const furMidMat = this._registerMat(0x5f50a8);
    const bellyMat = this._registerMat(0x9586d6);
    const innerEarMat = this._registerMat(0xff84b8);
    const pawPadMat = this._registerMat(0xff7ab2);
    const clawMat = createToonMaterial(0xfff7e6);
    const noseMat = createToonMaterial(0x1f1a2b);
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const eyeBlackMat = new THREE.MeshBasicMaterial({ color: 0x18151f });

    // 全体の揺れ・倒れ込み用グループ
    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    // --- どっしりした2本の脚（股関節ピボット付き） ---
    this.leftLeg = this._createLeg(furDarkMat, pawPadMat, clawMat, -1.75);
    this.rightLeg = this._createLeg(furDarkMat, pawPadMat, clawMat, 1.75);
    this.bodyGroup.add(this.leftLeg, this.rightLeg);

    // --- 巨大な丸い胴体 ---
    this.torsoPivot = new THREE.Group();
    this.torsoPivot.position.set(0, 5.2, 0);
    this.bodyGroup.add(this.torsoPivot);

    const torso = createToonMesh(new THREE.SphereGeometry(3.45, 22, 18), furDarkMat, {
      outline: 0.14
    });
    torso.scale.set(1.06, 1.18, 0.94);
    this.torsoPivot.add(torso);

    // 大きな薄紫のお腹パッチ
    const belly = createToonMesh(new THREE.SphereGeometry(2.55, 18, 14), bellyMat, {
      outline: 0.08
    });
    belly.scale.set(0.95, 1.08, 0.55);
    belly.position.set(0, -0.35, 2.2);
    this.torsoPivot.add(belly);

    // お尻の丸いしっぽ
    const tail = createToonMesh(new THREE.SphereGeometry(0.95, 12, 10), furMidMat, {
      outline: 0.09
    });
    tail.position.set(0, -2.15, -3.15);
    this.torsoPivot.add(tail);

    // --- 左右の太い腕（肩ピボット付き・振り下ろし攻撃用） ---
    this.leftArm = this._createArm(furMidMat, furDarkMat, pawPadMat, clawMat, -1);
    this.rightArm = this._createArm(furMidMat, furDarkMat, pawPadMat, clawMat, 1);
    this.torsoPivot.add(this.leftArm, this.rightArm);

    // --- 巨大な頭 ---
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 4.35, 0.35);
    this.torsoPivot.add(this.headGroup);

    const head = createToonMesh(new THREE.SphereGeometry(2.55, 20, 16), furMidMat, {
      outline: 0.13
    });
    head.scale.set(1.12, 0.96, 1.0);
    this.headGroup.add(head);

    // マズル（口元）
    const muzzle = createToonMesh(new THREE.SphereGeometry(1.38, 16, 12), bellyMat, {
      outline: 0.09
    });
    muzzle.scale.set(1.18, 0.85, 0.95);
    muzzle.position.set(0, -0.45, 2.05);
    this.headGroup.add(muzzle);

    // 大きな黒鼻
    const nose = createToonMesh(new THREE.SphereGeometry(0.58, 12, 10), noseMat, {
      outline: 0.06
    });
    nose.scale.set(1.25, 0.82, 0.85);
    nose.position.set(0, 0.05, 3.18);
    this.headGroup.add(nose);

    // 大きな口（ガオーッと迫力のある口）
    const mouth = createToonMesh(new THREE.SphereGeometry(0.72, 12, 10), createToonMaterial(0x6b1d3d), {
      outline: 0.05,
      castShadow: false
    });
    mouth.scale.set(1.25, 0.55, 0.4);
    mouth.position.set(0, -0.92, 2.95);
    this.headGroup.add(mouth);

    // 牙（2本）
    for (const side of [-1, 1]) {
      const fang = createToonMesh(new THREE.ConeGeometry(0.18, 0.42, 8), clawMat, {
        outline: 0.03,
        castShadow: false
      });
      fang.rotation.x = Math.PI;
      fang.position.set(side * 0.45, -0.78, 3.12);
      this.headGroup.add(fang);
    }

    // 大きな丸耳（左右）
    for (const side of [-1, 1]) {
      const ear = createToonMesh(new THREE.SphereGeometry(1.05, 14, 12), furDarkMat, {
        outline: 0.09
      });
      ear.scale.set(1.0, 1.0, 0.52);
      ear.position.set(side * 2.15, 2.05, -0.25);
      this.headGroup.add(ear);

      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.62, 10, 8), innerEarMat);
      inner.scale.set(1.0, 1.0, 0.35);
      inner.position.set(side * 2.15, 2.0, 0.14);
      this.headGroup.add(inner);
    }

    // 通常時の迫力ある怒り目 ＆ 撃破時のバッテン目（× ×）
    this.aliveEyesGroup = new THREE.Group();
    this.defeatedEyesGroup = new THREE.Group();
    this.defeatedEyesGroup.visible = false;
    this.headGroup.add(this.aliveEyesGroup, this.defeatedEyesGroup);

    for (const side of [-1, 1]) {
      // 白目＋黒目＋太い怒り眉
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.42, 12, 10), eyeWhiteMat);
      sclera.scale.set(1.0, 1.05, 0.55);
      sclera.position.set(side * 1.12, 0.62, 2.25);
      this.aliveEyesGroup.add(sclera);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), eyeBlackMat);
      pupil.position.set(side * 1.12, 0.58, 2.45);
      this.aliveEyesGroup.add(pupil);

      const brow = createToonMesh(new THREE.CapsuleGeometry(0.14, 0.85, 6, 8), eyeBlackMat, {
        outline: 0.02,
        castShadow: false
      });
      brow.rotation.z = Math.PI / 2 - side * 0.34;
      brow.position.set(side * 1.12, 1.16, 2.38);
      this.aliveEyesGroup.add(brow);

      // 撃破時のバッテン目
      const xEye = new THREE.Group();
      xEye.position.set(side * 1.12, 0.65, 2.38);
      const barGeo = new THREE.CapsuleGeometry(0.11, 0.72, 6, 8);
      const b1 = new THREE.Mesh(barGeo, eyeBlackMat);
      b1.rotation.z = Math.PI / 4;
      const b2 = new THREE.Mesh(barGeo, eyeBlackMat);
      b2.rotation.z = -Math.PI / 4;
      xEye.add(b1, b2);
      this.defeatedEyesGroup.add(xEye);
    }

    // 当たり判定用ワールド位置キャッシュ
    this._torsoWorld = new THREE.Vector3();
    this._headWorld = new THREE.Vector3();
    this._handWorld = new THREE.Vector3();
  }

  _createLeg(furMat, padMat, clawMat, x) {
    const pivot = new THREE.Group();
    pivot.position.set(x, 2.4, 0);

    const leg = createToonMesh(new THREE.CapsuleGeometry(1.05, 1.4, 10, 14), furMat, {
      outline: 0.11
    });
    leg.position.set(0, -1.0, 0);
    pivot.add(leg);

    const foot = createToonMesh(new THREE.SphereGeometry(1.22, 14, 12), furMat, {
      outline: 0.11
    });
    foot.scale.set(1.05, 0.62, 1.35);
    foot.position.set(0, -1.95, 0.45);
    pivot.add(foot);

    // 爪3本
    for (let i = -1; i <= 1; i++) {
      const claw = createToonMesh(new THREE.ConeGeometry(0.16, 0.42, 7), clawMat, {
        outline: 0.03,
        castShadow: false
      });
      claw.rotation.x = Math.PI / 2;
      claw.position.set(i * 0.42, -2.08, 1.95);
      pivot.add(claw);
    }

    return pivot;
  }

  _createArm(furMidMat, furDarkMat, padMat, clawMat, side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 3.55, 1.65, 0.2);

    const upperArm = createToonMesh(new THREE.CapsuleGeometry(0.95, 2.35, 10, 14), furMidMat, {
      outline: 0.11
    });
    upperArm.position.set(side * 0.35, -1.35, 0.15);
    upperArm.rotation.z = side * 0.18;
    pivot.add(upperArm);

    const paw = createToonMesh(new THREE.SphereGeometry(1.18, 14, 12), furDarkMat, {
      outline: 0.11
    });
    paw.scale.set(1.0, 0.92, 1.12);
    paw.position.set(side * 0.65, -2.95, 0.35);
    pivot.add(paw);

    const pad = new THREE.Mesh(new THREE.SphereGeometry(0.52, 10, 8), padMat);
    pad.scale.set(1.0, 0.45, 1.0);
    pad.position.set(side * 0.65, -3.55, 0.45);
    pivot.add(pad);

    for (let i = -1; i <= 1; i++) {
      const claw = createToonMesh(new THREE.ConeGeometry(0.14, 0.38, 7), clawMat, {
        outline: 0.025,
        castShadow: false
      });
      claw.rotation.x = Math.PI * 0.85;
      claw.position.set(side * 0.65 + i * 0.36, -3.62, 1.05);
      pivot.add(claw);
    }

    return pivot;
  }

  /**
   * シャボン玉との当たり判定（頭・胴体の球体ボリューム）
   */
  checkHit(point, bubbleRadius) {
    if (this.isDefeated) return { hit: false, isHead: false };

    this.headGroup.getWorldPosition(this._headWorld);
    if (point.distanceTo(this._headWorld) <= 2.75 + bubbleRadius) {
      return { hit: true, isHead: true };
    }

    this.torsoPivot.getWorldPosition(this._torsoWorld);
    if (point.distanceTo(this._torsoWorld) <= 3.75 + bubbleRadius) {
      return { hit: true, isHead: false };
    }

    // 下半身・脚付近
    const lowerPos = this._torsoWorld.clone();
    lowerPos.y -= 2.6;
    if (point.distanceTo(lowerPos) <= 3.1 + bubbleRadius) {
      return { hit: true, isHead: false };
    }

    return { hit: false, isHead: false };
  }

  /**
   * ダメージ＆被弾リアクション（震え・白フラッシュ・ノックバック・白い泡付着）
   */
  takeDamage(amount, hitWorldPos, hitVelocity, particles) {
    if (this.isDefeated) return;

    this.hp = Math.max(0, this.hp - amount);
    this.hitShakeTimer = 0.18;
    this.hitFlashTimer = 0.11;

    // 軽いノックバック
    const pushDir = hitVelocity.clone();
    pushDir.y = 0;
    if (pushDir.lengthSq() > 0.001) {
      pushDir.normalize();
      this.knockbackVel.addScaledVector(pushDir, 1.6);
      if (this.knockbackVel.length() > 3.5) {
        this.knockbackVel.setLength(3.5);
      }
    }

    // 体に白い泡を付着させる
    this._attachFoamAt(hitWorldPos);

    // HP 0 で撃破演出！
    if (this.hp <= 0) {
      this.isDefeated = true;
      this.aliveEyesGroup.visible = false;
      this.defeatedEyesGroup.visible = true;

      // 派手な泡＆キラキラ爆発
      this.torsoPivot.getWorldPosition(this._torsoWorld);
      this.headGroup.getWorldPosition(this._headWorld);
      particles.spawnBubblePop(this._torsoWorld, 26, 2.2);
      particles.spawnBubblePop(this._headWorld, 18, 1.8);
      particles.spawnSparkleBurst(this._torsoWorld, 24, 2.0);
    }
  }

  _attachFoamAt(worldPos) {
    // 一定数以上なら最も古い泡を消す
    if (this.attachedFoams.length >= 18) {
      const oldest = this.attachedFoams.shift();
      this.torsoPivot.remove(oldest.mesh);
    }

    const localPos = this.torsoPivot.worldToLocal(worldPos.clone());
    const mesh = new THREE.Mesh(this.foamGeo, this.foamMat);
    const outline = new THREE.Mesh(this.foamGeo, this.foamOutlineMat);
    mesh.add(outline);
    mesh.position.copy(localPos);

    const baseScale = 0.75 + Math.random() * 0.85;
    mesh.scale.setScalar(baseScale);
    this.torsoPivot.add(mesh);

    this.attachedFoams.push({
      mesh,
      baseScale,
      life: 0,
      maxLife: 2.8 + Math.random() * 1.4
    });
  }

  /**
   * プレイヤーが巨大クマにめり込まないよう押し戻す
   */
  resolvePlayerCollision(playerPos, playerRadius) {
    if (this.isDefeated) return;
    const dx = playerPos.x - this.root.position.x;
    const dz = playerPos.z - this.root.position.z;
    const dist = Math.hypot(dx, dz);
    const minDist = this.collisionRadius + playerRadius;
    if (dist < minDist && dist > 0.0001) {
      const push = minDist - dist;
      playerPos.x += (dx / dist) * push;
      playerPos.z += (dz / dist) * push;
    }
  }

  /**
   * リプレイ用リセット
   */
  reset() {
    this.hp = this.maxHp;
    this.isDefeated = false;
    this.defeatProgress = 0;
    this.attackState = 'idle';
    this.attackCooldown = 3.0;
    this.hitShakeTimer = 0;
    this.hitFlashTimer = 0;
    this.knockbackVel.set(0, 0, 0);

    this.root.position.set(0, 0, -6.5);
    this.root.rotation.set(0, 0, 0);
    this.bodyGroup.position.set(0, 0, 0);
    this.bodyGroup.rotation.set(0, 0, 0);
    this.aliveEyesGroup.visible = true;
    this.defeatedEyesGroup.visible = false;

    for (const mat of this.flashMaterials) {
      mat.emissive.setHex(0x000000);
    }
    for (const f of this.attachedFoams) {
      this.torsoPivot.remove(f.mesh);
    }
    this.attachedFoams.length = 0;
  }

  update(dt, playerPos, worldRadius, particles) {
    // 付着した白い泡の寿命更新
    for (let i = this.attachedFoams.length - 1; i >= 0; i--) {
      const f = this.attachedFoams[i];
      f.life += dt;
      if (f.life >= f.maxLife) {
        this.torsoPivot.remove(f.mesh);
        this.attachedFoams.splice(i, 1);
      } else if (f.life > f.maxLife - 0.35) {
        const remain = (f.maxLife - f.life) / 0.35;
        f.mesh.scale.setScalar(Math.max(0.01, remain * f.baseScale));
      }
    }

    // 白フラッシュ減衰
    if (this.hitFlashTimer > 0) {
      this.hitFlashTimer = Math.max(0, this.hitFlashTimer - dt);
      const intensity = (this.hitFlashTimer / 0.11) * 0.65;
      for (const mat of this.flashMaterials) {
        mat.emissive.setRGB(intensity, intensity, intensity);
      }
    } else {
      for (const mat of this.flashMaterials) {
        mat.emissive.setHex(0x000000);
      }
    }

    // 撃破時の倒れ込みアニメーション
    if (this.isDefeated) {
      this.defeatProgress = Math.min(1, this.defeatProgress + dt * 1.15);
      const ease = 1 - Math.pow(1 - this.defeatProgress, 3);
      this.bodyGroup.rotation.x = -ease * (Math.PI / 2 - 0.12);
      this.bodyGroup.position.y = ease * 1.8;
      this.leftArm.rotation.x = -ease * 0.8;
      this.rightArm.rotation.x = -ease * 0.8;
      return;
    }

    // ノックバック適用
    if (this.knockbackVel.lengthSq() > 0.001) {
      this.root.position.addScaledVector(this.knockbackVel, dt);
      this.knockbackVel.multiplyScalar(Math.exp(-7 * dt));
    }

    // プレイヤーへの距離・方向
    const toPlayerX = playerPos.x - this.root.position.x;
    const toPlayerZ = playerPos.z - this.root.position.z;
    const distToPlayer = Math.hypot(toPlayerX, toPlayerZ);

    // プレイヤーの方へゆっくり向き直る
    if (distToPlayer > 0.1) {
      const targetYaw = Math.atan2(toPlayerX, toPlayerZ);
      let diff = targetYaw - this.root.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      const turnSpeed = this.attackState === 'idle' ? 1.55 : 0.65;
      this.root.rotation.y += diff * Math.min(1, dt * turnSpeed);
    }

    // --- 行動AI：のしのし歩き ＆ 腕振り下ろし攻撃 ---
    let isWalking = false;

    if (this.attackState === 'idle') {
      this.attackCooldown -= dt;

      // プレイヤーが離れていればのしのし歩く
      if (distToPlayer > 7.2) {
        isWalking = true;
        const walkSpeed = 2.05;
        this.root.position.x += Math.sin(this.root.rotation.y) * walkSpeed * dt;
        this.root.position.z += Math.cos(this.root.rotation.y) * walkSpeed * dt;
      }

      // 広場中央付近（半径10以内）に留まる
      const centerDist = Math.hypot(this.root.position.x, this.root.position.z);
      const maxBossRadius = Math.min(10.5, worldRadius - 6);
      if (centerDist > maxBossRadius) {
        this.root.position.x *= maxBossRadius / centerDist;
        this.root.position.z *= maxBossRadius / centerDist;
      }

      // 定期的に両腕振り下ろしモーションを開始
      if (this.attackCooldown <= 0) {
        this.attackState = 'windup';
        this.attackTimer = 0.85;
        this.slamTriggered = false;
      }
    } else if (this.attackState === 'windup') {
      this.attackTimer -= dt;
      const t = 1 - Math.max(0, this.attackTimer / 0.85);
      // 両腕を大きく頭上へ振り上げる
      const raise = THREE.MathUtils.smoothstep(t, 0, 1);
      this.leftArm.rotation.x = -raise * 2.55;
      this.rightArm.rotation.x = -raise * 2.55;
      this.torsoPivot.rotation.x = -raise * 0.22;
      if (this.attackTimer <= 0) {
        this.attackState = 'slam';
        this.attackTimer = 0.28;
      }
    } else if (this.attackState === 'slam') {
      this.attackTimer -= dt;
      const t = 1 - Math.max(0, this.attackTimer / 0.28);
      // ドスン！と力強く振り下ろす
      this.leftArm.rotation.x = THREE.MathUtils.lerp(-2.55, -0.35, t);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(-2.55, -0.35, t);
      this.torsoPivot.rotation.x = THREE.MathUtils.lerp(-0.22, 0.34, t);

      if (t >= 0.82 && !this.slamTriggered) {
        this.slamTriggered = true;
        soundFX.playBearSlam();
        this._handWorld.set(
          this.root.position.x + Math.sin(this.root.rotation.y) * 3.6,
          0.2,
          this.root.position.z + Math.cos(this.root.rotation.y) * 3.6
        );
        particles.spawnSlamDust(this._handWorld, 16);
      }

      if (this.attackTimer <= 0) {
        this.attackState = 'recover';
        this.attackTimer = 0.75;
      }
    } else if (this.attackState === 'recover') {
      this.attackTimer -= dt;
      const t = 1 - Math.max(0, this.attackTimer / 0.75);
      this.leftArm.rotation.x = THREE.MathUtils.lerp(-0.35, 0, t);
      this.rightArm.rotation.x = THREE.MathUtils.lerp(-0.35, 0, t);
      this.torsoPivot.rotation.x = THREE.MathUtils.lerp(0.34, 0, t);
      if (this.attackTimer <= 0) {
        this.attackState = 'idle';
        this.attackCooldown = 3.4 + Math.random() * 2.2;
      }
    }

    // のしのし歩き＆アイドル呼吸モーション
    if (isWalking) {
      this.walkPhase += dt * 3.4;
      const s = Math.sin(this.walkPhase);
      this.leftLeg.rotation.x = s * 0.42;
      this.rightLeg.rotation.x = -s * 0.42;
      this.torsoPivot.rotation.z = s * 0.085;
      this.torsoPivot.position.y = 5.2 + Math.abs(s) * 0.28;
      if (this.attackState === 'idle') {
        this.leftArm.rotation.x = -s * 0.35;
        this.rightArm.rotation.x = s * 0.35;
      }
    } else {
      const idleBreath = Math.sin(performance.now() * 0.0024);
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, dt * 6);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, dt * 6);
      this.torsoPivot.rotation.z = THREE.MathUtils.lerp(this.torsoPivot.rotation.z, 0, dt * 6);
      this.torsoPivot.position.y = 5.2 + idleBreath * 0.14;
      if (this.attackState === 'idle') {
        this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, idleBreath * 0.06, dt * 5);
        this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, -idleBreath * 0.06, dt * 5);
      }
    }

    // 被弾時のブルッと震え
    if (this.hitShakeTimer > 0) {
      this.hitShakeTimer = Math.max(0, this.hitShakeTimer - dt);
      const amp = (this.hitShakeTimer / 0.18) * 0.24;
      this.bodyGroup.position.set(
        (Math.random() - 0.5) * amp,
        (Math.random() - 0.5) * amp * 0.5,
        (Math.random() - 0.5) * amp
      );
    } else {
      this.bodyGroup.position.set(0, 0, 0);
    }
  }
}
