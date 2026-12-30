const path = require('path');
const os = require('os');
const http = require('http');
const crypto = require('crypto');
const express = require('express');
const { Server } = require('socket.io');
const QRCode = require('qrcode');
const { PokerTable, AVATARS } = require('./game/pokerEngine');
const { describePlayerHand } = require('./game/handEvaluator');

const BOT_NAMES = ['แนน', 'ต้น', 'มิ้นท์', 'เคน', 'พลอย', 'แบงก์', 'ฟิล์ม', 'เจ'];

const PORT = process.env.PORT || 3000;
const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
  pingInterval: 10000,
  pingTimeout: 25000
});

app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'public')));

// Active rooms map: roomCode -> { table, runoutTimer, lastActivity }
const rooms = new Map();

const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function generateRoomCode() {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += ROOM_ALPHABET[crypto.randomInt(0, ROOM_ALPHABET.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(3).toString('hex').toUpperCase();
}

function getLanUrls(port) {
  const nets = os.networkInterfaces();
  const candidates = [];
  for (const name of Object.keys(nets)) {
    const lowerName = name.toLowerCase();
    const isVirtual = /vethernet|wsl|docker|vmware|virtualbox|radmin|zerotier|tailscale|hamachi|loopback/.test(lowerName);
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        let score = isVirtual ? 0 : 10;
        if (net.address.startsWith('192.168.')) score += 5;
        else if (net.address.startsWith('10.')) score += 3;
        else if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(net.address)) score += 1;
        candidates.push({ url: `http://${net.address}:${port}`, score });
      }
    }
  }
  candidates.sort((a, b) => b.score - a.score);
  return candidates.map((c) => c.url);
}

// Health check (for Render / Railway / uptime probes)
app.get('/health', (_req, res) => {
  res.json({ ok: true, rooms: rooms.size });
});

// Server info for smart QR code URL generation (handles localhost -> LAN IP automatically)
app.get('/api/server-info', (req, res) => {
  const host = req.headers.host || `localhost:${PORT}`;
  const isLocal = host.startsWith('localhost') || host.startsWith('127.0.0.1');
  const lanUrls = getLanUrls(PORT);
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'http';
  const publicOrigin = isLocal && lanUrls.length > 0 ? lanUrls[0] : `${proto}://${host}`;
  res.json({
    publicOrigin,
    lanUrls,
    isLocal
  });
});

// Generate QR code data URL on-the-fly (no external CDN needed)
app.get('/api/qr', async (req, res) => {
  try {
    const text = String(req.query.text || '').slice(0, 500);
    if (!text) {
      return res.status(400).json({ error: 'Missing text' });
    }
    const dataUrl = await QRCode.toDataURL(text, {
      width: 260,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' }
    });
    res.json({ dataUrl });
  } catch (err) {
    res.status(500).json({ error: 'QR generation failed' });
  }
});

// Check if room exists
app.get('/api/rooms/:code', (req, res) => {
  const code = String(req.params.code || '').trim().toUpperCase();
  const room = rooms.get(code);
  if (!room) {
    return res.status(404).json({ exists: false });
  }
  res.json({
    exists: true,
    roomCode: code,
    playerCount: room.table.players.length,
    phase: room.table.phase,
    config: room.table.config
  });
});

function broadcastRoomState(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return;
  room.lastActivity = Date.now();

  const roomSockets = io.sockets.adapter.rooms.get(roomCode);
  if (!roomSockets) return;

  for (const socketId of roomSockets) {
    const sock = io.sockets.sockets.get(socketId);
    if (!sock) continue;
    const viewerId = sock.data.mode === 'player' ? sock.data.playerId : null;
    sock.emit('table_state', room.table.getStateFor(viewerId));
  }
}

