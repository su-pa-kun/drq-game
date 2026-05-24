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
  cors: { origin: '*' }
});

app.use(express.static(path.join(__dirname, '../public')));

// ──────────────────────────────────────────────
//  プレイヤー管理
// ──────────────────────────────────────────────
const players = {}; 
const COLS = 33;
const ROWS = 22;

// ──────────────────────────────────────────────
//  Socket.io イベント処理
// ──────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`[接続] ${socket.id}`);

  // ① 新しいプレイヤーが参加
  socket.on('join', (data) => {
    players[socket.id] = {
      id:    socket.id,
      x:     16,
      y:     10,
      sx:    0,  // 区画X（セクター）
      sy:    0,  // 区画Y（セクター）
      name:  data.name  || '冒険者',
      color: data.color || '#4060e8',
    };

    const roomName = `sector_0_0`;
    socket.join(roomName); // 初期マップのルームに参加

    // 同じ区画にいるプレイヤーだけを抽出して送信
    const sectorPlayers = {};
    for (const id in players) {
      if (players[id].sx === 0 && players[id].sy === 0) {
        sectorPlayers[id] = players[id];
      }
    }

    socket.emit('init', sectorPlayers);
    socket.to(roomName).emit('player_joined', players[socket.id]);
    
    console.log(`[参加] ${players[socket.id].name} (${socket.id}) -> ${roomName}`);
  });

  // ② プレイヤーが移動した
  socket.on('move', (data) => {
    const p = players[socket.id];
    if (!p) return;

    const oldRoom = `sector_${p.sx}_${p.sy}`;
    const newRoom = `sector_${data.sx}_${data.sy}`;
    const sectorChanged = (oldRoom !== newRoom);

    // ▼ マップ（区画）をまたいだ場合の処理
    if (sectorChanged) {
      // 古いマップから退出
      socket.leave(oldRoom);
      socket.to(oldRoom).emit('player_left', socket.id);

      // プレイヤーデータを新しい座標・区画に更新
      p.sx = data.sx;
      p.sy = data.sy;
      p.x = data.x;
      p.y = data.y;

      // 新しいマップに参加
      socket.join(newRoom);

      // 新しいマップにいる現在のプレイヤー一覧を取得
      const sectorPlayers = {};
      for (const id in players) {
        if (players[id].sx === p.sx && players[id].sy === p.sy) {
          sectorPlayers[id] = players[id];
        }
      }

      // クライアントの表示を新しいマップの人たちで初期化させる
      socket.emit('init', sectorPlayers);
      // 新しいマップの人たちに自分の登場を通知
      socket.to(newRoom).emit('player_joined', p);
      
      console.log(`[移動] ${p.name} が ${newRoom} へ移動しました`);
    } 
    // ▼ 同じマップ内での通常の移動
    else {
      // チート防止：1マスずつの移動かチェック
      const dx = Math.abs(data.x - p.x);
      const dy = Math.abs(data.y - p.y);
      if (dx > 1 || dy > 1) return;
      if (data.x < 0 || data.x >= COLS || data.y < 0 || data.y >= ROWS) return;

      p.x = data.x;
      p.y = data.y;
      
      // 同じルーム（区画）の人にだけ位置を同期
      io.to(newRoom).emit('player_moved', { id: socket.id, x: p.x, y: p.y });
    }
  });

  // ③ チャットメッセージ
  socket.on('chat', (text) => {
    const p = players[socket.id];
    if (!p || typeof text !== 'string') return;
    const msg = text.slice(0, 50);
    // 同じルーム（区画）の人にだけチャットを送信
    io.to(`sector_${p.sx}_${p.sy}`).emit('chat_message', { name: p.name, color: p.color, text: msg });
  });

  // ④ 切断
  socket.on('disconnect', () => {
    const p = players[socket.id];
    if (p) {
      console.log(`[退出] ${p.name} (${socket.id})`);
      // 同じルーム（区画）の人にだけ退出を通知
      io.to(`sector_${p.sx}_${p.sy}`).emit('player_left', socket.id);
      delete players[socket.id];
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