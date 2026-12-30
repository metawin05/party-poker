const { createShuffledDeck } = require('./deck');
const { evaluateBestHand, describePlayerHand } = require('./handEvaluator');
const { calculateSettlement } = require('./settlement');
const { calculateAllInEquity, calculateAllInOuts } = require('./equity');

const MAX_SEATS = 9;
const AVATARS = ['av-1', 'av-2', 'av-3', 'av-4', 'av-5', 'av-6', 'av-7', 'av-8'];

class PokerTable {
  constructor(roomCode, config = {}) {
    this.roomCode = roomCode;
    this.config = {
      startingChips: clampInt(config.startingChips, 50, 1000000, 1000),
      smallBlind: clampInt(config.smallBlind, 1, 50000, 10),
      bigBlind: clampInt(config.bigBlind, 2, 100000, 20),
      turnTimeSeconds: clampTurnTime(config.turnTimeSeconds),
      chipRate: clampChipRate(config.chipRate),
      allowRebuy: config.allowRebuy !== false
    };
    if (this.config.bigBlind < this.config.smallBlind * 2) {
      this.config.bigBlind = this.config.smallBlind * 2;
    }

    this.hostId = null;
    this.players = []; // ordered by seatIndex (0..8)
    this.phase = 'waiting'; // waiting | preflop | flop | turn | river | showdown
    this.handNumber = 0;

    this.deck = [];
    this.communityCards = [];
    this.dealerSeat = -1;
    this.sbSeat = -1;
    this.bbSeat = -1;
    this.currentTurnSeat = -1;

    this.currentStreetBet = 0;
    this.lastRaiseSize = this.config.bigBlind;
    this.fullRaiseCount = 0;
    this.lastAggressorId = null;
    this.wasAllInShowdown = false;

    this.pots = []; // [{ amount, eligiblePlayerIds }]
    this.lastHandResult = null;
    this.isRunout = false;
    this.isDealing = false;
    this.dealUntil = null;
    this.runoutEquity = null; // { [playerId]: 0..100 }
    this.runoutOuts = null; // { [playerId]: { outs, outsCount, drawingDead, mode } }
    this.riverSqueeze = null; // { playerId, playerName, equityPct, progress, deadline, card }
    this.turnDeadline = null; // epoch ms when shot clock expires
    this.nextHandAt = null; // epoch ms when next hand will auto-deal
    this.paidTransfers = new Set(); // "fromId->toId:amount"
    this.pendingRebuys = []; // [{ id, playerId, name, avatar, amount, createdAt }]
    this.currentHandRecord = null;
    this.handHistory = []; // completed hand records, newest first (max 30)
    this.actionLog = []; // recent events for table display
    this.lastEvent = null; // for sound triggers on client
    this.eventSeq = 0;
  }

  emitEvent(type, payload = {}) {
    this.eventSeq += 1;
    this.lastEvent = { seq: this.eventSeq, type, ...payload };
  }

  addLog(text) {
    this.actionLog.unshift({ id: Date.now() + Math.random(), text });
    if (this.actionLog.length > 25) {
      this.actionLog.length = 25;
    }
  }

  updateConfig(newConfig = {}) {
    const sb = clampInt(newConfig.smallBlind, 1, 50000, this.config.smallBlind);
    const bb = clampInt(newConfig.bigBlind, sb * 2, 100000, Math.max(sb * 2, newConfig.bigBlind || this.config.bigBlind));
    const sc = clampInt(newConfig.startingChips, bb * 5, 1000000, this.config.startingChips);
    this.config.smallBlind = sb;
    this.config.bigBlind = bb;
    this.config.startingChips = sc;
    if (typeof newConfig.allowRebuy === 'boolean') {
      this.config.allowRebuy = newConfig.allowRebuy;
    }
    if (newConfig.turnTimeSeconds !== undefined) {
      this.config.turnTimeSeconds = clampTurnTime(newConfig.turnTimeSeconds);
    }
    if (newConfig.chipRate !== undefined) {
      this.config.chipRate = clampChipRate(newConfig.chipRate);
    }
    const timerTxt = this.config.turnTimeSeconds > 0 ? `, เวลาต่อตา ${this.config.turnTimeSeconds} วิ` : '';
    this.addLog(`ตั้งค่าโต๊ะใหม่: Blinds ${sb}/${bb}${timerTxt}`);
  }

  toggleTransferPaid(key) {
    const clean = String(key || '').slice(0, 160);
    if (!clean) return { ok: false, error: 'รายการไม่ถูกต้อง' };
    if (this.paidTransfers.has(clean)) {
      this.paidTransfers.delete(clean);
    } else {
      this.paidTransfers.add(clean);
    }
    return { ok: true, paid: this.paidTransfers.has(clean) };
  }

  refreshRunoutEquity() {
    if (!this.isRunout || !this.isHandActive()) {
      this.runoutEquity = null;
      this.runoutOuts = null;
      return;
    }
    const contenders = this.players.filter((p) => p.inHand && !p.folded);
    this.runoutEquity = calculateAllInEquity(contenders, this.communityCards);
    this.runoutOuts = calculateAllInOuts(contenders, this.communityCards, this.runoutEquity);
  }

  refreshTurnDeadline() {
    if (this.isHandActive() && !this.isRunout && this.currentTurnSeat !== -1 && this.config.turnTimeSeconds > 0) {
      this.turnDeadline = Date.now() + this.config.turnTimeSeconds * 1000;
    } else {
      this.turnDeadline = null;
    }
  }

  findFreeSeat() {
    const taken = new Set(this.players.map((p) => p.seatIndex));
    for (let i = 0; i < MAX_SEATS; i++) {
      if (!taken.has(i)) return i;
    }
    return -1;
  }

  getPlayerById(id) {
    return this.players.find((p) => p.id === id) || null;
  }

  getPlayerBySeat(seatIndex) {
    return this.players.find((p) => p.seatIndex === seatIndex) || null;
  }

  addPlayer({ id, name, avatar }) {
    const existing = this.getPlayerById(id);
    if (existing) {
      existing.connected = true;
      if (name && name.trim()) {
        existing.name = name.trim().slice(0, 18);
      }
      if (avatar) {
        existing.avatar = avatar;
      }
      return { ok: true, player: existing, reconnected: true };
    }

    if (this.players.length >= MAX_SEATS) {
      return { ok: false, error: 'โต๊ะเต็มแล้ว (สูงสุด 9 คน)' };
    }

    const seatIndex = this.findFreeSeat();
    const cleanName = (name || '').trim().slice(0, 18) || `ผู้เล่น ${seatIndex + 1}`;
    const chosenAvatar = avatar || AVATARS[seatIndex % AVATARS.length];

    const player = {
      id,
      name: cleanName,
      avatar: chosenAvatar,
      seatIndex,
      chips: this.config.startingChips,
      totalBuyIn: this.config.startingChips,
      buyIns: [
        { id: 'bi-1', amount: this.config.startingChips, round: 1, type: 'initial', at: Date.now() }
      ],
      connected: true,
      sittingOut: false,
      inHand: false,
      folded: false,
      allIn: false,
      holeCards: [],
      currentBet: 0,
      totalBet: 0,
      hasActed: false,
      lastActedRaiseCount: -1,
      lastAction: '',
      revealedCards: false
    };

    this.players.push(player);
    this.players.sort((a, b) => a.seatIndex - b.seatIndex);

    if (!this.hostId) {
      this.hostId = player.id;
    }

    this.addLog(`${player.name} เข้ามานั่งที่โต๊ะ`);
    return { ok: true, player, reconnected: false };
  }