function chooseBotAction(table, botId) {
  const valid = table.getValidActions(botId);
  if (!valid) return null;
  const p = table.getPlayerById(botId);
  if (!p) return null;

  const hint = describePlayerHand(p.holeCards, table.communityCards);
  const strength = hint ? hint.category : 0; // 0..9
  const highCard = p.holeCards && p.holeCards.length === 2
    ? Math.max(p.holeCards[0].rank, p.holeCards[1].rank)
    : 7;
  const r = Math.random();

  if (valid.canCheck) {
    if (valid.canRaise && ((strength >= 2 && r < 0.55) || (strength >= 1 && r < 0.25) || r < 0.14)) {
      const potHalf = Math.max(valid.minRaiseTo, Math.round(valid.potTotal * 0.5));
      const target = Math.min(valid.maxBet, Math.max(valid.minRaiseTo, potHalf));
      return { action: target >= valid.maxBet ? 'allin' : 'raise', amount: target };
    }
    return { action: 'check' };
  }

  const callRatio = valid.callAmount / Math.max(1, p.chips);
  const bigBet = callRatio > 0.45;

  if (valid.canRaise && ((strength >= 3 && r < 0.5) || (strength >= 1 && !bigBet && r < 0.14) || (!bigBet && highCard >= 13 && r < 0.1))) {
    const raiseAmt = Math.min(valid.maxBet, Math.max(valid.minRaiseTo, valid.currentStreetBet + Math.round(valid.potTotal * 0.5)));
    return { action: raiseAmt >= valid.maxBet ? 'allin' : 'raise', amount: raiseAmt };
  }

  if (bigBet) {
    if (strength >= 2 || (strength >= 1 && r < 0.65) || (highCard >= 13 && r < 0.4)) {
      return { action: 'call' };
    }
    return r < 0.18 ? { action: 'call' } : { action: 'fold' };
  }

  if (strength >= 1 || highCard >= 11 || r < 0.62) {
    return { action: 'call' };
  }
  return { action: 'fold' };
}

function scheduleBotTurnIfNeeded(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return;
  if (room.botTimer) {
    clearTimeout(room.botTimer);
    room.botTimer = null;
  }

  const table = room.table;
  if (!table.isHandActive() || table.isRunout || table.isDealing || table.currentTurnSeat === -1) return;
  const activePlayer = table.getPlayerBySeat(table.currentTurnSeat);
  if (!activePlayer || !room.botIds || !room.botIds.has(activePlayer.id)) return;

  const delay = 1150 + Math.floor(Math.random() * 700);
  room.botTimer = setTimeout(() => {
    const cur = rooms.get(roomCode);
    if (!cur) return;
    cur.botTimer = null;
    if (!cur.table.isHandActive() || cur.table.isRunout) return;
    const p = cur.table.getPlayerBySeat(cur.table.currentTurnSeat);
    if (!p || !cur.botIds.has(p.id)) return;

    const move = chooseBotAction(cur.table, p.id);
    if (!move) return;
    const res = cur.table.handleAction(p.id, move.action, move.amount || 0);
    if (res && res.ok) {
      syncAfterStateChange(roomCode);
    }
  }, delay);
}

function addBotToRoom(room) {
  const usedNames = new Set(room.table.players.map((p) => p.name));
  const usedAvatars = new Set(room.table.players.map((p) => p.avatar));
  const name = BOT_NAMES.find((n) => !usedNames.has(n)) || `บอท ${room.table.players.length + 1}`;
  const avatar = AVATARS.find((a) => !usedAvatars.has(a)) || AVATARS[room.table.players.length % AVATARS.length];
  const botId = `bot-${crypto.randomBytes(4).toString('hex')}`;
  const res = room.table.addPlayer({ id: botId, name, avatar });
  if (res.ok) {
    room.botIds.add(botId);
  }
  return res;
}

function clearRiverSqueezeTimers(room) {
  if (!room) return;
  if (room.squeezeTimer) {
    clearTimeout(room.squeezeTimer);
    room.squeezeTimer = null;
  }
  if (room.botSqueezeInterval) {
    clearInterval(room.botSqueezeInterval);
    room.botSqueezeInterval = null;
  }
}

