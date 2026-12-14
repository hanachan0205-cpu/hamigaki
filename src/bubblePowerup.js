import * as THREE from 'three';
import { createToonMaterial, createToonMesh } from './toon.js';

/**
 * 5秒間ライバル（またはプレイヤー）を閉じ込める巨大な虹色カートゥーンバブル＆カウントダウン表示
 */
export class BubbleTrapVisual {
  constructor(rabbitRoot) {
    this.group = new THREE.Group();
    this.group.position.set(0, 0.72, 0);
    this.group.visible = false;
    rabbitRoot.add(this.group);

    // 虹色・半透明の大きなシャボン玉シェル
    const shellGeo = new THREE.SphereGeometry(1.28, 22, 16);
    const shellMat = createToonMaterial(0x7eeeff, {
      transparent: true,
      opacity: 0.42,
      depthWrite: false
    });
    this.shell = new THREE.Mesh(shellGeo, shellMat);
    this.group.add(this.shell);

    // 外周リムのピンク虹色リング感
    const rimGeo = new THREE.SphereGeometry(1.32, 18, 14);
    const rimMat = new THREE.MeshBasicMaterial({
      color: 0xff94e2,
      transparent: true,
      opacity: 0.22,
      side: THREE.BackSide,
      depthWrite: false
    });
    this.rim = new THREE.Mesh(rimGeo, rimMat);
    this.group.add(this.rim);

    // カートゥーン白ハイライト（2点）
    const hiMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 });
    const hi1 = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), hiMat);
    hi1.position.set(-0.55, 0.62, 0.75);
    hi1.scale.set(1.25, 0.75, 0.5);
    this.group.add(hi1);

    const hi2 = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), hiMat);
    hi2.position.set(0.48, -0.45, 0.85);
    this.group.add(hi2);

    // 頭上のカウントダウンスプライト（5... 4... 3... 2... 1...）
    this.canvas = document.createElement('canvas');
    this.canvas.width = 160;
    this.canvas.height = 160;
    this.ctx = this.canvas.getContext('2d');
    this.tex = new THREE.CanvasTexture(this.canvas);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    const spriteMat = new THREE.SpriteMaterial({
      map: this.tex,
      transparent: true,
      depthTest: false
    });
    this.timerSprite = new THREE.Sprite(spriteMat);
    this.timerSprite.scale.set(1.35, 1.35, 1);
    this.timerSprite.position.set(0, 1.95, 0);
    this.group.add(this.timerSprite);

    this._lastNum = -1;
  }

  _drawNumber(num) {
    if (num === this._lastNum) return;
    this._lastNum = num;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, 160, 160);

    // カートゥーン丸バッジ
    ctx.beginPath();
    ctx.arc(80, 80, 56, 0, Math.PI * 2);
    ctx.fillStyle = '#ff69b4';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#18151f';
    ctx.stroke();

    ctx.font = '900 76px Fredoka, "M PLUS Rounded 1c", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 14;
    ctx.strokeStyle = '#18151f';
    ctx.strokeText(String(num), 80, 84);
    ctx.fillStyle = '#fff359';
    ctx.fillText(String(num), 80, 84);

    this.tex.needsUpdate = true;
  }

  update(remainingSec, elapsedTime) {
    if (remainingSec <= 0) {
      this.group.visible = false;
      this._lastNum = -1;
      return;
    }
    this.group.visible = true;
    const num = Math.max(1, Math.ceil(remainingSec));
    this._drawNumber(num);

    const pulse = 1 + Math.sin(elapsedTime * 7.5) * 0.06;
    const wobble = Math.cos(elapsedTime * 5.2) * 0.05;
    this.shell.scale.set(pulse, 1 / pulse + wobble, pulse);
    this.rim.scale.copy(this.shell.scale);
  }
}

/**
 * レース用バブルランチャー弾丸マネージャ
 * プレイヤー・CPU・オンライン相手のバブル弾を飛ばして命中判定を行う
 */
export class RaceBubbleManager {
  constructor(scene) {
    this.scene = scene;
    this.projectiles = [];

    this.sphereGeo = new THREE.SphereGeometry(1, 14, 12);
    this.hiGeo = new THREE.SphereGeometry(0.28, 8, 8);
    this.hiMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

    const palette = [0x5ee4ff, 0x8ef5ff, 0xff8ce0, 0xb89cff, 0x8dffcf];
    this.materials = palette.map((hex) =>
      createToonMaterial(hex, { transparent: true, opacity: 0.88 })
    );
  }

  fire(origin, direction, owner = 'player', speed = 34, options = {}) {
    const mat = this.materials[Math.floor(Math.random() * this.materials.length)];
    const radius = 0.44;
    const mesh = createToonMesh(this.sphereGeo, mat, {
      outline: 0.07,
      outlineColor: 0x18151f,
      castShadow: false,
      receiveShadow: false
    });
    mesh.scale.setScalar(radius);

    const hi = new THREE.Mesh(this.hiGeo, this.hiMat);
    hi.position.set(-0.36, 0.38, 0.48);
    mesh.add(hi);

    const dir = direction.clone().normalize();
    mesh.position.copy(origin);
    this.scene.add(mesh);

    this.projectiles.push({
      mesh,
      velocity: dir.multiplyScalar(speed),
      owner, // 'player' | 'cpu' | 'remote'
      minigame: Boolean(options.minigame),
      radius,
      life: 0,
      maxLife: 1.8,
      phase: Math.random() * Math.PI * 2
    });
  }

  /**
   * @param {Array<{ id: string, root: THREE.Group, radius: number, visible: boolean }>} targets
   * @param {Function} onHit (targetId, owner, hitPos) => void
   */
  update(dt, targets, particles, onHit) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.spawnBubblePop(p.mesh.position, 4, 0.75);
        this.scene.remove(p.mesh);
        this.projectiles.splice(i, 1);
        continue;
      }

      p.phase += dt * 11;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.position.y += Math.sin(p.phase) * (p.minigame ? 0.004 : 0.015);
      p.velocity.y -= (p.minigame ? 0.25 : 1.8) * dt;

      // ターゲットうさぎへの命中判定（射的ミニゲーム専用弾はうさぎに吸われない）
      let hit = false;
      if (!p.minigame) {
        for (const t of targets) {
          if (!t.visible) continue;
          if (t.id === p.owner) continue;
          const dx = p.mesh.position.x - t.root.position.x;
          const dy = p.mesh.position.y - (t.root.position.y + 0.68);
          const dz = p.mesh.position.z - t.root.position.z;
          const hitDist = p.radius + (t.radius || 0.65) + 0.55;
          if (dx * dx + dy * dy + dz * dz <= hitDist * hitDist) {
            particles.spawnBubblePop(p.mesh.position, 12, 1.25);
            particles.spawnSparkleBurst(p.mesh.position, 8, 1.0);
            if (onHit) onHit(t.id, p.owner, p.mesh.position.clone());
            this.scene.remove(p.mesh);
            this.projectiles.splice(i, 1);
            hit = true;
            break;
          }
        }
      }
      if (hit) continue;
    }
  }

  clearAll() {
    for (const p of this.projectiles) {
      this.scene.remove(p.mesh);
    }
    this.projectiles.length = 0;
  }
}
