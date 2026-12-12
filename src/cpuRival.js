import * as THREE from 'three';

const UP_AXIS = new THREE.Vector3(0, 1, 0);

// 4ゾーン全体のコースウェイポイント（Zone 1〜4）
const COURSE_WAYPOINTS = [
  { x: 0, y: 0, z: -1.5, narrow: false, jumpAt: true },
  { x: 0, y: 0, z: -10.5, narrow: false },
  { x: -3.0, y: 0.2, z: -23.2, narrow: false },
  { x: 3.0, y: 0.4, z: -35.5, narrow: false },
  { x: 0, y: 0.6, z: -47.8, narrow: false },
  { x: 0, y: 0.8, z: -58.5, narrow: false },
  { x: 0, y: 0.8, z: -62.2, narrow: true, jumpAt: true },
  // Zone 2: 蔓バネ・バウンドパッド
  { x: 0, y: 0.6, z: -69.5, narrow: true, isPad: true },
  { x: -4.2, y: 1.2, z: -81.5, narrow: true, isPad: true },
  { x: 4.2, y: 1.8, z: -93.5, narrow: true, isPad: true },
  { x: 0, y: 2.2, z: -106.0, narrow: true, isPad: true },
  { x: 0, y: 2.8, z: -119.5, narrow: true, isPad: true },
  { x: 0, y: 3.4, z: -130.0, narrow: false },
  // Zone 3: 苔ブリッジ＋ハイブリッド回転花
  { x: 0, y: 3.4, z: -140.0, narrow: true },
  { x: 0, y: 3.4, z: -150.2, narrow: true, jumpAt: true },
  { x: 0, y: 3.6, z: -159.5, narrow: false },
  { x: 0, y: 4.2, z: -174.5, narrow: false },
  { x: 0, y: 4.8, z: -184.8, narrow: true },
  { x: 0, y: 5.0, z: -193.2, narrow: true },
  // Zone 4: ゴールアーチ
  { x: 0, y: 5.2, z: -206.5, narrow: false }
];

/**
 * 既存のネームプレートスプライトのテキストを動的に書き換える（"CPU" / "RIVAL" 切替用）
 */
export function updateRivalNameplate(rabbit, label, bgColor = '#ff6aa8') {
  if (!rabbit.nameplate || !rabbit.nameplate.material || !rabbit.nameplate.material.map) return;
  const canvas = rabbit.nameplate.material.map.image;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);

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

  ctx.fillStyle = bgColor;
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

  rabbit.nameplate.material.map.needsUpdate = true;
}

/**
 * 1v1 CPU バトル用の自律ライバルうさぎ AI ＆ ステージ物理コントローラー
 */
export class CpuRivalController {
  constructor(rabbit, world, particles) {
    this.rabbit = rabbit;
    this.world = world;
    this.particles = particles;

    this.waypointIdx = 0;
    this.zone = 1;
    this.respawnPos = new THREE.Vector3(1.8, world.startSpawn.y, world.startSpawn.z);
    this.standingDisc = null;
    this.isDiving = false;
    this.canDive = false;
    this.bounceAirTimer = 0;
    this.bounceCooldown = 0;
    this.knockbackCooldown = 0;
    this.knockbackStunTimer = 0;
    this.bubbleTrapTimer = 0;
    this.bubbleTrapBaseY = 0;
    this.ammo = 0;
    this.shootCooldown = 0;
    this.slimed = false;
    this.tumbleX = 0;
    this.tumbleZ = 0;
    this.tumbleVelX = 0;
    this.tumbleVelZ = 0;
    this.weavePhase = Math.random() * Math.PI * 2;
    this.finished = false;
    this.finishTime = 0;

    this._rotDeltaQuat = new THREE.Quaternion();
  }

  setWorld(world) {
    this.world = world;
  }

  trapInBubble(duration = 5.0) {
    if (this.finished || this.slimed) return;
    this.bubbleTrapTimer = duration;
    this.bubbleTrapBaseY = this.rabbit.root.position.y;
    this.rabbit.velocity.set(0, 0, 0);
    this.standingDisc = null;
    this.isDiving = false;
    this.knockbackStunTimer = 0;
  }