function finishRiverSqueezeAndContinue(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return;
  clearRiverSqueezeTimers(room);
  if (!room.table.isRunout || !room.table.riverSqueeze) return;

  const hasMore = room.table.advanceRunoutStep();
  if (hasMore && room.table.isRunout) {
    broadcastRoomState(roomCode);
    room.runoutTimer = setTimeout(() => {
      const cur = rooms.get(roomCode);
      if (!cur) return;
      cur.runoutTimer = null;
      if (cur.table.isRunout) {
        cur.table.advanceRunoutStep();
        syncAfterStateChange(roomCode);
      }
    }, 1800);
  } else {
    syncAfterStateChange(roomCode);
  }
}

function scheduleRunoutIfNeeded(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return;
  if (!room.table.isRunout || room.table.isDealing) return;
  if (room.runoutTimer || room.squeezeTimer) return;

  // Relaxed, natural casino / Natural8 All-In runout pacing:
  const getStepDelayMs = (phase) => {
    if (phase === 'preflop') return 2100;
    if (phase === 'flop') return 2400;
    if (phase === 'turn') return 2100;
    if (phase === 'river') return 1800;
    return 1800;
  };

  const step = () => {
    const currentRoom = rooms.get(roomCode);
    if (!currentRoom) return;
    currentRoom.runoutTimer = null;

    if (!currentRoom.table.isRunout) {
      broadcastRoomState(roomCode);
      syncTurnTimer(roomCode);
      return;
    }

    // At Turn -> River during All-In: trigger N8 interactive Underdog River Squeeze!
    if (currentRoom.table.phase === 'turn' && !currentRoom.table.riverSqueeze) {
      const humanIds = new Set(
        currentRoom.table.players
          .filter((p) => p.connected && (!currentRoom.botIds || !currentRoom.botIds.has(p.id)))
          .map((p) => p.id)
      );
      const started = currentRoom.table.startRiverSqueeze(humanIds, 10000);
      if (started) {
        broadcastRoomState(roomCode);
        const squeezerId = currentRoom.table.riverSqueeze.playerId;
        const isBotSqueezer = Boolean(currentRoom.botIds && currentRoom.botIds.has(squeezerId));

        if (isBotSqueezer) {
          // Bot underdog smoothly peels the River card live in a random natural direction!
          const dirs = [
            { ux: 0, uy: -1 },
            { ux: 0.72, uy: -0.68 },
            { ux: -0.72, uy: -0.68 },
            { ux: 1, uy: 0 },
            { ux: 0, uy: 1 }
          ];
          const dir = dirs[Math.floor(Math.random() * dirs.length)];
          // Silky eased 18-step live peel curve (~1.6s total) so spectators see smooth N8 tension!
          const totalFrames = 18;
          let frame = 0;
          currentRoom.botSqueezeInterval = setInterval(() => {
            const r = rooms.get(roomCode);
            if (!r || !r.table.riverSqueeze) {
              clearRiverSqueezeTimers(r);
              return;
            }
            frame++;
            if (frame <= totalFrames) {
              const t = frame / totalFrames;
              const eased = 1 - Math.pow(1 - t, 2.2);
              const p = Math.round(eased * 72);
              r.table.updateRiverSqueezeProgress(squeezerId, p, Math.round(dir.ux * p), Math.round(dir.uy * p));
              broadcastRoomState(roomCode);
            } else {
              finishRiverSqueezeAndContinue(roomCode);
            }
          }, 130);
        } else {
          // Safety auto-reveal after 10s so game never stalls if underdog doesn't touch screen
          currentRoom.squeezeTimer = setTimeout(() => {
            finishRiverSqueezeAndContinue(roomCode);
          }, 10200);
        }
        return;
      }
    }

    const hasMore = currentRoom.table.advanceRunoutStep();
    if (hasMore && currentRoom.table.isRunout) {
      broadcastRoomState(roomCode);
      currentRoom.runoutTimer = setTimeout(step, getStepDelayMs(currentRoom.table.phase));
    } else {
      syncAfterStateChange(roomCode);
    }
  };

  room.runoutTimer = setTimeout(step, getStepDelayMs(room.table.phase));
}