  setPlayerConnected(id, connected) {
    const p = this.getPlayerById(id);
    if (p) {
      p.connected = connected;
    }
  }

  removePlayer(id) {
    const p = this.getPlayerById(id);
    if (!p) return { ok: false, error: 'ไม่พบผู้เล่น' };

    // If currently in an active hand, fold them first so pot/turn stays consistent
    if (this.isHandActive() && p.inHand && !p.folded) {
      if (this.currentTurnSeat === p.seatIndex) {
        this.handleAction(p.id, 'fold');
      } else {
        p.folded = true;
        p.lastAction = 'FOLD';
        this.checkImmediateFoldWin();
      }
    }

    // Only keep them in history? If they haven't played or are kicked in waiting, remove completely.
    // To preserve settlement accuracy if they bought in or won/lost chips, mark sittingOut & disconnected
    // if handNumber > 0 and they had non-zero net or chips, UNLESS kicked in waiting before any hands.
    if (this.handNumber === 0) {
      this.players = this.players.filter((x) => x.id !== id);
    } else {
      // Remove from active play, transfer host if needed
      p.sittingOut = true;
      p.connected = false;
      p.inHand = false;
    }

    this.pendingRebuys = this.pendingRebuys.filter((r) => r.playerId !== id);
    if (this.hostId === id) {
      const nextHost = this.players.find((x) => x.connected && !x.sittingOut) || this.players.find((x) => x.connected) || this.players[0];
      this.hostId = nextHost ? nextHost.id : null;
    }

    this.addLog(`${p.name} ออกจากโต๊ะ`);
    return { ok: true };
  }

  rebuy(playerId, amount) {
    if (!this.config.allowRebuy) {
      return { ok: false, error: 'ห้องนี้ปิดระบบเติมชิป' };
    }
    const p = this.getPlayerById(playerId);
    if (!p) return { ok: false, error: 'ไม่พบผู้เล่น' };
    if (this.isHandActive() && p.inHand && !p.folded) {
      return { ok: false, error: 'เติมชิปได้หลังจบตานี้ครับ' };
    }

    const addAmt = clampInt(amount, this.config.bigBlind * 5, 1000000, this.config.startingChips);
    p.chips += addAmt;
    p.totalBuyIn += addAmt;
    if (!Array.isArray(p.buyIns)) p.buyIns = [];
    const round = p.buyIns.length + 1;
    p.buyIns.push({ id: `bi-${round}`, amount: addAmt, round, type: 'rebuy', at: Date.now() });
    p.sittingOut = false;

    this.addLog(`${p.name} เติมชิป +${addAmt.toLocaleString()} (ซื้อรวม ${p.totalBuyIn.toLocaleString()})`);
    this.emitEvent('chips', { playerId: p.id, amount: addAmt });
    return { ok: true, player: p, buyInEntry: p.buyIns[p.buyIns.length - 1] };
  }

  requestRebuy(playerId, amount) {
    if (!this.config.allowRebuy) {
      return { ok: false, error: 'ห้องนี้ปิดระบบเติมชิป' };
    }
    const p = this.getPlayerById(playerId);
    if (!p) return { ok: false, error: 'ไม่พบผู้เล่น' };
    if (this.isHandActive() && p.inHand && !p.folded) {
      return { ok: false, error: 'เติมชิปได้หลังจบตานี้ครับ' };
    }
    const addAmt = clampInt(amount, this.config.bigBlind * 5, 1000000, this.config.startingChips);
    this.pendingRebuys = this.pendingRebuys.filter((r) => r.playerId !== p.id);
    const req = {
      id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      playerId: p.id,
      name: p.name,
      avatar: p.avatar,
      amount: addAmt,
      createdAt: Date.now()
    };
    this.pendingRebuys.push(req);
    this.addLog(`${p.name} ขอเติมชิป +${addAmt.toLocaleString()} (รอหัวหน้าห้องอนุมัติ)`);
    this.emitEvent('rebuy_request', { playerId: p.id, amount: addAmt });
    return { ok: true, request: req };
  }

  approveRebuy(requestId) {
    const idx = this.pendingRebuys.findIndex((r) => r.id === requestId);
    if (idx === -1) return { ok: false, error: 'ไม่พบคำขอเติมชิปนี้แล้ว' };
    const req = this.pendingRebuys[idx];
    const res = this.rebuy(req.playerId, req.amount);
    if (!res.ok) return res;
    this.pendingRebuys.splice(idx, 1);
    if (res.buyInEntry) {
      this.paidTransfers.add(`buyin:${req.playerId}:${res.buyInEntry.id}`);
    }
    return { ok: true, player: res.player, amount: req.amount };
  }

  rejectRebuy(requestId) {
    const idx = this.pendingRebuys.findIndex((r) => r.id === requestId);
    if (idx === -1) return { ok: false, error: 'ไม่พบคำขอเติมชิปนี้แล้ว' };
    const [req] = this.pendingRebuys.splice(idx, 1);
    this.addLog(`ปฏิเสธคำขอเติมชิปของ ${req.name} (+${req.amount.toLocaleString()})`);
    this.emitEvent('rebuy_rejected', { playerId: req.playerId, amount: req.amount });
    return { ok: true, request: req };
  }

  toggleSitOut(playerId) {
    const p = this.getPlayerById(playerId);
    if (!p) return { ok: false, error: 'ไม่พบผู้เล่น' };
    if (p.chips <= 0 && p.sittingOut) {
      return { ok: false, error: 'ชิปหมดแล้ว กรุณาเติมชิปก่อนครับ' };
    }
    p.sittingOut = !p.sittingOut;
    this.addLog(p.sittingOut ? `${p.name} ขอพักตาชั่วคราว` : `${p.name} กลับมาเล่นต่อ`);
    return { ok: true, sittingOut: p.sittingOut };
  }

  isHandActive() {
    return ['preflop', 'flop', 'turn', 'river'].includes(this.phase);
  }

  getEligiblePlayersForNewHand() {
    return this.players.filter((p) => p.chips > 0 && !p.sittingOut);
  }

  getNextSeatMatching(fromSeat, predicate) {
    if (this.players.length === 0) return -1;
    const seats = this.players.map((p) => p.seatIndex).sort((a, b) => a - b);
    const ordered = [
      ...seats.filter((s) => s > fromSeat),
      ...seats.filter((s) => s <= fromSeat)
    ];
    for (const s of ordered) {
      const p = this.getPlayerBySeat(s);
      if (p && predicate(p)) return s;
    }
    return -1;
  }

