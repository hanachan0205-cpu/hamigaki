/**
 * マルチタッチ対応のモバイル用バーチャルパッド制御
 * - 左下：ダイナミック原点対応バーチャル3Dアナログスティック（pointerId 独立管理）
 * - 右下：JUMP / DIVE ボタン（押下フィードバック付き）
 * - 画面空き領域スワイプ：カメラオービット操作（左スティック＆ボタンと同時入力可能）
 */
export function createTouchControls({
  canvas,
  onJump,
  onDive,
  onAimToggle,
  onFire,
  onCameraDelta
}) {
  const container = document.getElementById('touch-controls');
  const toggleBtn = document.getElementById('touch-toggle-btn');
  const stickZone = document.getElementById('touch-stick-zone');
  const stickBase = document.getElementById('touch-stick-base');
  const stickKnob = document.getElementById('touch-stick-knob');
  const jumpBtn = document.getElementById('touch-jump-btn');
  const diveBtn = document.getElementById('touch-dive-btn');
  const aimBtn = document.getElementById('touch-aim-btn');
  const fireBtn = document.getElementById('touch-fire-btn');

  const stick = { x: 0, y: 0, magnitude: 0 };
  const MAX_RADIUS = 46;

  let enabled = false;
  let stickPointerId = null;
  let stickOriginX = 0;
  let stickOriginY = 0;

  let cameraPointerId = null;
  let camLastX = 0;
  let camLastY = 0;

  function resetStick() {
    stickPointerId = null;
    stick.x = 0;
    stick.y = 0;
    stick.magnitude = 0;
    stickBase.classList.remove('active');
    stickBase.style.left = '26px';
    stickBase.style.bottom = '26px';
    stickBase.style.top = '';
    stickKnob.style.transform = 'translate3d(0, 0, 0)';
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    container.classList.toggle('hidden', !enabled);
    document.body.classList.toggle('touch-active', enabled);
    toggleBtn.classList.toggle('active', enabled);
    toggleBtn.setAttribute('aria-pressed', String(enabled));
    if (!enabled) {
      resetStick();
      cameraPointerId = null;
    }
  }

  // タッチ対応端末では自動表示
  const isTouchDevice =
    'ontouchstart' in window || (navigator.maxTouchPoints && navigator.maxTouchPoints > 0);
  setEnabled(isTouchDevice);

  toggleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    setEnabled(!enabled);
  });

  // --- 左下：バーチャルアナログスティック（動的原点＋クランプ） ---
  function updateStickFromPoint(clientX, clientY) {
    const dx = clientX - stickOriginX;
    const dy = clientY - stickOriginY;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, MAX_RADIUS);
    const angle = Math.atan2(dy, dx);

    const knobX = dist > 0.001 ? Math.cos(angle) * clamped : 0;
    const knobY = dist > 0.001 ? Math.sin(angle) * clamped : 0;
    stickKnob.style.transform = `translate3d(${knobX}px, ${knobY}px, 0)`;

    const norm = clamped / MAX_RADIUS;
    // デッドゾーン（0.1）で微小ブレを吸収
    if (norm < 0.1) {
      stick.x = 0;
      stick.y = 0;
      stick.magnitude = 0;
    } else {
      const scaled = (norm - 0.1) / 0.9;
      stick.x = Math.cos(angle) * scaled;
      // 画面上方向（dy < 0）を前進（y = +1）にマッピング
      stick.y = -Math.sin(angle) * scaled;
      stick.magnitude = scaled;
    }
  }

  stickZone.addEventListener('pointerdown', (e) => {
    if (!enabled || stickPointerId !== null) return;
    e.preventDefault();
    e.stopPropagation();

    stickPointerId = e.pointerId;
    if (stickZone.setPointerCapture) {
      try {
        stickZone.setPointerCapture(e.pointerId);
      } catch {
        // capture非対応環境では無視
      }
    }

    // タッチ位置を中心にベースを移動（ゾーン内に収まるようクランプ）
    const rect = stickZone.getBoundingClientRect();
    const baseHalf = 66;
    const localX = Math.max(baseHalf, Math.min(rect.width - baseHalf, e.clientX - rect.left));
    const localY = Math.max(baseHalf, Math.min(rect.height - baseHalf, e.clientY - rect.top));

    stickBase.style.left = `${localX - baseHalf}px`;
    stickBase.style.top = `${localY - baseHalf}px`;
    stickBase.style.bottom = 'auto';
    stickBase.classList.add('active');

    stickOriginX = rect.left + localX;
    stickOriginY = rect.top + localY;
    updateStickFromPoint(e.clientX, e.clientY);
  });

  stickZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stickPointerId) return;
    e.preventDefault();
    updateStickFromPoint(e.clientX, e.clientY);
  });

  const endStick = (e) => {
    if (e.pointerId !== stickPointerId) return;
    resetStick();
  };
  stickZone.addEventListener('pointerup', endStick);
  stickZone.addEventListener('pointercancel', endStick);

  // --- 右下：JUMP ＆ DIVE ボタン（独立 pointerId 管理） ---
  function bindActionButton(btn, onPress) {
    let activePointerId = null;

    btn.addEventListener('pointerdown', (e) => {
      if (!enabled) return;
      e.preventDefault();
      e.stopPropagation();
      activePointerId = e.pointerId;
      btn.classList.add('pressed');
      if (btn.setPointerCapture) {
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
      onPress();
    });

    const release = (e) => {
      if (e.pointerId !== activePointerId) return;
      activePointerId = null;
      btn.classList.remove('pressed');
    };
    btn.addEventListener('pointerup', release);
    btn.addEventListener('pointercancel', release);
  }

  bindActionButton(jumpBtn, onJump);
  bindActionButton(diveBtn, onDive);
  if (aimBtn && onAimToggle) bindActionButton(aimBtn, onAimToggle);
  if (fireBtn && onFire) bindActionButton(fireBtn, onFire);

  function setLauncherEquipped(equipped, isAiming = false) {
    if (aimBtn) {
      aimBtn.classList.toggle('hidden', !equipped);
      aimBtn.classList.toggle('active', equipped && isAiming);
    }
    if (fireBtn) {
      fireBtn.classList.toggle('hidden', !equipped);
    }
  }

  // --- キャンバス上のタッチスワイプによるカメラオービット ---
  canvas.addEventListener('pointerdown', (e) => {
    // マウス操作は main.js の既存ハンドラに委譲し、タッチのみ独立マルチタッチ処理
    if (e.pointerType !== 'touch') return;
    if (cameraPointerId !== null) return;
    e.preventDefault();
    cameraPointerId = e.pointerId;
    camLastX = e.clientX;
    camLastY = e.clientY;
  });

  window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== cameraPointerId) return;
    const dx = e.clientX - camLastX;
    const dy = e.clientY - camLastY;
    camLastX = e.clientX;
    camLastY = e.clientY;
    onCameraDelta(dx, dy);
  });

  const endCamera = (e) => {
    if (e.pointerId !== cameraPointerId) return;
    cameraPointerId = null;
  };
  window.addEventListener('pointerup', endCamera);
  window.addEventListener('pointercancel', endCamera);

  window.addEventListener('blur', () => {
    resetStick();
    cameraPointerId = null;
    jumpBtn.classList.remove('pressed');
    diveBtn.classList.remove('pressed');
  });

  return {
    stick,
    isEnabled: () => enabled,
    setEnabled,
    setLauncherEquipped,
    reset: resetStick
  };
}
