# 森の魔物とバブルうさぎ

Three.js（Vite + Vanilla JS）で制作したカートゥーン調3D TPSシューティングゲームのプロトタイプです。

## セットアップ（別のPCで開発を始める手順）

```bash
# 1. リポジトリをクローン
git clone <このリポジトリのURL>
cd hamigaki

# 2. パッケージをインストール
npm install

# 3. 開発サーバーを起動
npm run dev
```

## 操作方法

- `WASD` / 矢印キー：4足歩行移動
- `Shift`（または連続移動）：ギャロップダッシュ
- `Space`：ジャンプ
- `右クリック` / `E` / `Q`：通常カメラ ⇔ 照準（エイム）モード切替
- `左クリック`（照準モード中）：シャボン玉ランチャー連射

## 共同制作の基本フロー（PC間での同期）

```bash
# 作業を始める前（最新を取得）
git pull origin main

# 作業が終わったら（変更を保存して送信）
git add .
git commit -m "変更内容のメモ"
git push origin main
```