  startNewHand() {
    if (this.isHandActive()) {
      return { ok: false, error: 'กำลังเล่นตานี้อยู่' };
    }

    const eligible = this.getEligiblePlayersForNewHand();
    if (eligible.length < 2) {
      this.phase = 'waiting';
      return { ok: false, error: 'ต้องมีผู้เล่นที่มีชิปอย่างน้อย 2 คน' };
    }

    this.handNumber += 1;
    this.deck = createShuffledDeck();
    this.communityCards = [];
    this.lastHandResult = null;
    this.isRunout = false;
    this.isDealing = false;
    this.dealUntil = null;
    this.wasAllInShowdown = false;
    this.lastAggressorId = null;
    this.runoutEquity = null;
    this.runoutOuts = null;
    this.riverSqueeze = null;
    this.turnDeadline = null;
    this.nextHandAt = null;
    this.pots = [];

    // Reset all players
    for (const p of this.players) {
      p.inHand = p.chips > 0 && !p.sittingOut;
      p.folded = false;
      p.allIn = false;
      p.holeCards = [];
      p.currentBet = 0;
      p.totalBet = 0;
      p.hasActed = false;
      p.lastActedRaiseCount = -1;
      p.lastAction = '';
      p.revealedCards = false;
      p.shownAtShowdown = false;
      p.muckedAtShowdown = false;
    }

    // Rotate Dealer button
    this.dealerSeat = this.getNextSeatMatching(this.dealerSeat, (p) => p.inHand);

    const activeCount = eligible.length;
    if (activeCount === 2) {
      // Heads-up rules: Dealer is SB, other player is BB
      this.sbSeat = this.dealerSeat;
      this.bbSeat = this.getNextSeatMatching(this.dealerSeat, (p) => p.inHand);
    } else {
      this.sbSeat = this.getNextSeatMatching(this.dealerSeat, (p) => p.inHand);
      this.bbSeat = this.getNextSeatMatching(this.sbSeat, (p) => p.inHand);
    }

    // Post blinds
    const sbPlayer = this.getPlayerBySeat(this.sbSeat);
    const bbPlayer = this.getPlayerBySeat(this.bbSeat);

    // Snapshot pre-blind stacks for clean Hand History recording
    const preBlindStacks = new Map();
    for (const p of this.players) {
      if (p.inHand) preBlindStacks.set(p.id, p.chips);
    }

    const sbPosted = this.postBlind(sbPlayer, this.config.smallBlind, 'SB');
    const bbPosted = this.postBlind(bbPlayer, this.config.bigBlind, 'BB');

    // Deal 2 hole cards to each player in hand (starting left of dealer)
    let seat = this.dealerSeat;
    const order = [];
    for (let i = 0; i < activeCount; i++) {
      seat = this.getNextSeatMatching(seat, (p) => p.inHand);
      order.push(this.getPlayerBySeat(seat));
    }
    for (let round = 0; round < 2; round++) {
      for (const p of order) {
        p.holeCards.push(this.deck.pop());
      }
    }

    this.phase = 'preflop';
    this.currentStreetBet = Math.max(sbPosted, bbPosted);
    this.lastRaiseSize = this.config.bigBlind;
    this.fullRaiseCount = 0;
    this.recomputePots();

    this._initHandRecord(preBlindStacks, sbPlayer, sbPosted, bbPlayer, bbPosted);

    this.addLog(`เริ่มตาที่ #${this.handNumber} (Blinds ${this.config.smallBlind}/${this.config.bigBlind})`);
    this.emitEvent('deal', { handNumber: this.handNumber });

    // Determine first to act preflop:
    // Heads-up: Dealer (SB) acts first preflop
    // 3+ players: UTG (left of BB) acts first preflop
    const firstSearchFrom = activeCount === 2 ? this.bbSeat : this.bbSeat;
    // Note: in heads-up, next after BB is SB (dealer)! In 3+, next after BB is UTG!
    this.currentTurnSeat = this.getNextSeatMatching(firstSearchFrom, (p) => p.inHand && !p.folded && !p.allIn);

    // Check if blinds put everyone (or all but 1) all-in immediately
    if (this.shouldRunoutNow()) {
      this.currentTurnSeat = -1;
      this.isRunout = true;
      this.refreshRunoutEquity();
    } else if (this.currentTurnSeat !== -1) {
      const firstPlayer = this.getPlayerBySeat(this.currentTurnSeat);
      this.emitEvent('deal_and_turn', { handNumber: this.handNumber, turnPlayerId: firstPlayer.id });
    }
    this.refreshTurnDeadline();

    return { ok: true };
  }

  /**
   * Locks betting briefly while the clockwise card dealing & hole-card flip animation plays
   * so neither humans nor bots act before all cards have landed and opened.
   */
  beginDealIntro(durationMs = 1350) {
    if (!this.isHandActive()) return false;
    const ms = Math.max(0, Math.round(Number(durationMs) || 0));
    if (ms <= 0) return false;
    this.isDealing = true;
    this.dealUntil = Date.now() + ms;
    this.turnDeadline = null;
    this.emitEvent('deal', { handNumber: this.handNumber });
    return true;
  }

  finishDealIntro() {
    if (!this.isDealing) return false;
    this.isDealing = false;
    this.dealUntil = null;
    this.refreshTurnDeadline();
    if (!this.isRunout && this.currentTurnSeat !== -1) {
      const firstPlayer = this.getPlayerBySeat(this.currentTurnSeat);
      if (firstPlayer) {
        this.emitEvent('turn_ready', { handNumber: this.handNumber, turnPlayerId: firstPlayer.id });
      }
    }
    return true;
  }

  postBlind(player, amount, label) {
    const actual = Math.min(player.chips, amount);
    player.chips -= actual;
    player.currentBet += actual;
    player.totalBet += actual;
    if (player.chips === 0) {
      player.allIn = true;
      player.lastAction = `${label} ALL-IN`;
    } else {
      player.lastAction = `${label} ${actual}`;
    }
    return actual;
  }

  getValidActions(playerId) {
    const p = this.getPlayerById(playerId);
    if (!p || !this.isHandActive() || this.isRunout || this.isDealing || p.seatIndex !== this.currentTurnSeat) {
      return null;
    }

    const toCall = Math.max(0, this.currentStreetBet - p.currentBet);
    const canCheck = toCall === 0;
    const callAmount = Math.min(toCall, p.chips);

    // Can this player raise?
    // They can raise if they have more chips than toCall AND either they haven't acted on this full raise yet
    const canReopenRaise = p.lastActedRaiseCount < this.fullRaiseCount;
    const maxBet = p.currentBet + p.chips; // total bet on this street if going all-in
    const minRaiseTo = Math.min(maxBet, this.currentStreetBet + this.lastRaiseSize);

    // Check if there's at least one other non-folded, non-all-in player OR if raising can force a call
    const otherActiveCanAct = this.players.some(
      (o) => o.id !== p.id && o.inHand && !o.folded && !o.allIn
    );
    const canRaise = canReopenRaise && p.chips > toCall && (otherActiveCanAct || toCall > 0);

    return {
      canFold: true,
      canCheck,
      canCall: toCall > 0 && p.chips > 0,
      callAmount,
      canRaise,
      minRaiseTo: canRaise ? minRaiseTo : maxBet,
      maxBet,
      currentStreetBet: this.currentStreetBet,
      playerCurrentBet: p.currentBet,
      potTotal: this.getTotalPot()
    };
  }

