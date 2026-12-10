import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';

/**
 * シャボン玉弾丸マネージャ
 * 大小さまざまな虹色・水色のトゥーン調シャボン玉を大量に連続発射・衝突判定
 */
export class BubbleProjectileManager {
  constructor(scene) {
    this.scene = scene;
    this.bubbles = [];

    this.sphereGeo = new THREE.SphereGeometry(1, 14, 12);
    this.highlightGeo = new THREE.SphereGeometry(0.28, 8, 8);
    this.highlightMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    // 虹色・水色のポップなシャボン玉パレット
    const palette = [0x6be5ff, 0x8ef5ff, 0xff9be2, 0xb8a2ff, 0x9bffc8, 0xffe985];
    this.bubbleMaterials = palette.map((hex) =>
      createToonMaterial(hex, {
        transparent: true,
        opacity: 0.86
      })
    );
  }

  /**
   * ランチャー先端からシャボン玉を少し拡散させながら発射
   */
  spawn(origin, direction, count = 2) {
    for (let i = 0; i < count; i++) {
      const mat = this.bubbleMaterials[Math.floor(Math.random() * this.bubbleMaterials.length)];
      const radius = 0.22 + Math.random() * 0.24;

      const mesh = createToonMesh(this.sphereGeo, mat, {
        outline: 0.065,
        outlineColor: 0x18151f,
        castShadow: false,
        receiveShadow: false
      });
      mesh.scale.setScalar(radius);

      // カートゥーンらしい白い丸ハイライト
      const hi = new THREE.Mesh(this.highlightGeo, this.highlightMat);
      hi.position.set(-0.36, 0.38, 0.48);
      mesh.add(hi);

      // わずかに拡散させる
      const spread = 0.085;
      const dir = direction.clone();
      dir.x += (Math.random() - 0.5) * spread;
      dir.y += (Math.random() - 0.5) * spread;
      dir.z += (Math.random() - 0.5) * spread;
      dir.normalize();

      const speed = 24 + Math.random() * 7;
      mesh.position.copy(origin);
      mesh.position.addScaledVector(dir, 0.25 + i * 0.2);

      this.scene.add(mesh);
      this.bubbles.push({
        mesh,
        velocity: dir.multiplyScalar(speed),
        radius,
        life: 0,
        maxLife: 1.45 + Math.random() * 0.35,
        wobblePhase: Math.random() * Math.PI * 2
      });
    }
  }

  update(dt, bear, world, particles, onHitBoss) {
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        particles.spawnBubblePop(b.mesh.position, 3, 0.65);
        this.scene.remove(b.mesh);
        this.bubbles.splice(i, 1);
        continue;
      }

      // わずかにフワッと揺れながら直進
      b.wobblePhase += dt * 10;
      b.mesh.position.addScaledVector(b.velocity, dt);
      b.mesh.position.y += Math.sin(b.wobblePhase) * 0.015;
      b.velocity.y -= 1.2 * dt; // ほんの少し重力で落ちる

      // 地面に当たったら破裂
      if (b.mesh.position.y <= b.radius) {
        particles.spawnBubblePop(b.mesh.position, 4, 0.75);
        this.scene.remove(b.mesh);
        this.bubbles.splice(i, 1);
        continue;
      }

      // 巨大クマとの当たり判定
      const hitResult = bear.checkHit(b.mesh.position, b.radius);
      if (hitResult.hit) {
        const damage = hitResult.isHead ? 18 : 12;
        bear.takeDamage(damage, b.mesh.position, b.velocity, particles);
        particles.spawnBubblePop(b.mesh.position, 6, 1.0);
        if (hitResult.isHead) {
          particles.spawnSparkleBurst(b.mesh.position, 4, 0.7);
        }
        if (onHitBoss) onHitBoss(hitResult.isHead);

        this.scene.remove(b.mesh);
        this.bubbles.splice(i, 1);
        continue;
      }

      // 広場外周や木への衝突
      if (Math.hypot(b.mesh.position.x, b.mesh.position.z) > world.worldRadius + 4) {
        this.scene.remove(b.mesh);
        this.bubbles.splice(i, 1);
      }
    }
  }

  clearAll() {
    for (const b of this.bubbles) {
      this.scene.remove(b.mesh);
    }
    this.bubbles.length = 0;
  }
}

/**
 * 回復アイテム：半透明の丸いシャボン泡に包まれたシャボン液ボトル
 * 広場の複数箇所に配置・定期スポーンし、うさぎが触れるとパチンと割れて回復
 */
