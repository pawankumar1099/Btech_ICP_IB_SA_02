import express from 'express';
import http from 'http';
import { Server } from 'socket.io';

export const app = express();
export const server = http.createServer(app);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:3000')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

export const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by Socket.IO CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
  },
});

// In-memory live presence, matchmaking queue, and active game rooms
const userSocketMap = {}; // userId -> socketId
const userIdMap = {}; // socketId -> userId
const gameRooms = {}; // roomId -> { players: [{ userId, socketId, color, ready, info }], mode, timeControl }
let matchmakingQueue = []; // [{ userId, username, elo, profileImg, socketId, joinedAt }]

export function getReceiverSocketId(userId) {
  return userSocketMap[String(userId)];
}

function emitOnlineUsers() {
  io.emit('online_users', Object.keys(userSocketMap));
}

io.on('connection', (socket) => {
  const userId = socket.handshake.query?.userId;
  if (userId && userId !== 'undefined' && userId !== 'null') {
    userSocketMap[String(userId)] = socket.id;
    userIdMap[socket.id] = String(userId);
    emitOnlineUsers();
  }

  // --- Matchmaking ---
  socket.on('joinQueue', (playerData = {}) => {
    const uid = String(playerData.userId || userIdMap[socket.id] || '');
    if (!uid) return;

    matchmakingQueue = matchmakingQueue.filter((entry) => entry.userId !== uid);
    matchmakingQueue.push({
      userId: uid,
      username: playerData.username || 'Player',
      elo: playerData.elo || 400,
      profileImg: playerData.profileImg || '',
      socketId: socket.id,
      joinedAt: Date.now(),
    });

    if (matchmakingQueue.length >= 2) {
      const p1 = matchmakingQueue.shift();
      const p2 = matchmakingQueue.shift();
      if (!p1 || !p2 || p1.userId === p2.userId) return;

      const roomId = `match_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      const p1IsWhite = Math.random() < 0.5;
      const whitePlayer = p1IsWhite ? p1 : p2;
      const blackPlayer = p1IsWhite ? p2 : p1;

      gameRooms[roomId] = {
        roomId,
        mode: 'rated',
        timeControl: 600,
        players: [
          { userId: whitePlayer.userId, socketId: whitePlayer.socketId, color: 'white', ready: true, info: whitePlayer },
          { userId: blackPlayer.userId, socketId: blackPlayer.socketId, color: 'black', ready: true, info: blackPlayer },
        ],
      };

      const s1 = io.sockets.sockets.get(whitePlayer.socketId);
      const s2 = io.sockets.sockets.get(blackPlayer.socketId);
      if (s1) s1.join(roomId);
      if (s2) s2.join(roomId);

      const whiteSummary = {
        _id: whitePlayer.userId,
        username: whitePlayer.username,
        elo: whitePlayer.elo,
        profileImg: whitePlayer.profileImg,
      };
      const blackSummary = {
        _id: blackPlayer.userId,
        username: blackPlayer.username,
        elo: blackPlayer.elo,
        profileImg: blackPlayer.profileImg,
      };

      const whitePayload = {
        roomId,
        color: 'white',
        opponent: blackSummary,
        white: whiteSummary,
        black: blackSummary,
      };
      const blackPayload = {
        roomId,
        color: 'black',
        opponent: whiteSummary,
        white: whiteSummary,
        black: blackSummary,
      };

      io.to(whitePlayer.socketId).emit('matchFound', whitePayload);
      io.to(blackPlayer.socketId).emit('matchFound', blackPayload);
      io.to(whitePlayer.socketId).emit('startRandomGame', whitePayload);
      io.to(blackPlayer.socketId).emit('startRandomGame', blackPayload);
    }
  });

  socket.on('leaveQueue', (data = {}) => {
    const uid = String(data.userId || userIdMap[socket.id] || '');
    if (!uid) return;
    matchmakingQueue = matchmakingQueue.filter((entry) => entry.userId !== uid);
  });

  // --- Direct Room / Lobby ---
  socket.on('joinGame', (data = {}) => {
    const { roomId, userId: joinUid, playerInfo = {}, preferredColor } = data;
    const uid = String(joinUid || userIdMap[socket.id] || '');
    if (!roomId || !uid) return;

    socket.join(roomId);
    if (!gameRooms[roomId]) {
      gameRooms[roomId] = {
        roomId,
        mode: data.mode || 'rated',
        timeControl: data.timeControl || 600,
        players: [],
      };
    }

    const room = gameRooms[roomId];
    let existing = room.players.find((p) => p.userId === uid);
    if (existing) {
      existing.socketId = socket.id;
      if (Object.keys(playerInfo).length > 0) existing.info = { ...existing.info, ...playerInfo };
    } else if (room.players.length < 2) {
      const takenColors = room.players.map((p) => p.color);
      let assignedColor = 'white';
      if (preferredColor && !takenColors.includes(preferredColor)) {
        assignedColor = preferredColor;
      } else if (takenColors.includes('white')) {
        assignedColor = 'black';
      }
      existing = {
        userId: uid,
        socketId: socket.id,
        color: assignedColor,
        ready: false,
        info: playerInfo,
      };
      room.players.push(existing);
    }

    if (existing) {
      socket.emit('assignColor', {
        roomId,
        color: existing.color,
        players: room.players.map((p) => ({ userId: p.userId, color: p.color, ready: p.ready, info: p.info })),
      });
    }

    if (room.players.length === 2) {
      const whiteP = room.players.find((p) => p.color === 'white') || room.players[0];
      const blackP = room.players.find((p) => p.color === 'black') || room.players[1];
      io.to(roomId).emit('startGame', {
        roomId,
        white: { _id: whiteP.userId, ...(whiteP.info || {}) },
        black: { _id: blackP.userId, ...(blackP.info || {}) },
        mode: room.mode,
      });
    }
  });

  socket.on('joinGameOnReload', (data = {}) => {
    const { roomId, userId: reloadUid } = data;
    const uid = String(reloadUid || userIdMap[socket.id] || '');
    if (!roomId || !uid) return;

    socket.join(roomId);
    const room = gameRooms[roomId];
    if (room) {
      const player = room.players.find((p) => p.userId === uid);
      if (player) {
        player.socketId = socket.id;
        socket.emit('assignColor', { roomId, color: player.color });
      }
    }
    socket.to(roomId).emit('reloaded', { roomId, userId: uid });
  });

  socket.on('readyStatus', (data = {}) => {
    const { roomId, userId: readyUid, ready, mode } = data;
    const uid = String(readyUid || userIdMap[socket.id] || '');
    if (!roomId || !gameRooms[roomId]) return;

    const room = gameRooms[roomId];
    if (mode) room.mode = mode;
    const player = room.players.find((p) => p.userId === uid);
    if (player) {
      player.ready = Boolean(ready);
    }

    io.to(roomId).emit('statusChange', {
      roomId,
      mode: room.mode,
      players: room.players.map((p) => ({
        userId: p.userId,
        color: p.color,
        ready: p.ready,
        info: p.info,
      })),
    });
  });

  // --- Chess Moves & Outcomes ---
  socket.on('movePiece', (data = {}) => {
    if (!data.roomId) return;
    socket.to(data.roomId).emit('updateBoard', data);
  });

  socket.on('pawnPromotion', (data = {}) => {
    if (!data.roomId) return;
    socket.to(data.roomId).emit('updateBoardOnPawnPromotion', data);
  });

  socket.on('isCheckmated', (data = {}) => {
    if (!data.roomId) return;
    io.to(data.roomId).emit('checkmate', data);
  });

  socket.on('resign', (data = {}) => {
    if (!data.roomId) return;
    io.to(data.roomId).emit('resigned', data);
  });

  socket.on('drawRequest', (data = {}) => {
    if (!data.roomId) return;
    socket.to(data.roomId).emit('newDrawRequest', data);
  });

  socket.on('drawAccepted', (data = {}) => {
    if (!data.roomId) return;
    io.to(data.roomId).emit('drawResult', data);
  });

  socket.on('gameOver', (data = {}) => {
    if (!data.roomId) return;
    io.to(data.roomId).emit('gameOver', data);
    delete gameRooms[data.roomId];
  });

  // --- Friend Requests ---
  socket.on('send-friend-request', (data = {}) => {
    const targetSocket = getReceiverSocketId(data.to);
    if (targetSocket) io.to(targetSocket).emit('new-friend-request', data);
  });

  socket.on('accept-friend-request', (data = {}) => {
    const targetSocket = getReceiverSocketId(data.to);
    if (targetSocket) io.to(targetSocket).emit('hasAcceptRequest', data);
  });

  socket.on('decline-friend-request', (data = {}) => {
    const targetSocket = getReceiverSocketId(data.to);
    if (targetSocket) io.to(targetSocket).emit('decline-request', data);
  });

  socket.on('remove-friend', (data = {}) => {
    const targetSocket = getReceiverSocketId(data.to);
    if (targetSocket) io.to(targetSocket).emit('removedByfriend', data);
  });

  // --- Game Invitations ---
  socket.on('game-request', (data = {}) => {
    const targetSocket = getReceiverSocketId(data.to);
    if (targetSocket) io.to(targetSocket).emit('hasGameRequest', data);
  });

  socket.on('challenge-player', (data = {}) => {
    const targetSocket = getReceiverSocketId(data.to);
    if (targetSocket) io.to(targetSocket).emit('has-new-challenge', data);
  });

  socket.on('accept-game-request', (data = {}) => {
    const targetSocket = getReceiverSocketId(data.to);
    if (targetSocket) io.to(targetSocket).emit('hasAccepted', data);
  });

  // --- Chat & Reload ---
  socket.on('hasSendMessage', (data = {}) => {
    if (!data.roomId) return;
    socket.to(data.roomId).emit('newMessage', data);
  });

  socket.on('reload', (data = {}) => {
    if (!data.roomId) return;
    socket.to(data.roomId).emit('reloaded', data);
  });

  // --- Disconnect cleanup ---
  socket.on('disconnect', () => {
    const uid = userIdMap[socket.id];
    if (uid) {
      if (userSocketMap[uid] === socket.id) {
        delete userSocketMap[uid];
      }
      delete userIdMap[socket.id];
      matchmakingQueue = matchmakingQueue.filter((entry) => entry.userId !== uid);

      Object.keys(gameRooms).forEach((roomId) => {
        const room = gameRooms[roomId];
        const idx = room.players.findIndex((p) => p.socketId === socket.id);
        if (idx !== -1) {
          room.players.splice(idx, 1);
          if (room.players.length === 0) {
            delete gameRooms[roomId];
          }
        }
      });

      emitOnlineUsers();
    }
  });
});