  handleAction(playerId, action, amount = 0) {
    if (!this.isHandActive() || this.isRunout || this.isDealing) {
      return { ok: false, error: this.isDealing ? 'กำลังแจกไพ่ กรุณารอสักครู่' : 'ยังไม่ถึงเวลาเดิมพัน' };
    }
    const p = this.getPlayerById(playerId);
    if (!p || p.seatIndex !== this.currentTurnSeat) {
      return { ok: false, error: 'ยังไม่ถึงตาของคุณ' };
    }

    const valid = this.getValidActions(playerId);
    if (!valid) {
      return { ok: false, error: 'ไม่สามารถทำรายการนี้ได้' };
    }

    if (action === 'fold') {
      p.folded = true;
      p.hasActed = true;
      p.lastActedRaiseCount = this.fullRaiseCount;
      p.lastAction = 'FOLD';
      this._recordHandAction(this.phase, p, 'fold', 0);
      this.addLog(`${p.name} หมอบ (Fold)`);
      this.emitEvent('fold', { playerId: p.id });

      if (this.checkImmediateFoldWin()) {
        return { ok: true };
      }
    } else if (action === 'check') {
      if (!valid.canCheck) {
        return { ok: false, error: 'ไม่สามารถ Check ได้ ต้อง Call หรือ Fold' };
      }
      p.hasActed = true;
      p.lastActedRaiseCount = this.fullRaiseCount;
      p.lastAction = 'CHECK';
      this._recordHandAction(this.phase, p, 'check', 0);
      this.addLog(`${p.name} ผ่าน (Check)`);
      this.emitEvent('check', { playerId: p.id });
    } else if (action === 'call') {
      if (!valid.canCall) {
        return { ok: false, error: 'ไม่สามารถ Call ได้' };
      }
      const paid = valid.callAmount;
      p.chips -= paid;
      p.currentBet += paid;
      p.totalBet += paid;
      p.hasActed = true;
      p.lastActedRaiseCount = this.fullRaiseCount;
      if (p.chips === 0) {
        p.allIn = true;
        p.lastAction = `ALL-IN ${p.currentBet}`;
        this._recordHandAction(this.phase, p, 'allin', p.currentBet);
        this.addLog(`${p.name} Call All-In (${p.currentBet.toLocaleString()})`);
        this.emitEvent('allin', { playerId: p.id });
      } else {
        p.lastAction = `CALL ${paid}`;
        this._recordHandAction(this.phase, p, 'call', paid);
        this.addLog(`${p.name} ตาม (Call ${paid.toLocaleString()})`);
        this.emitEvent('chips', { playerId: p.id });
      }
    } else if (action === 'raise' || action === 'bet' || action === 'allin') {
      let targetStreetBet;
      const toCall = Math.max(0, this.currentStreetBet - p.currentBet);
      if (action === 'allin') {
        if (p.chips <= toCall) {
          return this.handleAction(playerId, 'call');
        }
        if (!valid.canRaise) {
          return { ok: false, error: 'ไม่สามารถเกทับเพิ่มได้ในจังหวะนี้ (ทำได้แค่ตามหรือหมอบ)' };
        }
        targetStreetBet = p.currentBet + p.chips;
      } else {
        if (!valid.canRaise) {
          return { ok: false, error: 'ไม่สามารถเกทับได้ในจังหวะนี้' };
        }
        targetStreetBet = Math.round(Number(amount) || 0);
        if (targetStreetBet < valid.minRaiseTo && targetStreetBet < valid.maxBet) {
          return { ok: false, error: `เกทับขั้นต่ำคือ ${valid.minRaiseTo.toLocaleString()}` };
        }
        if (targetStreetBet > valid.maxBet) {
          targetStreetBet = valid.maxBet;
        }
      }

      const added = targetStreetBet - p.currentBet;
      if (added <= 0) {
        return { ok: false, error: 'จำนวนชิปไม่ถูกต้อง' };
      }

      const prevStreetBet = this.currentStreetBet;
      p.chips -= added;
      p.currentBet = targetStreetBet;
      p.totalBet += added;
      p.hasActed = true;

      const isAllIn = p.chips === 0;
      if (isAllIn) {
        p.allIn = true;
      }

      const raiseDiff = targetStreetBet - prevStreetBet;
      if (raiseDiff > 0) {
        this.currentStreetBet = targetStreetBet;
        this.lastAggressorId = p.id;
        if (raiseDiff >= this.lastRaiseSize) {
          // Full raise: reopens action for everyone else
          this.lastRaiseSize = raiseDiff;
          this.fullRaiseCount += 1;
        }
      }
      p.lastActedRaiseCount = this.fullRaiseCount;

      if (isAllIn) {
        p.lastAction = `ALL-IN ${targetStreetBet}`;
        this._recordHandAction(this.phase, p, 'allin', targetStreetBet);
        this.addLog(`${p.name} All-In ${targetStreetBet.toLocaleString()}`);
        this.emitEvent('allin', { playerId: p.id });
      } else if (prevStreetBet === 0) {
        p.lastAction = `BET ${targetStreetBet}`;
        this._recordHandAction(this.phase, p, 'bet', targetStreetBet);
        this.addLog(`${p.name} ลงเดิมพัน ${targetStreetBet.toLocaleString()}`);
        this.emitEvent('chips', { playerId: p.id });
      } else {
        p.lastAction = `RAISE ${targetStreetBet}`;
        this._recordHandAction(this.phase, p, 'raise', targetStreetBet);
        this.addLog(`${p.name} เกทับเป็น ${targetStreetBet.toLocaleString()}`);
        this.emitEvent('chips', { playerId: p.id });
      }
    } else {
      return { ok: false, error: 'คำสั่งไม่ถูกต้อง' };
    }

    this.recomputePots();
    this.advanceTurnOrStreet();
    return { ok: true };
  }

  checkImmediateFoldWin() {
    const contenders = this.players.filter((p) => p.inHand && !p.folded);
    if (contenders.length === 1) {
      const winner = contenders[0];
      const totalPot = this.players.reduce((sum, p) => sum + p.totalBet, 0);
      winner.chips += totalPot;

      this.phase = 'showdown';
      this.currentTurnSeat = -1;
      this.isRunout = false;
      this.runoutEquity = null;
      this.runoutOuts = null;
      this.turnDeadline = null;
      this.lastHandResult = {
        type: 'fold',
        winners: [
          {
            playerId: winner.id,
            name: winner.name,
            avatar: winner.avatar,
            amount: totalPot,
            handNameEn: 'Everyone Folded',
            handNameTh: 'คนอื่นหมอบหมด',
            bestCardCodes: []
          }
        ],
        potBreakdowns: [{ potIndex: 0, amount: totalPot, winnerIds: [winner.id] }],
        showdownHands: {}
      };
      this.pots = [];
      this._finalizeHandRecord('fold', this.lastHandResult.winners, {});
      this.addLog(`${winner.name} ชนะกองกลาง ${totalPot.toLocaleString()} (คนอื่นหมอบหมด)`);
      this.emitEvent('win', { winnerIds: [winner.id], amount: totalPot });
      return true;
    }
    return false;
  }

  shouldRunoutNow() {
    const contenders = this.players.filter((p) => p.inHand && !p.folded);
    if (contenders.length <= 1) return false;

    const canAct = contenders.filter((p) => !p.allIn);
    if (canAct.length === 0) return true;
    if (canAct.length === 1) {
      // Only 1 player has chips left; if they have matched the current street bet, no more betting is possible!
      return canAct[0].currentBet >= this.currentStreetBet;
    }
    return false;
  }

  isBettingRoundComplete() {
    const contenders = this.players.filter((p) => p.inHand && !p.folded);
    const canAct = contenders.filter((p) => !p.allIn);

    if (canAct.length === 0) return true;
    if (canAct.length === 1 && canAct[0].currentBet >= this.currentStreetBet) return true;

    return canAct.every((p) => p.hasActed && p.currentBet === this.currentStreetBet);
  }