function clearAutoDealTimer(room) {
  if (!room) return;
  if (room.autoDealTimer) {
    clearTimeout(room.autoDealTimer);
    room.autoDealTimer = null;
  }
  room.table.nextHandAt = null;
}

function autoRebuyBustedBots(room) {
  const table = room.table;
  for (const botId of room.botIds || []) {
    const bp = table.getPlayerById(botId);
    if (bp && bp.chips === 0) {
      table.rebuy(botId, table.config.startingChips);
    }
  }
}

function countEligibleWithBots(room) {
  const table = room.table;
  return table.players.filter(
    (p) => !p.sittingOut && (p.chips > 0 || (room.botIds && room.botIds.has(p.id)))
  ).length;
}

function clearDealIntroTimer(room) {
  if (!room) return;
  if (room.dealIntroTimer) {
    clearTimeout(room.dealIntroTimer);
    room.dealIntroTimer = null;
  }
}

function getDealIntroDurationMs(table) {
  const activeCount = Math.max(2, (table.players || []).filter((p) => p.inHand).length);
  const stepMs = activeCount <= 3 ? 110 : (activeCount <= 6 ? 88 : 68);
  const flightMs = activeCount <= 3 ? 310 : (activeCount <= 6 ? 290 : 270);
  const dealFinishMs = Math.max(0, activeCount * 2 - 1) * stepMs + flightMs;
  return dealFinishMs + 580; // Calm clockwise deal -> pause -> staggered flip -> betting unlocks!
}

function startHandWithDealSequence(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return { ok: false, error: 'ไม่พบห้อง' };
  clearDealIntroTimer(room);
  clearAutoDealTimer(room);

  const res = room.table.startNewHand();
  if (!res || !res.ok) return res;

  const lockMs = getDealIntroDurationMs(room.table);
  room.table.beginDealIntro(lockMs);
  broadcastRoomState(roomCode);

  room.dealIntroTimer = setTimeout(() => {
    const cur = rooms.get(roomCode);
    if (!cur) return;
    cur.dealIntroTimer = null;
    if (cur.table.finishDealIntro()) {
      syncAfterStateChange(roomCode);
    }
  }, lockMs);

  return { ok: true };
}

function scheduleAutoNextHandIfNeeded(roomCode, forceDelayMs = 0) {
  const room = rooms.get(roomCode);
  if (!room) return;
  const table = room.table;

  if (table.phase !== 'showdown' || table.handNumber === 0) {
    clearAutoDealTimer(room);
    return;
  }

  if (countEligibleWithBots(room) < 2) {
    clearAutoDealTimer(room);
    return;
  }

  if (room.autoDealTimer && !forceDelayMs) {
    return; // Already scheduled
  }

  if (room.autoDealTimer) {
    clearTimeout(room.autoDealTimer);
    room.autoDealTimer = null;
  }

  const isShowdownReveal = table.lastHandResult && table.lastHandResult.type === 'showdown';
  const showCount = isShowdownReveal && Array.isArray(table.lastHandResult.showdownOrder)
    ? table.lastHandResult.showdownOrder.length
    : 0;
  const delayMs = forceDelayMs || (isShowdownReveal ? Math.max(7500, 5000 + showCount * 1050) : 3200);
  table.nextHandAt = Date.now() + delayMs;

  room.autoDealTimer = setTimeout(() => {
    const cur = rooms.get(roomCode);
    if (!cur) return;
    cur.autoDealTimer = null;
    cur.table.nextHandAt = null;
    if (cur.table.phase !== 'showdown') return;

    autoRebuyBustedBots(cur);
    const res = startHandWithDealSequence(roomCode);
    if (!res || !res.ok) {
      broadcastRoomState(roomCode);
    }
  }, delayMs);
}

