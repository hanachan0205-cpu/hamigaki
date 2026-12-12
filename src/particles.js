import * as THREE from 'three';
import { createToonMaterial, getOutlineMaterial } from './toon.js';

/**
 * カートゥーン調のパーティクルシステム
 * - 白い泡＆水しぶき（シャボン玉命中・破裂時）
 * - キラキラ星（クリティカル・アイテム取得・撃破時）
 * - 走行時の砂ぼこり＆草の葉
 * - クマの衝撃土埃
 */
export class ParticleSystem {
  constructor(scene) {
    this.scene = scene;
    this.particles = [];

    this.foamGeo = new THREE.SphereGeometry(0.16, 10, 8);
    this.splashGeo = new THREE.SphereGeometry(0.09, 8, 6);
    this.starGeo = new THREE.OctahedronGeometry(0.18, 0);
    this.dustGeo = new THREE.SphereGeometry(0.12, 8, 6);
    this.leafGeo = new THREE.ConeGeometry(0.065, 0.18, 4);

    this.foamMat = createToonMaterial(0xffffff);
    this.splashMat = createToonMaterial(0x5ae2ff);
    this.pinkSplashMat = createToonMaterial(0xff94d2);
    this.starMat = new THREE.MeshBasicMaterial({ color: 0xfff159 });
    this.starWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    this.dustMat = createToonMaterial(0xf3ebd3);
    this.leafMat = createToonMaterial(0x63d63e);
    this.foamOutlineMat = getOutlineMaterial(0.03, 0x18151f);

    this.ringGeo = new THREE.TorusGeometry(0.9, 0.08, 6, 20);
    this.ringGeo.rotateX(Math.PI / 2);
    this.windRingMat = new THREE.MeshBasicMaterial({
      color: 0xeaffd0,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    this.petalGeo = new THREE.BoxGeometry(0.24, 0.04, 0.16);
    this.petalMats = [
      createToonMaterial(0xff6ba9),
      createToonMaterial(0xffe14d),
      createToonMaterial(0x7cf056),
      createToonMaterial(0x6be0ff),
      createToonMaterial(0xff9c4a)
    ];
  }

  /**
   * ギャロップ走行時の足元砂ぼこり＆草の葉パーティクル
   */
  spawnRunDust(origin, onGrass = true) {
    const count = onGrass ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const isLeaf = onGrass && i === 0;
      const mesh = new THREE.Mesh(
        isLeaf ? this.leafGeo : this.dustGeo,
        isLeaf ? this.leafMat : this.dustMat
      );

      mesh.position.copy(origin);
      mesh.position.x += (Math.random() - 0.5) * 0.42;
      mesh.position.y += 0.08 + Math.random() * 0.1;
      mesh.position.z += (Math.random() - 0.5) * 0.42;

      const scale = isLeaf ? 0.85 + Math.random() * 0.5 : 0.7 + Math.random() * 0.7;
      mesh.scale.setScalar(scale);

      const angle = Math.random() * Math.PI * 2;
      const speed = 0.7 + Math.random() * 1.4;
      const velocity = new THREE.Vector3(
        Math.cos(angle) * speed,
        1.1 + Math.random() * 1.4,
        Math.sin(angle) * speed
      );

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity,
        gravity: isLeaf ? 4.8 : 2.6,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.22,
        baseScale: scale,
        spin: isLeaf ? (Math.random() - 0.5) * 14 : (Math.random() - 0.5) * 4,
        kind: isLeaf ? 'leaf' : 'dust'
      });
    }
  }

  /**
   * クマの腕振り下ろし衝撃の土埃リング
   */
  spawnSlamDust(origin, count = 14) {
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.dustGeo, this.dustMat);
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.2;
      mesh.position.set(
        origin.x + Math.cos(angle) * 0.8,
        0.25,
        origin.z + Math.sin(angle) * 0.8
      );
      const scale = 1.6 + Math.random() * 1.4;
      mesh.scale.setScalar(scale);

      const speed = 3.5 + Math.random() * 3.5;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity: new THREE.Vector3(Math.cos(angle) * speed, 1.5 + Math.random() * 1.8, Math.sin(angle) * speed),
        gravity: 4.5,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.25,
        baseScale: scale,
        spin: (Math.random() - 0.5) * 5,
        kind: 'dust'
      });
    }
  }

  /**
   * シャボン玉命中・破裂時の泡＆水しぶき
   */
  spawnBubblePop(origin, count = 7, scaleMult = 1.0) {
    for (let i = 0; i < count; i++) {
      const isSplash = i % 3 !== 0;
      const mat = isSplash
        ? i % 2 === 0
          ? this.splashMat
          : this.pinkSplashMat
        : this.foamMat;
      const mesh = new THREE.Mesh(isSplash ? this.splashGeo : this.foamGeo, mat);

      if (!isSplash) {
        const outline = new THREE.Mesh(this.foamGeo, this.foamOutlineMat);
        mesh.add(outline);
      }

      mesh.position.copy(origin);
      mesh.position.x += (Math.random() - 0.5) * 0.5 * scaleMult;
      mesh.position.y += (Math.random() - 0.5) * 0.5 * scaleMult;
      mesh.position.z += (Math.random() - 0.5) * 0.5 * scaleMult;

      const scale = (isSplash ? 0.8 + Math.random() * 0.65 : 0.7 + Math.random() * 0.9) * scaleMult;
      mesh.scale.setScalar(scale);

      const angle = Math.random() * Math.PI * 2;
      const speed = (isSplash ? 2.6 + Math.random() * 2.8 : 1.4 + Math.random() * 2.2) * scaleMult;
      const velocity = new THREE.Vector3(
        Math.cos(angle) * speed,
        1.5 + Math.random() * 2.8,
        Math.sin(angle) * speed
      );

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity,
        gravity: isSplash ? 8.5 : 2.6,
        life: 0,
        maxLife: isSplash ? 0.32 + Math.random() * 0.18 : 0.45 + Math.random() * 0.35,
        baseScale: scale,
        spin: (Math.random() - 0.5) * 6,
        kind: isSplash ? 'splash' : 'foam'
      });
    }
  }

  /**
   * キラキラ星バースト（取得・クリティカル・撃破演出）
   */
  spawnSparkleBurst(origin, count = 12, scaleMult = 1.0) {
    for (let i = 0; i < count; i++) {
      const mat = i % 2 === 0 ? this.starMat : this.starWhiteMat;
      const mesh = new THREE.Mesh(this.starGeo, mat);
      mesh.position.copy(origin);
      mesh.position.x += (Math.random() - 0.5) * 0.7 * scaleMult;
      mesh.position.y += (Math.random() - 0.5) * 0.7 * scaleMult;
      mesh.position.z += (Math.random() - 0.5) * 0.7 * scaleMult;

      const scale = (0.75 + Math.random() * 0.9) * scaleMult;
      mesh.scale.set(scale, scale * 1.4, scale);

      const theta = Math.random() * Math.PI * 2;
      const speed = (1.6 + Math.random() * 2.8) * scaleMult;
      const velocity = new THREE.Vector3(
        Math.cos(theta) * speed,
        2.0 + Math.random() * 3.0,
        Math.sin(theta) * speed
      );

      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity,
        gravity: 2.2,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.38,
        baseScale: scale,
        spin: 8 + Math.random() * 6,
        kind: 'star'
      });
    }
  }

  /**
   * 蔓バネジャンプ台のリング風波紋＋舞い上がる葉パーティクル
   */
  spawnBounceRing(origin, count = 12) {
    const ring = new THREE.Mesh(this.ringGeo, this.windRingMat);
    ring.position.set(origin.x, origin.y + 0.15, origin.z);
    ring.scale.setScalar(0.6);
    this.scene.add(ring);
    this.particles.push({
      mesh: ring,
      velocity: new THREE.Vector3(0, 1.8, 0),
      gravity: 0,
      life: 0,
      maxLife: 0.36,
      baseScale: 1.0,
      spin: 3.5,
      kind: 'ring'
    });

    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.25;
      const isLeaf = i % 2 === 0;
      const mesh = new THREE.Mesh(
        isLeaf ? this.leafGeo : this.petalGeo,
        isLeaf ? this.leafMat : this.petalMats[i % this.petalMats.length]
      );
      mesh.position.set(
        origin.x + Math.cos(ang) * 1.1,
        origin.y + 0.2,
        origin.z + Math.sin(ang) * 1.1
      );
      const scale = 1.05 + Math.random() * 0.65;
      mesh.scale.setScalar(scale);

      const speed = 3.2 + Math.random() * 2.6;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity: new THREE.Vector3(
          Math.cos(ang) * speed,
          2.6 + Math.random() * 3.0,
          Math.sin(ang) * speed
        ),
        gravity: 5.5,
        life: 0,
        maxLife: 0.48 + Math.random() * 0.26,
        baseScale: scale,
        spin: (Math.random() - 0.5) * 14,
        kind: 'leaf'
      });
    }
  }

  /**
   * ゴール・チェックポイント用のカラフル花びらシャワー
   */
  spawnPetalBurst(origin, count = 16, spread = 2.4) {
    for (let i = 0; i < count; i++) {
      const mat = this.petalMats[i % this.petalMats.length];
      const mesh = new THREE.Mesh(this.petalGeo, mat);
      mesh.position.set(
        origin.x + (Math.random() - 0.5) * spread,
        origin.y + Math.random() * 1.4,
        origin.z + (Math.random() - 0.5) * spread
      );
      const scale = 1.1 + Math.random() * 0.85;
      mesh.scale.setScalar(scale);

      const ang = Math.random() * Math.PI * 2;
      const spd = 1.8 + Math.random() * 3.4;
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        velocity: new THREE.Vector3(
          Math.cos(ang) * spd,
          4.2 + Math.random() * 4.5,
          Math.sin(ang) * spd
        ),
        gravity: 4.2,
        life: 0,
        maxLife: 0.9 + Math.random() * 0.65,
        baseScale: scale,
        spin: (Math.random() - 0.5) * 11,
        kind: 'petal'
      });
    }
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }

      const t = p.life / p.maxLife;
      p.velocity.y -= p.gravity * dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.rotation.y += p.spin * dt;
      p.mesh.rotation.z += p.spin * 0.5 * dt;

      if (p.kind === 'ring') {
        const s = 0.6 + t * 2.9;
        p.mesh.scale.set(s, 1 - t * 0.7, s);
      } else if (p.kind === 'foam' || p.kind === 'dust') {
        const pop = t < 0.2 ? t / 0.2 : 1 - (t - 0.2) / 0.8;
        p.mesh.scale.setScalar(Math.max(0.01, pop * p.baseScale));
      } else {
        const s = (1 - t) * p.baseScale;
        p.mesh.scale.set(s, s * 1.25, s);
      }
    }
  }
}