  advanceTurnOrStreet() {
    if (!this.isHandActive()) return;

    if (this.isBettingRoundComplete()) {
      if (this.shouldRunoutNow()) {
        this.wasAllInShowdown = true;
        // Move to runout mode: if we're already on river, resolve showdown immediately
        if (this.phase === 'river') {
          this.resolveShowdown();
        } else {
          this.currentTurnSeat = -1;
          this.isRunout = true;
          this.resetStreetBets();
          this.refreshRunoutEquity();
          this.refreshTurnDeadline();
        }
        return;
      }
      this.advanceToNextStreet();
      return;
    }

    // Find next player clockwise who can act
    const nextSeat = this.getNextSeatMatching(
      this.currentTurnSeat,
      (p) => p.inHand && !p.folded && !p.allIn && (!p.hasActed || p.currentBet < this.currentStreetBet)
    );

    if (nextSeat === -1) {
      this.advanceToNextStreet();
    } else {
      this.currentTurnSeat = nextSeat;
      const nextPlayer = this.getPlayerBySeat(nextSeat);
      if (this.lastEvent) {
        this.lastEvent.turnPlayerId = nextPlayer.id;
      }
      this.refreshTurnDeadline();
    }
  }

  resetStreetBets() {
    for (const p of this.players) {
      p.currentBet = 0;
      p.hasActed = false;
      p.lastActedRaiseCount = -1;
      if (p.inHand && !p.folded && !p.allIn) {
        p.lastAction = '';
      }
    }
    this.currentStreetBet = 0;
    this.lastRaiseSize = this.config.bigBlind;
    this.fullRaiseCount = 0;
    this.lastAggressorId = null;
  }

  advanceToNextStreet() {
    this.resetStreetBets();

    if (this.phase === 'preflop') {
      this.deck.pop(); // burn
      const flopCards = [this.deck.pop(), this.deck.pop(), this.deck.pop()];
      this.communityCards.push(...flopCards);
      this.phase = 'flop';
      this._recordStreetOpen('flop', flopCards);
      this.addLog(`เปิด Flop`);
      this.emitEvent('deal_board', { phase: 'flop' });
    } else if (this.phase === 'flop') {
      this.deck.pop(); // burn
      const turnCard = this.deck.pop();
      this.communityCards.push(turnCard);
      this.phase = 'turn';
      this._recordStreetOpen('turn', [turnCard]);
      this.addLog(`เปิด Turn`);
      this.emitEvent('deal_board', { phase: 'turn' });
    } else if (this.phase === 'turn') {
      this.deck.pop(); // burn
      const riverCard = this.deck.pop();
      this.communityCards.push(riverCard);
      this.phase = 'river';
      this._recordStreetOpen('river', [riverCard]);
      this.addLog(`เปิด River`);
      this.emitEvent('deal_board', { phase: 'river' });
    } else if (this.phase === 'river') {
      this.resolveShowdown();
      return;
    }

    if (this.shouldRunoutNow()) {
      this.wasAllInShowdown = true;
      this.currentTurnSeat = -1;
      this.isRunout = true;
      this.refreshRunoutEquity();
      this.refreshTurnDeadline();
      return;
    }

    // Postflop first to act: first non-folded, non-all-in player clockwise from Dealer
    this.currentTurnSeat = this.getNextSeatMatching(
      this.dealerSeat,
      (p) => p.inHand && !p.folded && !p.allIn
    );
    if (this.currentTurnSeat !== -1 && this.lastEvent) {
      this.lastEvent.turnPlayerId = this.getPlayerBySeat(this.currentTurnSeat).id;
    }
    this.refreshTurnDeadline();
  }

  /**
   * Advances one street during an all-in runout. Returns true if more runout steps remain.
   */
  advanceRunoutStep() {
    if (!this.isRunout || !this.isHandActive()) return false;

    if (this.phase === 'preflop') {
      this.deck.pop();
      const flopCards = [this.deck.pop(), this.deck.pop(), this.deck.pop()];
      this.communityCards.push(...flopCards);
      this.phase = 'flop';
      this._recordStreetOpen('flop', flopCards);
      this.refreshRunoutEquity();
      this.addLog(`เปิด Flop (All-In)`);
      this.emitEvent('deal_board', { phase: 'flop' });
      return true;
    }
    if (this.phase === 'flop') {
      this.deck.pop();
      const turnCard = this.deck.pop();
      this.communityCards.push(turnCard);
      this.phase = 'turn';
      this._recordStreetOpen('turn', [turnCard]);
      this.refreshRunoutEquity();
      this.addLog(`เปิด Turn (All-In)`);
      this.emitEvent('deal_board', { phase: 'turn' });
      return true;
    }
    if (this.phase === 'turn') {
      // If an interactive River Squeeze is already active, finalize it and reveal the River card!
      if (this.riverSqueeze && this.riverSqueeze.card) {
        const card = this.riverSqueeze.card;
        this.riverSqueeze = null;
        this.communityCards.push(card);
        this.phase = 'river';
        this._recordStreetOpen('river', [card]);
        this.refreshRunoutEquity();
        this.addLog(`เปิด River (All-In)`);
        this.emitEvent('deal_board', { phase: 'river' });
        return true;
      }
      this.deck.pop();
      const riverCard = this.deck.pop();
      this.communityCards.push(riverCard);
      this.phase = 'river';
      this._recordStreetOpen('river', [riverCard]);
      this.refreshRunoutEquity();
      this.addLog(`เปิด River (All-In)`);
      this.emitEvent('deal_board', { phase: 'river' });
      return true;
    }
    if (this.phase === 'river') {
      this.isRunout = false;
      this.runoutEquity = null;
      this.runoutOuts = null;
      this.riverSqueeze = null;
      this.resolveShowdown();
      return false;
    }
    return false;
  }

  /**
   * Starts Natural8-style interactive River Card Squeeze for the alive underdog (lowest > 0% equity).
   * Returns true if squeeze started, false if not applicable (e.g. drawing dead / already 100%).
   */
  startRiverSqueeze(preferPlayerIds = null, durationMs = 10000) {
    if (!this.isRunout || this.phase !== 'turn' || this.riverSqueeze) return false;
    const contenders = this.players.filter((p) => p.inHand && !p.folded);
    if (contenders.length < 2) return false;

    const eq = this.runoutEquity || {};
    const alive = contenders.filter((p) => (eq[p.id] || 0) > 0 && (eq[p.id] || 0) < 100);
    if (alive.length < 2) return false; // Someone is drawing dead (0% vs 100%)

    // Pick lowest-equity alive underdog (tie-break: prefer connected human player)
    alive.sort((a, b) => {
      const diff = (eq[a.id] || 0) - (eq[b.id] || 0);
      if (diff !== 0) return diff;
      const aPref = preferPlayerIds && preferPlayerIds.has(a.id) ? 0 : 1;
      const bPref = preferPlayerIds && preferPlayerIds.has(b.id) ? 0 : 1;
      return aPref - bPref;
    });

    const squeezer = alive[0];
    this.deck.pop(); // burn
    const riverCard = this.deck.pop();
    this.riverSqueeze = {
      playerId: squeezer.id,
      playerName: squeezer.name,
      playerAvatar: squeezer.avatar,
      equityPct: eq[squeezer.id] || 0,
      progress: 0,
      dx: 0,
      dy: 0,
      deadline: Date.now() + durationMs,
      card: riverCard
    };
    this.addLog(`${squeezer.name} กำลังแง้มลุ้นไพ่ River...`);
    this.emitEvent('squeeze_start', { playerId: squeezer.id });
    return true;
  }

