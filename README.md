# ドラクエ風マルチプレイヤーゲーム

## フォルダ構成

```
drq-game/
├── package.json
├── server/
│   └── server.js      ← Node.js + Socket.io サーバー
└── public/
    └── index.html     ← ゲーム本体（フロントエンド）
```

---

## ローカルで動かす手順

```bash
# 1. このフォルダに移動
cd drq-game

# 2. パッケージをインストール
npm install

# 3. サーバー起動
npm start

# 4. ブラウザで開く
# http://localhost:3000
```

別のブラウザウィンドウやタブで同じURLを開くと、
複数プレイヤーが同じフィールドに表示されます。

---

## 開発モード（ファイル変更を自動で反映）

```bash
npm run dev
```

---

## インターネットに公開する（無料）

### Render.com を使う場合

1. GitHub にこのフォルダをプッシュ
2. https://render.com でアカウント作成
3. 「New Web Service」→ GitHubリポジトリを選択
4. 設定:
   - Build Command: `npm install`
   - Start Command: `npm start`
5. デプロイ完了後、URLが発行される

### Railway.app を使う場合

```bash
# Railway CLIをインストール
npm install -g railway

# ログイン・デプロイ
railway login
railway init
railway up
```

---

## Socket.io の通信フロー

```
クライアント               サーバー               他クライアント
    │                        │                        │
    ├─── join(name, color) ─►│                        │
    │◄── init(全プレイヤー) ──┤                        │
    │                        ├─ player_joined ───────►│
    │                        │                        │
    ├─── move(x, y) ────────►│                        │
    │                        ├─ player_moved ─────────►│
    │                        │                        │
    ├─── chat(text) ─────────►│                        │
    │                        ├─ chat_message ──────────►│
    │                        │                        │
    ├─── disconnect ─────────►│                        │
    │                        ├─ player_left ───────────►│
```

---

## 今後の拡張アイデア

- [ ] モンスターとの戦闘システム
- [ ] アイテム・インベントリ
- [ ] セーブ機能（MongoDB / PostgreSQL）
- [ ] 複数マップ・扉による移動
- [ ] ミニマップ表示
- [ ] フレンド・パーティシステム