  reset(startX = 1.8) {
    this.waypointIdx = 0;
    this.zone = 1;
    this.respawnPos.set(startX, this.world.startSpawn.y, this.world.startSpawn.z);
    this.standingDisc = null;
    this.isDiving = false;
    this.canDive = false;
    this.bounceAirTimer = 0;
    this.bounceCooldown = 0;
    this.knockbackCooldown = 0;
    this.knockbackStunTimer = 0;
    this.bubbleTrapTimer = 0;
    this.ammo = 0;
    this.shootCooldown = 1.2;
    this.slimed = false;
    this.tumbleX = 0;
    this.tumbleZ = 0;
    this.finished = false;
    this.finishTime = 0;

    this.rabbit.root.position.copy(this.respawnPos);
    this.rabbit.root.quaternion.setFromAxisAngle(UP_AXIS, Math.PI);
    this.rabbit.velocity.set(0, 0, 0);
    this.rabbit.isGrounded = true;
    if (this.rabbit.launcherRig) {
      this.rabbit.launcherRig.visible = false;
    }
  }

  _respawn() {
    this.rabbit.root.position.copy(this.respawnPos);
    this.rabbit.root.quaternion.setFromAxisAngle(UP_AXIS, Math.PI);
    this.rabbit.velocity.set(0, 0, 0);
    this.rabbit.isGrounded = false;
    this.standingDisc = null;
    this.isDiving = false;
    this.canDive = false;
    this.bounceAirTimer = 0;
    this.knockbackStunTimer = 0;
    this.knockbackCooldown = 0.5;
    this._syncWaypointToPos(this.respawnPos);
    this.particles.spawnSparkleBurst(this.respawnPos, 8, 0.85);
  }

  _getWaypoints() {
    return this.world.waypoints && this.world.waypoints.length > 0
      ? this.world.waypoints
      : COURSE_WAYPOINTS;
  }