  updateRiverSqueezeProgress(playerId, progress, dx = null, dy = null) {
    if (!this.riverSqueeze || this.riverSqueeze.playerId !== playerId) return false;
    const clamped = Math.max(0, Math.min(100, Math.round(Number(progress) || 0)));
    this.riverSqueeze.progress = clamped;
    if (dx !== null && Number.isFinite(Number(dx))) {
      this.riverSqueeze.dx = Math.max(-125, Math.min(125, Math.round(Number(dx))));
    } else {
      this.riverSqueeze.dx = 0;
    }
    if (dy !== null && Number.isFinite(Number(dy))) {
      this.riverSqueeze.dy = Math.max(-125, Math.min(125, Math.round(Number(dy))));
    } else {
      this.riverSqueeze.dy = -clamped;
    }
    return true;
  }

  /**
   * Runs through all remaining streets synchronously (useful for tests or instant finish).
   */
  completeRunoutImmediately() {
    while (this.isRunout && this.isHandActive()) {
      this.advanceRunoutStep();
    }
  }

  recomputePots() {
    const contributors = this.players.filter((p) => p.totalBet > 0);
    if (contributors.length === 0) {
      this.pots = [];
      return;
    }

    const levels = [...new Set(contributors.map((p) => p.totalBet))].sort((a, b) => a - b);
    const rawPots = [];
    let prevLevel = 0;

    for (const level of levels) {
      const diff = level - prevLevel;
      if (diff <= 0) continue;
      let layerAmount = 0;
      const eligible = [];

      for (const p of contributors) {
        if (p.totalBet >= level) {
          layerAmount += diff;
          if (p.inHand && !p.folded) {
            eligible.push(p.id);
          }
        }
      }

      if (layerAmount > 0) {
        rawPots.push({ amount: layerAmount, eligiblePlayerIds: eligible });
      }
      prevLevel = level;
    }

    // Merge consecutive pots with identical eligible sets
    const merged = [];
    for (const pot of rawPots) {
      const key = pot.eligiblePlayerIds.slice().sort().join(',');
      const last = merged[merged.length - 1];
      if (last && last._key === key) {
        last.amount += pot.amount;
      } else {
        merged.push({
          amount: pot.amount,
          eligiblePlayerIds: pot.eligiblePlayerIds,
          _key: key
        });
      }
    }

    this.pots = merged.map(({ amount, eligiblePlayerIds }) => ({ amount, eligiblePlayerIds }));
  }

  getTotalPot() {
    return this.players.reduce((sum, p) => sum + p.totalBet, 0);
  }

  resolveShowdown() {
    this.recomputePots();
    this.phase = 'showdown';
    this.currentTurnSeat = -1;
    this.isRunout = false;
    this.runoutEquity = null;
    this.runoutOuts = null;
    this.riverSqueeze = null;
    this.turnDeadline = null;

    const contenders = this.players.filter((p) => p.inHand && !p.folded);
    const evalMap = new Map();
    const showdownHands = {};

    for (const p of contenders) {
      const res = evaluateBestHand([...p.holeCards, ...this.communityCards]);
      evalMap.set(p.id, res);
      showdownHands[p.id] = {
        holeCards: p.holeCards,
        category: res.category,
        nameEn: res.nameEn,
        nameTh: res.nameTh,
        bestCardCodes: res.bestCards.map((c) => c.code)
      };
    }

    // Clockwise order starting left of dealer (for odd chip distribution)
    const clockwiseIds = [];
    let cursor = this.dealerSeat;
    for (let i = 0; i < this.players.length; i++) {
      cursor = this.getNextSeatMatching(cursor, () => true);
      const pl = this.getPlayerBySeat(cursor);
      if (pl) clockwiseIds.push(pl.id);
    }

    const winningsByPlayer = new Map();
    const potBreakdowns = [];

    this.pots.forEach((pot, idx) => {
      const eligible = pot.eligiblePlayerIds.filter((id) => evalMap.has(id));
      if (eligible.length === 0) return;

      // Single eligible player (uncalled excess bet)
      if (eligible.length === 1) {
        const onlyId = eligible[0];
        const p = this.getPlayerById(onlyId);
        p.chips += pot.amount;
        winningsByPlayer.set(onlyId, (winningsByPlayer.get(onlyId) || 0) + pot.amount);
        potBreakdowns.push({ potIndex: idx, amount: pot.amount, winnerIds: [onlyId], uncalled: true });
        return;
      }

      let bestScore = -1;
      for (const id of eligible) {
        const s = evalMap.get(id).score;
        if (s > bestScore) bestScore = s;
      }

      const winners = eligible
        .filter((id) => evalMap.get(id).score === bestScore)
        .sort((a, b) => clockwiseIds.indexOf(a) - clockwiseIds.indexOf(b));

      const share = Math.floor(pot.amount / winners.length);
      let remainder = pot.amount % winners.length;

      for (const wid of winners) {
        const bonus = remainder > 0 ? 1 : 0;
        if (remainder > 0) remainder--;
        const gain = share + bonus;
        const p = this.getPlayerById(wid);
        p.chips += gain;
        winningsByPlayer.set(wid, (winningsByPlayer.get(wid) || 0) + gain);
      }

      potBreakdowns.push({ potIndex: idx, amount: pot.amount, winnerIds: winners });
    });

    const winnersList = [];
    for (const [playerId, amount] of winningsByPlayer.entries()) {
      const p = this.getPlayerById(playerId);
      const ev = evalMap.get(playerId);
      winnersList.push({
        playerId,
        name: p.name,
        avatar: p.avatar,
        amount,
        handNameEn: ev.nameEn,
        handNameTh: ev.nameTh,
        bestCardCodes: ev.bestCards.map((c) => c.code)
      });
    }
    winnersList.sort((a, b) => b.amount - a.amount);

    // Official International / Natural8 Showdown Order & Auto-Muck Rule:
    // - All-In showdown: ALL contenders must show their cards.
    // - Normal showdown: Last river aggressor (or first left of Dealer if checked around) shows first;
    //   each subsequent player shows ONLY if they beat/tie the best hand shown so far (or won a pot),
    //   otherwise their losing hand auto-mucks face-down!
    const isAllInShowdown = this.wasAllInShowdown || contenders.some((p) => p.allIn);
    const clockwiseContenders = clockwiseIds
      .map((id) => this.getPlayerById(id))
      .filter((p) => p && evalMap.has(p.id));

    let showdownOrder = clockwiseContenders;
    if (this.lastAggressorId) {
      const aggIdx = clockwiseContenders.findIndex((p) => p.id === this.lastAggressorId);
      if (aggIdx > 0) {
        showdownOrder = [
          ...clockwiseContenders.slice(aggIdx),
          ...clockwiseContenders.slice(0, aggIdx)
        ];
      }
    }

    if (isAllInShowdown) {
      for (const p of showdownOrder) {
        p.shownAtShowdown = true;
        p.muckedAtShowdown = false;
      }
    } else {
      let bestShownScore = -1;
      showdownOrder.forEach((p, idx) => {
        const sc = evalMap.get(p.id).score;
        if (idx === 0 || sc >= bestShownScore || winningsByPlayer.has(p.id)) {
          p.shownAtShowdown = true;
          p.muckedAtShowdown = false;
          if (sc > bestShownScore) bestShownScore = sc;
        } else {
          p.shownAtShowdown = false;
          p.muckedAtShowdown = true;
        }
      });
    }

    this.lastHandResult = {
      type: 'showdown',
      winners: winnersList,
      potBreakdowns,
      showdownHands,
      showdownOrder: showdownOrder.filter((p) => p.shownAtShowdown).map((p) => p.id)
    };

    this._finalizeHandRecord('showdown', winnersList, showdownHands);

    const summaryText = winnersList
      .map((w) => `${w.name} (+${w.amount.toLocaleString()} ${w.handNameTh})`)
      .join(', ');
    this.addLog(`สรุปผล: ${summaryText}`);
    this.emitEvent('win', { winnerIds: winnersList.map((w) => w.playerId) });
  }

