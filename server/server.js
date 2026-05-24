// ============================================================
//  ドラクエ風マルチプレイヤー サーバー
//  Node.js + Express + Socket.io
// ============================================================

const express = require('express');
const http    = require('http');
const { Server } = require('socket.io');
const path    = require('path');

const app    = express();
const server = http.createServer(app);
const io     = new Server(server, {
  cors: { origin: '*' }   // 開発中は全オリジン許可
});

// 静的ファイル（public/フォルダ）を配信
app.use(express.static(path.join(__dirname, '../public')));

// ──────────────────────────────────────────────
//  プレイヤー管理
// ──────────────────────────────────────────────
const players = {};   // { socketId: { id, x, y, name, color } }

// マップ上を歩けるかどうかの簡易チェック（本来はクライアントと同じマップデータを持つ）
const COLS = 33;
const ROWS = 22;

function isInBounds(x, y) {
  return x >= 3 && x < COLS - 3 && y >= 3 && y < ROWS - 3;
}

// ──────────────────────────────────────────────
//  Socket.io イベント処理
// ──────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`[接続] ${socket.id}`);

  // ① 新しいプレイヤーが参加
  socket.on('join', (data) => {
    // data = { name: 'プレイヤー名', color: '#hex' }
    players[socket.id] = {
      id:    socket.id,
      x:     Math.floor(COLS / 2),   // 初期位置: マップ中央
      y:     Math.floor(ROWS / 2),
      name:  data.name  || '冒険者',
      color: data.color || '#4060e8',
    };

    // 参加したプレイヤーに「現在の全員の情報」を送る
    socket.emit('init', players);

    // 他の全員に「新プレイヤー追加」を通知
    socket.broadcast.emit('player_joined', players[socket.id]);

    console.log(`[参加] ${players[socket.id].name} (${socket.id})`);
  });

  // ② プレイヤーが移動した
  socket.on('move', (data) => {
    // data = { x: number, y: number }
    const p = players[socket.id];
    if (!p) return;

    // サーバー側でも簡単なバリデーション（チート防止の基本）
    const dx = Math.abs(data.x - p.x);
    const dy = Math.abs(data.y - p.y);
    if (dx > 1 || dy > 1) return;      // 1マス以上は拒否
    if (!isInBounds(data.x, data.y)) return;  // 範囲外は拒否

    p.x = data.x;
    p.y = data.y;

    // 全プレイヤーに位置更新を送る（送信者含む）
    io.emit('player_moved', { id: socket.id, x: p.x, y: p.y });
  });

  // ③ チャットメッセージ（オプション機能）
  socket.on('chat', (text) => {
    const p = players[socket.id];
    if (!p || typeof text !== 'string') return;
    const msg = text.slice(0, 50);   // 50文字制限
    io.emit('chat_message', { name: p.name, color: p.color, text: msg });
  });

  // ④ 切断
  socket.on('disconnect', () => {
    const p = players[socket.id];
    if (p) {
      console.log(`[退出] ${p.name} (${socket.id})`);
      delete players[socket.id];
      // 全員に「プレイヤーが去った」を通知
      io.emit('player_left', socket.id);
    }
  });
});

// ──────────────────────────────────────────────
//  サーバー起動
// ──────────────────────────────────────────────
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`サーバー起動: http://localhost:${PORT}`);
});