function syncAfterStateChange(roomCode, opts = {}) {
  scheduleAutoNextHandIfNeeded(roomCode, opts.autoDealDelayMs || 0);
  broadcastRoomState(roomCode);
  scheduleRunoutIfNeeded(roomCode);
  syncTurnTimer(roomCode);
  scheduleBotTurnIfNeeded(roomCode);
}

function syncTurnTimer(roomCode) {
  const room = rooms.get(roomCode);
  if (!room) return;
  if (room.turnTimer) {
    clearTimeout(room.turnTimer);
    room.turnTimer = null;
  }

  const deadline = room.table.turnDeadline;
  if (!deadline || !room.table.isHandActive() || room.table.isRunout || room.table.isDealing) return;

  const delay = Math.max(80, deadline - Date.now() + 120);
  room.turnTimer = setTimeout(() => {
    const cur = rooms.get(roomCode);
    if (!cur) return;
    cur.turnTimer = null;
    if (!cur.table.turnDeadline || Date.now() + 50 < cur.table.turnDeadline) {
      syncTurnTimer(roomCode);
      return;
    }
    const res = cur.table.forceFoldCurrentPlayer();
    if (res && res.ok) {
      syncAfterStateChange(roomCode);
    }
  }, delay);
}

function detachSocketFromCurrentRoom(socket, markDisconnected = true) {
  const prevCode = socket.data.roomCode;
  const prevPlayerId = socket.data.playerId;
  const prevMode = socket.data.mode;
  if (!prevCode) return;

  socket.leave(prevCode);
  socket.data.roomCode = null;

  const room = rooms.get(prevCode);
  if (room && prevMode === 'player' && prevPlayerId && markDisconnected) {
    // Only mark disconnected if no other socket holds this playerId in the same room
    const roomSockets = io.sockets.adapter.rooms.get(prevCode);
    let stillConnected = false;
    if (roomSockets) {
      for (const sid of roomSockets) {
        const s = io.sockets.sockets.get(sid);
        if (s && s.id !== socket.id && s.data.playerId === prevPlayerId && s.data.mode === 'player') {
          stillConnected = true;
          break;
        }
      }
    }
    if (!stillConnected) {
      room.table.setPlayerConnected(prevPlayerId, false);
      broadcastRoomState(prevCode);
    }
  }
}