  revealOwnCards(playerId) {
    if (this.phase !== 'showdown') return { ok: false, error: 'โชว์ไพ่ได้เฉพาะตอนจบตา' };
    const p = this.getPlayerById(playerId);
    if (!p || !p.inHand || p.holeCards.length !== 2) {
      return { ok: false, error: 'ไม่มีไพ่ให้โชว์' };
    }
    p.revealedCards = true;
    p.muckedAtShowdown = false;
    // Update the latest hand history record so voluntarily shown cards appear in history too
    if (this.handHistory.length > 0 && this.handHistory[0].handNumber === this.handNumber) {
      const hp = this.handHistory[0].players.find((x) => x.id === p.id);
      if (hp) {
        hp.shownPublicly = true;
        hp.mucked = false;
      }
    }
    this.addLog(`${p.name} โชว์ไพ่ในมือ`);
    this.emitEvent('reveal', { playerId: p.id });
    return { ok: true };
  }

  _getPositionLabel(seatIndex) {
    if (seatIndex === this.dealerSeat) return 'D';
    if (seatIndex === this.sbSeat) return 'เล็ก';
    if (seatIndex === this.bbSeat) return 'ใหญ่';
    return '';
  }

  _initHandRecord(preBlindStacks, sbPlayer, sbPosted, bbPlayer, bbPosted) {
    const participants = this.players
      .filter((p) => p.inHand)
      .map((p) => ({
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        seatIndex: p.seatIndex,
        pos: this._getPositionLabel(p.seatIndex),
        isDealer: p.seatIndex === this.dealerSeat,
        startChips: preBlindStacks.get(p.id) || p.chips,
        holeCards: p.holeCards.slice(),
        totalBet: p.totalBet,
        won: 0,
        net: -p.totalBet,
        folded: false,
        allIn: p.allIn,
        shownPublicly: false,
        mucked: false,
        handNameTh: '',
        isWinner: false
      }));

    const preflopActions = [];
    if (sbPlayer && sbPosted > 0) {
      preflopActions.push({
        playerId: sbPlayer.id,
        name: sbPlayer.name,
        avatar: sbPlayer.avatar,
        pos: this._getPositionLabel(sbPlayer.seatIndex),
        type: 'sb',
        amount: sbPosted,
        potAfter: sbPosted
      });
    }
    if (bbPlayer && bbPosted > 0) {
      preflopActions.push({
        playerId: bbPlayer.id,
        name: bbPlayer.name,
        avatar: bbPlayer.avatar,
        pos: this._getPositionLabel(bbPlayer.seatIndex),
        type: 'bb',
        amount: bbPosted,
        potAfter: sbPosted + bbPosted
      });
    }

    this.currentHandRecord = {
      handNumber: this.handNumber,
      timestamp: Date.now(),
      blinds: { sb: this.config.smallBlind, bb: this.config.bigBlind },
      dealerSeat: this.dealerSeat,
      resultType: 'in_progress',
      totalPot: this.getTotalPot(),
      board: [],
      players: participants,
      streets: {
        preflop: { cards: [], potAtStart: 0, potAtEnd: this.getTotalPot(), actions: preflopActions },
        flop: null,
        turn: null,
        river: null
      },
      winners: []
    };
  }

  _recordHandAction(street, player, type, amount) {
    if (!this.currentHandRecord || !street) return;
    if (!this.currentHandRecord.streets[street]) {
      this.currentHandRecord.streets[street] = { cards: [], potAtStart: this.getTotalPot(), potAtEnd: this.getTotalPot(), actions: [] };
    }
    const potNow = this.getTotalPot();
    this.currentHandRecord.streets[street].actions.push({
      playerId: player.id,
      name: player.name,
      avatar: player.avatar,
      pos: this._getPositionLabel(player.seatIndex),
      type,
      amount: amount || 0,
      potAfter: potNow
    });
    this.currentHandRecord.streets[street].potAtEnd = potNow;
    this.currentHandRecord.totalPot = potNow;

    const hp = this.currentHandRecord.players.find((x) => x.id === player.id);
    if (hp) {
      hp.totalBet = player.totalBet;
      hp.net = hp.won - player.totalBet;
      hp.folded = player.folded;
      hp.allIn = player.allIn;
    }
  }

  _recordStreetOpen(street, newCards) {
    if (!this.currentHandRecord) return;
    const potNow = this.getTotalPot();
    this.currentHandRecord.streets[street] = {
      cards: newCards.slice(),
      potAtStart: potNow,
      potAtEnd: potNow,
      actions: []
    };
    this.currentHandRecord.board = this.communityCards.slice();
    this.currentHandRecord.totalPot = potNow;
    if (this.isRunout) {
      for (const p of this.players) {
        if (p.inHand && !p.folded) {
          const hp = this.currentHandRecord.players.find((x) => x.id === p.id);
          if (hp) hp.shownPublicly = true;
        }
      }
    }
  }

  _finalizeHandRecord(resultType, winnersList, showdownHands) {
    if (!this.currentHandRecord) return;
    const rec = this.currentHandRecord;
    const winMap = new Map();
    for (const w of winnersList || []) {
      winMap.set(w.playerId, (winMap.get(w.playerId) || 0) + (w.amount || 0));
    }

    rec.resultType = resultType;
    rec.totalPot = this.players.reduce((s, p) => s + p.totalBet, 0);
    rec.board = this.communityCards.slice();
    rec.winners = (winnersList || []).map((w) => ({
      playerId: w.playerId,
      name: w.name,
      avatar: w.avatar,
      amount: w.amount,
      handNameTh: w.handNameTh || ''
    }));

    for (const hp of rec.players) {
      const liveP = this.getPlayerById(hp.id);
      const won = winMap.get(hp.id) || 0;
      const totalBet = liveP ? liveP.totalBet : hp.totalBet;
      hp.totalBet = totalBet;
      hp.won = won;
      hp.net = won - totalBet;
      hp.isWinner = won > 0;
      if (liveP) {
        hp.folded = liveP.folded;
        hp.allIn = liveP.allIn;
        hp.shownPublicly = Boolean(liveP.revealedCards || liveP.shownAtShowdown);
        hp.mucked = Boolean(liveP.muckedAtShowdown && !liveP.revealedCards);
      }
      const sd = showdownHands && showdownHands[hp.id];
      if (sd && sd.nameTh) {
        hp.handNameTh = sd.nameTh;
      }
    }

    this.handHistory.unshift(rec);
    if (this.handHistory.length > 30) {
      this.handHistory.length = 30;
    }
    this.currentHandRecord = null;
  }