export class SoapBottleManager {
  constructor(scene) {
    this.scene = scene;
    this.slots = [
      { pos: new THREE.Vector3(-11.5, 0, 9.5), item: null, respawnTimer: 0 },
      { pos: new THREE.Vector3(11.5, 0, 9.5), item: null, respawnTimer: 0 },
      { pos: new THREE.Vector3(-13.5, 0, -4.5), item: null, respawnTimer: 0 },
      { pos: new THREE.Vector3(13.5, 0, -4.5), item: null, respawnTimer: 0 },
      { pos: new THREE.Vector3(0, 0, 14.5), item: null, respawnTimer: 0 },
      { pos: new THREE.Vector3(0, 0, -16.5), item: null, respawnTimer: 0 }
    ];

    this._createSharedAssets();
    this.resetAll();
  }

  _createSharedAssets() {
    this.bottleBodyMat = createToonMaterial(0x3ad0ff);
    this.bottleLiquidMat = createToonMaterial(0x88f4ff);
    this.bottleCapMat = createToonMaterial(0xff6eb4);
    this.bottleLabelMat = createToonMaterial(0xffe759);
    this.bubbleShellMat = new THREE.MeshToonMaterial({
      color: 0xbef4ff,
      transparent: true,
      opacity: 0.36,
      depthWrite: false
    });
    this.bubbleRimMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.85
    });
  }

  _buildBottleInBubble() {
    const group = new THREE.Group();

    // 内側のシャボン液ボトル本体
    const bottleGroup = new THREE.Group();
    bottleGroup.rotation.z = 0.16;
    group.add(bottleGroup);

    const body = createToonMesh(new THREE.CylinderGeometry(0.28, 0.32, 0.68, 12), this.bottleBodyMat, {
      outline: 0.032
    });
    bottleGroup.add(body);

    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.305, 0.315, 0.24, 12),
      this.bottleLabelMat
    );
    label.position.y = -0.04;
    bottleGroup.add(label);

    const neck = createToonMesh(new THREE.CylinderGeometry(0.14, 0.24, 0.2, 10), this.bottleLiquidMat, {
      outline: 0.025
    });
    neck.position.y = 0.42;
    bottleGroup.add(neck);

    const cap = createToonMesh(new THREE.CylinderGeometry(0.16, 0.16, 0.16, 10), this.bottleCapMat, {
      outline: 0.026
    });
    cap.position.y = 0.56;
    bottleGroup.add(cap);

    // 外側を包む半透明の丸いシャボン泡
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.88, 18, 14), this.bubbleShellMat);
    group.add(shell);

    // 泡のツヤハイライト（2点）
    const hi1 = new THREE.Mesh(new THREE.SphereGeometry(0.19, 8, 8), this.bubbleRimMat);
    hi1.position.set(-0.36, 0.42, 0.56);
    hi1.scale.set(1.2, 0.8, 0.5);
    group.add(hi1);

    const hi2 = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), this.bubbleRimMat);
    hi2.position.set(0.34, -0.34, 0.62);
    group.add(hi2);

    // 地面の小さなガイド影円
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.75, 16),
      new THREE.MeshBasicMaterial({
        color: 0x38a8ff,
        transparent: true,
        opacity: 0.28,
        depthWrite: false
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = -1.15;
    group.add(shadow);

    return { group, bottleGroup, shadow };
  }

  _spawnInSlot(slot) {
    const built = this._buildBottleInBubble();
    built.group.position.set(slot.pos.x, 1.25, slot.pos.z);
    this.scene.add(built.group);
    slot.item = {
      ...built,
      phase: Math.random() * Math.PI * 2
    };
    slot.respawnTimer = 0;
  }

  resetAll() {
    for (const slot of this.slots) {
      if (slot.item) {
        this.scene.remove(slot.item.group);
        slot.item = null;
      }
      this._spawnInSlot(slot);
    }
  }

  /**
   * 浮遊アニメーション・再スポーン・うさぎとの取得判定
   * @returns {number} このフレームで回復したシャボン液量
   */
  update(dt, playerPos, particles) {
    let recoveredAmount = 0;

    for (const slot of this.slots) {
      if (!slot.item) {
        slot.respawnTimer -= dt;
        if (slot.respawnTimer <= 0) {
          this._spawnInSlot(slot);
          particles.spawnBubblePop(slot.item.group.position, 5, 0.8);
        }
        continue;
      }

      const item = slot.item;
      item.phase += dt * 2.4;
      const bobY = Math.sin(item.phase) * 0.24;
      item.group.position.y = 1.25 + bobY;
      item.bottleGroup.rotation.y += dt * 1.4;
      item.shadow.position.y = -(1.2 + bobY) + 0.04;

      // うさぎとの接触判定
      const dx = playerPos.x - slot.pos.x;
      const dz = playerPos.z - slot.pos.z;
      if (dx * dx + dz * dz < 1.75 * 1.75 && playerPos.y < 2.6) {
        particles.spawnBubblePop(item.group.position, 10, 1.15);
        particles.spawnSparkleBurst(item.group.position, 8, 0.9);
        this.scene.remove(item.group);
        slot.item = null;
        slot.respawnTimer = 9.0; // 9秒後に再スポーン
        recoveredAmount += 40;
      }
    }

    return recoveredAmount;
  }
}