io.on('connection', (socket) => {
  socket.on('create_room', (payload = {}, cb = () => {}) => {
    try {
      detachSocketFromCurrentRoom(socket);

      const roomCode = generateRoomCode();
      const mode = payload.mode === 'table' ? 'table' : 'player';
      const table = new PokerTable(roomCode, payload.config || {});
      rooms.set(roomCode, { table, runoutTimer: null, turnTimer: null, botTimer: null, autoDealTimer: null, squeezeTimer: null, botSqueezeInterval: null, botIds: new Set(), lastActivity: Date.now() });

      const playerId = String(payload.playerId || crypto.randomUUID()).slice(0, 64);

      if (mode === 'player') {
        const res = table.addPlayer({
          id: playerId,
          name: payload.name,
          avatar: payload.avatar
        });
        if (!res.ok) {
          rooms.delete(roomCode);
          return cb({ ok: false, error: res.error });
        }
      }

      const botCount = Math.max(0, Math.min(8, Number(payload.botCount) || 0));
      const roomObj = rooms.get(roomCode);
      for (let i = 0; i < botCount; i++) {
        addBotToRoom(roomObj);
      }
      if (payload.autoStart && table.getEligiblePlayersForNewHand().length >= 2) {
        socket.data.roomCode = roomCode;
        socket.data.playerId = playerId;
        socket.data.mode = mode;
        socket.join(roomCode);
        startHandWithDealSequence(roomCode);
        const initialState = table.getStateFor(mode === 'player' ? playerId : null);
        return cb({ ok: true, roomCode, playerId, mode, state: initialState });
      }

      socket.data.roomCode = roomCode;
      socket.data.playerId = playerId;
      socket.data.mode = mode;
      socket.join(roomCode);

      broadcastRoomState(roomCode);
      scheduleRunoutIfNeeded(roomCode);
      syncTurnTimer(roomCode);
      scheduleBotTurnIfNeeded(roomCode);
      const initialState = table.getStateFor(mode === 'player' ? playerId : null);
      cb({ ok: true, roomCode, playerId, mode, state: initialState });
    } catch (err) {
      cb({ ok: false, error: 'สร้างห้องไม่สำเร็จ' });
    }
  });

  socket.on('join_room', (payload = {}, cb = () => {}) => {
    try {
      const roomCode = String(payload.roomCode || '').trim().toUpperCase();
      const room = rooms.get(roomCode);
      if (!room) {
        return cb({ ok: false, error: `ไม่พบห้อง "${roomCode}" กรุณาตรวจสอบรหัสห้อง` });
      }

      detachSocketFromCurrentRoom(socket);

      const mode = payload.mode === 'table' ? 'table' : 'player';
      const playerId = String(payload.playerId || crypto.randomUUID()).slice(0, 64);

      if (mode === 'player') {
        const res = room.table.addPlayer({
          id: playerId,
          name: payload.name,
          avatar: payload.avatar
        });
        if (!res.ok) {
          return cb({ ok: false, error: res.error });
        }
      }

      socket.data.roomCode = roomCode;
      socket.data.playerId = playerId;
      socket.data.mode = mode;
      socket.join(roomCode);

      broadcastRoomState(roomCode);
      const initialState = room.table.getStateFor(mode === 'player' ? playerId : null);
      cb({ ok: true, roomCode, playerId, mode, state: initialState });
    } catch (err) {
      cb({ ok: false, error: 'เข้าห้องไม่สำเร็จ' });
    }
  });

  socket.on('start_hand', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });

    const table = room.table;
    const isTableView = socket.data.mode === 'table';
    const isHost = socket.data.playerId && socket.data.playerId === table.hostId;
    const dealer = table.getPlayerBySeat(table.dealerSeat);
    const isDealer = dealer && dealer.id === socket.data.playerId;

    // Allow Host, Dealer, or Table View screen to deal next hand (convenient for party play)
    if (!isHost && !isDealer && !isTableView && table.handNumber === 0) {
      return cb({ ok: false, error: 'ให้เจ้าของห้องกดเริ่มเกมครับ' });
    }

    clearAutoDealTimer(room);
    autoRebuyBustedBots(room);

    const res = startHandWithDealSequence(roomCode);
    if (!res || !res.ok) return cb(res || { ok: false, error: 'เริ่มแจกไพ่ไม่สำเร็จ' });

    cb({ ok: true });
  });

  socket.on('player_action', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });
    if (socket.data.mode !== 'player') return cb({ ok: false, error: 'โหมดจอกลางโต๊ะไม่สามารถกดเดินได้' });

    const res = room.table.handleAction(socket.data.playerId, payload.action, payload.amount);
    if (!res.ok) return cb(res);

    syncAfterStateChange(roomCode);
    cb({ ok: true });
  });

  socket.on('rebuy', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });
    if (socket.data.mode !== 'player' || !socket.data.playerId) {
      return cb({ ok: false, error: 'ไม่พบผู้เล่น' });
    }

    const isHost = socket.data.playerId === room.table.hostId;
    if (isHost) {
      const res = room.table.rebuy(socket.data.playerId, payload.amount);
      if (!res.ok) return cb(res);
      if (res.buyInEntry) {
        room.table.paidTransfers.add(`buyin:${socket.data.playerId}:${res.buyInEntry.id}`);
      }
      syncAfterStateChange(roomCode);
      return cb({ ok: true, pending: false });
    }

    const res = room.table.requestRebuy(socket.data.playerId, payload.amount);
    if (!res.ok) return cb(res);

    broadcastRoomState(roomCode);
    cb({ ok: true, pending: true, request: res.request });
  });

  socket.on('host_approve_rebuy', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });
    if (socket.data.playerId !== room.table.hostId) {
      return cb({ ok: false, error: 'เฉพาะหัวหน้าห้องเท่านั้น' });
    }
    const res = room.table.approveRebuy(payload.requestId);
    if (!res.ok) return cb(res);

    syncAfterStateChange(roomCode);
    cb({ ok: true, amount: res.amount });
  });

  socket.on('host_reject_rebuy', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });
    if (socket.data.playerId !== room.table.hostId) {
      return cb({ ok: false, error: 'เฉพาะหัวหน้าห้องเท่านั้น' });
    }
    const res = room.table.rejectRebuy(payload.requestId);
    if (!res.ok) return cb(res);

    broadcastRoomState(roomCode);
    cb({ ok: true });
  });

  socket.on('toggle_sit_out', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room || socket.data.mode !== 'player') return cb({ ok: false, error: 'ไม่พบห้อง' });

    const res = room.table.toggleSitOut(socket.data.playerId);
    if (!res.ok) return cb(res);

    syncAfterStateChange(roomCode);
    cb({ ok: true, sittingOut: res.sittingOut });
  });

  socket.on('river_squeeze_progress', (payload = {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room || socket.data.mode !== 'player') return;
    const prog = Math.max(0, Math.min(100, Math.round(Number(payload.progress) || 0)));
    const dx = payload.dx !== undefined ? Number(payload.dx) : null;
    const dy = payload.dy !== undefined ? Number(payload.dy) : null;
    if (room.table.updateRiverSqueezeProgress(socket.data.playerId, prog, dx, dy)) {
      if (prog >= 68) {
        finishRiverSqueezeAndContinue(roomCode);
      } else {
        broadcastRoomState(roomCode);
      }
    }
  });

  socket.on('river_squeeze_reveal', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room || socket.data.mode !== 'player') return cb({ ok: false });
    if (!room.table.riverSqueeze || room.table.riverSqueeze.playerId !== socket.data.playerId) {
      return cb({ ok: false });
    }
    finishRiverSqueezeAndContinue(roomCode);
    cb({ ok: true });
  });

  socket.on('reveal_cards', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room || socket.data.mode !== 'player') return cb({ ok: false, error: 'ไม่พบห้อง' });

    const res = room.table.revealOwnCards(socket.data.playerId);
    if (!res.ok) return cb(res);

    // Give friends an extra 3.0s to admire the flexed cards before auto-dealing!
    syncAfterStateChange(roomCode, { autoDealDelayMs: 3000 });
    cb({ ok: true });
  });

  socket.on('host_force_fold', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });
    if (socket.data.playerId !== room.table.hostId && socket.data.mode !== 'table') {
      return cb({ ok: false, error: 'เฉพาะเจ้าของห้องเท่านั้น' });
    }

    const res = room.table.forceFoldCurrentPlayer();
    if (!res.ok) return cb(res);

    syncAfterStateChange(roomCode);
    cb({ ok: true });
  });

  socket.on('host_add_bot', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });
    if (socket.data.playerId !== room.table.hostId && socket.data.mode !== 'table') {
      return cb({ ok: false, error: 'เฉพาะเจ้าของห้องเท่านั้น' });
    }
    const res = addBotToRoom(room);
    if (!res.ok) return cb(res);
    broadcastRoomState(roomCode);
    cb({ ok: true });
  });

  socket.on('host_clear_bots', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });
    if (socket.data.playerId !== room.table.hostId && socket.data.mode !== 'table') {
      return cb({ ok: false, error: 'เฉพาะเจ้าของห้องเท่านั้น' });
    }
    for (const botId of Array.from(room.botIds || [])) {
      room.table.removePlayer(botId);
      room.table.players = room.table.players.filter((p) => p.id !== botId);
      room.botIds.delete(botId);
    }
    broadcastRoomState(roomCode);
    scheduleRunoutIfNeeded(roomCode);
    syncTurnTimer(roomCode);
    cb({ ok: true });
  });

  socket.on('host_update_config', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });
    if (socket.data.playerId !== room.table.hostId) {
      return cb({ ok: false, error: 'เฉพาะเจ้าของห้องเท่านั้น' });
    }

    room.table.updateConfig(payload.config || {});
    room.table.refreshTurnDeadline();
    broadcastRoomState(roomCode);
    syncTurnTimer(roomCode);
    cb({ ok: true });
  });

  socket.on('toggle_transfer_paid', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });
    if (socket.data.playerId !== room.table.hostId) {
      return cb({ ok: false, error: 'เฉพาะหัวหน้าห้องเท่านั้นที่ติ๊กสถานะจ่ายเงินได้' });
    }

    const res = room.table.toggleTransferPaid(payload.key);
    if (!res.ok) return cb(res);

    broadcastRoomState(roomCode);
    cb({ ok: true, paid: res.paid });
  });

  socket.on('host_kick_player', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });
    if (socket.data.playerId !== room.table.hostId) {
      return cb({ ok: false, error: 'เฉพาะเจ้าของห้องเท่านั้น' });
    }

    const res = room.table.removePlayer(payload.targetPlayerId);
    if (!res.ok) return cb(res);

    broadcastRoomState(roomCode);
    scheduleRunoutIfNeeded(roomCode);
    syncTurnTimer(roomCode);
    cb({ ok: true });
  });

  socket.on('get_hand_history', (payload = {}, cb = () => {}) => {
    const roomCode = String(payload.roomCode || socket.data.roomCode || '').toUpperCase();
    const room = rooms.get(roomCode);
    if (!room) return cb({ ok: false, error: 'ไม่พบห้อง' });
    const viewerId = socket.data.mode === 'player' ? socket.data.playerId : null;
    cb({ ok: true, hands: room.table.getHandHistoryFor(viewerId) });
  });

  socket.on('leave_room', (_payload = {}, cb = () => {}) => {
    const roomCode = socket.data.roomCode;
    const playerId = socket.data.playerId;
    const mode = socket.data.mode;
    const room = roomCode ? rooms.get(roomCode) : null;
    if (room && mode === 'player' && playerId) {
      room.table.removePlayer(playerId);
    }
    detachSocketFromCurrentRoom(socket, false);
    if (roomCode) broadcastRoomState(roomCode);
    cb({ ok: true });
  });

  socket.on('disconnect', () => {
    detachSocketFromCurrentRoom(socket, true);
  });
});

// Cleanup stale rooms after 6 hours of inactivity
setInterval(() => {
  const cutoff = Date.now() - 6 * 60 * 60 * 1000;
  for (const [code, room] of rooms.entries()) {
    if (room.lastActivity < cutoff) {
      if (room.runoutTimer) clearTimeout(room.runoutTimer);
      if (room.turnTimer) clearTimeout(room.turnTimer);
      if (room.botTimer) clearTimeout(room.botTimer);
      if (room.autoDealTimer) clearTimeout(room.autoDealTimer);
      clearDealIntroTimer(room);
      clearRiverSqueezeTimers(room);
      rooms.delete(code);
    }
  }
}, 30 * 60 * 1000);

server.listen(PORT, '0.0.0.0', () => {
  const lanUrls = getLanUrls(PORT);
  console.log(`\n🃏 Party Poker Server is running!`);
  console.log(`   Local:   http://localhost:${PORT}`);
  for (const u of lanUrls) {
    console.log(`   Wi-Fi:   ${u}  <-- เปิดบนมือถือในวง Wi-Fi เดียวกัน`);
  }
  console.log('');
});