  /**
   * Returns sanitized street-by-street Hand History for a specific viewer.
   * NEVER leaks hidden/mucked opponent hole cards!
   */
  getHandHistoryFor(viewerId = null) {
    const rawList = [];
    if (this.currentHandRecord && this.isHandActive()) {
      rawList.push(this.currentHandRecord);
    }
    rawList.push(...this.handHistory);

    return rawList.map((rec) => {
      const sanitizedPlayers = rec.players.map((hp) => {
        const isSelf = Boolean(viewerId && hp.id === viewerId);
        const liveRunoutShown = rec.resultType === 'in_progress' && this.isRunout && !hp.folded;
        const canSeeCards = isSelf || hp.shownPublicly || liveRunoutShown;
        return {
          id: hp.id,
          name: hp.name,
          avatar: hp.avatar,
          seatIndex: hp.seatIndex,
          pos: hp.pos,
          isDealer: hp.isDealer,
          startChips: hp.startChips,
          totalBet: hp.totalBet,
          won: hp.won,
          net: hp.net,
          folded: hp.folded,
          allIn: hp.allIn,
          shownPublicly: canSeeCards && !isSelf ? true : hp.shownPublicly,
          mucked: hp.mucked,
          isWinner: hp.isWinner,
          handNameTh: canSeeCards ? hp.handNameTh : '',
          holeCards: canSeeCards ? hp.holeCards : null
        };
      });

      return {
        handNumber: rec.handNumber,
        timestamp: rec.timestamp,
        blinds: rec.blinds,
        dealerSeat: rec.dealerSeat,
        resultType: rec.resultType,
        totalPot: rec.totalPot,
        board: rec.board,
        players: sanitizedPlayers,
        streets: rec.streets,
        winners: rec.winners
      };
    });
  }

  forceFoldCurrentPlayer() {
    if (!this.isHandActive() || this.currentTurnSeat === -1) {
      return { ok: false, error: 'ไม่มีผู้เล่นที่รอเดินอยู่' };
    }
    const p = this.getPlayerBySeat(this.currentTurnSeat);
    if (!p) return { ok: false, error: 'ไม่พบผู้เล่น' };
    const valid = this.getValidActions(p.id);
    if (valid && valid.canCheck) {
      return this.handleAction(p.id, 'check');
    }
    return this.handleAction(p.id, 'fold');
  }

  getSettlement() {
    return calculateSettlement(this.players);
  }

  /**
   * Builds a sanitized state snapshot tailored for a specific viewer.
   * If viewerId is null (Table View / spectator), NEVER exposes private hole cards
   * until showdown (or runout / voluntarily revealed).
   */
  getStateFor(viewerId = null) {
    const playersView = this.players.map((p) => {
      const isSelf = viewerId && p.id === viewerId;
      const shownPublicly =
        p.revealedCards ||
        (this.isRunout && p.inHand && !p.folded) ||
        (this.phase === 'showdown' && p.shownAtShowdown);
      const shouldShowCards = p.holeCards.length === 2 && (isSelf || shownPublicly);

      return {
        id: p.id,
        name: p.name,
        avatar: p.avatar,
        seatIndex: p.seatIndex,
        chips: p.chips,
        totalBuyIn: p.totalBuyIn,
        buyIns: p.buyIns || [{ id: 'bi-1', amount: p.totalBuyIn, round: 1, type: 'initial' }],
        connected: p.connected,
        sittingOut: p.sittingOut,
        inHand: p.inHand,
        folded: p.folded,
        mucked: Boolean(this.phase === 'showdown' && p.muckedAtShowdown && !p.revealedCards),
        allIn: p.allIn,
        currentBet: p.currentBet,
        totalBet: p.totalBet,
        lastAction: p.lastAction,
        hasCards: p.holeCards.length === 2,
        holeCards: shouldShowCards ? p.holeCards : null,
        revealedCards: p.revealedCards,
        isDealer: p.seatIndex === this.dealerSeat,
        isSB: p.seatIndex === this.sbSeat && this.phase !== 'waiting',
        isBB: p.seatIndex === this.bbSeat && this.phase !== 'waiting',
        isTurn: p.seatIndex === this.currentTurnSeat && this.isHandActive() && !this.isRunout && !this.isDealing,
        equityPct: this.runoutEquity && typeof this.runoutEquity[p.id] === 'number' ? this.runoutEquity[p.id] : null,
        outsInfo: this.runoutOuts && this.runoutOuts[p.id] ? this.runoutOuts[p.id] : null
      };
    });

    // Sanitize showdownHands so auto-mucked losing hands are never leaked to other viewers
    let sanitizedLastHandResult = this.lastHandResult;
    if (this.lastHandResult && this.lastHandResult.showdownHands) {
      const visibleHands = {};
      for (const p of this.players) {
        const handInfo = this.lastHandResult.showdownHands[p.id];
        if (!handInfo) continue;
        if (p.shownAtShowdown || p.revealedCards || (viewerId && p.id === viewerId)) {
          visibleHands[p.id] = handInfo;
        }
      }
      sanitizedLastHandResult = { ...this.lastHandResult, showdownHands: visibleHands };
    }

    const viewer = viewerId ? this.getPlayerById(viewerId) : null;
    const myHandHint =
      viewer && viewer.inHand && !viewer.folded && viewer.holeCards.length === 2
        ? describePlayerHand(viewer.holeCards, this.communityCards)
        : null;

    return {
      roomCode: this.roomCode,
      hostId: this.hostId,
      config: { ...this.config },
      phase: this.phase,
      handNumber: this.handNumber,
      communityCards: this.communityCards,
      pots: this.pots,
      totalPot: this.getTotalPot(),
      currentStreetBet: this.currentStreetBet,
      dealerSeat: this.dealerSeat,
      currentTurnSeat: this.currentTurnSeat,
      isRunout: this.isRunout,
      isDealing: this.isDealing,
      dealUntil: this.dealUntil,
      runoutEquity: this.runoutEquity,
      runoutOuts: this.runoutOuts,
      riverSqueeze: this.riverSqueeze,
      turnDeadline: this.turnDeadline,
      nextHandAt: this.nextHandAt,
      serverNow: Date.now(),
      paidTransfers: Array.from(this.paidTransfers),
      pendingRebuys: this.pendingRebuys.slice(),
      players: playersView,
      validActions: viewerId ? this.getValidActions(viewerId) : null,
      myHandHint,
      lastHandResult: sanitizedLastHandResult,
      handHistoryCount: this.handHistory.length + (this.currentHandRecord && this.isHandActive() ? 1 : 0),
      actionLog: this.actionLog.slice(0, 12),
      lastEvent: this.lastEvent,
      eligibleForNextHand: this.getEligiblePlayersForNewHand().length,
      settlement: this.getSettlement()
    };
  }
}

function clampInt(value, min, max, fallback) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function clampTurnTime(value) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.max(10, Math.min(180, n));
}

function clampChipRate(value) {
  if (value === undefined || value === null || value === '') return 1;
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.min(1000, Math.round(n * 10000) / 10000);
}

module.exports = { PokerTable, MAX_SEATS, AVATARS };