  _syncWaypointToPos(pos) {
    const wps = this._getWaypoints();
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < wps.length; i++) {
      const d = Math.hypot(wps[i].x - pos.x, wps[i].y - pos.y, wps[i].z - pos.z);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = Math.min(wps.length - 1, i + 1);
      }
    }
    this.waypointIdx = bestIdx;
  }

  _hasSurfaceAt(x, z, refY) {
    const r = 0.45;
    for (const box of this.world.boxPlatforms) {
      if (
        x >= box.cx - box.halfW - r &&
        x <= box.cx + box.halfW + r &&
        z >= box.cz - box.halfD - r &&
        z <= box.cz + box.halfD + r &&
        Math.abs(box.topY - refY) < 1.8
      ) {
        return true;
      }
    }
    if (this.world.ramps) {
      for (const ramp of this.world.ramps) {
        if (
          x >= ramp.cx - ramp.halfW - r &&
          x <= ramp.cx + ramp.halfW + r &&
          z >= ramp.cz - ramp.halfD - r &&
          z <= ramp.cz + ramp.halfD + r
        ) {
          const ry = ramp.getHeightAt(x, z);
          if (Math.abs(ry - refY) < 2.2) return true;
        }
      }
    }
    for (const disc of this.world.turntables) {
      if (Math.hypot(x - disc.cx, z - disc.cz) <= disc.radius + r && Math.abs(disc.topY - refY) < 1.8) {
        return true;
      }
    }
    return false;
  }

  _findSupportBelow(x, z, prevY, currY) {
    let bestY = -Infinity;
    let bestDisc = null;
    let bestPad = null;
    const r = this.rabbit.radius * 0.75;

    for (const box of this.world.boxPlatforms) {
      if (
        x >= box.cx - box.halfW - r &&
        x <= box.cx + box.halfW + r &&
        z >= box.cz - box.halfD - r &&
        z <= box.cz + box.halfD + r
      ) {
        if (prevY >= box.topY - 0.55 && currY <= box.topY + 0.16 && box.topY > bestY) {
          bestY = box.topY;
          bestDisc = null;
          bestPad = null;
        }
      }
    }
    if (this.world.ramps) {
      for (const ramp of this.world.ramps) {
        if (
          x >= ramp.cx - ramp.halfW - r &&
          x <= ramp.cx + ramp.halfW + r &&
          z >= ramp.cz - ramp.halfD - r &&
          z <= ramp.cz + ramp.halfD + r
        ) {
          const ry = ramp.getHeightAt(x, z);
          if (prevY >= ry - 0.85 && currY <= ry + 0.35 && ry > bestY) {
            bestY = ry;
            bestDisc = null;
            bestPad = null;
          }
        }
      }
    }
    for (const disc of this.world.turntables) {
      if (Math.hypot(x - disc.cx, z - disc.cz) <= disc.radius + r * 0.55) {
        if (prevY >= disc.topY - 0.55 && currY <= disc.topY + 0.16 && disc.topY > bestY) {
          bestY = disc.topY;
          bestDisc = disc;
          bestPad = null;
        }
      }
    }
    for (const pad of this.world.bouncePads) {
      if (Math.hypot(x - pad.x, z - pad.z) <= pad.radius + r * 0.85) {
        if (prevY >= pad.y - 0.8 && currY <= pad.y + 0.4 && pad.y > bestY) {
          bestY = pad.y;
          bestDisc = null;
          bestPad = pad;
        }
      }
    }
    return { supportY: bestY, disc: bestDisc, pad: bestPad };
  }

  _applyKnockback(vx, vy, vz, hitPoint) {
    this.rabbit.velocity.set(vx, vy, vz);
    this.rabbit.isGrounded = false;
    this.standingDisc = null;
    this.isDiving = false;
    this.canDive = false;
    this.bounceAirTimer = 0;
    this.knockbackStunTimer = 0.85;
    this.knockbackCooldown = 0.65;
    this.tumbleX = 0;
    this.tumbleZ = 0;
    this.tumbleVelX = (Math.random() > 0.5 ? 1 : -1) * 14;
    this.tumbleVelZ = (Math.random() > 0.5 ? 1 : -1) * 12;
    this.particles.spawnSparkleBurst(hitPoint, 10, 0.9);
  }

  /**
   * 毎フレーム更新（カウントダウン中は待機アイドル、レース中は自律走行＆物理）
   * @returns {'goal' | 'slimed' | null}
   */
  update(dt, elapsedTime, courseTime, playerPos, isLocked, hooks = {}) {
    const pos = this.rabbit.root.position;
    const vel = this.rabbit.velocity;

    if (this.bounceCooldown > 0) this.bounceCooldown = Math.max(0, this.bounceCooldown - dt);
    if (this.knockbackCooldown > 0) this.knockbackCooldown = Math.max(0, this.knockbackCooldown - dt);
    if (this.bounceAirTimer > 0) this.bounceAirTimer = Math.max(0, this.bounceAirTimer - dt);
    if (this.shootCooldown > 0) this.shootCooldown = Math.max(0, this.shootCooldown - dt);
    if (this.knockbackStunTimer > 0) {
      this.knockbackStunTimer = Math.max(0, this.knockbackStunTimer - dt);
      this.tumbleX += this.tumbleVelX * dt;
      this.tumbleZ += this.tumbleVelZ * dt;
    }

    if (isLocked || this.finished || this.slimed) {
      this.rabbit.updateVisuals(dt, 0, false, false, false, 0, pos.y);
      return null;
    }

    // バブルトラップ拘束中（5秒間浮遊して動けない）
    if (this.bubbleTrapTimer > 0) {
      this.bubbleTrapTimer = Math.max(0, this.bubbleTrapTimer - dt);
      pos.y = this.bubbleTrapBaseY + 0.85 + Math.sin(elapsedTime * 5.0) * 0.16;
      this.rabbit.updateVisuals(dt, 0, false, false, false, 0, pos.y);
      this.rabbit.bodyPivot.rotation.z = Math.sin(elapsedTime * 9.5) * 0.28;
      this.rabbit.bodyPivot.rotation.x = Math.cos(elapsedTime * 7.2) * 0.18;
      const flail = Math.sin(elapsedTime * 18) * 0.85;
      this.rabbit.frontLeftLeg.rotation.x = -0.6 + flail;
      this.rabbit.frontRightLeg.rotation.x = -0.6 - flail;
      this.rabbit.backLeftLeg.rotation.x = 0.6 - flail;
      this.rabbit.backRightLeg.rotation.x = 0.6 + flail;
      if (this.bubbleTrapTimer === 0) {
        this.particles.spawnBubblePop(pos.clone().add(new THREE.Vector3(0, 0.8, 0)), 14, 1.3);
        if (hooks.onBubblePop) hooks.onBubblePop();
      }
      // 拘束中でも上昇スライム有効時に飲まれたら脱落
      if (
        this.world.slime &&
        this.world.slime.enabled &&
        this.world.slime.riseEnabled &&
        pos.y < this.world.slime.y + 0.25
      ) {
        this.slimed = true;
        return 'slimed';
      }
      return null;
    }

    // 1. 回転花ディスク上の回転物理継承
    if (this.rabbit.isGrounded && this.standingDisc) {
      const dAngle = this.standingDisc.omega * dt;
      const rx = pos.x - this.standingDisc.cx;
      const rz = pos.z - this.standingDisc.cz;
      const cosA = Math.cos(dAngle);
      const sinA = Math.sin(dAngle);
      pos.x = this.standingDisc.cx + rx * cosA + rz * sinA;
      pos.z = this.standingDisc.cz - rx * sinA + rz * cosA;
      this._rotDeltaQuat.setFromAxisAngle(UP_AXIS, dAngle);
      this.rabbit.root.quaternion.premultiply(this._rotDeltaQuat);
    }

    // 2. ウェイポイント追従＆自然な蛇行＋ラバーバンド速度調整
    const wps = this._getWaypoints();
    let wp = wps[this.waypointIdx] || wps[wps.length - 1];
    while (
      this.waypointIdx < wps.length - 1 &&
      (Math.hypot(pos.x - wp.x, pos.z - wp.z) < (wp.isPad ? 2.4 : 2.9) &&
        Math.abs(pos.y - wp.y) < 3.5)
    ) {
      this.waypointIdx++;
      wp = wps[this.waypointIdx];
    }

    const weaveAmp = wp.narrow ? 0.18 : 0.95;
    const targetX = wp.x + Math.sin(elapsedTime * 1.45 + this.weavePhase) * weaveAmp;
    const targetZ = wp.z;
    const toX = targetX - pos.x;
    const toZ = targetZ - pos.z;
    const distToWp = Math.hypot(toX, toZ);
    const dirX = distToWp > 0.001 ? toX / distToWp : 0;
    const dirZ = distToWp > 0.001 ? toZ / distToWp : -1;

    // プレイヤーとの進捗差に応じた程よい競り合い速度（7.8〜9.6 m/s）
    const pProg = this.world.getProgress ? this.world.getProgress(playerPos, hooks.playerZone || 1) : -playerPos.z;
    const cProg = this.world.getProgress ? this.world.getProgress(pos, this.zone) : -pos.z;
    const rubberBand = THREE.MathUtils.clamp((pProg - cProg) * 0.025, -0.9, 1.05);
    const targetSpeed = 8.65 + rubberBand;

    if (this.knockbackStunTimer > 0) {
      const drag = this.rabbit.isGrounded ? 4.5 : 0.45;
      vel.x *= Math.exp(-drag * dt);
      vel.z *= Math.exp(-drag * dt);
    } else if (this.isDiving) {
      vel.x *= Math.exp(-1.1 * dt);
      vel.z *= Math.exp(-1.1 * dt);
    } else {
      const accel = this.rabbit.isGrounded ? 12.5 : this.bounceAirTimer > 0 ? 6.4 : 7.5;
      vel.x = THREE.MathUtils.lerp(vel.x, dirX * targetSpeed, 1 - Math.exp(-accel * dt));
      vel.z = THREE.MathUtils.lerp(vel.z, dirZ * targetSpeed, 1 - Math.exp(-accel * dt));
      this.rabbit.rotateTowards(dirX, dirZ, dt, 12.5);
    }

    // 3. ギャップ手前ジャンプ＆空中ダイブ判断
    if (this.knockbackStunTimer <= 0) {
      if (this.rabbit.isGrounded) {
        const probeX = pos.x + dirX * 1.45;
        const probeZ = pos.z + dirZ * 1.45;
        const gapAhead = !this._hasSurfaceAt(probeX, probeZ, pos.y);
        const needJump = gapAhead || (wp.jumpAt && distToWp < 2.2) || wp.y > pos.y + 0.55;
        if (needJump) {
          vel.y = 10.6;
          this.rabbit.isGrounded = false;
          this.standingDisc = null;
          this.canDive = true;
        }
      } else if (this.canDive && !this.isDiving && vel.y < 0.8 && distToWp > 3.6 && distToWp < 12.5) {
        // ギャップやバウンドパッドに届きそうなタイミングでミッドエアダイブ
        this.canDive = false;
        this.isDiving = true;
        vel.x = dirX * 11.4;
        vel.z = dirZ * 11.4;
        vel.y = Math.max(vel.y, 4.2);
      }
    }

    // 4. 重力・位置更新
    const prevY = pos.y;
    const gravity = this.bounceAirTimer > 0 && vel.y > -2 ? 21.0 : 24.5;
    vel.y -= gravity * dt;
    pos.x += vel.x * dt;
    pos.z += vel.z * dt;
    pos.y += vel.y * dt;

    // 5. 着地＆蔓バネ・バウンドパッド判定
    if (vel.y <= 0.6) {
      const { supportY, disc, pad } = this._findSupportBelow(pos.x, pos.z, prevY, pos.y);
      if (pad && this.bounceCooldown <= 0) {
        pos.y = pad.y + 0.08;
        vel.y = pad.bounceVy;
        if (pad.boostX !== 0 || pad.boostZ !== 0) {
          vel.x = THREE.MathUtils.lerp(vel.x, pad.boostX, 0.72);
          vel.z = THREE.MathUtils.lerp(vel.z, pad.boostZ, 0.78);
        } else {
          vel.z = Math.min(vel.z, -4.8);
        }
        this.rabbit.isGrounded = false;
        this.standingDisc = null;
        this.isDiving = false;
        this.canDive = true;
        this.bounceAirTimer = 1.45;
        this.bounceCooldown = 0.16;
        pad.squashTimer = 0.42;
        this.particles.spawnBounceRing(new THREE.Vector3(pad.x, pad.y, pad.z), 10);
      } else if (supportY > -Infinity) {
        pos.y = supportY;
        if (this.isDiving) {
          this.isDiving = false;
          vel.y = 4.2;
          vel.x *= 0.5;
          vel.z *= 0.5;
          this.rabbit.isGrounded = false;
          this.standingDisc = null;
        } else {
          vel.y = 0;
          this.rabbit.isGrounded = true;
          this.standingDisc = disc;
          this.canDive = true;
          this.bounceAirTimer = 0;
        }
      } else {
        this.rabbit.isGrounded = false;
        this.standingDisc = null;
      }
    } else {
      this.rabbit.isGrounded = false;
      this.standingDisc = null;
    }

    // 6. スイーパーバー＆巨大ドングリ接触ノックバック
    if (this.knockbackCooldown <= 0) {
      const py = pos.y + 0.48;
      for (const sw of this.world.sweepers) {
        if (Math.abs(py - sw.y) > sw.radius + 0.65) continue;
        const bDirX = Math.cos(sw.angle);
        const bDirZ = -Math.sin(sw.angle);
        const proj = THREE.MathUtils.clamp(
          (pos.x - sw.cx) * bDirX + (pos.z - sw.cz) * bDirZ,
          -sw.halfLen,
          sw.halfLen
        );
        const closestX = sw.cx + bDirX * proj;
        const closestZ = sw.cz + bDirZ * proj;
        const dx = pos.x - closestX;
        const dz = pos.z - closestZ;
        const dist = Math.hypot(dx, dz);
        if (dist < sw.radius + this.rabbit.radius) {
          const nx = dist > 0.001 ? dx / dist : -bDirZ;
          const nz = dist > 0.001 ? dz / dist : bDirX;
          const sweepDirX = -Math.sin(sw.angle) * Math.sign(sw.omega * (proj || 1));
          const sweepDirZ = -Math.cos(sw.angle) * Math.sign(sw.omega * (proj || 1));
          this._applyKnockback(
            nx * 10 + sweepDirX * 15,
            13.5,
            nz * 10 + sweepDirZ * 15,
            new THREE.Vector3(closestX, sw.y, closestZ)
          );
          break;
        }
      }
    }

    if (this.knockbackCooldown <= 0) {
      const py = pos.y + 0.5;
      for (const pen of this.world.pendulums) {
        const dx = pos.x - pen.worldPos.x;
        const dy = py - pen.worldPos.y;
        const dz = pos.z - pen.worldPos.z;
        if (Math.hypot(dx, dy, dz) < pen.bobRadius + this.rabbit.radius) {
          const hDist = Math.hypot(dx, dz);
          const nx = hDist > 0.001 ? dx / hDist : 1;
          const nz = hDist > 0.001 ? dz / hDist : 0;
          this._applyKnockback(
            nx * 12 + pen.worldVel.x * 1.35,
            13.5,
            nz * 11,
            pen.worldPos.clone().lerp(pos, 0.5)
          );
          break;
        }
      }
    }

    // 6.5 コース2専用ギミック（バンパー・丸太ローラー・プッシャー壁）
    if (this.world.bumpers) {
      for (const bmp of this.world.bumpers) {
        const dx = pos.x - bmp.x;
        const dy = pos.y + 0.5 - bmp.y;
        const dz = pos.z - bmp.z;
        const hDist = Math.hypot(dx, dz);
        if (hDist < bmp.radius + this.rabbit.radius && Math.abs(dy) < 1.35) {
          const nx = hDist > 0.001 ? dx / hDist : 1;
          const nz = hDist > 0.001 ? dz / hDist : 0;
          vel.x = nx * bmp.bounceSpeed;
          vel.z = nz * bmp.bounceSpeed;
          vel.y = Math.max(vel.y, 7.2);
          bmp.squashTimer = 0.3;
        }
      }
    }
    if (this.knockbackCooldown <= 0 && this.world.rollers) {
      for (const r of this.world.rollers) {
        if (Math.abs(pos.x - r.x) < r.halfLen + this.rabbit.radius) {
          const dist = Math.hypot(pos.y + 0.45 - r.y, pos.z - r.z);
          if (dist < r.radius + this.rabbit.radius) {
            this._applyKnockback((Math.random() - 0.5) * 6, 10.5, 9.5, new THREE.Vector3(pos.x, r.y, r.z));
            break;
          }
        }
      }
    }
    if (this.knockbackCooldown <= 0 && this.world.pushers) {
      for (const p of this.world.pushers) {
        if (
          Math.abs(pos.x - p.currentX) < p.halfW + this.rabbit.radius &&
          Math.abs(pos.y + 0.5 - p.cy) < p.halfH + 0.5 &&
          Math.abs(pos.z - p.currentZ) < p.halfD + this.rabbit.radius
        ) {
          this._applyKnockback(
            p.velX * 1.8 + (p.axis === 'x' ? Math.sign(pos.x - p.currentX || 1) * 7 : 0),
            9.5,
            p.velZ * 1.8 + (p.axis === 'z' ? Math.sign(pos.z - p.currentZ || 1) * 7 : 0),
            new THREE.Vector3(p.currentX, p.cy, p.currentZ)
          );
          break;
        }
      }
    }

    // 6.8 ピックアップ取得＆プレイヤーへバブル発射！
    if (this.world.pickups) {
      for (const pk of this.world.pickups) {
        if (!pk.active) continue;
        const d = Math.hypot(pos.x - pk.x, pos.y - pk.y, pos.z - pk.z);
        if (d < 2.1) {
          pk.active = false;
          pk.floatGroup.visible = false;
          pk.respawnTimer = 11.0;
          this.ammo = 4;
          if (this.rabbit.launcherRig) this.rabbit.launcherRig.visible = true;
          this.particles.spawnSparkleBurst(new THREE.Vector3(pk.x, pk.y + 1.2, pk.z), 10, 0.9);
          break;
        }
      }
    }
    if (this.ammo > 0 && this.shootCooldown <= 0 && !hooks.playerTrapped && hooks.onFireBubble) {
      const distToPlayer = pos.distanceTo(playerPos);
      if (distToPlayer > 3.0 && distToPlayer < 24.0) {
        const aimDir = new THREE.Vector3(
          playerPos.x - pos.x + (Math.random() - 0.5) * 1.6,
          playerPos.y + 0.65 - (pos.y + 0.8),
          playerPos.z - pos.z + (Math.random() - 0.5) * 1.6
        ).normalize();
        const muzzle = this.rabbit.getMuzzleWorldPosition();
        hooks.onFireBubble(muzzle, aimDir);
        this.rabbit.triggerRecoil();
        this.ammo--;
        this.shootCooldown = 2.6;
        if (this.ammo <= 0 && this.rabbit.launcherRig) {
          this.rabbit.launcherRig.visible = false;
        }
      }
    }

    // 7. CPU 自身のチェックポイント更新＆スライム脱落／落下リスポーン
    for (const cp of this.world.checkpoints) {
      if (
        cp.zoneIndex > this.zone &&
        Math.hypot(pos.x - cp.x, pos.z - cp.z) < 5.5 &&
        Math.abs(pos.y - cp.y) < 4.5
      ) {
        this.zone = cp.zoneIndex;
        this.respawnPos.set(cp.x + 1.2, cp.y + 0.15, cp.z + 0.8);
      }
    }
    const slimeRising = Boolean(
      this.world.slime && this.world.slime.enabled && this.world.slime.riseEnabled
    );
    const touchedSlime = Boolean(
      this.world.slime && this.world.slime.enabled && pos.y < this.world.slime.y + 0.25
    );
    if (slimeRising && touchedSlime) {
      this.slimed = true;
      this.particles.spawnBubblePop(pos.clone(), 16, 1.4);
      return 'slimed';
    } else if (touchedSlime || pos.y < this.respawnPos.y - 11.5) {
      this._respawn();
    }

    // 8. 4足アニメーション＆ダイブ／タンブルポーズ更新
    const horizSpeed = Math.hypot(vel.x, vel.z);
    const isGalloping = horizSpeed > 5.8 && this.rabbit.isGrounded;
    this.rabbit.updateVisuals(dt, horizSpeed, isGalloping, false, this.shootCooldown > 2.25, 0, pos.y);

    if (this.knockbackStunTimer > 0) {
      this.rabbit.bodyPivot.rotation.x = this.tumbleX;
      this.rabbit.bodyPivot.rotation.z = this.tumbleZ;
    } else if (this.isDiving) {
      this.rabbit.bodyPivot.rotation.x = 0.42;
      this.rabbit.bodyPivot.scale.set(0.88, 0.84, 1.34);
      this.rabbit.frontLeftLeg.rotation.x = -1.35;
      this.rabbit.frontRightLeg.rotation.x = -1.35;
      this.rabbit.backLeftLeg.rotation.x = 1.25;
      this.rabbit.backRightLeg.rotation.x = 1.25;
    }

    // 9. ゴール通過チェック
    const reachedGoal = this.world.isGoalReached
      ? this.world.isGoalReached(pos)
      : pos.z <= this.world.goal.triggerZ &&
        Math.abs(pos.x - this.world.goal.x) < 7.5 &&
        pos.y >= this.world.goal.y - 1.5;

    if (reachedGoal) {
      this.finished = true;
      this.finishTime = courseTime;
      this.zone = 4;
      return 'goal';
    }

    return null;
  }
}
