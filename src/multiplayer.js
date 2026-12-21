import { Peer } from 'peerjs';

const PEER_PREFIX = 'forest-bunny-race-';
const STATE_INTERVAL_MS = 50; // 20Hz

/**
 * PeerJS を使った 1v1 オンラインレース用ネットワークマネージャー
 * - サーバー構築不要（PeerJS デフォルトクラウドシグナリング利用）
 * - 20Hz の軽量ステート同期 + 開始/ゴール/リマッチのイベント同期
 */
export class MultiplayerManager {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.peer = null;
    this.conn = null;
    this.role = null; // 'host' | 'guest' | null
    this.roomCode = '';
    this.courseId = 'course1';
    this.haySeed = 0;
    this.jumpSeed = 0;
    this.allCourses = false;
    this.connected = false;
    this.lastSendAt = 0;
    this.connectTimer = null;
  }

  static sanitizeCode(raw) {
    return String(raw || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '')
      .slice(0, 20);
  }

  static generateRandomCode() {
    return String(Math.floor(1000 + Math.random() * 9000));
  }

  _emitStatus(kind, message) {
    if (this.cb.onStatus) this.cb.onStatus(kind, message);
  }

  disconnect(silent = false) {
    if (this.connectTimer) {
      clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    const wasConnected = this.connected;
    this.connected = false;
    this.role = null;

    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // ignore
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }

    if (!silent && wasConnected && this.cb.onDisconnect) {
      this.cb.onDisconnect();
    }
  }

  hostRoom(rawCode, courseId = 'course1', allCourses = false) {
    const code = MultiplayerManager.sanitizeCode(rawCode);
    if (!code) {
      this._emitStatus('error', 'あいことばを入力してね！');
      return false;
    }

    this.disconnect(true);
    this.role = 'host';
    this.roomCode = code;
    this.courseId =
      courseId === 10 || courseId === '10' || courseId === 'course10'
        ? 10
        : courseId === 11 || courseId === '11' || courseId === 'course11'
        ? 11
        : courseId || 'course1';
    this.haySeed = Math.floor(100000 + Math.random() * 900000);
    this.jumpSeed = Math.floor(100000 + Math.random() * 900000);
    this.allCourses = Boolean(allCourses);
    this._emitStatus('connecting', '通信の準備中...');

    const peer = new Peer(PEER_PREFIX + code);
    this.peer = peer;

    peer.on('open', () => {
      if (this.peer !== peer) return;
      this._emitStatus(
        'waiting',
        `お友達の参加を待っています...（あいことば「${code}」を教えてあげよう！）`
      );
    });

    peer.on('connection', (conn) => {
      if (this.peer !== peer) return;
      // 1v1 専用：すでに接続済みなら拒否
      if (this.conn && this.connected) {
        conn.close();
        return;
      }
      this._attachConnection(conn);
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      if (err.type === 'unavailable-id') {
        this._emitStatus('error', 'この「あいことば」はすでに使われています。別の言葉にしてね！');
      } else {
        this._emitStatus('error', `通信エラーが発生しました（${err.type || 'network'}）`);
      }
    });

    return true;
  }

  joinRoom(rawCode) {
    const code = MultiplayerManager.sanitizeCode(rawCode);
    if (!code) {
      this._emitStatus('error', 'あいことばを入力してね！');
      return false;
    }

    this.disconnect(true);
    this.role = 'guest';
    this.roomCode = code;
    this._emitStatus('connecting', 'へやに接続中...');

    const peer = new Peer();
    this.peer = peer;

    this.connectTimer = setTimeout(() => {
      if (!this.connected && this.peer === peer) {
        this._emitStatus('error', 'へやが見つかりませんでした。「あいことば」を確認してね！');
        this.disconnect(true);
      }
    }, 10000);

    peer.on('open', () => {
      if (this.peer !== peer) return;
      const conn = peer.connect(PEER_PREFIX + code, { reliable: false });
      this._attachConnection(conn);
    });

    peer.on('error', (err) => {
      if (this.peer !== peer) return;
      if (err.type === 'peer-unavailable') {
        this._emitStatus('error', 'へやが見つかりませんでした。「あいことば」を確認してね！');
      } else {
        this._emitStatus('error', `通信エラーが発生しました（${err.type || 'network'}）`);
      }
    });

    return true;
  }

  _attachConnection(conn) {
    this.conn = conn;

    conn.on('open', () => {
      if (this.conn !== conn) return;
      if (this.connectTimer) {
        clearTimeout(this.connectTimer);
        this.connectTimer = null;
      }
      this.connected = true;
      this._emitStatus('connected', 'お友達とつながりました！まもなくスタート！');
      if (this.cb.onConnected) {
        this.cb.onConnected(this.role);
      }
      // ホスト側から同期スタートカウントダウン＆コースIDを発行
      if (this.role === 'host') {
        const wireCourseId =
          this.courseId === 10 || this.courseId === '10' || this.courseId === 'course10'
            ? 10
            : this.courseId === 11 || this.courseId === '11' || this.courseId === 'course11'
            ? 11
            : this.courseId || 'course1';
        const startPayload = {
          t: 'start',
          courseId: wireCourseId,
          haySeed: this.haySeed || Math.floor(100000 + Math.random() * 900000),
          jumpSeed: this.jumpSeed || Math.floor(100000 + Math.random() * 900000),
          allCourses: Boolean(this.allCourses),
          courseIndex: 0,
          startAt: Date.now() + 3200,
          delayMs: 3200
        };
        this.sendEvent(startPayload);
        if (this.cb.onEvent) {
          this.cb.onEvent(startPayload);
        }
      }
    });

    conn.on('data', (data) => {
      if (!data || typeof data !== 'object') return;
      if (data.t === 'state') {
        if (this.cb.onRivalState) this.cb.onRivalState(data);
      } else if (this.cb.onEvent) {
        this.cb.onEvent(data);
      }
    });

    const handleDrop = () => {
      if (this.conn !== conn) return;
      const wasConnected = this.connected;
      this.connected = false;
      this.conn = null;
      if (wasConnected) {
        this._emitStatus('disconnected', 'お友達との通信が切れました');
        if (this.cb.onDisconnect) this.cb.onDisconnect();
      }
    };

    conn.on('close', handleDrop);
    conn.on('error', handleDrop);
  }

  sendState(state) {
    if (!this.connected || !this.conn || !this.conn.open) return;
    const now = performance.now();
    if (now - this.lastSendAt < STATE_INTERVAL_MS) return;
    this.lastSendAt = now;

    this.conn.send({
      t: 'state',
      x: Math.round(state.x * 1000) / 1000,
      y: Math.round(state.y * 1000) / 1000,
      z: Math.round(state.z * 1000) / 1000,
      yaw: Math.round(state.yaw * 1000) / 1000,
      anim: state.anim,
      speed: Math.round(state.speed * 100) / 100,
      dive: state.dive ? 1 : 0,
      stun: state.stun ? 1 : 0,
      zone: state.zone || 1,
      launcher: state.launcher ? 1 : 0,
      trapped: state.trapped ? 1 : 0,
      hasKey: state.hasKey ? 1 : 0
    });
  }

  sendEvent(payload) {
    if (!this.connected || !this.conn || !this.conn.open) return;
    this.conn.send(payload);
  }
}
