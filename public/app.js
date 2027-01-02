(() => {
  const AVATARS = ['av-1', 'av-2', 'av-3', 'av-4', 'av-5', 'av-6', 'av-7', 'av-8'];
  const SUIT_SYMBOLS = { s: '♠', h: '♥', d: '♦', c: '♣' };
  const RANK_LABELS = {
    2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8', 9: '9', 10: '10',
    11: 'J', 12: 'Q', 13: 'K', 14: 'A'
  };

  // N8-style clockwise seat, bet-chip (bx, by) & dealer-puck (dx, dy) positions around vertical portrait oval (1..8 opponents)
  // Opponents straddle the OUTER brown wooden rail (x ~ 0% / 100%, top y ~ 1-2%), leaving the green felt wide open for board cards & chips!
  const N8_SEAT_LAYOUTS = {
    1: [
      { x: 50, y: 2, bx: 50, by: 20, dx: 33, dy: 11 }
    ],
    2: [
      { x: 3, y: 21, bx: 19, by: 26, dx: 22, dy: 16 },
      { x: 97, y: 21, bx: 81, by: 26, dx: 78, dy: 16 }
    ],
    3: [
      { x: 0, y: 72, bx: 18, by: 69, dx: 19, dy: 79 },
      { x: 50, y: 2, bx: 50, by: 20, dx: 33, dy: 11 },
      { x: 100, y: 72, bx: 82, by: 69, dx: 81, dy: 79 }
    ],
    4: [
      { x: 0, y: 73, bx: 18, by: 70, dx: 19, dy: 80 },
      { x: 5, y: 17, bx: 21, by: 24, dx: 23, dy: 14 },
      { x: 95, y: 17, bx: 79, by: 24, dx: 77, dy: 14 },
      { x: 100, y: 73, bx: 82, by: 70, dx: 81, dy: 80 }
    ],
    5: [
      { x: 0, y: 74, bx: 18, by: 70, dx: 20, dy: 81 },
      { x: 0, y: 22, bx: 18, by: 26, dx: 20, dy: 17 },
      { x: 50, y: 1, bx: 50, by: 20, dx: 33, dy: 11 },
      { x: 100, y: 22, bx: 82, by: 26, dx: 80, dy: 17 },
      { x: 100, y: 74, bx: 82, by: 70, dx: 80, dy: 81 }
    ],
    6: [
      { x: 2, y: 75, bx: 19, by: 71, dx: 21, dy: 81 },
      { x: -1, y: 26, bx: 17.5, by: 30, dx: 19, dy: 21 },
      { x: 27, y: 4, bx: 28, by: 20, dx: 42, dy: 11 },
      { x: 73, y: 4, bx: 72, by: 20, dx: 58, dy: 11 },
      { x: 101, y: 26, bx: 82.5, by: 30, dx: 81, dy: 21 },
      { x: 98, y: 75, bx: 81, by: 71, dx: 79, dy: 81 }
    ],
    7: [
      { x: 4, y: 76, bx: 20, by: 72, dx: 22, dy: 82 },
      { x: -1, y: 32, bx: 18, by: 37, dx: 19, dy: 45 },
      { x: 18, y: 7, bx: 23, by: 23, dx: 33, dy: 18 },
      { x: 50, y: 1, bx: 50, by: 20, dx: 35, dy: 10 },
      { x: 82, y: 7, bx: 77, by: 23, dx: 67, dy: 18 },
      { x: 101, y: 32, bx: 82, by: 37, dx: 81, dy: 45 },
      { x: 96, y: 76, bx: 80, by: 72, dx: 78, dy: 82 }
    ],
    8: [
      { x: 15, y: 83, bx: 33, by: 79, dx: 39, dy: 86 },
      { x: -1, y: 60, bx: 18, by: 65.5, dx: 18, dy: 72 },
      { x: -1, y: 26, bx: 17.5, by: 30, dx: 18, dy: 20 },
      { x: 27, y: 4, bx: 28, by: 20, dx: 42, dy: 11 },
      { x: 73, y: 4, bx: 72, by: 20, dx: 58, dy: 11 },
      { x: 101, y: 26, bx: 82.5, by: 30, dx: 82, dy: 20 },
      { x: 101, y: 60, bx: 82, by: 65.5, dx: 82, dy: 72 },
      { x: 85, y: 83, bx: 67, by: 79, dx: 61, dy: 86 }
    ]
  };

  // Authentic Natural8 / GGPoker Desktop Client true-ellipse seat coordinates (1..8 opponents)
  const N8_DESKTOP_SEAT_LAYOUTS = {
    1: [
      { x: 50, y: 2, bx: 50, by: 22, dx: 41, dy: 14 }
    ],
    2: [
      { x: 16, y: 18, bx: 24, by: 30, dx: 27, dy: 21 },
      { x: 84, y: 18, bx: 76, by: 30, dx: 73, dy: 21 }
    ],
    3: [
      { x: 1, y: 50, bx: 12, by: 52, dx: 12, dy: 63 },
      { x: 50, y: 2, bx: 50, by: 22, dx: 41, dy: 14 },
      { x: 99, y: 50, bx: 88, by: 52, dx: 88, dy: 63 }
    ],
    4: [
      { x: 11, y: 78, bx: 19, by: 70, dx: 24, dy: 79 },
      { x: 14, y: 20, bx: 21, by: 31, dx: 25, dy: 22 },
      { x: 86, y: 20, bx: 79, by: 31, dx: 75, dy: 22 },
      { x: 89, y: 78, bx: 81, by: 70, dx: 76, dy: 79 }
    ],
    5: [
      { x: 9, y: 76, bx: 17.5, by: 69, dx: 22, dy: 78 },
      { x: 9, y: 22, bx: 17.5, by: 33, dx: 21, dy: 24 },
      { x: 50, y: 1, bx: 50, by: 22, dx: 41, dy: 13 },
      { x: 91, y: 22, bx: 82.5, by: 33, dx: 79, dy: 24 },
      { x: 91, y: 76, bx: 82.5, by: 69, dx: 78, dy: 78 }
    ],
    6: [
      { x: 14, y: 81, bx: 22, by: 73, dx: 26, dy: 82 },
      { x: 1, y: 46, bx: 11, by: 49, dx: 11, dy: 60 },
      { x: 29, y: 6, bx: 32.5, by: 24, dx: 40, dy: 15 },
      { x: 71, y: 6, bx: 67.5, by: 24, dx: 60, dy: 15 },
      { x: 99, y: 46, bx: 89, by: 49, dx: 89, dy: 60 },
      { x: 86, y: 81, bx: 78, by: 73, dx: 74, dy: 82 }
    ],
    7: [
      { x: 14, y: 82, bx: 22, by: 73, dx: 26, dy: 82 },
      { x: 1, y: 48, bx: 11, by: 51, dx: 11, dy: 62 },
      { x: 21, y: 10, bx: 25, by: 26, dx: 31, dy: 18 },
      { x: 50, y: 1, bx: 50, by: 22, dx: 41, dy: 13 },
      { x: 79, y: 10, bx: 75, by: 26, dx: 69, dy: 18 },
      { x: 99, y: 48, bx: 89, by: 51, dx: 89, dy: 62 },
      { x: 86, y: 82, bx: 78, by: 73, dx: 74, dy: 82 }
    ],
    8: [
      { x: 17, y: 85, bx: 24, by: 74, dx: 29, dy: 83 },
      { x: 1, y: 55, bx: 11.5, by: 56, dx: 11.5, dy: 67 },
      { x: 11, y: 19, bx: 19.5, by: 31, dx: 22, dy: 22 },
      { x: 35, y: 3, bx: 36, by: 22, dx: 43, dy: 14 },
      { x: 65, y: 3, bx: 64, by: 22, dx: 57, dy: 14 },
      { x: 89, y: 19, bx: 80.5, by: 31, dx: 78, dy: 22 },
      { x: 99, y: 55, bx: 88.5, by: 56, dx: 88.5, dy: 67 },
      { x: 83, y: 85, bx: 76, by: 74, dx: 71, dy: 83 }
    ]
  };

  function isDesktopLayout() {
    return window.innerWidth >= 769;
  }

  function applyCardFront(front) {
    const valid = ['classic4', 'full4', 'classic2', 'jumbo4', 'dark4'].includes(front) ? front : 'classic4';
    const deckColors = valid === 'classic2' ? '2color' : '4color';
    document.body.setAttribute('data-deck', deckColors);
    document.body.setAttribute('data-card-front', valid);
    localStorage.setItem('party_poker_card_front', valid);
    localStorage.setItem('party_poker_deck', deckColors);
    const pills = $('card-front-pills');
    if (pills) {
      pills.querySelectorAll('.card-style-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.front === valid);
      });
    }
  }

  function applyCardBack(back) {
    const valid = ['blue', 'crimson', 'gold', 'emerald', 'royal'].includes(back) ? back : 'blue';
    document.body.setAttribute('data-card-back', valid);
    localStorage.setItem('party_poker_card_back', valid);
    const pills = $('card-back-pills');
    if (pills) {
      pills.querySelectorAll('.card-style-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.back === valid);
      });
    }
  }

  function applyTableTheme(theme) {
    const valid = ['green', 'blue', 'carbon'].includes(theme) ? theme : 'green';
    document.body.setAttribute('data-theme', valid);
    localStorage.setItem('party_poker_theme', valid);
    const pills = $('theme-pills');
    if (pills) {
      pills.querySelectorAll('.opt-pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.theme === valid);
      });
    }
  }

  function avatarSrc(id) {
    const valid = AVATARS.includes(id) ? id : 'av-1';
    return `/avatars/${valid}.svg`;
  }

  // Persistent Player ID so mobile lock/refresh seamlessly reconnects
  let myPlayerId = localStorage.getItem('party_poker_pid');
  if (!myPlayerId) {
    myPlayerId = (window.crypto && crypto.randomUUID)
      ? crypto.randomUUID()
      : 'p-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem('party_poker_pid', myPlayerId);
  }

  let lobbyTab = 'join'; // 'join' | 'create'
  let lobbyMode = 'player'; // 'player' | 'table'
  const storedAv = localStorage.getItem('party_poker_avatar');
  let selectedAvatar = AVATARS.includes(storedAv) ? storedAv : AVATARS[0];

  // Option & Buy-in / Blinds sync state
  let selectedBuyIn = 1000;
  let selectedBlindPaceBBs = 50; // 100 (deep) | 50 (standard) | 25 (fast) | null (manual)
  let selectedTurnTimeSec = 30; // default 30s countdown (can be set to 0 / 30 / 45 / 60)
  let selectedRebuy = 1000;
  let customRebuyMode = false;
  let lobbyChipRate = 1; // default 1 chip = 1 Baht
  let selectedRatePreset = '1'; // '1' | '0.1' | '0.2' | '0' | 'custom'
  let settleTab = 'banker'; // 'banker' | 'direct'

  // Wake Lock & Shot Clock client state
  let wakeLockSentinel = null;
  let serverClockOffsetMs = 0; // serverNow - Date.now()
  let lastTickSecond = null;

  async function acquireWakeLock() {
    if (!('wakeLock' in navigator) || wakeLockSentinel) return;
    try {
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', () => {
        wakeLockSentinel = null;
      });
    } catch (_) {}
  }

  async function releaseWakeLock() {
    if (!wakeLockSentinel) return;
    try {
      await wakeLockSentinel.release();
    } catch (_) {}
    wakeLockSentinel = null;
  }

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && currentRoomCode) {
      acquireWakeLock();
    }
  });

  function snapSmallBlind(rawSb) {
    if (rawSb < 1) return 1;
    if (rawSb < 10) return Math.round(rawSb);
    if (rawSb < 50) return Math.round(rawSb / 5) * 5;
    if (rawSb < 200) return Math.round(rawSb / 10) * 10;
    if (rawSb < 1000) return Math.round(rawSb / 25) * 25;
    return Math.round(rawSb / 50) * 50;
  }

  function computeBlindPair(buyIn, targetBBs) {
    const safeBuyIn = Math.max(50, Math.round(Number(buyIn) || 1000));
    const maxSb = Math.max(1, Math.floor(safeBuyIn / 10)); // keeps BB <= buyIn / 5
    const rawSb = safeBuyIn / (targetBBs * 2);
    const sb = Math.min(maxSb, Math.max(1, snapSmallBlind(rawSb)));
    return { sb, bb: sb * 2 };
  }

  function updateLobbyBuyInBaht() {
    const el = $('lobby-buyin-baht');
    if (!el) return;
    const chips = Math.max(50, Math.round(Number($('input-buyin').value) || selectedBuyIn || 1000));
    if (!lobbyChipRate) {
      el.textContent = `${fmt(chips)} ชิป (ไม่คิดเป็นบาท)`;
    } else {
      const baht = Math.round(chips * lobbyChipRate * 100) / 100;
      el.textContent = `${fmt(chips)} ชิป = ${baht.toLocaleString('th-TH')} ฿`;
    }
  }

  function updateDepthBadge() {
    updateLobbyBuyInBaht();
  }

  function syncBlindsFromBuyIn(buyIn, applyToInputs = true) {
    const safeBuyIn = Math.max(50, Math.round(Number(buyIn) || 1000));
    selectedBuyIn = safeBuyIn;

    // Highlight matching quick-fill pill
    $('buyin-pills').querySelectorAll('.opt-pill').forEach((p) => {
      p.classList.toggle('active', Number(p.dataset.val) === safeBuyIn);
    });

    // Update all 3 proportional blind pace pills dynamically
    $('blinds-pace-pills').querySelectorAll('.blind-pill').forEach((pill) => {
      const targetBBs = Number(pill.dataset.bbs) || 50;
      const { sb, bb } = computeBlindPair(safeBuyIn, targetBBs);
      pill.dataset.sb = sb;
      pill.dataset.bb = bb;
      const main = pill.querySelector('[data-pair]');
      if (main) main.textContent = `${fmt(sb)} / ${fmt(bb)}`;
      pill.classList.toggle('active', selectedBlindPaceBBs === targetBBs);
    });

    if (applyToInputs) {
      const pace = selectedBlindPaceBBs || 50;
      const { sb, bb } = computeBlindPair(safeBuyIn, pace);
      $('input-sb').value = sb;
      $('input-bb').value = bb;
      updateDepthBadge(safeBuyIn, bb);
    } else {
      updateDepthBadge(safeBuyIn, $('input-bb').value);
    }
  }

  let currentRoomCode = null;
  let currentMode = null; // 'player' | 'table'
  let tableState = null;
  let serverPublicOrigin = window.location.origin;
  let cachedQrRoom = null;
  let cachedQrDataUrl = '';
  let cachedJoinUrl = '';

  let raisePanelOpen = false;
  let currentRaisePresetTargets = {};
  let queuedPreAction = null; // null | 'check_fold'
  let preActionTimer = null;
  let lastPreActionHand = 0;
  let lastPreActionPhase = '';
  let lastPremiumChimeHand = 0;
  let lastEventSeq = 0;
  let toastTimer = null;

  function fmtAmt(chips) {
    return fmt(chips);
  }

  function formatActionTag(p) {
    if (!p.lastAction) return null;
    const act = p.lastAction.toUpperCase();
    if (act.startsWith('SB ') || act.startsWith('BB ')) return null;
    if (p.allIn || act.includes('ALL-IN')) return { text: 'เทหน้าตัก', cls: 'act-allin' };
    if (p.folded || act === 'FOLD') return { text: 'หมอบ', cls: 'act-fold' };
    if (act === 'CHECK') return { text: 'ผ่าน', cls: 'act-check' };
    if (act.startsWith('CALL')) return { text: 'ตาม', cls: 'act-call' };
    if (act.startsWith('RAISE')) return { text: 'เกทับ', cls: 'act-raise' };
    if (act.startsWith('BET')) return { text: 'ลงชิป', cls: 'act-raise' };
    return { text: p.lastAction, cls: '' };
  }

  function renderBetChipHtml(amount, isAllIn, posStyle = '', state = tableState, isPop = false, extraCls = '') {
    if (!amount || amount <= 0) return '';
    const bb = (state && state.config && state.config.bigBlind) || 20;
    const chipId = isAllIn ? '#chip-red' : (amount >= bb * 2.5 ? '#chip-stack' : '#chip-gold');
    return `
      <div class="n8-bet-pill${isAllIn ? ' is-allin' : ''}${isPop ? ' bet-pop' : ''}${extraCls ? ` ${extraCls}` : ''}"${posStyle ? ` style="${posStyle}"` : ''}>
        <span class="n8-chip-stack"><svg style="width:28px;height:28px;"><use href="${chipId}"/></svg></span>
        <span class="n8-bet-val">${fmt(amount)}</span>
      </div>
    `;
  }

  const socket = io({
    reconnection: true,
    reconnectionDelay: 800,
    reconnectionAttempts: Infinity
  });

  const unlockAudioOnce = () => {
    if (window.pokerSfx) window.pokerSfx.unlock();
  };
  document.addEventListener('pointerdown', unlockAudioOnce, { passive: true });
  document.addEventListener('touchstart', unlockAudioOnce, { passive: true });

  const $ = (id) => document.getElementById(id);
  const fmt = (n) => Number(n || 0).toLocaleString('th-TH');

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(msg, duration = 2600) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), duration);
  }

  function showScreen(name) {
    $('lobby-screen').classList.toggle('hidden', name !== 'lobby');
    $('player-screen').classList.toggle('hidden', name !== 'player');
    $('table-screen').classList.toggle('hidden', name !== 'table');
  }

  function openModal(id) {
    $(id).classList.remove('hidden');
  }

  function closeModal(id) {
    $(id).classList.add('hidden');
  }

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => closeModal(btn.dataset.closeModal));
  });
  document.querySelectorAll('.modal-backdrop').forEach((backdrop) => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) backdrop.classList.add('hidden');
    });
  });

  // ==================== INIT LOBBY ====================
  function initLobby() {
    fetch('/api/server-info')
      .then((r) => r.json())
      .then((info) => {
        if (info && info.publicOrigin) {
          serverPublicOrigin = info.publicOrigin;
        }
      })
      .catch(() => {});

    $('input-name').value = localStorage.getItem('party_poker_name') || '';
    $('selected-avatar-preview').src = avatarSrc(selectedAvatar);

    // Render portrait avatar picker
    const picker = $('avatar-picker');
    picker.innerHTML = '';
    AVATARS.forEach((avId) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'avatar-choice' + (avId === selectedAvatar ? ' selected' : '');
      b.setAttribute('aria-label', avId);
      b.innerHTML = `<img src="${avatarSrc(avId)}" alt="${avId}" />`;
      b.addEventListener('click', () => {
        selectedAvatar = avId;
        localStorage.setItem('party_poker_avatar', avId);
        $('selected-avatar-preview').src = avatarSrc(avId);
        picker.querySelectorAll('.avatar-choice').forEach((x) => x.classList.remove('selected'));
        b.classList.add('selected');
      });
      picker.appendChild(b);
    });

    // Buy-in direct input + quick-fill pills (auto-syncs Blinds!)
    $('input-buyin').addEventListener('input', (e) => {
      const raw = Number(e.target.value);
      if (Number.isFinite(raw) && raw >= 50) {
        if (!selectedBlindPaceBBs) selectedBlindPaceBBs = 50;
        syncBlindsFromBuyIn(raw, true);
      }
    });

    $('buyin-pills').querySelectorAll('.opt-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const val = Number(pill.dataset.val) || 1000;
        $('input-buyin').value = val;
        if (!selectedBlindPaceBBs) selectedBlindPaceBBs = 50;
        syncBlindsFromBuyIn(val, true);
      });
    });

    // Proportional Blinds pace pills
    $('blinds-pace-pills').querySelectorAll('.blind-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        selectedBlindPaceBBs = Number(pill.dataset.bbs) || 50;
        const curBuyIn = Math.max(50, Number($('input-buyin').value) || selectedBuyIn);
        syncBlindsFromBuyIn(curBuyIn, true);
      });
    });

    // Direct SB / BB manual override (SB auto-updates BB = 2*SB)
    $('input-sb').addEventListener('input', () => {
      selectedBlindPaceBBs = null;
      $('blinds-pace-pills').querySelectorAll('.blind-pill').forEach((x) => x.classList.remove('active'));
      const sb = Math.max(1, Math.round(Number($('input-sb').value) || 1));
      $('input-bb').value = sb * 2;
      updateDepthBadge($('input-buyin').value, sb * 2);
    });

    $('input-bb').addEventListener('input', () => {
      selectedBlindPaceBBs = null;
      $('blinds-pace-pills').querySelectorAll('.blind-pill').forEach((x) => x.classList.remove('active'));
      updateDepthBadge($('input-buyin').value, $('input-bb').value);
    });

    syncBlindsFromBuyIn(1000, true);

    // Shot Clock pills in Create Room
    $('timer-pills').querySelectorAll('.opt-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        $('timer-pills').querySelectorAll('.opt-pill').forEach((x) => x.classList.remove('active'));
        pill.classList.add('active');
        selectedTurnTimeSec = Number(pill.dataset.sec) || 0;
      });
    });

    // Shot Clock pills in Host Menu
    $('host-timer-pills').querySelectorAll('.opt-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        const sec = Number(pill.dataset.sec) || 0;
        socket.emit('host_update_config', { roomCode: currentRoomCode, config: { turnTimeSeconds: sec } }, (res) => {
          if (!res?.ok) showToast(res?.error || 'ตั้งค่าเวลาไม่ได้');
          else showToast(sec > 0 ? `เปิดจับเวลาต่อตา ${sec} วินาที` : 'ปิดตัวนับเวลาต่อตาแล้ว');
        });
      });
    });

    // Rebuy modal pills
    $('rebuy-pills').querySelectorAll('.opt-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        $('rebuy-pills').querySelectorAll('.opt-pill').forEach((x) => x.classList.remove('active'));
        pill.classList.add('active');
        if (pill.dataset.val === 'custom') {
          customRebuyMode = true;
          $('rebuy-custom-wrap').classList.remove('hidden');
          $('input-rebuy-amount').focus();
        } else {
          customRebuyMode = false;
          selectedRebuy = Number(pill.dataset.val) || 1000;
          $('rebuy-custom-wrap').classList.add('hidden');
        }
      });
    });

    // Lobby chip rate pills (default 1 chip = 1 Baht)
    if ($('lobby-rate-pills')) {
      $('lobby-rate-pills').querySelectorAll('.opt-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          $('lobby-rate-pills').querySelectorAll('.opt-pill').forEach((x) => x.classList.remove('active'));
          pill.classList.add('active');
          lobbyChipRate = Number(pill.dataset.rate) || 0;
          updateLobbyBuyInBaht();
        });
      });
    }
    updateLobbyBuyInBaht();

    // Settlement tabs (Banker Pool vs Direct Transfer)
    const setSettleTab = (tab) => {
      settleTab = tab === 'direct' ? 'direct' : 'banker';
      $('settle-tab-banker').classList.toggle('active', settleTab === 'banker');
      $('settle-tab-direct').classList.toggle('active', settleTab === 'direct');
      $('settle-panel-banker').classList.toggle('hidden', settleTab !== 'banker');
      $('settle-panel-direct').classList.toggle('hidden', settleTab !== 'direct');
    };
    $('settle-tab-banker').addEventListener('click', () => setSettleTab('banker'));
    $('settle-tab-direct').addEventListener('click', () => setSettleTab('direct'));

    // Settlement rate pills (Host changes sync to whole room!)
    $('rate-pills').querySelectorAll('.opt-pill').forEach((pill) => {
      pill.addEventListener('click', () => {
        $('rate-pills').querySelectorAll('.opt-pill').forEach((x) => x.classList.remove('active'));
        pill.classList.add('active');
        selectedRatePreset = pill.dataset.rate;
        $('rate-custom-wrap').classList.toggle('hidden', selectedRatePreset !== 'custom');
        const newRate = getBahtPerChip();
        if (tableState && tableState.hostId === myPlayerId && selectedRatePreset !== 'custom') {
          socket.emit('host_update_config', { roomCode: currentRoomCode, config: { chipRate: newRate } }, () => {});
        }
        renderSettlementModal(tableState);
      });
    });

    // Check URL ?room=XXXX or ?demo=9 (supports 2..9 players)
    const params = new URLSearchParams(window.location.search);
    const urlRoom = (params.get('room') || '').trim().toUpperCase();
    const rawDemo = params.get('demo');
    const urlDemoMode = params.get('mode') === 'table' ? 'table' : 'player';
    let autoDemoSeats = 0;
    if (rawDemo !== null) {
      const parsed = Number(rawDemo);
      autoDemoSeats = Number.isFinite(parsed) && parsed >= 2 ? Math.min(9, Math.round(parsed)) : 9;
    }

    if (urlRoom && !autoDemoSeats) {
      $('input-room-code').value = urlRoom;
      setLobbyTab('join');
    }

    // Reconnect banner if previous room is still alive (skip when launching a demo link)
    if (!autoDemoSeats) {
      try {
        const savedSession = JSON.parse(localStorage.getItem('party_poker_session') || 'null');
        if (savedSession && savedSession.roomCode && (!urlRoom || urlRoom === savedSession.roomCode)) {
          fetch(`/api/rooms/${encodeURIComponent(savedSession.roomCode)}`)
            .then((r) => (r.ok ? r.json() : null))
            .then((roomInfo) => {
              if (roomInfo && roomInfo.exists) {
                $('reconnect-info').textContent = `ห้อง ${savedSession.roomCode} • ${savedSession.mode === 'table' ? 'จอกลางโต๊ะ' : savedSession.name}`;
                $('reconnect-banner').classList.remove('hidden');
              } else {
                localStorage.removeItem('party_poker_session');
              }
            })
            .catch(() => {});
        }
      } catch (_) {}
    }

    if (autoDemoSeats) {
      const launchAutoDemo = () => {
        if (!currentRoomCode) startBotDemo(autoDemoSeats, urlDemoMode);
      };
      if (socket.connected) {
        launchAutoDemo();
      } else {
        socket.once('connect', launchAutoDemo);
      }
    }

    updateLobbyButtons();
    updateSfxButtons();
    const savedFront = localStorage.getItem('party_poker_card_front')
      || (localStorage.getItem('party_poker_deck') === '2color' ? 'classic2' : 'classic4');
    applyCardFront(savedFront);
    applyCardBack(localStorage.getItem('party_poker_card_back') || 'blue');
    applyTableTheme(localStorage.getItem('party_poker_theme') || 'green');

    $('theme-pills').querySelectorAll('.opt-pill').forEach((pill) => {
      pill.addEventListener('click', () => applyTableTheme(pill.dataset.theme));
    });
    if ($('card-front-pills')) {
      $('card-front-pills').querySelectorAll('.card-style-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (window.pokerSfx) window.pokerSfx.playUiClick();
          applyCardFront(btn.dataset.front);
        });
      });
    }
    if ($('card-back-pills')) {
      $('card-back-pills').querySelectorAll('.card-style-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (window.pokerSfx) window.pokerSfx.playUiClick();
          applyCardBack(btn.dataset.back);
        });
      });
    }
    if ($('input-sfx-vol')) {
      const pct = Math.round(((window.pokerSfx && window.pokerSfx.volume) ?? 0.42) * 100);
      $('input-sfx-vol').value = pct;
      if ($('sfx-vol-label')) $('sfx-vol-label').textContent = `${pct}%`;
      $('input-sfx-vol').addEventListener('input', (e) => {
        const v = Number(e.target.value) || 0;
        if ($('sfx-vol-label')) $('sfx-vol-label').textContent = `${v}%`;
        if (window.pokerSfx) window.pokerSfx.setVolume(v / 100);
      });
      $('input-sfx-vol').addEventListener('change', () => {
        if (window.pokerSfx) window.pokerSfx.playChip(2);
      });
    }

    $('btn-center-invite').addEventListener('click', openQrModal);
  }

  function setLobbyTab(tab) {
    lobbyTab = tab;
    $('tab-join').classList.toggle('active', tab === 'join');
    $('tab-create').classList.toggle('active', tab === 'create');
    $('room-code-field').classList.toggle('hidden', tab === 'create');
    $('create-config-fields').classList.toggle('hidden', tab === 'join');
    updateLobbyButtons();
  }

  function setLobbyMode(mode) {
    lobbyMode = mode;
    $('mode-player-btn').classList.toggle('active', mode === 'player');
    $('mode-table-btn').classList.toggle('active', mode === 'table');
    $('player-profile-section').classList.toggle('hidden', mode === 'table');
    updateLobbyButtons();
  }

  function updateLobbyButtons() {
    const btn = $('btn-enter-room');
    if (lobbyMode === 'table') {
      btn.textContent = lobbyTab === 'create' ? 'สร้างห้อง & เปิดจอกลางโต๊ะ' : 'เปิดจอกลางโต๊ะ';
    } else {
      btn.textContent = lobbyTab === 'create' ? 'สร้างห้อง & นั่งโต๊ะ' : 'เข้าร่วมโต๊ะ';
    }
  }

  $('tab-join').addEventListener('click', () => setLobbyTab('join'));
  $('tab-create').addEventListener('click', () => setLobbyTab('create'));
  $('mode-player-btn').addEventListener('click', () => setLobbyMode('player'));
  $('mode-table-btn').addEventListener('click', () => setLobbyMode('table'));

  function getLobbyConfig() {
    const startingChips = Math.max(50, Math.round(Number($('input-buyin').value) || selectedBuyIn || 1000));
    const sb = Math.max(1, Math.round(Number($('input-sb').value) || 10));
    const bb = Math.max(sb * 2, Math.round(Number($('input-bb').value) || sb * 2));
    return {
      startingChips,
      smallBlind: sb,
      bigBlind: bb,
      turnTimeSeconds: selectedTurnTimeSec,
      chipRate: lobbyChipRate,
      allowRebuy: true
    };
  }

  function saveSession(roomCode, mode, name) {
    localStorage.setItem(
      'party_poker_session',
      JSON.stringify({ roomCode, mode, name, avatar: selectedAvatar })
    );
  }

  function submitLobby() {
    unlockAudioOnce();
    const mode = lobbyMode;
    const name = $('input-name').value.trim();
    if (mode === 'player' && !name) {
      showToast('กรุณาใส่ชื่อเล่นก่อนครับ');
      $('input-name').focus();
      return;
    }
    if (name) localStorage.setItem('party_poker_name', name);

    if (lobbyTab === 'create') {
      const config = getLobbyConfig();
      socket.emit('create_room', { playerId: myPlayerId, name, avatar: selectedAvatar, config, mode }, (res) => {
        if (!res || !res.ok) {
          showToast(res?.error || 'สร้างห้องไม่สำเร็จ');
          return;
        }
        onEnteredRoom(res.roomCode, res.mode, name, res.state);
      });
    } else {
      const roomCode = $('input-room-code').value.trim().toUpperCase();
      if (!roomCode) {
        showToast('กรุณากรอกรหัสห้อง 4 ตัวอักษร');
        $('input-room-code').focus();
        return;
      }
      socket.emit('join_room', { roomCode, playerId: myPlayerId, name, avatar: selectedAvatar, mode }, (res) => {
        if (!res || !res.ok) {
          showToast(res?.error || 'เข้าห้องไม่สำเร็จ');
          return;
        }
        onEnteredRoom(res.roomCode, res.mode, name, res.state);
      });
    }
  }

  $('btn-enter-room').addEventListener('click', submitLobby);

  function startBotDemo(totalSeats = 6, modeOverride = null) {
    unlockAudioOnce();
    const seats = Math.max(2, Math.min(9, Math.round(Number(totalSeats) || 6)));
    const mode = modeOverride === 'table' || modeOverride === 'player' ? modeOverride : lobbyMode;
    const name = $('input-name').value.trim() || localStorage.getItem('party_poker_name') || 'คุณ';
    localStorage.setItem('party_poker_name', name);
    const config = getLobbyConfig();
    const botCount = mode === 'table' ? Math.min(8, seats) : Math.max(1, Math.min(8, seats - 1));
    socket.emit(
      'create_room',
      {
        playerId: myPlayerId,
        name,
        avatar: selectedAvatar,
        config,
        mode,
        botCount,
        autoStart: true
      },
      (res) => {
        if (!res || !res.ok) {
          showToast(res?.error || 'เริ่มห้องทดลองไม่สำเร็จ');
          return;
        }
        onEnteredRoom(res.roomCode, res.mode, name, res.state);
        showToast(`เริ่มโต๊ะทดลอง ${seats} คนกับบอทแล้ว!`);
      }
    );
  }

  $('btn-demo-bots').addEventListener('click', () => startBotDemo(6));

  function onEnteredRoom(roomCode, mode, name, initialState = null) {
    currentRoomCode = roomCode;
    currentMode = mode;
    saveSession(roomCode, mode, name);
    showScreen(mode === 'table' ? 'table' : 'player');
    acquireWakeLock();
    loadQrForRoom(roomCode);
    const st = initialState || (tableState && tableState.roomCode === roomCode ? tableState : null);
    if (st) {
      tableState = st;
      if (st.isDealing && st.handNumber > 0) {
        // Trigger the full clockwise deal -> flip -> betting animation on initial auto-start too!
        animState.handNumber = 0;
        animState.phase = 'waiting';
        animState.totalPot = 0;
        animState.dealerSeat = -1;
        animState.boardCount = 0;
        animState.wasMyTurn = false;
        animState.lastWinHand = 0;
        animState.playerBets.clear();
        animState.playerActions.clear();
        animState.playerFolded.clear();
        prepareDealStateBeforeRender(st);
        if (mode === 'table') renderTableView(st);
        else renderPlayerView(st);
        requestAnimationFrame(() => {
          if (tableState && tableState.handNumber === st.handNumber) {
            runStateTransitionAnimations(st);
            updateTurnCountdownUI();
          }
        });
      } else {
        animState.handNumber = st.handNumber || 0;
        animState.phase = st.phase || 'waiting';
        animState.totalPot = st.totalPot || 0;
        animState.dealerSeat = st.dealerSeat ?? -1;
        animState.boardCount = (st.communityCards || []).length;
        animState.wasMyTurn = Boolean(st.validActions);
        animState.lastWinHand = st.phase === 'showdown' ? st.handNumber : 0;
        animState.playerBets.clear();
        animState.playerActions.clear();
        animState.playerFolded.clear();
        (st.players || []).forEach((p) => {
          animState.playerBets.set(p.id, p.currentBet || 0);
          animState.playerActions.set(p.id, p.lastAction || '');
          animState.playerFolded.set(p.id, Boolean(p.folded));
        });
        if (mode === 'table') renderTableView(st);
        else renderPlayerView(st);
        updateTurnCountdownUI();
      }
    }
    try {
      const u = new URL(window.location.href);
      u.searchParams.delete('demo');
      u.searchParams.delete('mode');
      u.searchParams.set('room', roomCode);
      window.history.replaceState({}, '', u.toString());
    } catch (_) {}
  }

  $('btn-reconnect').addEventListener('click', () => {
    try {
      const s = JSON.parse(localStorage.getItem('party_poker_session') || 'null');
      if (!s) return;
      const av = AVATARS.includes(s.avatar) ? s.avatar : selectedAvatar;
      socket.emit(
        'join_room',
        { roomCode: s.roomCode, playerId: myPlayerId, name: s.name, avatar: av, mode: s.mode },
        (res) => {
          if (!res || !res.ok) {
            showToast(res?.error || 'ห้องเดิมปิดไปแล้ว');
            localStorage.removeItem('party_poker_session');
            $('reconnect-banner').classList.add('hidden');
            return;
          }
          onEnteredRoom(res.roomCode, res.mode, s.name, res.state);
        }
      );
    } catch (_) {}
  });

  $('btn-dismiss-reconnect').addEventListener('click', () => {
    localStorage.removeItem('party_poker_session');
    $('reconnect-banner').classList.add('hidden');
  });

  socket.on('connect', () => {
    if (currentRoomCode && currentMode) {
      const savedName = localStorage.getItem('party_poker_name') || '';
      socket.emit(
        'join_room',
        { roomCode: currentRoomCode, playerId: myPlayerId, name: savedName, avatar: selectedAvatar, mode: currentMode },
        (res) => {
          if (!res || !res.ok) {
            showToast('หลุดจากห้องเดิม กรุณาเข้าห้องใหม่');
            currentRoomCode = null;
            currentMode = null;
            showScreen('lobby');
          } else if (res.state) {
            tableState = res.state;
            if (currentMode === 'table') renderTableView(res.state);
            else renderPlayerView(res.state);
          }
        }
      );
    }
  });

  // ==================== QR CODE ====================
  async function loadQrForRoom(roomCode) {
    if (!roomCode) return;
    if (cachedQrRoom === roomCode && cachedQrDataUrl) {
      applyQrImages(roomCode, cachedQrDataUrl, cachedJoinUrl);
      return;
    }
    const joinUrl = `${serverPublicOrigin}/?room=${encodeURIComponent(roomCode)}`;
    cachedJoinUrl = joinUrl;
    try {
      const res = await fetch(`/api/qr?text=${encodeURIComponent(joinUrl)}`);
      const data = await res.json();
      if (data.dataUrl) {
        cachedQrRoom = roomCode;
        cachedQrDataUrl = data.dataUrl;
        applyQrImages(roomCode, data.dataUrl, joinUrl);
      }
    } catch (_) {}
  }

  function applyQrImages(roomCode, dataUrl, joinUrl) {
    $('modal-qr-img').src = dataUrl;
    $('modal-qr-code').textContent = roomCode;
    $('modal-qr-url').textContent = joinUrl;
    $('table-qr-img').src = dataUrl;
    $('table-qr-code').textContent = roomCode;
  }

  const openQrModal = () => {
    loadQrForRoom(currentRoomCode);
    openModal('modal-qr');
  };
  $('btn-room-qr').addEventListener('click', openQrModal);
  $('btn-table-qr').addEventListener('click', openQrModal);
  $('table-qr-corner').addEventListener('click', openQrModal);

  $('btn-copy-link').addEventListener('click', async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Party Poker ห้อง ${currentRoomCode}`,
          text: `มาเล่น Poker กัน รหัสห้อง: ${currentRoomCode}`,
          url: cachedJoinUrl
        });
        return;
      } catch (_) {}
    }
    try {
      await navigator.clipboard.writeText(cachedJoinUrl);
      showToast('คัดลอกลิงก์เข้าโต๊ะแล้ว');
    } catch (_) {
      showToast(`รหัสห้อง: ${currentRoomCode}`);
    }
  });

  // ==================== SFX ====================
  function updateSfxButtons() {
    const on = Boolean(window.pokerSfx && window.pokerSfx.enabled);
    const svg = `<svg class="ico"><use href="${on ? '#i-vol-on' : '#i-vol-off'}"/></svg>`;
    $('btn-sfx-toggle').innerHTML = svg;
    $('btn-table-sfx').innerHTML = svg;
    $('btn-sfx-toggle').classList.toggle('active', on);
    $('btn-table-sfx').classList.toggle('active', on);
  }

  const toggleSfx = () => {
    if (window.pokerSfx) window.pokerSfx.toggle();
    updateSfxButtons();
  };
  $('btn-sfx-toggle').addEventListener('click', toggleSfx);
  $('btn-table-sfx').addEventListener('click', toggleSfx);

  function processEventSound(state) {
    const ev = state.lastEvent;
    if (!ev || ev.seq <= lastEventSeq) return;
    lastEventSeq = ev.seq;

    const sfx = window.pokerSfx;
    if (!sfx) return;

    if (ev.type === 'deal' || ev.type === 'deal_and_turn') {
      const inHandCount = Math.max(2, (state.players || []).filter((p) => p.inHand).length || 2);
      const stepMs = inHandCount <= 3 ? 92 : (inHandCount <= 6 ? 74 : 58);
      sfx.playDealRiffle(inHandCount, stepMs);
    } else if (ev.type === 'deal_board') {
      const boardLen = (state.communityCards || []).length;
      if (state.isRunout) {
        if (boardLen === 3) {
          sfx.playPotSweep();
          setTimeout(() => sfx.playBoardFlip(3, true), 160);
        } else {
          sfx.playRunoutSuspense(boardLen === 5);
          setTimeout(() => sfx.playBoardFlip(1, true), boardLen === 5 ? 360 : 180);
        }
      } else {
        sfx.playPotSweep();
        setTimeout(() => sfx.playBoardFlip(boardLen === 3 ? 3 : 1, false), 170);
      }
    } else if (ev.type === 'squeeze_start') {
      sfx.playRunoutSuspense(true);
    } else if (ev.type === 'reveal') {
      sfx.playBoardFlip(1);
    } else if (ev.type === 'chips') {
      const actor = ev.playerId ? (state.players || []).find((p) => p.id === ev.playerId) : null;
      const isRaise = actor
        ? /^(BET|RAISE)/i.test(actor.lastAction || '')
        : (state.players || []).some((p) => /^(BET|RAISE)/i.test(p.lastAction || ''));
      sfx.playChip(isRaise ? 4 : 2);
    } else if (ev.type === 'allin') {
      sfx.playAllIn();
    } else if (ev.type === 'check') {
      sfx.playCheck();
    } else if (ev.type === 'fold') {
      sfx.playFold();
    } else if (ev.type === 'win') {
      // Win chime is triggered cleanly after showdown cards finish flipping (or immediately on fold win).
      if (!(state.lastHandResult && state.lastHandResult.type === 'showdown')) {
        sfx.playWin();
      }
    } else if (ev.type === 'rebuy_request') {
      if (state.hostId === myPlayerId) {
        sfx.playTurn();
        const reqP = (state.players || []).find((p) => p.id === ev.playerId);
        showToast(`${reqP ? reqP.name : 'เพื่อน'} ขอเติมชิป +${fmt(ev.amount)}`, 3600);
      }
    } else if (ev.type === 'rebuy_rejected') {
      if (ev.playerId === myPlayerId) {
        showToast('หัวหน้าห้องปฏิเสธคำขอเติมชิป', 3200);
      }
    }

    if (currentMode === 'player' && !state.isDealing && ev.turnPlayerId === myPlayerId) {
      setTimeout(() => sfx.playTurn(), 120);
    }
  }

  // ==================== CARD RENDERING (N8 CUSTOM VECTOR SVG SUITS + 4-COLOR) ====================
  // ==================== ANIMATION DIFF STATE & FX ENGINE ====================
  const animState = {
    handNumber: 0,
    phase: 'waiting',
    totalPot: 0,
    dealerSeat: -1,
    boardCount: 0,
    playerBets: new Map(),
    playerActions: new Map(),
    playerFolded: new Map(),
    revealedPlayers: new Set(),
    wasMyTurn: false,
    lastWinHand: 0,
    lastAllInEventSeq: 0,
    dealingHoleCards: false,
    showdownRevealingHand: 0,
    showdownHoldTimer: null,
    isDealSequenceActive: false,
    dealStage: 'done', // 'dealing' | 'flipping' | 'done'
    heroCard0Locked: false,
    heroCard1Locked: false,
    dealtSlots: new Map(), // playerId -> number of landed cards (0 | 1 | 2)
    dealTimers: []
  };

  function clearDealSequenceTimers() {
    while (animState.dealTimers.length) {
      clearTimeout(animState.dealTimers.pop());
    }
  }

  function getClockwiseDealOrder(state) {
    const active = (state && state.players ? state.players : [])
      .filter((p) => p.inHand)
      .slice()
      .sort((a, b) => a.seatIndex - b.seatIndex);
    if (active.length <= 1) return active;
    const dSeat = typeof state.dealerSeat === 'number' ? state.dealerSeat : -1;
    const afterIdx = active.findIndex((p) => p.seatIndex > dSeat);
    if (afterIdx <= 0) return active;
    return [...active.slice(afterIdx), ...active.slice(0, afterIdx)];
  }

  function prepareDealStateBeforeRender(state) {
    if (!state) return;
    const isNewHand = state.handNumber > animState.handNumber && state.handNumber > 0;
    if (isNewHand && state.isDealing) {
      clearDealSequenceTimers();
      animState.isDealSequenceActive = true;
      animState.dealStage = 'dealing';
      animState.dealingHoleCards = true;
      animState.heroCard0Locked = true;
      animState.heroCard1Locked = true;
      animState.dealtSlots.clear();
      for (const p of state.players || []) {
        if (p.inHand) animState.dealtSlots.set(p.id, 0);
      }
      return;
    }

    if (!state.isDealing && animState.isDealSequenceActive) {
      clearDealSequenceTimers();
      animState.isDealSequenceActive = false;
      animState.dealStage = 'done';
      animState.dealingHoleCards = false;
      animState.heroCard0Locked = false;
      animState.heroCard1Locked = false;
      animState.dealtSlots.clear();
    }
  }

  function getActiveFxLayer() {
    return currentMode === 'table' ? $('table-fx-layer') : $('mobile-fx-layer');
  }

  // Smooth rolling chip counter (GGPoker pot & stack count-up)
  function animateCounter(el, fromVal, toVal, duration = 320) {
    if (!el || fromVal === toVal) {
      if (el) el.textContent = fmt(toVal);
      return;
    }
    const start = performance.now();
    const diff = toVal - fromVal;
    const step = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = fmt(Math.round(fromVal + diff * eased));
      if (t < 1) requestAnimationFrame(step);
      else el.textContent = fmt(toVal);
    };
    requestAnimationFrame(step);
  }

  // Authentic Natural8 Clockwise Deal Sequence:
  // 1) Deal 2 rounds clockwise left of Dealer -> each seat's card appears as it lands
  // 2) After ALL cards land -> stagger-flip Hero's 2 hole cards open
  // 3) Server unlocks betting right after cards open!
  function spawnDealCardsToAll(state, seatMap) {
    const fx = getActiveFxLayer();
    const active = getClockwiseDealOrder(state);
    if (active.length === 0) return;

    const n = active.length;
    const stepMs = n <= 3 ? 92 : (n <= 6 ? 74 : 58);
    const flightMs = n <= 3 ? 260 : (n <= 6 ? 245 : 225);
    const dealFinishMs = Math.max(0, n * 2 - 1) * stepMs + flightMs;

    const rect = fx ? fx.getBoundingClientRect() : null;
    const canFly = Boolean(fx && rect && rect.width >= 20 && rect.height >= 20);
    const sx = canFly ? 0.5 * rect.width : 0;
    const sy = canFly ? 0.42 * rect.height : 0;

    let stepIdx = 0;
    for (let round = 0; round < 2; round++) {
      for (const p of active) {
        const coords = seatMap.get(p.id);
        const delay = stepIdx * stepMs;
        stepIdx++;

        if (canFly && coords) {
          const ex = (coords.seat.x / 100) * rect.width + (round === 0 ? -8 : 8);
          const ey = (coords.seat.y / 100) * rect.height;

          const cardEl = document.createElement('div');
          cardEl.className = 'fx-card';
          fx.appendChild(cardEl);

          const spin = (round === 0 ? -10 : 10) + (coords.seat.x < 50 ? -12 : 12);
          const anim = cardEl.animate(
            [
              { transform: `translate(${sx}px, ${sy}px) scale(0.42) rotate(0deg)`, opacity: 0.92 },
              { transform: `translate(${(sx + ex) / 2}px, ${(sy + ey) / 2 - 14}px) scale(0.92) rotate(${spin * 0.6}deg)`, opacity: 1, offset: 0.55 },
              { transform: `translate(${ex}px, ${ey}px) scale(0.84) rotate(${spin}deg)`, opacity: 0.05 }
            ],
            {
              duration: flightMs,
              delay,
              easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
              fill: 'forwards'
            }
          );
          anim.onfinish = () => cardEl.remove();
          animState.dealTimers.push(setTimeout(() => cardEl.remove(), flightMs + delay + 250));
        }

        // Reveal this player's 1st or 2nd landed card the exact moment the flying card arrives!
        const pid = p.id;
        const slotNum = round + 1;
        const landAt = Math.max(0, delay + flightMs - 25);
        animState.dealTimers.push(
          setTimeout(() => {
            if (!animState.isDealSequenceActive) return;
            animState.dealtSlots.set(pid, slotNum);
            if (currentMode === 'player' && pid === myPlayerId) {
              const heroCard = $(slotNum === 1 ? 'hole-flip-0' : 'hole-flip-1');
              if (heroCard) {
                heroCard.classList.remove('deal-hidden');
                heroCard.classList.remove('card-landed');
                void heroCard.offsetWidth;
                heroCard.classList.add('card-landed');
              }
            } else {
              const root = currentMode === 'table' ? $('table-screen') : $('player-screen');
              const seatCard = root && root.querySelector(
                `[data-pid="${pid}"] .n8-seat-cards > :nth-child(${slotNum}), [data-pid="${pid}"] .seat-mini-cards > :nth-child(${slotNum})`
              );
              if (seatCard) {
                seatCard.classList.remove('deal-hidden');
                seatCard.classList.remove('card-landed');
                void seatCard.offsetWidth;
                seatCard.classList.add('card-landed');
              }
            }
          }, landAt)
        );
      }
    }

    // Stage 2: Once ALL cards around the table have landed -> flip Hero's cards open cleanly!
    animState.dealTimers.push(
      setTimeout(() => {
        if (!animState.isDealSequenceActive) return;
        animState.dealStage = 'flipping';
        animState.dealtSlots.clear();
        document.querySelectorAll('.deal-hidden').forEach((el) => el.classList.remove('deal-hidden'));

        const statusPill = $('status-bar-pill');
        if (tableState && tableState.isDealing && statusPill && !statusPill.classList.contains('hidden')) {
          statusPill.textContent = 'กำลังเปิดไพ่...';
        }

        if (currentMode === 'player') {
          // Relaxed staggered 2-card reveal so you can enjoy seeing each card open!
          animState.heroCard0Locked = false;
          updatePeekVisual();
          if (window.pokerSfx) window.pokerSfx.playCard();

          animState.dealTimers.push(
            setTimeout(() => {
              animState.dealingHoleCards = false;
              animState.heroCard1Locked = false;
              updatePeekVisual();
              if (window.pokerSfx) window.pokerSfx.playCard();
            }, 180)
          );
        }
      }, dealFinishMs + 160)
    );
  }

  // Fold / Muck Card Toss Animation (2 cards flick smoothly from folded player into center muck!)
  function spawnFoldMuck(fromPct) {
    const fx = getActiveFxLayer();
    if (!fx) return;
    const rect = fx.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;

    const sx = (fromPct.x / 100) * rect.width;
    const sy = (fromPct.y / 100) * rect.height;
    const ex = 0.5 * rect.width;
    const ey = 0.44 * rect.height;

    for (let i = 0; i < 2; i++) {
      const cardEl = document.createElement('div');
      cardEl.className = 'fx-card';
      fx.appendChild(cardEl);
      const offset = i === 0 ? -8 : 8;
      const anim = cardEl.animate(
        [
          { transform: `translate(${sx + offset}px, ${sy}px) scale(0.85) rotate(${offset}deg)`, opacity: 0.95 },
          { transform: `translate(${ex + offset * 1.4}px, ${ey}px) scale(0.45) rotate(${offset * 3.2}deg)`, opacity: 0 }
        ],
        {
          duration: 360,
          delay: i * 45,
          easing: 'cubic-bezier(0.25, 0.8, 0.3, 1)',
          fill: 'forwards'
        }
      );
      anim.onfinish = () => cardEl.remove();
      setTimeout(() => cardEl.remove(), 600);
    }
  }

  function spawnFlyingChips(fromPct, toPct, count = 3, chipId = '#chip-gold') {
    const fx = getActiveFxLayer();
    if (!fx) return;
    const rect = fx.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 20) return;

    const sx = (fromPct.x / 100) * rect.width;
    const sy = (fromPct.y / 100) * rect.height;
    const ex = (toPct.x / 100) * rect.width;
    const ey = (toPct.y / 100) * rect.height;

    for (let i = 0; i < count; i++) {
      const chip = document.createElement('div');
      chip.className = 'fx-chip';
      chip.innerHTML = `<svg style="width:22px;height:22px;"><use href="${chipId}"/></svg>`;
      fx.appendChild(chip);

      const jitterX = (Math.random() - 0.5) * 14;
      const jitterY = (Math.random() - 0.5) * 14;
      const midX = (sx + ex) / 2 + jitterX;
      const midY = Math.min(sy, ey) - 18 + jitterY;

      const anim = chip.animate(
        [
          { transform: `translate(${sx}px, ${sy}px) scale(0.75)`, opacity: 0.9 },
          { transform: `translate(${midX}px, ${midY}px) scale(1.08)`, opacity: 1, offset: 0.52 },
          { transform: `translate(${ex + jitterX * 0.4}px, ${ey + jitterY * 0.4}px) scale(0.88)`, opacity: 0 }
        ],
        {
          duration: 460 + i * 35,
          delay: i * 55,
          easing: 'cubic-bezier(0.22, 0.85, 0.32, 1)',
          fill: 'forwards'
        }
      );
      anim.onfinish = () => chip.remove();
      setTimeout(() => chip.remove(), 1200);
    }
  }

  function spawnWinnerCelebration(seatPct, amountText, winnerId = null) {
    const fx = getActiveFxLayer();
    const screenFx = $('screen-fx-layer');
    if (fx) {
      // 1. Stream of golden chips from Center Pot -> Winner Seat
      spawnFlyingChips({ x: 50, y: 40 }, seatPct, 7, '#chip-stack');

      // 2. Expanding golden burst ring at Winner Seat
      const ring = document.createElement('div');
      ring.className = 'fx-burst-ring';
      ring.style.left = `${seatPct.x}%`;
      ring.style.top = `${seatPct.y}%`;
      fx.appendChild(ring);
      setTimeout(() => ring.remove(), 950);
    }

    // 3. Unclipped floating +Amount text positioned strictly ABOVE winner's cards & WIN badge!
    if (screenFx) {
      let cx = window.innerWidth / 2;
      let cy = window.innerHeight * 0.5;
      let seatEl = null;
      if (winnerId && currentMode === 'player' && winnerId === myPlayerId) {
        seatEl = $('hero-profile-pill');
      } else if (winnerId) {
        const root = currentMode === 'table' ? $('table-screen') : $('player-screen');
        seatEl = root && root.querySelector(`[data-pid="${winnerId}"]`);
      }
      if (seatEl) {
        const r = seatEl.getBoundingClientRect();
        cx = r.left + r.width / 2;
        const isHeroSeat = Boolean(winnerId && currentMode === 'player' && winnerId === myPlayerId);
        cy = Math.max(46, r.top - (isHeroSeat ? 42 : 18));
      } else if (fx) {
        const r = fx.getBoundingClientRect();
        cx = r.left + (seatPct.x / 100) * r.width;
        cy = Math.max(46, r.top + (seatPct.y / 100) * r.height - 26);
      }

      const label = document.createElement('div');
      label.className = 'fx-float-win';
      label.style.left = `${Math.round(cx)}px`;
      label.style.top = `${Math.round(cy)}px`;
      label.textContent = `+${amountText}`;
      screenFx.appendChild(label);
      setTimeout(() => label.remove(), 1650);
    }
  }

  function spawnAllInBanner() {
    const fx = getActiveFxLayer();
    if (!fx) return;
    const banner = document.createElement('div');
    banner.className = 'fx-allin-banner';
    banner.textContent = 'ALL-IN';
    fx.appendChild(banner);
    setTimeout(() => banner.remove(), 1200);
  }

  function triggerPotBump() {
    // Kept intentionally clean with no flash/glow pulse when chips enter the pot.
  }

  function getSeatPctMap(state) {
    const map = new Map();
    if (!state || !state.players) return map;
    if (currentMode === 'table') {
      const count = state.players.length || 1;
      state.players.forEach((p, idx) => {
        const angle = (Math.PI / 2) + (2 * Math.PI * idx) / count;
        map.set(p.id, {
          seat: { x: 50 + 49 * Math.cos(angle), y: 50 + 49 * Math.sin(angle) },
          bet: { x: 50 + 30 * Math.cos(angle), y: 50 + 28 * Math.sin(angle) }
        });
      });
    } else {
      const opponents = getClockwiseOpponents(state.players, myPlayerId);
      const layoutMap = isDesktopLayout() ? N8_DESKTOP_SEAT_LAYOUTS : N8_SEAT_LAYOUTS;
      const coords = layoutMap[Math.min(8, opponents.length)] || layoutMap[8];
      opponents.forEach((p, idx) => {
        const pos = coords[idx] || { x: 50, y: 7, bx: 50, by: 23 };
        map.set(p.id, {
          seat: pos,
          bet: { x: pos.bx, y: pos.by }
        });
      });
      map.set(myPlayerId, {
        seat: { x: 50, y: isDesktopLayout() ? 94 : 95 },
        bet: { x: 50, y: isDesktopLayout() ? 83 : 84 }
      });
    }
    return map;
  }

  function runStateTransitionAnimations(state) {
    if (!state) return;
    const isNewHand = state.handNumber > animState.handNumber && state.handNumber > 0;
    const isStreetAdvance =
      state.handNumber === animState.handNumber &&
      state.phase !== animState.phase &&
      ['flop', 'turn', 'river'].includes(state.phase);
    const seatMap = getSeatPctMap(state);

    // 1. New Hand: Clockwise Card Dealing Flight to ALL players + Blind Posting Chips + Hero Glide-In
    if (isNewHand || state.phase === 'waiting') {
      animState.revealedPlayers.clear();
    }
    if (isNewHand) {
      spawnDealCardsToAll(state, seatMap);

      // Fly SB & BB blind chips onto the felt (GGPoker Frame 6!)
      for (const p of state.players || []) {
        if (p.currentBet > 0) {
          const coords = seatMap.get(p.id);
          if (coords) spawnFlyingChips(coords.seat, coords.bet, 2, '#chip-gold');
        }
      }

      // Dealer button rotation pop
      if (state.dealerSeat !== animState.dealerSeat) {
        document.querySelectorAll('.dealer-puck:not(.hidden)').forEach((puck) => {
          puck.classList.remove('puck-pop');
          void puck.offsetWidth;
          puck.classList.add('puck-pop');
        });
      }

      // Fallback when a hand starts without server deal intro lock
      if (!state.isDealing && currentMode === 'player') {
        const fan = document.querySelector('.peek-cards-fan');
        if (fan) {
          fan.classList.remove('dealing');
          void fan.offsetWidth;
          fan.classList.add('dealing');
          setTimeout(() => fan.classList.remove('dealing'), 320);
        }
        animState.dealingHoleCards = true;
        animState.heroCard0Locked = true;
        animState.heroCard1Locked = true;
        updatePeekVisual();
        setTimeout(() => {
          animState.dealingHoleCards = false;
          animState.heroCard0Locked = false;
          animState.heroCard1Locked = false;
          updatePeekVisual();
        }, 260);
      }
    }

    // 2. Flying Bet Chips when any player increases currentBet + Fold Muck Toss when any player folds!
    if (!isNewHand) {
      for (const p of state.players || []) {
        const prevBet = animState.playerBets.get(p.id) || 0;
        const coords = seatMap.get(p.id);
        if (p.currentBet > prevBet && coords) {
          const diff = p.currentBet - prevBet;
          const bb = (state.config && state.config.bigBlind) || 20;
          const chipId = p.allIn ? '#chip-red' : (diff >= bb * 2.5 ? '#chip-stack' : '#chip-gold');
          spawnFlyingChips(coords.seat, coords.bet, p.allIn ? 5 : 3, chipId);
        }
        const wasFolded = Boolean(animState.playerFolded.get(p.id));
        if (p.folded && !wasFolded && coords) {
          spawnFoldMuck(coords.seat);
        }
      }
    }

    // 3. Sweep chips to center pot on street advance + Rolling Pot Counter + Pot Bump
    const potNumEl = $(currentMode === 'table' ? 'table-pot-amount' : 'board-pot-amount');
    const potClusterValEl = $(currentMode === 'table' ? 'table-pot-chips-val' : 'board-pot-chips-val');
    const curStreetBets = (state.players || []).reduce((s, p) => s + (p.currentBet || 0), 0);
    const curCollectedPot = Math.max(0, (state.totalPot || 0) - curStreetBets);
    if (isStreetAdvance) {
      for (const [pid, prevBet] of animState.playerBets.entries()) {
        if (prevBet > 0) {
          const coords = seatMap.get(pid);
          if (coords) spawnFlyingChips(coords.bet, { x: 50, y: 40 }, 2, '#chip-gold');
        }
      }
      setTimeout(() => {
        triggerPotBump();
        animateCounter(potClusterValEl, animState.collectedPot || 0, curCollectedPot, 300);
      }, 260);
    } else if (state.totalPot > animState.totalPot) {
      triggerPotBump();
      animateCounter(potNumEl, animState.totalPot, state.totalPot, 300);
    }

    // 4. Dramatic N8 ALL-IN Splash
    if (state.lastEvent && state.lastEvent.type === 'allin' && state.lastEvent.seq > animState.lastAllInEventSeq) {
      animState.lastAllInEventSeq = state.lastEvent.seq;
      spawnAllInBanner();
    }

    // 4b. Showdown / Runout Staggered Opponent Card-Flip Sound
    let newlyRevealedOpponents = 0;
    for (const p of state.players || []) {
      if (
        p.id !== myPlayerId &&
        p.holeCards &&
        p.holeCards.length === 2 &&
        !animState.revealedPlayers.has(p.id)
      ) {
        newlyRevealedOpponents++;
      }
    }
    if (newlyRevealedOpponents > 0 && window.pokerSfx) {
      window.pokerSfx.playShowdownReveal(newlyRevealedOpponents);
    }

    // 5. Winner Pot Sweep + Burst Ring + Floating +Win!
    // Wait until EVERY opponent finishes flipping open (650ms/player) before showing WIN!
    if (
      state.phase === 'showdown' &&
      state.lastHandResult &&
      state.lastHandResult.winners &&
      state.handNumber > animState.lastWinHand
    ) {
      animState.lastWinHand = state.handNumber;
      const isCardShowdown = state.lastHandResult.type === 'showdown' && newlyRevealedOpponents > 0;
      const baseDelay = isCardShowdown ? 680 * newlyRevealedOpponents + 420 : 190;
      if (isCardShowdown) {
        if (animState.showdownHoldTimer) clearTimeout(animState.showdownHoldTimer);
        animState.showdownRevealingHand = state.handNumber;
        const holdHand = state.handNumber;
        animState.showdownHoldTimer = setTimeout(() => {
          animState.showdownHoldTimer = null;
          if (animState.showdownRevealingHand === holdHand) {
            animState.showdownRevealingHand = 0;
            if (tableState && tableState.handNumber === holdHand && tableState.phase === 'showdown') {
              if (currentMode === 'table') renderTableView(tableState);
              else if (currentMode === 'player') renderPlayerView(tableState);
            }
          }
        }, baseDelay);
      }
      state.lastHandResult.winners.forEach((w, idx) => {
        const coords = seatMap.get(w.playerId);
        if (coords) {
          setTimeout(() => {
            if (idx === 0 && state.lastHandResult.type === 'showdown' && window.pokerSfx) {
              window.pokerSfx.playWin();
            }
            spawnWinnerCelebration(coords.seat, fmtAmt(w.amount, state), w.playerId);
          }, baseDelay + idx * 140);
        }
      });
    }

    // 6. Action bar enter animation when it becomes MY turn
    const isMyTurnNow = Boolean(state.validActions);
    if (isMyTurnNow && !animState.wasMyTurn && currentMode === 'player') {
      const row = $('action-buttons-row');
      if (row) {
        row.classList.remove('turn-enter');
        void row.offsetWidth;
        row.classList.add('turn-enter');
      }
    }

    // Save snapshot for next diff
    animState.handNumber = state.handNumber;
    animState.phase = state.phase;
    animState.totalPot = state.totalPot;
    animState.collectedPot = curCollectedPot;
    animState.dealerSeat = state.dealerSeat;
    animState.boardCount = (state.communityCards || []).length;
    animState.wasMyTurn = isMyTurnNow;
    animState.playerBets.clear();
    animState.playerActions.clear();
    animState.playerFolded.clear();
    (state.players || []).forEach((p) => {
      animState.playerBets.set(p.id, p.currentBet || 0);
      animState.playerActions.set(p.id, p.lastAction || '');
      animState.playerFolded.set(p.id, Boolean(p.folded));
      if (p.holeCards && p.holeCards.length === 2) {
        animState.revealedPlayers.add(p.id);
      }
    });
  }

  // Authentic Natural8 Premium Starting Hand Detector
  // Gold Tier (Monsters): AA, KK, QQ, JJ, AKs
  // Silver Tier (Premium, like 10d 10c in N8): TT, 99, AKo, AQs, AQo, AJs, KQs
  function getPremiumHandTier(holeCards) {
    if (!holeCards || holeCards.length !== 2) return null;
    const c0 = holeCards[0];
    const c1 = holeCards[1];
    if (!c0 || !c1 || !c0.rank || !c1.rank) return null;
    const hi = Math.max(c0.rank, c1.rank);
    const lo = Math.min(c0.rank, c1.rank);
    const suited = c0.suit === c1.suit;

    // Pocket pairs JJ+ or Ace-King suited -> Monster Gold Aura
    if (hi === lo && hi >= 11) return 'gold';
    if (hi === 14 && lo === 13 && suited) return 'gold';

    // Pocket TT / 99, AKo, AQ, AJs, KQs -> Classic N8 Pearl-Silver Aura
    if (hi === lo && hi >= 9) return 'silver';
    if (hi === 14 && lo === 13) return 'silver';
    if (hi === 14 && lo === 12) return 'silver';
    if (hi === 14 && lo === 11 && suited) return 'silver';
    if (hi === 13 && lo === 12 && suited) return 'silver';
    return null;
  }

  function renderCardHtml(card, opts = {}) {
    if (!card) {
      return `<div class="pcard back ${opts.mini ? 'mini' : ''}"></div>`;
    }
    const s = ['s', 'h', 'd', 'c'].includes(card.suit) ? card.suit : 's';
    const rank = RANK_LABELS[card.rank] || card.rank;
    const classes = [
      'pcard',
      `suit-${s}`,
      rank === '10' ? 'is-ten' : '',
      opts.mini ? 'mini' : '',
      opts.highlight ? 'highlight' : '',
      opts.dim ? 'card-dim' : '',
      opts.premiumTier && !opts.dim ? `prem-${opts.premiumTier}` : '',
      opts.isNew ? 'card-new' : ''
    ].filter(Boolean).join(' ');
    const delayStyle = opts.isNew && opts.delayMs ? ` style="animation-delay:${opts.delayMs}ms"` : '';

    return `
      <div class="${classes}"${delayStyle}>
        <div class="pcard-top-row">
          <span class="pcard-rank">${rank}</span>
          <svg class="pcard-suit-sm"><use href="#suit-${s}"/></svg>
        </div>
        <div class="pcard-center-wrap">
          <svg class="pcard-pip-lg"><use href="#suit-${s}"/></svg>
          <span class="pcard-rank-lg" aria-hidden="true">${rank}</span>
        </div>
      </div>
    `;
  }

  // Authentic N8 2-Sided 3D Flip Card (blue-lattice card back -> 180deg flip -> glossy face!)
  function renderFlipCardHtml(card, opts = {}) {
    const delayMs = opts.delayMs || 0;
    const durMs = opts.durMs || 540;
    const wrapCls = [
      'pcard-3d-wrap',
      opts.mini ? 'mini' : '',
      opts.highlight ? 'is-highlight' : '',
      opts.wrapClass || ''
    ].filter(Boolean).join(' ');
    return `
      <div class="${wrapCls}" style="--flip-delay:${delayMs}ms;--flip-dur:${durMs}ms;">
        <div class="pcard-3d-inner">
          <div class="pcard-3d-face pcard-3d-front">
            ${renderCardHtml(card, { mini: opts.mini, highlight: opts.highlight, dim: opts.dim, premiumTier: opts.premiumTier })}
            <span class="pcard-flip-sheen"></span>
          </div>
          <div class="pcard-3d-face pcard-3d-back">
            ${renderCardHtml(null, { mini: opts.mini })}
          </div>
        </div>
      </div>
    `;
  }

  function renderCommunityCards(containerEl, cards, highlightSet) {
    const isSameHand = animState.handNumber === (tableState && tableState.handNumber);
    const prevCount = isSameHand ? animState.boardCount : 0;
    const hasShowdownHighlight = highlightSet && highlightSet.size > 0;
    const isRunout = Boolean(tableState && tableState.isRunout);
    let html = '';
    for (let i = 0; i < 5; i++) {
      const c = cards[i];
      if (c) {
        const isNew = i >= prevCount;
        const isWin = hasShowdownHighlight && highlightSet.has(c.code);
        const isDim = hasShowdownHighlight && !isWin;
        if (isNew) {
          const isFlop = prevCount === 0 && cards.length === 3;
          const isRiverRunout = isRunout && cards.length === 5;
          if (isFlop) {
            // Snappy real-dealer Flop Spread: smooth left -> right glide (matches N8 video)
            const durMs = isRunout ? 740 : 500;
            html += renderFlipCardHtml(c, {
              highlight: isWin,
              dim: isDim,
              delayMs: 0,
              durMs,
              wrapClass: `flop-spread flop-slot-${i}${isRunout ? ' is-runout-card' : ''}`
            });
          } else {
            // Turn (card 4) & River (card 5): snappy, natural 3D flip
            const delayMs = isRunout ? 55 : 20;
            const durMs = isRiverRunout ? 920 : (isRunout ? 700 : 440);
            html += renderFlipCardHtml(c, {
              highlight: isWin,
              dim: isDim,
              delayMs,
              durMs,
              wrapClass: `board-flip${isRunout ? ' is-runout-card' : ''}${isRiverRunout ? ' is-river-sweat' : ''}`
            });
          }
        } else {
          html += renderCardHtml(c, { highlight: isWin, dim: isDim });
        }
      } else {
        html += '<div class="card-slot"></div>';
      }
    }
    containerEl.innerHTML = html;
  }

  function renderWinnerBanner(bannerEl, state) {
    const res = state.lastHandResult;
    if (state.phase !== 'showdown' || animState.showdownRevealingHand === state.handNumber || !res || !res.winners || res.winners.length === 0) {
      bannerEl.classList.add('hidden');
      return;
    }

    const handReasons = res.winners
      .map((w) => w.handNameTh)
      .filter((v, i, a) => v && a.indexOf(v) === i);
    const reasonText = res.type === 'fold'
      ? 'คนอื่นหมอบหมด'
      : (handReasons.length ? `ด้วย ${handReasons.join(' • ')}` : '');

    if (res.winners.length === 1) {
      const w = res.winners[0];
      bannerEl.innerHTML = `
        <img class="winner-avatar" src="${avatarSrc(w.avatar)}" alt="" />
        <div class="winner-text">
          <div class="winner-title">${escapeHtml(w.name)} ชนะ <span class="winner-amt">+${fmt(w.amount)}</span></div>
          <div class="winner-sub">${res.type === 'fold' ? 'คนอื่นหมอบหมด' : `ชนะ${escapeHtml(reasonText)}`}</div>
        </div>
      `;
    } else {
      const chipsHtml = res.winners
        .map((w) => `<span class="winner-split-chip">${escapeHtml(w.name)} <b>+${fmt(w.amount)}</b></span>`)
        .join('');
      bannerEl.innerHTML = `
        <div class="winner-text winner-split-wrap">
          <div class="winner-title">เสมอกัน! แบ่งกองกลาง</div>
          <div class="winner-split-row">${chipsHtml}</div>
          ${reasonText ? `<div class="winner-sub">${escapeHtml(reasonText)}</div>` : ''}
        </div>
      `;
    }
    bannerEl.classList.remove('hidden');
  }

  // ==================== HERO HOLE CARDS AUTO-REVEAL & HAND STRENGTH ====================
  const peekArea = $('peek-area');
  const flip0 = $('hole-flip-0');
  const flip1 = $('hole-flip-1');

  function updatePeekVisual() {
    const me = tableState && tableState.players.find((p) => p.id === myPlayerId);
    const hasCards = Boolean(me && me.holeCards && me.holeCards.length === 2);
    const landedCount = (animState.isDealSequenceActive && me && animState.dealtSlots.has(me.id))
      ? animState.dealtSlots.get(me.id)
      : 2;

    flip0.classList.toggle('deal-hidden', hasCards && landedCount < 1);
    flip1.classList.toggle('deal-hidden', hasCards && landedCount < 2);

    const canReveal0 = hasCards && landedCount >= 1 && (
      !animState.heroCard0Locked ||
      (tableState && (tableState.phase === 'showdown' || tableState.isRunout))
    );
    const canReveal1 = hasCards && landedCount >= 2 && (
      !animState.heroCard1Locked ||
      (tableState && (tableState.phase === 'showdown' || tableState.isRunout))
    );
    const shouldReveal = canReveal0 && canReveal1;

    flip0.classList.toggle('flipped', canReveal0);
    flip1.classList.toggle('flipped', canReveal1);
    peekArea.classList.toggle('peeking', (canReveal0 || canReveal1) && hasCards);

    // Authentic Natural8 Premium Starting Hand Backlit Glow + Sparkles + Crystalline Chime
    const premTier = (shouldReveal && me && !me.folded) ? getPremiumHandTier(me.holeCards) : null;
    const premFx = $('hero-premium-fx');
    if (premFx) {
      const showPremFx = Boolean(premTier && !(tableState && tableState.phase === 'showdown' && !me.inHand));
      premFx.classList.toggle('hidden', !showPremFx);
      premFx.classList.toggle('is-silver', showPremFx && premTier === 'silver');
      premFx.classList.toggle('is-gold', showPremFx && premTier === 'gold');
    }
    if (premTier && tableState && tableState.handNumber && tableState.handNumber !== lastPremiumChimeHand && tableState.phase === 'preflop') {
      lastPremiumChimeHand = tableState.handNumber;
      if (window.pokerSfx) window.pokerSfx.playPremiumHand(premTier);
    }

    const hintBar = $('peek-hint-bar');
    let isStrongHand = false;
    if (!hasCards) {
      hintBar.textContent = 'รอแจกไพ่';
    } else if (animState.isDealSequenceActive && animState.dealStage === 'dealing') {
      hintBar.textContent = 'กำลังแจกไพ่...';
    } else if (me && me.folded) {
      hintBar.textContent = 'หมอบแล้ว • รอจบตานี้';
    } else if (shouldReveal) {
      const boardLen = (tableState && tableState.communityCards ? tableState.communityCards.length : 0);
      const hint = tableState.myHandHint;
      if (boardLen === 0 && me.holeCards && me.holeCards.length === 2) {
        const [c0, c1] = me.holeCards;
        const rHi = RANK_LABELS[Math.max(c0.rank, c1.rank)] || '';
        if (c0.rank === c1.rank) {
          hintBar.textContent = `ได้คู่ ${rHi} ในมือ`;
          isStrongHand = true;
        } else if (c0.suit === c1.suit) {
          hintBar.textContent = `ดอกเดียวกัน • ไพ่สูง ${rHi}`;
        } else {
          hintBar.textContent = `ไพ่สูง ${rHi}`;
        }
      } else if (hint && hint.nameTh) {
        hintBar.textContent = `ได้ ${hint.nameTh}`;
        isStrongHand = hint.category >= 1;
      } else {
        hintBar.textContent = 'ไพ่ของคุณ';
      }
    } else {
      hintBar.textContent = 'กำลังเปิดไพ่...';
    }
    hintBar.classList.remove('hidden');
    hintBar.classList.toggle('is-made-hand', isStrongHand);
  }

  // ==================== RECEIVE TABLE STATE ====================
  socket.on('table_state', (state) => {
    if (state && typeof state.serverNow === 'number') {
      serverClockOffsetMs = state.serverNow - Date.now();
    }
    tableState = state;
    lastTickSecond = null;
    prepareDealStateBeforeRender(state);
    // Pre-mark showdown reveal hold BEFORE rendering so WIN badge & banner don't spoil the flip!
    if (
      state.phase === 'showdown' &&
      state.lastHandResult &&
      state.lastHandResult.type === 'showdown' &&
      state.handNumber > animState.lastWinHand
    ) {
      const hasNewRev = (state.players || []).some(
        (p) => p.id !== myPlayerId && p.holeCards && p.holeCards.length === 2 && !animState.revealedPlayers.has(p.id)
      );
      if (hasNewRev) {
        animState.showdownRevealingHand = state.handNumber;
      }
    }
    processEventSound(state);

    if (currentMode === 'table') {
      renderTableView(state);
    } else if (currentMode === 'player') {
      renderPlayerView(state);
    }
    renderRiverSqueezeOverlay(state);
    renderHostRebuyBar(state);
    runStateTransitionAnimations(state);
    updateTurnCountdownUI();

    if (!$('modal-settle').classList.contains('hidden')) {
      renderSettlementModal(state);
    }
    if (!$('modal-menu').classList.contains('hidden')) {
      renderMenuModal(state);
    }
    if (!$('modal-history').classList.contains('hidden')) {
      fetchAndRenderHandHistory();
    }
  });

  // Live Shot Clock Ring & Seconds Ticker (runs every 120ms when a deadline is active)
  function updateTurnCountdownUI() {
    // Live countdown for Natural8 River Squeeze Overlay
    if (tableState && tableState.riverSqueeze && tableState.riverSqueeze.deadline) {
      const approxNow = Date.now() + serverClockOffsetMs;
      const rsqSec = Math.max(0, Math.ceil((tableState.riverSqueeze.deadline - approxNow) / 1000));
      if ($('rsq-timer')) $('rsq-timer').textContent = `${rsqSec}s`;
    }

    // Live Auto-Deal Next Hand countdown pill after Showdown
    if (currentMode === 'player' && tableState && tableState.phase === 'showdown' && tableState.nextHandAt) {
      const approxNow = Date.now() + serverClockOffsetMs;
      const secNext = Math.max(1, Math.ceil((tableState.nextHandAt - approxNow) / 1000));
      const statusPill = $('status-bar-pill');
      if (statusPill && !statusPill.classList.contains('hidden')) {
        statusPill.textContent = `กำลังแจกไพ่ตาต่อไป... (${secNext} วิ)`;
      }
    }

    if (!tableState || !tableState.turnDeadline || !tableState.config || !tableState.config.turnTimeSeconds) {
      document.querySelectorAll('[data-timer-ring]').forEach((el) => {
        el.style.setProperty('--timer-pct', '100%');
      });
      document.querySelectorAll('[data-timer-label]').forEach((el) => {
        el.textContent = '';
        el.classList.add('hidden');
      });
      if ($('hero-timer-pill')) $('hero-timer-pill').classList.add('hidden');
      return;
    }

    const totalMs = tableState.config.turnTimeSeconds * 1000;
    const approxServerNow = Date.now() + serverClockOffsetMs;
    const remainMs = Math.max(0, tableState.turnDeadline - approxServerNow);
    const pct = Math.max(0, Math.min(100, (remainMs / totalMs) * 100));
    const sec = Math.ceil(remainMs / 1000);
    const urgent = sec <= 8;

    document.querySelectorAll('.is-turn [data-timer-ring]').forEach((ring) => {
      ring.style.setProperty('--timer-pct', `${pct.toFixed(1)}%`);
    });
    document.querySelectorAll('.is-turn [data-timer-bar]').forEach((bar) => {
      bar.style.setProperty('--timer-pct', `${pct.toFixed(1)}%`);
    });
    document.querySelectorAll('.is-turn').forEach((seat) => {
      seat.classList.toggle('timer-urgent', urgent);
      seat.classList.toggle('timer-warn', !urgent && pct <= 45);
    });
    document.querySelectorAll('.is-turn [data-timer-label]').forEach((lbl) => {
      lbl.innerHTML = `${sec}<span class="timer-unit">s</span>`;
      lbl.classList.remove('hidden');
      lbl.classList.toggle('urgent', urgent);
    });

    // Dedicated Hero Left-Side Circular Radial Countdown Dial (N8 style!)
    const heroClockPill = $('hero-timer-pill');
    const heroClockSec = $('hero-timer-sec');
    if (heroClockPill && heroClockSec) {
      const showHeroClock = currentMode === 'player' && Boolean(tableState.validActions);
      heroClockPill.classList.toggle('hidden', !showHeroClock);
      if (showHeroClock) {
        heroClockPill.style.setProperty('--timer-pct', `${pct.toFixed(1)}%`);
        heroClockSec.textContent = `${sec}`;
        heroClockPill.classList.toggle('urgent', urgent);
        heroClockPill.classList.toggle('warn', !urgent && pct <= 45);
      }
    }

    // Also mirror active opponent's live countdown in the bottom waiting status pill
    if (currentMode === 'player' && !tableState.validActions && !tableState.isRunout) {
      const activeP = (tableState.players || []).find((p) => p.isTurn);
      const statusPill = $('status-bar-pill');
      if (activeP && statusPill && !statusPill.classList.contains('hidden')) {
        statusPill.textContent = `รอ ${activeP.name} ตัดสินใจ... (${sec} วิ)`;
      }
    }

    // Soft tick in final 5 seconds when it's YOUR turn
    if (
      currentMode === 'player' &&
      tableState.validActions &&
      sec >= 1 &&
      sec <= 5 &&
      sec !== lastTickSecond
    ) {
      lastTickSecond = sec;
      if (window.pokerSfx) window.pokerSfx.playTick(sec <= 3);
    }
  }

  setInterval(updateTurnCountdownUI, 120);

  function getWinnerIdsAndBestCards(state) {
    const winnerIds = new Set();
    const winnerAmounts = new Map();
    const bestCards = new Set();
    if (state.phase === 'showdown' && animState.showdownRevealingHand !== state.handNumber && state.lastHandResult && state.lastHandResult.winners) {
      state.lastHandResult.winners.forEach((w) => {
        winnerIds.add(w.playerId);
        winnerAmounts.set(w.playerId, (winnerAmounts.get(w.playerId) || 0) + (w.amount || 0));
        (w.bestCardCodes || []).forEach((c) => bestCards.add(c));
      });
    }
    return { winnerIds, winnerAmounts, bestCards };
  }

  function renderSidePots(container, state) {
    const hasAllIn = (state.players || []).some((p) => p.inHand && !p.folded && p.allIn);
    const realPots = (state.pots || []).filter((pot) => pot.eligiblePlayerIds && pot.eligiblePlayerIds.length >= 2);
    if (!hasAllIn || realPots.length <= 1) {
      container.innerHTML = '';
      return;
    }
    container.innerHTML = realPots
      .map((pot, idx) => {
        const label = idx === 0 ? 'กองหลัก' : `กองแยก ${idx}`;
        return `<span class="side-pot-pill">${label} ${fmtAmt(pot.amount, state)}</span>`;
      })
      .join('');
  }

  // ==================== RENDER PLAYER VIEW (N8 VERTICAL OVAL) ====================
  function getClockwiseOpponents(players, myId) {
    const sorted = players.slice().sort((a, b) => a.seatIndex - b.seatIndex);
    const myIdx = sorted.findIndex((p) => p.id === myId);
    if (myIdx === -1) return sorted;
    return [...sorted.slice(myIdx + 1), ...sorted.slice(0, myIdx)];
  }

  function renderPlayerView(state) {
    $('top-room-code').textContent = state.roomCode;
    $('top-blinds').textContent = `${state.config.smallBlind}/${state.config.bigBlind}`;
    $('felt-watermark').textContent = `${fmt(state.config.smallBlind)} / ${fmt(state.config.bigBlind)}`;

    const me = state.players.find((p) => p.id === myPlayerId);
    const { winnerIds, winnerAmounts, bestCards } = getWinnerIdsAndBestCards(state);

    // 1. Render Opponents around the Vertical Oval + On-Felt Bet Chips + On-Felt Yellow D Button
    const opponents = getClockwiseOpponents(state.players, myPlayerId);
    const layer = $('opponents-layer');
    const betsLayer = $('bets-layer');
    const dealerLayer = $('dealer-layer');
    $('alone-invite-card').classList.toggle('hidden', opponents.length > 0);
    layer.classList.toggle('dense-seats', opponents.length >= 6);

    let dealerHtml = '';
    const desktopMode = isDesktopLayout();
    const layoutMap = desktopMode ? N8_DESKTOP_SEAT_LAYOUTS : N8_SEAT_LAYOUTS;
    if (opponents.length === 0) {
      layer.innerHTML = '';
      betsLayer.innerHTML = '';
    } else {
      const coords = layoutMap[Math.min(8, opponents.length)] || layoutMap[8];
      // Official Poker / Natural8 Showdown Reveal Order:
      // 1) Last River Aggressor (or first clockwise left of Dealer) shows first
      // 2) Continue clockwise one person at a time
      const officialOrder = (state.lastHandResult && Array.isArray(state.lastHandResult.showdownOrder))
        ? state.lastHandResult.showdownOrder
        : [];
      const orderMap = new Map();
      let seqIdx = 0;
      officialOrder.forEach((pid) => {
        if (pid === myPlayerId) return;
        const op = opponents.find((x) => x.id === pid);
        if (op && op.holeCards && op.holeCards.length === 2 && !animState.revealedPlayers.has(pid)) {
          orderMap.set(pid, seqIdx++);
        }
      });
      opponents.forEach((p) => {
        if (!orderMap.has(p.id) && p.holeCards && p.holeCards.length === 2 && !animState.revealedPlayers.has(p.id)) {
          orderMap.set(p.id, seqIdx++);
        }
      });
      layer.innerHTML = opponents
        .map((p, idx) => {
          const rIdx = orderMap.has(p.id) ? orderMap.get(p.id) : -1;
          return renderN8SeatHtml(p, coords[idx] || { x: 50, y: 7 }, winnerIds, winnerAmounts, bestCards, rIdx);
        })
        .join('');

      betsLayer.innerHTML = opponents
        .map((p, idx) => {
          const pos = coords[idx] || { x: 50, y: 7, bx: 50, by: 23, dx: 68, dy: 14 };
          if (p.isDealer) {
            dealerHtml = `<span class="dealer-puck" style="left:${pos.dx.toFixed(1)}%;top:${pos.dy.toFixed(1)}%;">D</span>`;
          }
          if (!p.currentBet || p.currentBet <= 0) return '';
          const isPop = p.currentBet > (animState.playerBets.get(p.id) || 0);
          const seatPosCls = pos.y <= 10 ? 'is-top-seat' : '';
          return renderBetChipHtml(p.currentBet, p.allIn, `left:${pos.bx.toFixed(1)}%;top:${pos.by.toFixed(1)}%;`, state, isPop, seatPosCls);
        })
        .join('');
    }
    if (me && me.isDealer) {
      // Hero Dealer D puck rests cleanly on the lower-left green felt (clear of Hero's 80x112 cards & 9-max seat 0)!
      dealerHtml = desktopMode
        ? `<span class="dealer-puck" style="left:39%;top:84%;">D</span>`
        : `<span class="dealer-puck" style="left:35%;top:87%;">D</span>`;
    }
    dealerLayer.innerHTML = dealerHtml;

    // 2. Center Board inside Oval:
    // Top Pill = Total Pot (collected + all current street bets)
    // Center Chip Cluster = Collected Pot already swept into middle from prior streets!
    const streetBetsTotal = (state.players || []).reduce((s, p) => s + (p.currentBet || 0), 0);
    const collectedPot = Math.max(0, (state.totalPot || 0) - streetBetsTotal);
    $('board-pot-amount').textContent = fmtAmt(state.totalPot, state);
    const showPotCluster = collectedPot > 0 && state.phase !== 'showdown';
    $('board-pot-chips').classList.toggle('hidden', !showPotCluster);
    $('board-pot-chips-val').textContent = fmtAmt(collectedPot, state);
    renderSidePots($('board-side-pots'), state);
    renderCommunityCards($('board-community'), state.communityCards || [], bestCards);
    renderWinnerBanner($('board-winner-banner'), state);

    // 3. Hero Profile, Hero On-Felt Bet Chip & Jumbo Hole Cards
    if (me) {
      const isMeWinner = winnerIds.has(me.id);
      const myWinAmt = winnerAmounts.get(me.id) || 0;
      const heroBetPop = me.currentBet > (animState.playerBets.get(me.id) || 0);
      $('hero-bet-anchor').innerHTML = renderBetChipHtml(me.currentBet, me.allIn, '', state, heroBetPop);
      $('hero-profile-pill').classList.toggle('is-turn', Boolean(me.isTurn));
      $('hero-profile-pill').classList.toggle('is-winner', isMeWinner);
      $('hero-profile-pill').classList.toggle('is-folded', Boolean(me.folded));
      $('my-avatar-img').src = avatarSrc(me.avatar);

      // Keep Hero's real name ALWAYS visible on top; show WIN / ALL-IN / FOLD in dedicated bottom strip!
      const myNameEl = $('my-name');
      myNameEl.className = 'hero-name-line';
      myNameEl.textContent = me.name;

      const myStrip = $('my-action-strip');
      if (isMeWinner) {
        myStrip.className = 'n8-action-strip act-win';
        myStrip.textContent = `ชนะ +${fmtAmt(myWinAmt, state)}`;
      } else if (me.folded) {
        myStrip.className = 'n8-action-strip act-fold';
        myStrip.textContent = 'หมอบ';
      } else if (me.mucked) {
        myStrip.className = 'n8-action-strip act-fold';
        myStrip.textContent = 'คว่ำไพ่';
      } else if (me.allIn && state.phase !== 'showdown') {
        myStrip.className = 'n8-action-strip act-allin';
        myStrip.textContent = 'เทหน้าตัก';
      } else {
        myStrip.className = 'n8-action-strip hidden';
        myStrip.textContent = '';
      }
      $('hero-win-badge').classList.toggle('hidden', !isMeWinner);

      $('my-chips').textContent = fmtAmt(me.chips, state);
      const showHeroTimer = Boolean(me.isTurn && state.turnDeadline);
      $('hero-timebar-row').classList.toggle('hidden', !showHeroTimer);
      if ($('hero-timer-pill')) $('hero-timer-pill').classList.toggle('hidden', !showHeroTimer);

      const roles = [];
      if (me.sittingOut) roles.push('<span class="tag tag-fold">พักตา</span>');
      const heroCallout = renderAllInCalloutHtml(me, state, 'inline-callout point-right');
      if (heroCallout) {
        roles.push(heroCallout);
      }
      $('my-role-badges').innerHTML = roles.join('');

      const canRebuyNow = state.config.allowRebuy && (!me.inHand || me.folded || state.phase === 'waiting' || state.phase === 'showdown');
      const isBustedReady = Boolean(canRebuyNow && me.chips === 0);
      const myPendingRebuy = (state.pendingRebuys || []).find((r) => r.playerId === me.id);
      $('btn-quick-rebuy').classList.toggle('hidden', !isBustedReady || Boolean(myPendingRebuy));
      if ($('busted-rebuy-row')) {
        $('busted-rebuy-row').classList.toggle('hidden', !isBustedReady);
        if (isBustedReady && $('btn-busted-rebuy')) {
          if (myPendingRebuy) {
            $('btn-busted-rebuy').disabled = true;
            $('btn-busted-rebuy').textContent = `รอหัวหน้าห้องอนุมัติ (+${fmt(myPendingRebuy.amount)})...`;
          } else {
            $('btn-busted-rebuy').disabled = false;
            const defAmt = state.config.startingChips || 1000;
            $('btn-busted-rebuy').textContent = state.hostId === me.id
              ? `ชิปหมดแล้ว — กดเติมชิป (+${fmt(defAmt)}) เล่นต่อ`
              : `ชิปหมดแล้ว — ขอเติมชิป (+${fmt(defAmt)})`;
          }
        }
      }
      renderHostRebuyBar(state);

      const canFlexShow =
        state.phase === 'showdown' &&
        state.lastHandResult &&
        (state.lastHandResult.type === 'fold' || me.mucked) &&
        me.inHand &&
        !me.revealedCards &&
        me.holeCards &&
        me.holeCards.length === 2;
      $('btn-show-cards').classList.toggle('hidden', !canFlexShow);

      if (me.holeCards && me.holeCards.length === 2) {
        const c0 = me.holeCards[0];
        const c1 = me.holeCards[1];
        const hasWin = bestCards.size > 0;
        const heroPremTier = !me.folded ? getPremiumHandTier(me.holeCards) : null;
        $('hole-front-0').innerHTML = renderCardHtml(c0, { highlight: hasWin && bestCards.has(c0.code), dim: hasWin && !bestCards.has(c0.code), premiumTier: heroPremTier });
        $('hole-front-1').innerHTML = renderCardHtml(c1, { highlight: hasWin && bestCards.has(c1.code), dim: hasWin && !bestCards.has(c1.code), premiumTier: heroPremTier });
      } else {
        $('hole-front-0').innerHTML = renderCardHtml(null);
        $('hole-front-1').innerHTML = renderCardHtml(null);
      }
      updatePeekVisual();
    }

    // 4. Bottom Action Controls
    renderActionBar(state, me);
  }

  function isTopEquity(state, pct) {
    if (!state || !state.runoutEquity) return false;
    const maxPct = Math.max(...Object.values(state.runoutEquity));
    return pct >= maxPct && pct > 0;
  }

  // Authentic Natural8 Jagged Starburst SVG (matches real N8 Outs & Drawing Dead burst!)
  const N8_BURST_SVG = `<svg class="n8-burst-svg" viewBox="0 0 140 96" preserveAspectRatio="none" aria-hidden="true"><path d="M16 24 L4 12 L28 16 L38 4 L52 14 L70 3 L88 14 L102 4 L112 16 L136 12 L124 24 L138 38 L125 48 L138 58 L124 72 L136 84 L112 80 L102 92 L88 82 L70 93 L52 82 L38 92 L28 80 L4 84 L16 72 L2 58 L15 48 L2 38 Z"/></svg>`;

  // Unified Authentic Natural8 All-In Callout (ONE cohesive graphic per player pointing straight at them!):
  // - Leader -> Glossy Emerald Speech Bubble (`91%`) with pointer tail toward player
  // - Underdog / Drawing Dead -> Dark Crimson Jagged Starburst combining comeback cards + bold `%` inside ONE badge!
  function renderAllInCalloutHtml(p, state, posCls = '') {
    const hasEq = typeof p.equityPct === 'number';
    const outsInfo = p.outsInfo;
    if (!hasEq && !outsInfo) return '';

    const eq = hasEq ? p.equityPct : null;
    const isLeader = hasEq && isTopEquity(state, eq) && (!outsInfo || outsInfo.outsCount === 0 && !outsInfo.drawingDead && outsInfo.mode !== 'runner');

    // 1. Leader (or pure equity without outs): Iconic N8 Glossy Emerald Speech Bubble pointing at the leader!
    if (isLeader || !outsInfo) {
      const tone = eq === 0 ? 'dead' : (isTopEquity(state, eq) ? 'lead' : 'trail');
      return `
        <div class="n8-eq-callout ${tone} ${posCls}">
          <span class="n8-eq-val">${eq}%</span>
        </div>
      `;
    }

    // 2. Drawing Dead (0%): Dark Crimson Starburst with `หมดลุ้น` + `0%`
    if (outsInfo.drawingDead) {
      return `
        <div class="n8-outs-bubble is-dead ${posCls}">
          ${N8_BURST_SVG}
          <div class="n8-outs-inner">
            <span class="outs-dead-txt">หมดลุ้น</span>
            <span class="outs-pct-inside is-dead">0%</span>
          </div>
        </div>
      `;
    }

    // 3. Runner-Runner (needs 2 cards in a row): Dark Crimson Starburst with `ลุ้น 2 ใบติด` + `%`
    if (outsInfo.mode === 'runner') {
      return `
        <div class="n8-outs-bubble is-trail ${posCls}">
          ${N8_BURST_SVG}
          <div class="n8-outs-inner">
            <span class="outs-runner-txt">ลุ้น 2 ใบติด</span>
            ${hasEq ? `<span class="outs-pct-inside">${eq}%</span>` : ''}
          </div>
        </div>
      `;
    }

    // 4. Comeback Outs: Dark Crimson Starburst combining 4-color mini cards + bold `%` inside ONE badge!
    const list = outsInfo.outs || [];
    const total = outsInfo.outsCount || list.length;
    if (total <= 0) {
      return hasEq ? `<div class="n8-eq-callout trail ${posCls}"><span class="n8-eq-val">${eq}%</span></div>` : '';
    }

    const MAX_OUTS_SHOWN = 9;
    const shown = list.slice(0, MAX_OUTS_SHOWN);
    const overflow = total - shown.length;
    const isMany = shown.length >= 5;
    const cardsHtml = shown
      .map((c, idx) => {
        const s = ['s', 'h', 'd', 'c'].includes(c.suit) ? c.suit : 's';
        const r = RANK_LABELS[c.rank] || c.rank;
        const tilt = (isMany || shown.length === 1) ? 0 : (idx - (shown.length - 1) / 2) * 4;
        return `<span class="out-mini-card suit-${s}${isMany ? ' is-compact' : ''}" style="--out-tilt:${tilt}deg"><span class="out-rank">${r}</span><svg class="out-suit"><use href="#suit-${s}"/></svg></span>`;
      })
      .join('');
    const moreHtml = overflow > 0 ? `<span class="out-more-pill">+${overflow}</span>` : '';
    const pctHtml = hasEq
      ? `<span class="outs-pct-inside">${eq}%</span>`
      : `<span class="outs-caption">${outsInfo.mode === 'tie' ? `แบ่ง ${total} ใบ` : `ลุ้น ${total} ใบ`}</span>`;

    return `
      <div class="n8-outs-bubble is-trail${isMany ? ' is-many' : ''} ${posCls}">
        ${N8_BURST_SVG}
        <div class="n8-outs-inner">
          <div class="outs-cards-row${isMany ? ' is-wrap' : ''}">${cardsHtml}${moreHtml}</div>
          ${pctHtml}
        </div>
      </div>
    `;
  }

  function renderN8SeatHtml(p, pos, winnerIds, winnerAmounts, bestCards, revealIdx = -1) {
    const isWinner = winnerIds.has(p.id);
    const winAmt = (winnerAmounts && winnerAmounts.get(p.id)) || 0;
    const isShowdown = Boolean(tableState && tableState.phase === 'showdown');
    const hasRevealedCards = Boolean(p.holeCards && p.holeCards.length === 2);
    const cls = [
      'n8-seat',
      p.isTurn ? 'is-turn' : '',
      p.folded || p.mucked ? 'is-folded' : '',
      p.sittingOut ? 'is-sitting-out' : '',
      isWinner ? 'is-winner' : '',
      hasRevealedCards ? 'is-revealed' : ''
    ].filter(Boolean).join(' ');

    const badges = [];
    if (!p.connected) badges.push('<span class="tag tag-offline">หลุด</span>');
    if (p.sittingOut) badges.push('<span class="tag tag-fold">พักตา</span>');
    const actTag = formatActionTag(p);
    const calloutSideCls = pos.x > 60 ? 'side-left point-right' : 'side-right point-left';
    const outsBubbleHtml = renderAllInCalloutHtml(p, tableState, calloutSideCls);
    const sdHand =
      isShowdown &&
      tableState.lastHandResult &&
      tableState.lastHandResult.showdownHands &&
      tableState.lastHandResult.showdownHands[p.id];
    if (sdHand && sdHand.nameTh) {
      badges.push(`<span class="showdown-hand-pill${isWinner ? ' is-win' : ''}">${escapeHtml(sdHand.nameTh)}</span>`);
    }

    // Player's real name ALWAYS stays on row 1 — never overwritten by ALL-IN / CHECK / CALL!
    // Action status or persistent Winner strip renders cleanly in its own dedicated bottom strip.
    let stripHtml = '';
    if (isWinner) {
      stripHtml = `<div class="n8-action-strip act-win">ชนะ +${fmtAmt(winAmt, tableState)}</div>`;
    } else if (p.mucked) {
      stripHtml = `<div class="n8-action-strip act-fold">คว่ำไพ่</div>`;
    } else if (actTag) {
      // At showdown, clear old mid-hand action tags (ALL-IN/CALL/CHECK) so losing seats stay clean (keep FOLD)
      const keepAtShowdown = actTag.cls === 'act-fold';
      if (!isShowdown || keepAtShowdown) {
        const isNewAction = p.lastAction !== (animState.playerActions.get(p.id) || '');
        stripHtml = `<div class="n8-action-strip ${actTag.cls}${isNewAction ? ' act-pop' : ''}">${escapeHtml(actTag.text)}</div>`;
      }
    }
    const showTimeBar = p.isTurn && tableState && tableState.turnDeadline;

    let cardsHtml = '';
    if (hasRevealedCards) {
      const hasWinCards = bestCards && bestCards.size > 0;
      const c0 = p.holeCards[0];
      const c1 = p.holeCards[1];
      const c0Win = hasWinCards && bestCards.has(c0.code);
      const c1Win = hasWinCards && bestCards.has(c1.code);
      const c0Dim = hasWinCards && !c0Win;
      const c1Dim = hasWinCards && !c1Win;
      const seatPremTier = (!p.folded && !c0Dim && !c1Dim) ? getPremiumHandTier(p.holeCards) : null;
      const seatPremFxHtml = seatPremTier
        ? `<div class="n8-prem-fx is-${seatPremTier}" aria-hidden="true"><span class="n8-prem-aura"></span><span class="n8-prem-spark sp-1"></span><span class="n8-prem-spark sp-2"></span></div>`
        : '';

      if (revealIdx >= 0) {
        const baseDelay = revealIdx * 680;
        cardsHtml = `<div class="n8-seat-cards is-revealed">
          ${renderFlipCardHtml(c0, { mini: true, highlight: c0Win, dim: c0Dim, premiumTier: seatPremTier, delayMs: baseDelay, durMs: 500, wrapClass: 'reveal-flip' })}
          ${renderFlipCardHtml(c1, { mini: true, highlight: c1Win, dim: c1Dim, premiumTier: seatPremTier, delayMs: baseDelay + 100, durMs: 500, wrapClass: 'reveal-flip' })}
          ${seatPremFxHtml}
        </div>`;
      } else {
        cardsHtml = `<div class="n8-seat-cards is-revealed">
          ${renderCardHtml(c0, { mini: true, highlight: c0Win, dim: c0Dim, premiumTier: seatPremTier })}
          ${renderCardHtml(c1, { mini: true, highlight: c1Win, dim: c1Dim, premiumTier: seatPremTier })}
          ${seatPremFxHtml}
        </div>`;
      }
    } else if (p.hasCards && !p.folded && !p.mucked) {
      const landed = animState.isDealSequenceActive && animState.dealtSlots.has(p.id)
        ? animState.dealtSlots.get(p.id)
        : 2;
      cardsHtml = `<div class="n8-seat-cards">
        <div class="pcard back mini${landed < 1 ? ' deal-hidden' : ''}"></div>
        <div class="pcard back mini${landed < 2 ? ' deal-hidden' : ''}"></div>
      </div>`;
    }

    return `
      <div class="${cls}" data-pid="${escapeHtml(p.id)}" style="left:${pos.x}%;top:${pos.y}%;">
        ${p.isTurn ? '<span class="n8-turn-arrow" aria-hidden="true"></span>' : ''}
        ${isWinner ? '<span class="n8-win-badge">WIN</span>' : ''}
        ${outsBubbleHtml}
        <div class="n8-seat-top">
          <div class="n8-avatar-ring">
            <img src="${avatarSrc(p.avatar)}" alt="${escapeHtml(p.name)}" />
          </div>
          ${cardsHtml}
        </div>
        <div class="n8-plate-wrap">
          <div class="n8-seat-plate">
            <div class="n8-seat-header">${escapeHtml(p.name)}</div>
            <div class="n8-seat-stack">${fmtAmt(p.chips, tableState)}</div>
            ${stripHtml}
          </div>
        </div>
        ${showTimeBar ? '<div class="n8-timer-row"><div class="n8-timebar-track"><div class="n8-timebar-fill" data-timer-bar></div></div></div>' : ''}
        ${badges.length ? `<div class="n8-seat-status">${badges.join('')}</div>` : ''}
      </div>
    `;
  }

  function clearQueuedPreAction() {
    queuedPreAction = null;
    if (preActionTimer) {
      clearTimeout(preActionTimer);
      preActionTimer = null;
    }
    if ($('btn-pre-checkfold')) $('btn-pre-checkfold').classList.remove('active');
  }

  function renderActionBar(state, me) {
    const valid = state.validActions;
    const actionRow = $('action-buttons-row');
    const raisePanel = $('raise-panel');
    const nextRow = $('next-hand-row');
    const preRow = $('preaction-row');
    const statusPill = $('status-bar-pill');

    // Reset pre-actions whenever hand or street changes (classic N8 safety!)
    if (state.handNumber !== lastPreActionHand || state.phase !== lastPreActionPhase) {
      lastPreActionHand = state.handNumber;
      lastPreActionPhase = state.phase;
      clearQueuedPreAction();
    }

    if (valid) {
      nextRow.classList.add('hidden');
      preRow.classList.add('hidden');
      statusPill.classList.add('hidden');

      // Execute armed N8 Pre-Action automatically when Hero's turn arrives!
      if (queuedPreAction) {
        const mode = queuedPreAction;
        clearQueuedPreAction();
        if (mode === 'check_fold') {
          actionRow.classList.add('hidden');
          raisePanel.classList.add('hidden');
          statusPill.classList.remove('hidden');
          statusPill.textContent = valid.canCheck ? 'ผ่านอัตโนมัติ...' : 'หมอบอัตโนมัติ...';
          preActionTimer = setTimeout(() => {
            preActionTimer = null;
            sendPlayerAction(valid.canCheck ? 'check' : 'fold');
          }, 220);
          return;
        }
        if (mode === 'auto_check' && valid.canCheck) {
          actionRow.classList.add('hidden');
          raisePanel.classList.add('hidden');
          statusPill.classList.remove('hidden');
          statusPill.textContent = 'ผ่านอัตโนมัติ...';
          preActionTimer = setTimeout(() => {
            preActionTimer = null;
            sendPlayerAction('check');
          }, 220);
          return;
        }
        // If auto_check was armed but someone bet/raised -> cancel silently and show normal buttons!
      }

      actionRow.classList.remove('hidden');

      const btnFold = $('btn-act-fold');
      const btnCall = $('btn-act-call');
      const btnRaise = $('btn-act-raise');

      // Reset free-check fold confirmation whenever actions re-render
      if (!valid.canCheck) {
        pendingFreeFoldConfirm = false;
      }
      btnFold.classList.toggle('is-free-check', Boolean(valid.canCheck && !pendingFreeFoldConfirm));
      btnFold.classList.toggle('is-confirm-fold', Boolean(valid.canCheck && pendingFreeFoldConfirm));
      btnFold.innerHTML = pendingFreeFoldConfirm
        ? `<span class="act-btn-amt">ยืนยันหมอบ</span>`
        : `<span class="act-btn-amt">หมอบ</span>`;

      if (valid.canCheck) {
        btnCall.innerHTML = `<span class="act-btn-amt">ผ่าน</span>`;
      } else if (valid.callAmount >= (me ? me.chips : 0)) {
        btnCall.innerHTML = `<span class="act-btn-label">เทหน้าตัก</span><span class="act-btn-amt">${fmtAmt(valid.callAmount, state)}</span>`;
      } else {
        btnCall.innerHTML = `<span class="act-btn-label">ตาม</span><span class="act-btn-amt">${fmtAmt(valid.callAmount, state)}</span>`;
      }

      if (valid.canRaise) {
        btnRaise.disabled = false;
        if (isDesktopLayout()) raisePanelOpen = true;
        setupRaiseSlider(valid, state);
      } else {
        btnRaise.disabled = true;
        btnRaise.classList.remove('is-confirm');
        btnRaise.innerHTML = `<span class="act-btn-label">เกทับไม่ได้</span>`;
        raisePanelOpen = false;
      }

      raisePanel.classList.toggle('hidden', !raisePanelOpen || !valid.canRaise);
      return;
    }

    raisePanelOpen = false;
    $('btn-act-raise').classList.remove('is-confirm');
    actionRow.classList.add('hidden');
    raisePanel.classList.add('hidden');

    if (state.phase === 'waiting' || state.phase === 'showdown') {
      clearQueuedPreAction();
      preRow.classList.add('hidden');
      // Auto-deal in progress after Showdown: hide manual button and show smooth countdown!
      if (state.phase === 'showdown' && state.nextHandAt) {
        nextRow.classList.add('hidden');
        statusPill.classList.remove('hidden');
        const approxNow = Date.now() + serverClockOffsetMs;
        const secNext = Math.max(1, Math.ceil((state.nextHandAt - approxNow) / 1000));
        statusPill.textContent = `กำลังแจกไพ่ตาต่อไป... (${secNext} วิ)`;
        return;
      }

      const canDeal = state.eligibleForNextHand >= 2;
      const isHost = me && state.hostId === me.id;
      const isDealer = me && me.isDealer;
      const canClickStart = canDeal && (state.handNumber > 0 || isHost || isDealer);

      if (canClickStart) {
        nextRow.classList.remove('hidden');
        $('btn-start-hand').textContent = state.handNumber === 0 ? 'เริ่มแจกไพ่ตาแรก' : 'แจกไพ่ตาต่อไป';
        statusPill.classList.add('hidden');
      } else {
        nextRow.classList.add('hidden');
        statusPill.classList.remove('hidden');
        if (!canDeal) {
          statusPill.textContent = 'ต้องมีผู้เล่นที่มีชิปอย่างน้อย 2 คนถึงจะเริ่มได้';
        } else {
          const host = state.players.find((p) => p.id === state.hostId);
          statusPill.textContent = `รอ ${host ? host.name : 'เจ้าของห้อง'} กดเริ่มเกม`;
        }
      }
      return;
    }

    nextRow.classList.add('hidden');
    if (state.isDealing) {
      clearQueuedPreAction();
      preRow.classList.add('hidden');
      statusPill.classList.remove('hidden');
      statusPill.textContent = animState.dealStage === 'flipping'
        ? 'กำลังเปิดไพ่...'
        : 'กำลังแจกไพ่...';
    } else if (state.isRunout) {
      clearQueuedPreAction();
      preRow.classList.add('hidden');
      statusPill.classList.remove('hidden');
      const phaseLbl =
        state.phase === 'preflop' ? 'กำลังเปิดไพ่ 3 ใบแรก...'
        : state.phase === 'flop' ? 'กำลังลุ้นไพ่ใบที่ 4...'
        : state.phase === 'turn' ? 'กำลังลุ้นไพ่ใบสุดท้าย...'
        : 'กำลังสรุปผลผู้ชนะ...';
      statusPill.textContent = `เทหน้าตัก! ${phaseLbl}`;
    } else {
      // Show Natural8 Pre-Action Checkboxes (หมอบล่วงหน้า / ผ่านออโต้) when Hero is active in hand & waiting!
      const canUsePreActions = Boolean(
        me && me.inHand && !me.folded && !me.allIn && !me.isTurn &&
        ['preflop', 'flop', 'turn', 'river'].includes(state.phase)
      );
      if (canUsePreActions) {
        const facingBet = (state.currentStreetBet || 0) > (me.currentBet || 0);
        $('pre-checkfold-label').textContent = facingBet ? 'หมอบล่วงหน้า' : 'ผ่าน / หมอบ';
        $('btn-pre-checkfold').classList.toggle('active', queuedPreAction === 'check_fold');
        preRow.classList.remove('hidden');
        statusPill.classList.add('hidden');
      } else {
        clearQueuedPreAction();
        preRow.classList.add('hidden');
        statusPill.classList.remove('hidden');
        const activeP = state.players.find((p) => p.isTurn);
        statusPill.textContent = activeP ? `รอ ${activeP.name} ตัดสินใจ...` : 'กำลังดำเนินเกม...';
      }
    }
  }

  let raiseSliderMin = 20;
  let raiseSliderMax = 1000;
  let raiseSliderStep = 10;

  function setupRaiseSlider(valid, state) {
    raiseSliderMin = valid.minRaiseTo;
    raiseSliderMax = valid.maxBet;
    raiseSliderStep = Math.max(1, (state && state.config && state.config.smallBlind) || 10);

    const presets = [
      { key: 'p1', label: '25%', val: valid.currentStreetBet + Math.round(valid.potTotal * 0.25) },
      { key: 'p4', label: '50%', val: valid.currentStreetBet + Math.round(valid.potTotal * 0.5) },
      { key: 'p2', label: '75%', val: valid.currentStreetBet + Math.round(valid.potTotal * 0.75) },
      { key: 'p3', label: '100%', val: valid.currentStreetBet + valid.potTotal },
      { key: 'allin', label: 'All-In', val: valid.maxBet }
    ];

    currentRaisePresetTargets = {};
    presets.forEach((pr) => {
      const clamped = Math.min(valid.maxBet, Math.max(valid.minRaiseTo, pr.val));
      currentRaisePresetTargets[pr.key] = clamped;
      const btn = document.querySelector(`.preset-btn[data-preset="${pr.key}"]`);
      if (btn) btn.textContent = pr.label;
    });

    let currentVal = Number($('raise-slider').value);
    if (!raisePanelOpen || currentVal < valid.minRaiseTo || currentVal > valid.maxBet) {
      currentVal = valid.minRaiseTo;
    }
    updateRaiseDisplay(currentVal, valid);
  }

  function updateRaiseDisplay(val, valid) {
    const v = Math.min(valid.maxBet, Math.max(valid.minRaiseTo, Math.round(Number(val))));
    $('raise-slider').value = v;
    $('raise-amount-display').textContent = fmt(v);

    // Update N8 slider fill & thumb (horizontal on Desktop PC, vertical on Mobile!)
    const span = Math.max(1, valid.maxBet - valid.minRaiseTo);
    const pct = valid.maxBet === valid.minRaiseTo ? 100 : ((v - valid.minRaiseTo) / span) * 100;
    const fillEl = $('vslider-fill');
    const thumbEl = $('vslider-thumb');
    const desktop = isDesktopLayout();
    if (desktop) {
      fillEl.style.width = `${pct.toFixed(1)}%`;
      fillEl.style.height = '100%';
      thumbEl.style.left = `${pct.toFixed(1)}%`;
      thumbEl.style.bottom = '';
    } else {
      fillEl.style.width = '';
      fillEl.style.height = `${pct.toFixed(1)}%`;
      thumbEl.style.left = '';
      thumbEl.style.bottom = `${pct.toFixed(1)}%`;
    }

    // Highlight at most one exact matching preset pill (never light up 2 at once!)
    const matchOrder = v >= valid.maxBet ? ['allin'] : ['p1', 'p4', 'p2', 'p3'];
    const matchedKey = matchOrder.find((k) => currentRaisePresetTargets[k] === v) || null;
    document.querySelectorAll('.preset-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.preset === matchedKey);
    });

    // Update bottom-right Raise button directly (Desktop 1-click vs Mobile 1-thumb confirm!)
    const btnRaise = $('btn-act-raise');
    btnRaise.classList.toggle('is-confirm', !desktop && raisePanelOpen);
    if (desktop) {
      const lbl = v >= valid.maxBet ? 'เทหน้าตัก' : (valid.currentStreetBet === 0 ? 'ลงชิป' : 'เกทับ');
      btnRaise.innerHTML = `<span class="act-btn-label">${lbl}</span><span class="act-btn-amt">${fmt(v)}</span>`;
    } else if (raisePanelOpen) {
      const lbl = v >= valid.maxBet ? 'ยืนยันเทหน้าตัก' : (valid.currentStreetBet === 0 ? 'ยืนยันลงชิป' : 'ยืนยันเกทับ');
      btnRaise.innerHTML = `<span class="act-btn-label">${lbl}</span><span class="act-btn-amt">${fmt(v)}</span>`;
    } else {
      const lbl = valid.currentStreetBet === 0 ? 'ลงชิป' : 'เกทับ';
      btnRaise.innerHTML = `<span class="act-btn-label">${lbl}</span><span class="act-btn-amt">${fmt(valid.minRaiseTo)}</span>`;
    }
  }

  // Dual-Axis N8 Touch/Mouse Drag Slider Interaction (Horizontal on PC, Vertical on Mobile)
  let draggingVSlider = false;
  function updateVSliderFromPointer(e) {
    if (!tableState || !tableState.validActions) return;
    const track = $('vslider-track');
    const rect = track.getBoundingClientRect();
    const isHoriz = rect.width > rect.height;
    const ratio = isHoriz
      ? Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)))
      : Math.max(0, Math.min(1, (rect.bottom - e.clientY) / Math.max(1, rect.height)));
    const raw = raiseSliderMin + ratio * (raiseSliderMax - raiseSliderMin);
    const snapped = ratio > 0.97 ? raiseSliderMax : Math.round(raw / raiseSliderStep) * raiseSliderStep;
    const prev = Number($('raise-slider').value);
    updateRaiseDisplay(snapped, tableState.validActions);
    if (Number($('raise-slider').value) !== prev && window.pokerSfx) {
      window.pokerSfx.playSliderTick();
    }
  }

  $('vslider-track').addEventListener('pointerdown', (e) => {
    e.preventDefault();
    draggingVSlider = true;
    $('vslider-track').setPointerCapture(e.pointerId);
    updateVSliderFromPointer(e);
  });
  $('vslider-track').addEventListener('pointermove', (e) => {
    if (!draggingVSlider) return;
    e.preventDefault();
    updateVSliderFromPointer(e);
  });
  $('vslider-track').addEventListener('pointerup', () => { draggingVSlider = false; });
  $('vslider-track').addEventListener('pointercancel', () => { draggingVSlider = false; });

  // Natural8 PC mouse-wheel bet sizing on raise panel
  $('raise-panel').addEventListener('wheel', (e) => {
    if (!isDesktopLayout() || !tableState || !tableState.validActions || !tableState.validActions.canRaise) return;
    e.preventDefault();
    const step = Math.max(1, (tableState.config && tableState.config.bigBlind) || 20);
    const dir = e.deltaY < 0 ? 1 : -1;
    const prev = Number($('raise-slider').value);
    updateRaiseDisplay(prev + dir * step, tableState.validActions);
    if (Number($('raise-slider').value) !== prev && window.pokerSfx) {
      window.pokerSfx.playSliderTick();
    }
  }, { passive: false });

  // Seamless layout switch if user resizes browser across desktop/mobile breakpoint
  let lastDesktopMode = isDesktopLayout();
  let resizeLayoutTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeLayoutTimer);
    resizeLayoutTimer = setTimeout(() => {
      const nowDesktop = isDesktopLayout();
      if (nowDesktop !== lastDesktopMode) {
        lastDesktopMode = nowDesktop;
        if (tableState && currentMode === 'player') {
          if (!nowDesktop) raisePanelOpen = false;
          renderPlayerView(tableState);
        }
      }
    }, 100);
  });

  $('btn-pre-checkfold').addEventListener('click', () => {
    if (window.pokerSfx) window.pokerSfx.playUiClick();
    queuedPreAction = queuedPreAction === 'check_fold' ? null : 'check_fold';
    $('btn-pre-checkfold').classList.toggle('active', queuedPreAction === 'check_fold');
  });

  // Action Button Handlers (with N8 Free-Check Fold Protection!)
  let pendingFreeFoldConfirm = false;
  let freeFoldResetTimer = null;

  $('btn-act-fold').addEventListener('click', () => {
    if (!tableState || !tableState.validActions) return;
    if (tableState.validActions.canCheck && !pendingFreeFoldConfirm) {
      pendingFreeFoldConfirm = true;
      if (freeFoldResetTimer) clearTimeout(freeFoldResetTimer);
      freeFoldResetTimer = setTimeout(() => {
        pendingFreeFoldConfirm = false;
        if (tableState && currentMode === 'player') {
          const me = tableState.players.find((p) => p.id === myPlayerId);
          renderActionBar(tableState, me);
        }
      }, 3200);
      if (window.pokerSfx) window.pokerSfx.playUiClick();
      showToast('ผ่าน (Check) ฟรีได้นะ! กดหมอบอีกครั้งถ้าจะหมอบจริงๆ', 2600);
      const me = tableState.players.find((p) => p.id === myPlayerId);
      renderActionBar(tableState, me);
      return;
    }
    pendingFreeFoldConfirm = false;
    if (freeFoldResetTimer) clearTimeout(freeFoldResetTimer);
    raisePanelOpen = false;
    sendPlayerAction('fold');
  });
  $('btn-act-call').addEventListener('click', () => {
    if (!tableState || !tableState.validActions) return;
    pendingFreeFoldConfirm = false;
    raisePanelOpen = false;
    sendPlayerAction(tableState.validActions.canCheck ? 'check' : 'call');
  });

  // Tap anywhere outside vertical raise popover to dismiss it effortlessly (mobile popover only!)
  document.addEventListener('pointerdown', (e) => {
    if (!raisePanelOpen || isDesktopLayout()) return;
    if (e.target.closest('#raise-panel') || e.target.closest('#btn-act-raise')) return;
    raisePanelOpen = false;
    $('raise-panel').classList.add('hidden');
    if (tableState && tableState.validActions) {
      updateRaiseDisplay(tableState.validActions.minRaiseTo, tableState.validActions);
    }
  });

  // 1-tap Hand Strength Caption or Top HUD `?` button -> opens Beginner Visual Guide!
  const openBeginnerHelp = () => {
    if (window.pokerSfx) window.pokerSfx.playUiClick();
    openModal('modal-help');
  };
  $('peek-hint-bar').addEventListener('click', openBeginnerHelp);
  if ($('btn-open-help')) $('btn-open-help').addEventListener('click', openBeginnerHelp);

  // Escape closes Raise popover or open modals on desktop
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (raisePanelOpen) {
        raisePanelOpen = false;
        $('raise-panel').classList.add('hidden');
        if (tableState && tableState.validActions) {
          updateRaiseDisplay(tableState.validActions.minRaiseTo, tableState.validActions);
        }
      }
      document.querySelectorAll('.modal-backdrop:not(.hidden)').forEach((m) => m.classList.add('hidden'));
    }
  });
  // N8 Raise Flow: Desktop = direct 1-click submit from always-open horizontal bet bar; Mobile = 1st tap opens vertical popover, 2nd tap confirms!
  $('btn-act-raise').addEventListener('click', () => {
    if (!tableState || !tableState.validActions || !tableState.validActions.canRaise) return;
    const v = tableState.validActions;
    if (!isDesktopLayout() && !raisePanelOpen) {
      raisePanelOpen = true;
      setupRaiseSlider(v, tableState);
      $('raise-panel').classList.remove('hidden');
      if (window.pokerSfx) window.pokerSfx.playUiClick();
      return;
    }
    const target = Number($('raise-slider').value);
    const action = target >= v.maxBet ? 'allin' : 'raise';
    raisePanelOpen = false;
    $('raise-panel').classList.add('hidden');
    $('btn-act-raise').classList.remove('is-confirm');
    sendPlayerAction(action, target);
  });

  $('btn-raise-minus').addEventListener('click', () => {
    if (!tableState || !tableState.validActions) return;
    const step = Math.max(1, tableState.config.bigBlind);
    updateRaiseDisplay(Number($('raise-slider').value) - step, tableState.validActions);
    if (window.pokerSfx) window.pokerSfx.playSliderTick();
  });

  $('btn-raise-plus').addEventListener('click', () => {
    if (!tableState || !tableState.validActions) return;
    const step = Math.max(1, tableState.config.bigBlind);
    updateRaiseDisplay(Number($('raise-slider').value) + step, tableState.validActions);
    if (window.pokerSfx) window.pokerSfx.playSliderTick();
  });

  document.querySelectorAll('.preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!tableState || !tableState.validActions) return;
      const v = tableState.validActions;
      const target = currentRaisePresetTargets[btn.dataset.preset] ?? v.minRaiseTo;
      updateRaiseDisplay(target, v);
      if (window.pokerSfx) window.pokerSfx.playUiClick();
    });
  });

  $('btn-raise-cancel').addEventListener('click', () => {
    raisePanelOpen = false;
    $('raise-panel').classList.add('hidden');
    if (tableState && tableState.validActions) {
      updateRaiseDisplay(tableState.validActions.minRaiseTo, tableState.validActions);
    }
  });

  function sendPlayerAction(action, amount = 0) {
    socket.emit('player_action', { roomCode: currentRoomCode, action, amount }, (res) => {
      if (res && !res.ok) showToast(res.error || 'ทำรายการไม่ได้');
    });
  }

  const startHand = () => {
    socket.emit('start_hand', { roomCode: currentRoomCode }, (res) => {
      if (res && !res.ok) showToast(res.error || 'เริ่มเกมไม่สำเร็จ');
    });
  };
  $('btn-start-hand').addEventListener('click', startHand);
  $('btn-table-start').addEventListener('click', startHand);

  $('btn-show-cards').addEventListener('click', () => {
    socket.emit('reveal_cards', { roomCode: currentRoomCode }, (res) => {
      if (res && !res.ok) showToast(res.error || 'โชว์ไพ่ไม่ได้');
    });
  });

  // ==================== RENDER TABLE VIEW ====================
  function renderTableView(state) {
    $('table-room-code').textContent = state.roomCode;
    $('table-blinds').textContent = `${state.config.smallBlind}/${state.config.bigBlind}`;
    $('table-hand-num').textContent = `ตา #${state.handNumber}`;
    $('table-watermark').textContent = `${fmt(state.config.smallBlind)} / ${fmt(state.config.bigBlind)}`;
    const tableStreetBets = (state.players || []).reduce((s, p) => s + (p.currentBet || 0), 0);
    const tableCollectedPot = Math.max(0, (state.totalPot || 0) - tableStreetBets);
    $('table-pot-amount').textContent = fmtAmt(state.totalPot, state);
    const showTablePotCluster = tableCollectedPot > 0 && state.phase !== 'showdown';
    $('table-pot-chips').classList.toggle('hidden', !showTablePotCluster);
    $('table-pot-chips-val').textContent = fmtAmt(tableCollectedPot, state);

    const canDeal = (state.phase === 'waiting' || (state.phase === 'showdown' && !state.nextHandAt)) && state.eligibleForNextHand >= 2;
    $('btn-table-start').classList.toggle('hidden', !canDeal);
    $('btn-table-start').textContent = state.handNumber === 0 ? 'เริ่มแจกไพ่' : 'ตาต่อไป';

    const { winnerIds, winnerAmounts, bestCards } = getWinnerIdsAndBestCards(state);
    renderSidePots($('table-side-pots'), state);
    renderCommunityCards($('table-community'), state.communityCards || [], bestCards);
    renderWinnerBanner($('table-winner-banner'), state);

    const layer = $('oval-seats-layer');
    const betsLayer = $('oval-bets-layer');
    const dealerLayer = $('oval-dealer-layer');
    const players = state.players;
    const count = players.length;

    if (count === 0) {
      layer.innerHTML = '';
      betsLayer.innerHTML = '';
      dealerLayer.innerHTML = '';
      return;
    }

    const betHtmls = [];
    let tableDealerHtml = '';
    const officialTableOrder = (state.lastHandResult && Array.isArray(state.lastHandResult.showdownOrder))
      ? state.lastHandResult.showdownOrder
      : [];
    const tableOrderMap = new Map();
    let tableSeqIdx = 0;
    officialTableOrder.forEach((pid) => {
      const pl = players.find((x) => x.id === pid);
      if (pl && pl.holeCards && pl.holeCards.length === 2 && !animState.revealedPlayers.has(pid)) {
        tableOrderMap.set(pid, tableSeqIdx++);
      }
    });
    players.forEach((pl) => {
      if (!tableOrderMap.has(pl.id) && pl.holeCards && pl.holeCards.length === 2 && !animState.revealedPlayers.has(pl.id)) {
        tableOrderMap.set(pl.id, tableSeqIdx++);
      }
    });
    layer.innerHTML = players
      .map((p, idx) => {
        const angle = (Math.PI / 2) + (2 * Math.PI * idx) / count;
        const xPct = 50 + 49 * Math.cos(angle);
        const yPct = 50 + 49 * Math.sin(angle);

        if (p.isDealer) {
          const dAngle = angle + 0.24;
          const dx = 50 + 36 * Math.cos(dAngle);
          const dy = 50 + 34 * Math.sin(dAngle);
          tableDealerHtml = `<span class="dealer-puck" style="left:${dx.toFixed(1)}%;top:${dy.toFixed(1)}%;">D</span>`;
        }

        if (p.currentBet > 0) {
          const bx = 50 + 30 * Math.cos(angle);
          const by = 50 + 28 * Math.sin(angle);
          betHtmls.push(renderBetChipHtml(p.currentBet, p.allIn, `left:${bx.toFixed(1)}%;top:${by.toFixed(1)}%;`, state));
        }

        const isWinner = winnerIds.has(p.id);
        const cls = [
          'oval-seat',
          p.isTurn ? 'is-turn' : '',
          p.folded || p.mucked ? 'is-folded' : '',
          p.sittingOut ? 'is-sitting-out' : '',
          isWinner ? 'is-winner' : ''
        ].filter(Boolean).join(' ');

        const badges = [];
        const actTag = formatActionTag(p);
        if (isWinner) {
          badges.push(`<span class="showdown-hand-pill is-win">ชนะ +${fmtAmt(winnerAmounts.get(p.id) || 0, state)}</span>`);
        } else if (p.mucked) {
          badges.push('<span class="tag tag-fold">คว่ำไพ่</span>');
        } else if (actTag && (state.phase !== 'showdown' || actTag.cls === 'act-fold')) {
          badges.push(`<span class="tag ${actTag.cls}">${escapeHtml(actTag.text)}</span>`);
        }
        const tableCallout = renderAllInCalloutHtml(p, state, 'inline-callout');
        if (tableCallout) {
          badges.push(tableCallout);
        }
        const sdHand =
          state.phase === 'showdown' &&
          state.lastHandResult &&
          state.lastHandResult.showdownHands &&
          state.lastHandResult.showdownHands[p.id];
        if (sdHand && sdHand.nameTh) {
          badges.push(`<span class="showdown-hand-pill${isWinner ? ' is-win' : ''}">${escapeHtml(sdHand.nameTh)}</span>`);
        }

        let cardsHtml = '';
        if (p.holeCards && p.holeCards.length === 2) {
          const hasWinCards = bestCards && bestCards.size > 0;
          const c0 = p.holeCards[0];
          const c1 = p.holeCards[1];
          const c0Win = hasWinCards && bestCards.has(c0.code);
          const c1Win = hasWinCards && bestCards.has(c1.code);
          const newlyRevealed = tableOrderMap.has(p.id);
          if (newlyRevealed) {
            const baseDelay = tableOrderMap.get(p.id) * 680;
            cardsHtml = `<div class="seat-mini-cards is-revealed" style="margin-top:4px;">
              ${renderFlipCardHtml(c0, { mini: true, highlight: c0Win, dim: hasWinCards && !c0Win, delayMs: baseDelay, durMs: 500, wrapClass: 'reveal-flip' })}
              ${renderFlipCardHtml(c1, { mini: true, highlight: c1Win, dim: hasWinCards && !c1Win, delayMs: baseDelay + 100, durMs: 500, wrapClass: 'reveal-flip' })}
            </div>`;
          } else {
            cardsHtml = `<div class="seat-mini-cards is-revealed" style="margin-top:4px;">
              ${renderCardHtml(c0, { mini: true, highlight: c0Win, dim: hasWinCards && !c0Win })}
              ${renderCardHtml(c1, { mini: true, highlight: c1Win, dim: hasWinCards && !c1Win })}
            </div>`;
          }
        } else if (p.hasCards && !p.folded && !p.mucked) {
          const landed = animState.isDealSequenceActive && animState.dealtSlots.has(p.id)
            ? animState.dealtSlots.get(p.id)
            : 2;
          cardsHtml = `<div class="seat-mini-cards" style="margin-top:4px;">
            <div class="pcard back mini${landed < 1 ? ' deal-hidden' : ''}"></div>
            <div class="pcard back mini${landed < 2 ? ' deal-hidden' : ''}"></div>
          </div>`;
        }

        const showTableTimer = p.isTurn && state.turnDeadline;

        return `
          <div class="${cls}" data-pid="${escapeHtml(p.id)}" style="left:${xPct.toFixed(1)}%;top:${yPct.toFixed(1)}%;">
            <div class="avatar-wrap">
              <img class="avatar-img" src="${avatarSrc(p.avatar)}" alt="${escapeHtml(p.name)}" />
            </div>
            <div class="seat-info">
              <div class="seat-name" style="font-size:13px;">${escapeHtml(p.name)}</div>
              <div class="seat-stack" style="font-size:13px;">${fmtAmt(p.chips, state)}</div>
              ${showTableTimer ? '<div class="n8-timer-row" style="width:100%;margin-top:3px;"><div class="n8-timebar-track"><div class="n8-timebar-fill" data-timer-bar></div></div><span class="n8-timer-sec" data-timer-label></span></div>' : ''}
              <div class="seat-badges" style="margin-top:2px;">${badges.join('')}</div>
              ${cardsHtml}
            </div>
          </div>
        `;
      })
      .join('');
    betsLayer.innerHTML = betHtmls.join('');
    dealerLayer.innerHTML = tableDealerHtml;
  }

  $('btn-table-exit').addEventListener('click', () => {
    socket.emit('leave_room', {}, () => {});
    localStorage.removeItem('party_poker_session');
    currentRoomCode = null;
    currentMode = null;
    releaseWakeLock();
    showScreen('lobby');
  });

  // ==================== NATURAL8 CLEAN BIG-CARD 360° LIVE RIVER SQUEEZE ====================
  let rsqDragging = false;
  let rsqDragStartX = 0;
  let rsqDragStartY = 0;
  let rsqStartTime = 0;
  let rsqMaxMovedPx = 0;
  let rsqLocalDx = 0;
  let rsqLocalDy = 0;
  let rsqLocalProgress = 0;
  let rsqLastEmitAt = 0;
  let rsqRenderedCardCode = null;
  let rsqSnappedOpen = false;
  let rsqRafId = null;

  function applyRiverSqueezeVisual(dxPct, dyPct, peeled = false, spring = false) {
    const dx = Math.max(-135, Math.min(135, Number(dxPct) || 0));
    const dy = Math.max(-135, Math.min(135, Number(dyPct) || 0));
    const backEl = $('rsq-card-back');
    const stageEl = $('rsq-card-stage');
    if (backEl) {
      backEl.classList.toggle('is-spring', Boolean(spring));
      backEl.classList.toggle('is-peeled', Boolean(peeled));
      backEl.style.transform = `translate3d(${dx.toFixed(2)}%, ${dy.toFixed(2)}%, 0) rotate(${(dx * 0.085).toFixed(2)}deg)`;
    }
    if (stageEl) {
      // Subtle tactile 3D tilt following the peel direction like holding a real card
      const rotY = Math.max(-9, Math.min(9, dx * 0.08));
      const rotX = Math.max(-9, Math.min(9, -dy * 0.08));
      stageEl.style.transform = `perspective(900px) rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
    }
  }

  function renderRiverSqueezeOverlay(state) {
    const overlay = $('river-squeeze-overlay');
    if (!overlay) return;
    const sq = state && state.riverSqueeze;
    if (!sq || !sq.card) {
      overlay.classList.add('hidden');
      rsqDragging = false;
      if (rsqRafId) {
        cancelAnimationFrame(rsqRafId);
        rsqRafId = null;
      }
      rsqLocalDx = 0;
      rsqLocalDy = 0;
      rsqLocalProgress = 0;
      rsqRenderedCardCode = null;
      rsqSnappedOpen = false;
      return;
    }

    const isMeSqueezer = currentMode === 'player' && sq.playerId === myPlayerId;
    overlay.classList.remove('hidden');

    // Zero text clutter for the squeezer; minimal name pill ONLY for spectators
    const specPill = $('rsq-spectator-pill');
    if (specPill) {
      specPill.classList.toggle('hidden', isMeSqueezer);
      if (!isMeSqueezer) {
        $('rsq-avatar').src = avatarSrc(sq.playerAvatar);
        $('rsq-title').textContent = sq.playerName;
      }
    }

    if (rsqRenderedCardCode !== sq.card.code) {
      rsqRenderedCardCode = sq.card.code;
      rsqSnappedOpen = false;
      $('rsq-card-face').innerHTML = renderCardHtml(sq.card);
    }

    const stage = $('rsq-card-stage');
    stage.classList.toggle('is-interactive', isMeSqueezer);
    const rsqOpenBtn = $('btn-rsq-open');
    if (rsqOpenBtn) rsqOpenBtn.classList.toggle('hidden', !isMeSqueezer || rsqSnappedOpen);

    if (!rsqDragging && !rsqSnappedOpen) {
      const serverDx = typeof sq.dx === 'number' ? sq.dx : 0;
      const serverDy = typeof sq.dy === 'number' ? sq.dy : -(sq.progress || 0);
      applyRiverSqueezeVisual(isMeSqueezer ? rsqLocalDx : serverDx, isMeSqueezer ? rsqLocalDy : serverDy, false, false);
    }
  }

  const rsqStage = $('rsq-card-stage');
  if (rsqStage) {
    const snapRiverOpen = (dirPx = 0, dirPy = -125) => {
      if (rsqSnappedOpen) return;
      rsqSnappedOpen = true;
      rsqDragging = false;
      if (rsqRafId) {
        cancelAnimationFrame(rsqRafId);
        rsqRafId = null;
      }
      rsqStage.classList.remove('is-dragging');
      const len = Math.hypot(dirPx, dirPy) || 1;
      applyRiverSqueezeVisual((dirPx / len) * 135, (dirPy / len) * 135, true, false);
      if (window.pokerSfx) window.pokerSfx.playCard();
      const rsqOpenBtn = $('btn-rsq-open');
      if (rsqOpenBtn) rsqOpenBtn.classList.add('hidden');
      socket.emit('river_squeeze_reveal', { roomCode: currentRoomCode }, () => {});
    };

    const rsqOpenBtn = $('btn-rsq-open');
    if (rsqOpenBtn) {
      rsqOpenBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        const sq = tableState && tableState.riverSqueeze;
        if (!sq || currentMode !== 'player' || sq.playerId !== myPlayerId) return;
        snapRiverOpen(0, -125);
      });
    }

    rsqStage.addEventListener('pointerdown', (e) => {
      const sq = tableState && tableState.riverSqueeze;
      if (!sq || currentMode !== 'player' || sq.playerId !== myPlayerId || rsqSnappedOpen) return;
      e.preventDefault();
      rsqDragging = true;
      rsqDragStartX = e.clientX;
      rsqDragStartY = e.clientY;
      rsqStartTime = performance.now();
      rsqMaxMovedPx = 0;
      rsqLocalDx = 0;
      rsqLocalDy = 0;
      rsqLocalProgress = 0;
      rsqStage.classList.add('is-dragging');
      rsqStage.setPointerCapture(e.pointerId);
      if (window.pokerSfx) window.pokerSfx.playCardPeek();
    });

    rsqStage.addEventListener('pointermove', (e) => {
      if (!rsqDragging || rsqSnappedOpen) return;
      const sq = tableState && tableState.riverSqueeze;
      if (!sq || sq.playerId !== myPlayerId) {
        rsqDragging = false;
        return;
      }
      e.preventDefault();
      const rect = rsqStage.getBoundingClientRect();
      const dx = e.clientX - rsqDragStartX;
      const dy = e.clientY - rsqDragStartY;
      rsqMaxMovedPx = Math.max(rsqMaxMovedPx, Math.hypot(dx, dy));
      rsqLocalDx = Math.max(-120, Math.min(120, (dx / Math.max(70, rect.width)) * 105));
      rsqLocalDy = Math.max(-120, Math.min(120, (dy / Math.max(90, rect.height)) * 105));
      rsqLocalProgress = Math.min(100, Math.round(Math.hypot(rsqLocalDx, rsqLocalDy)));

      if (!rsqRafId) {
        rsqRafId = requestAnimationFrame(() => {
          rsqRafId = null;
          if (!rsqSnappedOpen) {
            applyRiverSqueezeVisual(rsqLocalDx, rsqLocalDy, false, false);
          }
        });
      }

      if (rsqLocalProgress >= 66) {
        snapRiverOpen(rsqLocalDx, rsqLocalDy);
        return;
      }

      const now = performance.now();
      if (now - rsqLastEmitAt > 36) {
        rsqLastEmitAt = now;
        socket.emit('river_squeeze_progress', {
          roomCode: currentRoomCode,
          progress: rsqLocalProgress,
          dx: Math.round(rsqLocalDx),
          dy: Math.round(rsqLocalDy)
        });
      }
    });

    const endRsqDrag = () => {
      if (!rsqDragging) return;
      rsqDragging = false;
      if (rsqRafId) {
        cancelAnimationFrame(rsqRafId);
        rsqRafId = null;
      }
      rsqStage.classList.remove('is-dragging');
      if (rsqSnappedOpen) return;
      if (rsqMaxMovedPx < 10 && performance.now() - rsqStartTime < 260) {
        snapRiverOpen(0, -125);
        return;
      }
      // Silky spring-back so player can peek from any other side/corner!
      rsqLocalDx = 0;
      rsqLocalDy = 0;
      rsqLocalProgress = 0;
      applyRiverSqueezeVisual(0, 0, false, true);
      if (tableState && tableState.riverSqueeze && tableState.riverSqueeze.playerId === myPlayerId) {
        socket.emit('river_squeeze_progress', { roomCode: currentRoomCode, progress: 0, dx: 0, dy: 0 });
      }
    };
    rsqStage.addEventListener('pointerup', endRsqDrag);
    rsqStage.addEventListener('pointercancel', endRsqDrag);
  }

  // ==================== REBUY MODAL ====================
  function openRebuyModal() {
    if (tableState && tableState.config) {
      $('input-rebuy-amount').value = tableState.config.startingChips;
    }
    openModal('modal-rebuy');
  }

  $('btn-quick-rebuy').addEventListener('click', openRebuyModal);
  if ($('btn-busted-rebuy')) $('btn-busted-rebuy').addEventListener('click', openRebuyModal);
  $('btn-menu-rebuy').addEventListener('click', () => {
    closeModal('modal-menu');
    openRebuyModal();
  });

  let dismissedRebuyKey = '';

  function approvePendingRebuy(requestId) {
    socket.emit('host_approve_rebuy', { roomCode: currentRoomCode, requestId }, (res) => {
      if (!res?.ok) showToast(res?.error || 'อนุมัติไม่สำเร็จ');
      else showToast(`อนุมัติ +${fmt(res.amount)} ชิปแล้ว`);
    });
  }

  function rejectPendingRebuy(requestId) {
    socket.emit('host_reject_rebuy', { roomCode: currentRoomCode, requestId }, (res) => {
      if (!res?.ok) showToast(res?.error || 'ปฏิเสธไม่สำเร็จ');
    });
  }

  function renderHostRebuyBar(state) {
    const bar = $('host-rebuy-bar');
    const menuBadge = $('menu-pending-badge');
    const isHost = Boolean(state && state.hostId === myPlayerId);
    const list = (state && Array.isArray(state.pendingRebuys)) ? state.pendingRebuys : [];

    // Always show red notification count badge on Menu icon when Host has pending rebuys!
    if (menuBadge) {
      menuBadge.classList.toggle('hidden', !isHost || list.length === 0);
      menuBadge.textContent = String(list.length);
    }

    if (!bar) return;
    const reqSig = list.map((r) => r.id).join(',');
    if (list.length === 0) {
      dismissedRebuyKey = '';
    }
    if (!isHost || list.length === 0 || (dismissedRebuyKey && dismissedRebuyKey === reqSig)) {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }
    const rate = Number(state.config && state.config.chipRate) || 0;
    bar.innerHTML = list
      .map((r) => {
        const baht = rate ? ` (${fmtBahtValue(r.amount, rate)})` : '';
        return `
          <div class="host-rebuy-item">
            <div class="host-rebuy-info">
              <img src="${avatarSrc(r.avatar)}" alt="" />
              <span><b>${escapeHtml(r.name)}</b> ขอเติม +${fmt(r.amount)}${baht}</span>
            </div>
            <div class="host-rebuy-actions">
              <button class="btn btn-emerald btn-xs" data-approve-rebuy="${escapeHtml(r.id)}" type="button">อนุมัติ</button>
              <button class="btn btn-danger btn-xs" data-reject-rebuy="${escapeHtml(r.id)}" type="button">ปฏิเสธ</button>
              <button class="host-rebuy-dismiss" data-dismiss-rebuy-bar type="button" title="ซ่อนชั่วคราว (เปิดอนุมัติได้ในเมนูโต๊ะ)">
                <svg class="ico-sm"><use href="#i-close"/></svg>
              </button>
            </div>
          </div>
        `;
      })
      .join('');
    bar.classList.remove('hidden');

    bar.querySelectorAll('[data-approve-rebuy]').forEach((btn) => {
      btn.addEventListener('click', () => approvePendingRebuy(btn.dataset.approveRebuy));
    });
    bar.querySelectorAll('[data-reject-rebuy]').forEach((btn) => {
      btn.addEventListener('click', () => rejectPendingRebuy(btn.dataset.rejectRebuy));
    });
    bar.querySelectorAll('[data-dismiss-rebuy-bar]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dismissedRebuyKey = reqSig;
        bar.classList.add('hidden');
        showToast('ซ่อนแถบแล้ว — กดอนุมัติได้ตลอดเวลาในเมนูตั้งค่า', 2600);
      });
    });
  }

  $('btn-confirm-rebuy').addEventListener('click', () => {
    const amount = customRebuyMode
      ? Math.max(100, Number($('input-rebuy-amount').value) || 1000)
      : selectedRebuy;
    socket.emit('rebuy', { roomCode: currentRoomCode, amount }, (res) => {
      if (!res || !res.ok) {
        showToast(res?.error || 'เติมชิปไม่สำเร็จ');
        return;
      }
      closeModal('modal-rebuy');
      showToast(
        res.pending
          ? `ส่งคำขอเติมชิป +${fmt(amount)} แล้ว รอหัวหน้าห้องอนุมัติ`
          : `เติมชิป +${fmt(amount)} เรียบร้อย`
      );
    });
  });

  // ==================== SETTLEMENT MODAL (BANKER POOL + DIRECT TRANSFER) ====================
  function syncRateUIFromRoom(state) {
    if (!state || !state.config || state.config.chipRate === undefined) return;
    if (selectedRatePreset === 'custom') return;
    const r = Number(state.config.chipRate);
    const known = ['1', '0.1', '0.2', '0'];
    const match = known.find((k) => Math.abs(Number(k) - r) < 0.0001);
    if (match !== undefined) {
      selectedRatePreset = match;
      $('rate-custom-wrap').classList.add('hidden');
      $('rate-pills').querySelectorAll('.opt-pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.rate === match);
      });
    } else if (r > 0) {
      selectedRatePreset = 'custom';
      $('rate-chips').value = 1000;
      $('rate-baht').value = Math.round(r * 1000 * 100) / 100;
      $('rate-custom-wrap').classList.remove('hidden');
      $('rate-pills').querySelectorAll('.opt-pill').forEach((p) => {
        p.classList.toggle('active', p.dataset.rate === 'custom');
      });
    }
  }

  function getBahtPerChip() {
    if (selectedRatePreset === 'custom') {
      const c = Number($('rate-chips').value) || 1000;
      const b = Number($('rate-baht').value) || 0;
      return b > 0 && c > 0 ? b / c : 0;
    }
    return Number(selectedRatePreset) || 0;
  }

  function fmtBahtValue(chips, rate = getBahtPerChip()) {
    const val = Math.round(chips * rate * 100) / 100;
    return `${val.toLocaleString('th-TH')} ฿`;
  }

  function fmtMoneyPrimary(chips, rate = getBahtPerChip()) {
    if (!rate) return `${fmt(chips)} ชิป`;
    return fmtBahtValue(chips, rate);
  }

  function fmtRateLabel(rate) {
    if (!rate) return 'นับแค่ชิป';
    if (Math.abs(rate - 1) < 0.0001) return '1 ชิป = 1 ฿';
    if (Math.abs(rate - 0.1) < 0.0001) return '10 ชิป = 1 ฿';
    if (Math.abs(rate - 0.2) < 0.0001) return '5 ชิป = 1 ฿';
    const perK = Math.round(rate * 1000 * 100) / 100;
    return `1,000 ชิป = ${perK.toLocaleString('th-TH')} ฿`;
  }

  function formatChipsWithBaht(chips) {
    const rate = getBahtPerChip();
    if (!rate) return `${fmt(chips)} ชิป`;
    if (Math.abs(rate - 1) < 0.0001) return fmtBahtValue(chips, rate);
    return `${fmtBahtValue(chips, rate)} (${fmt(chips)} ชิป)`;
  }

  function renderSettlementModal(state) {
    if (!state || !state.settlement) return;
    const { summary, transfers } = state.settlement;
    const rate = getBahtPerChip();
    const paidSet = new Set(state.paidTransfers || []);
    const hostPlayer = (state.players || []).find((p) => p.id === state.hostId);
    const startChips = (state.config && state.config.startingChips) || 1000;

    $('settle-rate-label').textContent = fmtRateLabel(rate);

    // ---- TAB 1: BANKER POOL (Per-Round Buy-in Ledger + Smart Auto-Deduct Net Cash-Out!) ----
    const totalPoolChips = summary.reduce((s, p) => s + p.totalBuyIn, 0);
    const totalRemainChips = summary.reduce((s, p) => s + p.chips, 0);
    const playersById = new Map((state.players || []).map((pl) => [pl.id, pl]));

    // Section 1: Per-Round Buy-in & Rebuy Checklist (rebuying NEVER erases earlier checked rounds!)
    let totalBuyInEntries = 0;
    let buyInPaidEntries = 0;
    let paidIntoPoolChips = 0;
    const paidByPlayer = new Map();
    const buyInRows = [];

    summary.forEach((p) => {
      const fullP = playersById.get(p.id);
      const entries = (fullP && Array.isArray(fullP.buyIns) && fullP.buyIns.length > 0)
        ? fullP.buyIns
        : [{ id: 'bi-1', amount: p.totalBuyIn, round: 1, type: 'initial' }];

      let playerPaid = 0;
      entries.forEach((bi, idx) => {
        totalBuyInEntries++;
        const key = `buyin:${p.id}:${bi.id}`;
        const isPaid = paidSet.has(key);
        if (isPaid) {
          buyInPaidEntries++;
          paidIntoPoolChips += bi.amount;
          playerPaid += bi.amount;
        }
        const roundLbl = idx === 0 ? 'ซื้อรอบแรก' : `เติมรอบที่ ${idx + 1}`;
        const subChip = rate && Math.abs(rate - 1) > 0.0001
          ? `<span class="settle-sub-txt">${fmt(bi.amount)} ชิป</span>`
          : '';
        buyInRows.push(`
          <button type="button" class="transfer-card${isPaid ? ' is-paid' : ''}" data-transfer-key="${escapeHtml(key)}">
            <span class="transfer-left">
              <span class="paid-check"><svg class="ico-sm"><use href="#i-check"/></svg></span>
              <img class="settle-mini-av" src="${avatarSrc(p.avatar)}" alt="" />
              <span class="transfer-names">
                <b>${escapeHtml(p.name)}</b>
                <span class="settle-sub-txt">${roundLbl}${idx > 0 ? ' (เติมเพิ่ม)' : ''}</span>
              </span>
            </span>
            <span class="settle-amt-col">
              <span class="settle-amt-main num">${idx > 0 ? '+' : ''}${fmtMoneyPrimary(bi.amount, rate)}</span>
              ${isPaid ? '<span class="paid-pill">จ่ายแล้ว</span>' : subChip}
            </span>
          </button>
        `);
      });
      paidByPlayer.set(p.id, playerPaid);
    });

    $('banker-buyin-list').innerHTML = buyInRows.join('');

    const unpaidTotalChips = Math.max(0, totalPoolChips - paidIntoPoolChips);
    $('banker-total-money').textContent = fmtMoneyPrimary(totalPoolChips, rate);
    $('banker-host-sub').textContent = unpaidTotalChips > 0
      ? `เจ้ามือ: ${hostPlayer ? hostPlayer.name : '-'} • เก็บแล้ว ${fmtMoneyPrimary(paidIntoPoolChips, rate)} (ค้าง ${fmtMoneyPrimary(unpaidTotalChips, rate)})`
      : `เจ้ามือกลาง (คนรับเงิน): ${hostPlayer ? hostPlayer.name : '-'} • เก็บครบแล้ว!`;

    // Section 2: Smart Net Settlement with Banker (auto-deducts any unpaid rebuys so each person transfers ONCE!)
    const cashoutOrder = summary
      .map((p) => {
        const paidIn = paidByPlayer.get(p.id) || 0;
        const unpaidIn = Math.max(0, p.totalBuyIn - paidIn);
        const netFlow = p.chips - unpaidIn; // > 0 Banker pays player; < 0 Player owes Banker; 0 settled!
        return { ...p, paidIn, unpaidIn, netFlow };
      })
      .sort((a, b) => b.netFlow - a.netFlow);

    const actionNeededCount = cashoutOrder.filter((p) => p.netFlow !== 0).length;
    let actionDoneCount = 0;

    $('banker-cashout-list').innerHTML = cashoutOrder
      .map((p) => {
        const netSign = p.net > 0 ? '+' : '';
        const netCls = p.net > 0 ? 'net-pos' : p.net < 0 ? 'net-neg' : 'net-zero';
        const profitTxt = p.net === 0
          ? 'เท่าทุน'
          : `${p.net > 0 ? 'กำไร' : 'ขาดทุน'} ${netSign}${fmtMoneyPrimary(Math.abs(p.net), rate).replace(/^-/, '')}`;
        const deductNote = p.unpaidIn > 0
          ? ` · หักค้างเติม ${fmtMoneyPrimary(p.unpaidIn, rate)}`
          : '';

        if (p.netFlow === 0) {
          return `
            <div class="transfer-card is-busted">
              <span class="transfer-left">
                <img class="settle-mini-av" src="${avatarSrc(p.avatar)}" alt="" />
                <span class="transfer-names">
                  <b>${escapeHtml(p.name)}</b>
                  <span class="settle-sub-txt ${netCls}">${profitTxt}${deductNote}</span>
                </span>
              </span>
              <span class="settle-busted-lbl">ไม่ต้องโอนเพิ่ม</span>
            </div>
          `;
        }

        const isRefund = p.netFlow > 0;
        const absFlow = Math.abs(p.netFlow);
        const key = `netbanker:${p.id}:${p.netFlow}`;
        const isPaid = paidSet.has(key);
        if (isPaid) actionDoneCount++;

        return `
          <button type="button" class="transfer-card${isPaid ? ' is-paid' : ''}" data-transfer-key="${escapeHtml(key)}">
            <span class="transfer-left">
              <span class="paid-check"><svg class="ico-sm"><use href="#i-check"/></svg></span>
              <img class="settle-mini-av" src="${avatarSrc(p.avatar)}" alt="" />
              <span class="transfer-names">
                <b>${escapeHtml(p.name)}</b>
                <span class="settle-sub-txt ${netCls}">${profitTxt}${deductNote}</span>
              </span>
            </span>
            <span class="settle-amt-col">
              <span class="settle-amt-main ${isRefund ? 'is-cashout' : 'is-owe'} num">${isRefund ? 'เจ้ามือคืน' : 'โอนเข้ากอง'} ${fmtMoneyPrimary(absFlow, rate)}</span>
              ${isPaid ? `<span class="paid-pill">${isRefund ? 'โอนคืนแล้ว' : 'โอนครบแล้ว'}</span>` : ''}
            </span>
          </button>
        `;
      })
      .join('');

    $('banker-buyin-progress').textContent = `จ่ายเข้ากอง ${buyInPaidEntries}/${totalBuyInEntries}`;
    $('banker-cashout-progress').textContent = `เคลียร์จบวง ${actionDoneCount}/${actionNeededCount}`;
    const balanced = totalRemainChips === totalPoolChips;
    $('banker-balance-check').innerHTML = balanced
      ? `ยอดรวมทั้งโต๊ะ <b>${fmtMoneyPrimary(totalRemainChips, rate)}</b> — ตรงกับเงินกองกลางเป๊ะ (หักค้างเติมให้แล้ว โอนคนละรอบเดียวจบ)`
      : `ชิปบนโต๊ะตอนนี้ <b>${fmtMoneyPrimary(totalRemainChips, rate)}</b> (มีชิปอยู่ในกองกลางที่ยังเล่นค้างตาอยู่)`;

    // ---- TAB 2: DIRECT TRANSFER (Losers pay Winners directly) ----
    $('settle-tbody').innerHTML = summary
      .map((p) => {
        const netCls = p.net > 0 ? 'net-pos' : p.net < 0 ? 'net-neg' : 'net-zero';
        const sign = p.net > 0 ? '+' : '';
        return `
          <tr>
            <td>
              <div class="settle-player-cell">
                <img src="${avatarSrc(p.avatar)}" alt="" />
                <span>${escapeHtml(p.name)}</span>
              </div>
            </td>
            <td>${fmtMoneyPrimary(p.totalBuyIn, rate)}</td>
            <td>${fmtMoneyPrimary(p.chips, rate)}</td>
            <td class="${netCls}">${sign}${fmtMoneyPrimary(p.net, rate)}</td>
          </tr>
        `;
      })
      .join('');

    const transfersEl = $('settle-transfers');
    const progressEl = $('settle-paid-progress');

    if (!transfers || transfers.length === 0) {
      progressEl.classList.add('hidden');
      transfersEl.innerHTML = '<div style="font-size:13px;color:var(--text-muted);text-align:center;padding:8px;">ยังไม่มียอดได้-เสียที่ต้องโอน</div>';
    } else {
      let paidCount = 0;
      transfersEl.innerHTML = transfers
        .map((t) => {
          const key = `${t.fromId}->${t.toId}:${t.amount}`;
          const isPaid = paidSet.has(key);
          if (isPaid) paidCount++;
          return `
            <button type="button" class="transfer-card${isPaid ? ' is-paid' : ''}" data-transfer-key="${escapeHtml(key)}">
              <span class="transfer-left">
                <span class="paid-check"><svg class="ico-sm"><use href="#i-check"/></svg></span>
                <span class="transfer-names"><b>${escapeHtml(t.fromName)}</b> → โอนให้ <b>${escapeHtml(t.toName)}</b></span>
              </span>
              <span class="settle-amt-col">
                <span class="settle-amt-main num">${formatChipsWithBaht(t.amount)}</span>
                ${isPaid ? '<span class="paid-pill">โอนแล้ว</span>' : ''}
              </span>
            </button>
          `;
        })
        .join('');

      progressEl.textContent = `เคลียร์แล้ว ${paidCount}/${transfers.length}`;
      progressEl.classList.remove('hidden');
    }

    // Bind synced tick toggles for ALL checklists — STRICTLY Host-only!
    const isHostUser = Boolean(state && state.hostId === myPlayerId);
    $('modal-settle').querySelectorAll('[data-transfer-key]').forEach((btn) => {
      if (!isHostUser) {
        btn.classList.add('is-readonly');
        btn.setAttribute('aria-disabled', 'true');
        btn.disabled = true;
      } else {
        btn.classList.remove('is-readonly');
        btn.removeAttribute('aria-disabled');
        btn.disabled = false;
        btn.addEventListener('click', () => {
          if (window.pokerSfx) window.pokerSfx.playUiClick();
          socket.emit('toggle_transfer_paid', { roomCode: currentRoomCode, key: btn.dataset.transferKey }, (res) => {
            if (res && !res.ok) showToast(res.error || 'ไม่สามารถแก้ไขได้');
          });
        });
      }
    });
  }

  $('btn-open-settle').addEventListener('click', () => {
    syncRateUIFromRoom(tableState);
    renderSettlementModal(tableState);
    openModal('modal-settle');
  });
  $('btn-table-settle').addEventListener('click', () => {
    syncRateUIFromRoom(tableState);
    renderSettlementModal(tableState);
    openModal('modal-settle');
  });
  $('rate-chips').addEventListener('input', () => renderSettlementModal(tableState));
  $('rate-baht').addEventListener('input', () => renderSettlementModal(tableState));

  $('btn-copy-settle').addEventListener('click', async () => {
    if (!tableState || !tableState.settlement) return;
    const { summary, transfers } = tableState.settlement;
    const rate = getBahtPerChip();
    const paidSet = new Set(tableState.paidTransfers || []);
    const hostPlayer = (tableState.players || []).find((p) => p.id === tableState.hostId);
    const totalPoolChips = summary.reduce((s, p) => s + p.totalBuyIn, 0);
    const lines = [];

    if (settleTab === 'banker') {
      const playersById = new Map((tableState.players || []).map((pl) => [pl.id, pl]));
      lines.push(`สรุปเงินวง Party Poker (ห้อง ${tableState.roomCode})`);
      lines.push(`อัตรา: ${fmtRateLabel(rate)} | กองกลางรวม: ${fmtMoneyPrimary(totalPoolChips, rate)} (เจ้ามือ: ${hostPlayer ? hostPlayer.name : '-'})`);
      lines.push('', '1) รายการซื้อ/เติมชิปเข้ากอง:');
      const paidByPlayer = new Map();
      summary.forEach((p) => {
        const fullP = playersById.get(p.id);
        const entries = (fullP && Array.isArray(fullP.buyIns) && fullP.buyIns.length > 0)
          ? fullP.buyIns
          : [{ id: 'bi-1', amount: p.totalBuyIn, round: 1 }];
        let paidIn = 0;
        entries.forEach((bi, idx) => {
          const isPaid = paidSet.has(`buyin:${p.id}:${bi.id}`);
          if (isPaid) paidIn += bi.amount;
          const rLbl = idx === 0 ? 'รอบแรก' : `เติมรอบ ${idx + 1}`;
          lines.push(`- ${p.name} (${rLbl}): ${fmtMoneyPrimary(bi.amount, rate)}${isPaid ? ' [จ่ายแล้ว]' : ' [ค้างจ่าย]'}`);
        });
        paidByPlayer.set(p.id, paidIn);
      });
      lines.push('', '2) สรุปโอนเคลียร์สุทธิตอนจบวง (หักค้างเติมแล้ว):');
      summary.forEach((p) => {
        const unpaidIn = Math.max(0, p.totalBuyIn - (paidByPlayer.get(p.id) || 0));
        const netFlow = p.chips - unpaidIn;
        const sign = p.net > 0 ? '+' : '';
        const netTxt = p.net === 0 ? 'เท่าทุน' : `${sign}${fmtMoneyPrimary(p.net, rate)}`;
        const paidTag = paidSet.has(`netbanker:${p.id}:${netFlow}`) ? ' [เคลียร์แล้ว]' : '';
        if (netFlow > 0) {
          lines.push(`- เจ้ามือโอนคืน ${p.name}: ${fmtMoneyPrimary(netFlow, rate)} (${netTxt})${paidTag}`);
        } else if (netFlow < 0) {
          lines.push(`- ${p.name} โอนเข้ากองเพิ่ม: ${fmtMoneyPrimary(Math.abs(netFlow), rate)} (${netTxt})${paidTag}`);
        } else {
          lines.push(`- ${p.name}: ไม่ต้องโอนเพิ่ม (${netTxt})`);
        }
      });
    } else {
      lines.push(`สรุปยอดโอนตรง Party Poker (ห้อง ${tableState.roomCode})`);
      lines.push(`อัตรา: ${fmtRateLabel(rate)}`, '');
      summary.forEach((p) => {
        const sign = p.net > 0 ? '+' : '';
        lines.push(`- ${p.name}: ซื้อ ${fmtMoneyPrimary(p.totalBuyIn, rate)} | เหลือ ${fmtMoneyPrimary(p.chips, rate)} | สุทธิ ${sign}${fmtMoneyPrimary(p.net, rate)}`);
      });
      if (transfers.length > 0) {
        lines.push('', 'สรุปการโอนเคลียร์ยอด:');
        transfers.forEach((t) => {
          const key = `${t.fromId}->${t.toId}:${t.amount}`;
          const paidTag = paidSet.has(key) ? ' [โอนแล้ว]' : '';
          lines.push(`- ${t.fromName} -> ${t.toName}: ${formatChipsWithBaht(t.amount)}${paidTag}`);
        });
      }
    }
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      showToast('คัดลอกสรุปยอดแล้ว วางส่งเข้ากลุ่ม LINE ได้เลย');
    } catch (_) {
      showToast('คัดลอกไม่สำเร็จ');
    }
  });

  // ==================== MENU & HOST CONTROLS ====================
  function renderMenuModal(state) {
    if (!state) return;
    const me = state.players.find((p) => p.id === myPlayerId);
    const isHost = Boolean(me && state.hostId === me.id);

    if (me) {
      $('btn-menu-sitout').textContent = me.sittingOut ? 'กลับมานั่งเล่น' : 'พักตาชั่วคราว';
    }

    const hostBox = $('host-controls-box');
    hostBox.classList.toggle('hidden', !isHost);

    // Always surface Pending Rebuy Approvals right inside Menu/Settings for the Host!
    const pendingBox = $('menu-pending-rebuys');
    const pendingListEl = $('menu-pending-list');
    const pendingList = (state && Array.isArray(state.pendingRebuys)) ? state.pendingRebuys : [];
    if (pendingBox && pendingListEl) {
      const showPending = Boolean(isHost && pendingList.length > 0);
      pendingBox.classList.toggle('hidden', !showPending);
      if (showPending) {
        if ($('menu-pending-count')) $('menu-pending-count').textContent = `${pendingList.length} รายการ`;
        const rate = Number(state.config && state.config.chipRate) || 0;
        pendingListEl.innerHTML = pendingList
          .map((r) => {
            const baht = rate ? ` (${fmtBahtValue(r.amount, rate)})` : '';
            return `
              <div class="menu-pending-row">
                <div class="host-rebuy-info">
                  <img src="${avatarSrc(r.avatar)}" alt="" />
                  <span><b>${escapeHtml(r.name)}</b> +${fmt(r.amount)}${baht}</span>
                </div>
                <div class="host-rebuy-actions">
                  <button class="btn btn-emerald btn-xs" data-menu-approve="${escapeHtml(r.id)}" type="button">อนุมัติ</button>
                  <button class="btn btn-danger btn-xs" data-menu-reject="${escapeHtml(r.id)}" type="button">ปฏิเสธ</button>
                </div>
              </div>
            `;
          })
          .join('');
        pendingListEl.querySelectorAll('[data-menu-approve]').forEach((btn) => {
          btn.addEventListener('click', () => approvePendingRebuy(btn.dataset.menuApprove));
        });
        pendingListEl.querySelectorAll('[data-menu-reject]').forEach((btn) => {
          btn.addEventListener('click', () => rejectPendingRebuy(btn.dataset.menuReject));
        });
      }
    }

    if (isHost) {
      // Build proportional blind level pills based on room's startingChips
      const hostBlindsEl = $('host-blinds-pills');
      const curBlinds = `${state.config.smallBlind}/${state.config.bigBlind}`;
      const seen = new Set();
      const levels = [];
      for (const bbs of [100, 50, 25, 15, 10]) {
        const pair = computeBlindPair(state.config.startingChips, bbs);
        const key = `${pair.sb}/${pair.bb}`;
        if (!seen.has(key)) {
          seen.add(key);
          levels.push(pair);
        }
      }
      hostBlindsEl.innerHTML = levels
        .map(({ sb, bb }) => {
          const val = `${sb}/${bb}`;
          return `<button class="opt-pill${val === curBlinds ? ' active' : ''}" data-val="${val}" type="button">${fmt(sb)}/${fmt(bb)}</button>`;
        })
        .join('');
      hostBlindsEl.querySelectorAll('.opt-pill').forEach((pill) => {
        pill.addEventListener('click', () => {
          const [sb, bb] = pill.dataset.val.split('/').map(Number);
          socket.emit('host_update_config', { roomCode: currentRoomCode, config: { smallBlind: sb, bigBlind: bb } }, (res) => {
            if (!res?.ok) showToast(res?.error || 'เปลี่ยน Blinds ไม่สำเร็จ');
            else {
              closeModal('modal-menu');
              showToast(`ปรับ Blinds เป็น ${sb}/${bb} (มีผลตาถัดไป)`);
            }
          });
        });
      });
      $('btn-host-force-fold').disabled = state.currentTurnSeat === -1;

      const curTimer = Number(state.config.turnTimeSeconds) || 0;
      $('host-timer-pills').querySelectorAll('.opt-pill').forEach((p) => {
        p.classList.toggle('active', Number(p.dataset.sec) === curTimer);
      });

      const listEl = $('host-player-list');
      listEl.innerHTML = state.players
        .map((p) => {
          const isMe = p.id === myPlayerId;
          return `
            <div class="cheat-row">
              <span class="settle-player-cell">
                <img src="${avatarSrc(p.avatar)}" alt="" />
                <span>${escapeHtml(p.name)}</span>
                <span class="num" style="color:var(--brass);font-weight:600;">${fmt(p.chips)}</span>
              </span>
              <span style="display:flex;gap:4px;">
                ${!isMe ? `<button class="btn btn-danger btn-xs host-kick-btn" data-pid="${p.id}">ลบ</button>` : ''}
              </span>
            </div>
          `;
        })
        .join('');

      listEl.querySelectorAll('.host-kick-btn').forEach((b) => {
        b.addEventListener('click', () => {
          socket.emit('host_kick_player', { roomCode: currentRoomCode, targetPlayerId: b.dataset.pid }, (res) => {
            if (!res?.ok) showToast(res?.error || 'ลบผู้เล่นไม่ได้');
          });
        });
      });
    }
  }

  $('btn-open-menu').addEventListener('click', () => {
    renderMenuModal(tableState);
    openModal('modal-menu');
  });

  $('btn-menu-sitout').addEventListener('click', () => {
    socket.emit('toggle_sit_out', { roomCode: currentRoomCode }, (res) => {
      if (!res?.ok) showToast(res?.error || 'เปลี่ยนสถานะไม่ได้');
      else {
        closeModal('modal-menu');
        showToast(res.sittingOut ? 'ขอพักตาชั่วคราวแล้ว' : 'กลับมาเล่นในตาต่อไปแล้ว');
      }
    });
  });

  $('btn-menu-tableview').addEventListener('click', () => {
    const code = currentRoomCode;
    closeModal('modal-menu');
    socket.emit('join_room', { roomCode: code, playerId: myPlayerId, mode: 'table' }, (res) => {
      if (res?.ok) {
        onEnteredRoom(code, 'table', '', res.state);
      }
    });
  });

  $('btn-menu-leave').addEventListener('click', () => {
    socket.emit('leave_room', {}, () => {});
    localStorage.removeItem('party_poker_session');
    currentRoomCode = null;
    currentMode = null;
    releaseWakeLock();
    closeModal('modal-menu');
    showScreen('lobby');
  });

  $('btn-host-add-bot').addEventListener('click', () => {
    socket.emit('host_add_bot', { roomCode: currentRoomCode }, (res) => {
      if (!res?.ok) showToast(res?.error || 'เพิ่มบอทไม่ได้ (โต๊ะอาจเต็ม 9 คนแล้ว)');
      else showToast('เพิ่มบอทเข้าร่วมโต๊ะแล้ว');
    });
  });

  $('btn-host-clear-bots').addEventListener('click', () => {
    socket.emit('host_clear_bots', { roomCode: currentRoomCode }, (res) => {
      if (!res?.ok) showToast(res?.error || 'ลบบอทไม่ได้');
      else {
        closeModal('modal-menu');
        showToast('ลบบอททั้งหมดออกจากโต๊ะแล้ว');
      }
    });
  });

  $('btn-host-force-fold').addEventListener('click', () => {
    socket.emit('host_force_fold', { roomCode: currentRoomCode }, (res) => {
      if (!res?.ok) showToast(res?.error || 'ข้ามตาไม่ได้');
      else {
        closeModal('modal-menu');
        showToast('ข้าม/หมอบผู้เล่นที่ค้างตาให้แล้ว');
      }
    });
  });

  // ==================== AUTHENTIC NATURAL8 / GGPOKER HAND HISTORY MODAL ====================
  let hhHands = [];
  let hhSelectedHandNum = null;
  let hhLastRenderedHandNum = null;
  let hhActiveTab = 'detail'; // 'detail' | 'list'

  function renderHhMiniCard(card, small = false) {
    if (!card) {
      return `<span class="hh-card back${small ? ' sm' : ''}"></span>`;
    }
    const s = ['s', 'h', 'd', 'c'].includes(card.suit) ? card.suit : 's';
    const r = RANK_LABELS[card.rank] || card.rank;
    return `<span class="hh-card suit-${s}${small ? ' sm' : ''}"><span class="hh-card-r">${r}</span><svg class="hh-card-s"><use href="#suit-${s}"/></svg></span>`;
  }

  function formatHhActionBadge(act) {
    const amt = act.amount ? ` ${fmt(act.amount)}` : '';
    switch (act.type) {
      case 'sb': return { text: `บลายด์เล็ก${amt}`, cls: 'act-sb' };
      case 'bb': return { text: `บลายด์ใหญ่${amt}`, cls: 'act-bb' };
      case 'fold': return { text: 'หมอบ', cls: 'act-fold' };
      case 'check': return { text: 'ผ่าน', cls: 'act-check' };
      case 'call': return { text: `ตาม${amt}`, cls: 'act-call' };
      case 'bet': return { text: `ลง${amt}`, cls: 'act-bet' };
      case 'raise': return { text: `เกทับ${amt}`, cls: 'act-raise' };
      case 'allin': return { text: `เทหน้าตัก${amt}`, cls: 'act-allin' };
      default: return { text: act.type, cls: 'act-sb' };
    }
  }

  function fmtHhTime(ts) {
    if (!ts) return '';
    try {
      const d = new Date(ts);
      return d.toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    } catch (_) {
      return '';
    }
  }

  function setHhTab(tab) {
    hhActiveTab = tab;
    $('hh-tab-detail').classList.toggle('active', tab === 'detail');
    $('hh-tab-list').classList.toggle('active', tab === 'list');
    $('hh-detail-pane').classList.toggle('hidden', tab !== 'detail');
    $('hh-list-pane').classList.toggle('hidden', tab !== 'list');
  }

  function renderHandHistoryUI() {
    const detailEl = $('hh-detail-content');
    const listEl = $('hh-list-content');
    if (!detailEl || !listEl) return;

    if (!hhHands || hhHands.length === 0) {
      $('hh-hand-title').textContent = 'ยังไม่มีประวัติ';
      $('hh-hand-meta').textContent = 'เริ่มแจกไพ่ตาแรกเพื่อบันทึกประวัติ';
      $('hh-prev-btn').disabled = true;
      $('hh-next-btn').disabled = true;
      detailEl.innerHTML = '<div class="hh-empty">ยังไม่มีประวัติการเล่นในห้องนี้</div>';
      listEl.innerHTML = '<div class="hh-empty">ยังไม่มีประวัติการเล่นในห้องนี้</div>';
      return;
    }

    // hhHands is newest-first: index 0 = latest hand, index length-1 = oldest hand
    let curIdx = hhHands.findIndex((h) => h.handNumber === hhSelectedHandNum);
    if (curIdx === -1) {
      curIdx = 0;
      hhSelectedHandNum = hhHands[0].handNumber;
    }
    const hand = hhHands[curIdx];

    // Previous = older hand (curIdx + 1), Next = newer hand (curIdx - 1)
    $('hh-prev-btn').disabled = curIdx >= hhHands.length - 1;
    $('hh-next-btn').disabled = curIdx <= 0;
    const statusTxt = hand.resultType === 'in_progress'
      ? 'กำลังเล่น'
      : (hand.resultType === 'fold' ? 'ชนะจากหมอบ' : 'เปิดไพ่ตัดสิน');
    $('hh-hand-title').textContent = `ตา #${hand.handNumber}`;
    $('hh-hand-meta').textContent = `${hand.blinds.sb}/${hand.blinds.bb} • ${fmtHhTime(hand.timestamp)} • ${statusTxt}`;

    // Build Hero & Board summary strip
    const meInHand = (hand.players || []).find((p) => p.id === myPlayerId);
    let netHtml = '';
    if (hand.resultType === 'in_progress') {
      netHtml = '<span class="hh-net-pill live">กำลังเล่น</span>';
    } else if (meInHand) {
      const n = meInHand.net || 0;
      const cls = n > 0 ? 'pos' : (n < 0 ? 'neg' : 'zero');
      netHtml = `<span class="hh-net-pill ${cls}">${n > 0 ? '+' : ''}${fmt(n)}</span>`;
    }

    let boardSlotsHtml = '';
    for (let i = 0; i < 5; i++) {
      const c = hand.board && hand.board[i];
      boardSlotsHtml += c ? renderHhMiniCard(c) : '<span class="hh-card empty"></span>';
    }

    const heroCardsHtml = meInHand && meInHand.holeCards && meInHand.holeCards.length === 2
      ? `<div class="hh-card-group">
           <span class="hh-card-group-lbl">ไพ่ของคุณ</span>
           <div class="hh-mini-cards">${renderHhMiniCard(meInHand.holeCards[0])}${renderHhMiniCard(meInHand.holeCards[1])}</div>
         </div>`
      : '';

    const sections = [];
    sections.push(`
      <div class="hh-summary-card">
        <div class="hh-summary-top">
          <span class="hh-pot-badge">กองกลาง <b>${fmt(hand.totalPot)}</b></span>
          ${netHtml}
        </div>
        <div class="hh-summary-cards-row">
          <div class="hh-card-group">
            <span class="hh-card-group-lbl">ไพ่กองกลาง</span>
            <div class="hh-mini-cards">${boardSlotsHtml}</div>
          </div>
          ${heroCardsHtml}
        </div>
      </div>
    `);

    // Street-by-Street N8 Breakdown Cards (Pre-Flop -> Flop -> Turn -> River)
    const streetDefs = [
      { key: 'preflop', label: 'Pre-Flop' },
      { key: 'flop', label: 'Flop' },
      { key: 'turn', label: 'Turn' },
      { key: 'river', label: 'River' }
    ];

    streetDefs.forEach(({ key, label }) => {
      const st = hand.streets && hand.streets[key];
      if (!st) return;
      const streetCardsHtml = (st.cards || []).length
        ? `<div class="hh-mini-cards">${st.cards.map((c) => renderHhMiniCard(c, true)).join('')}</div>`
        : '';

      const rowsHtml = (st.actions || []).length
        ? st.actions.map((act) => {
            const badge = formatHhActionBadge(act);
            const isMe = act.playerId === myPlayerId;
            const posHtml = act.pos
              ? `<span class="hh-pos-tag${act.pos === 'D' ? ' is-d' : ''}">${escapeHtml(act.pos)}</span>`
              : '';
            return `
              <div class="hh-action-row${isMe ? ' is-me' : ''}">
                <div class="hh-actor">
                  <img src="${avatarSrc(act.avatar)}" alt="" />
                  <span class="hh-actor-name">${escapeHtml(act.name)}</span>
                  ${posHtml}
                </div>
                <span class="hh-act-pill ${badge.cls}">${escapeHtml(badge.text)}</span>
              </div>
            `;
          }).join('')
        : '<div class="hh-action-row"><span class="hh-list-sub">เทหน้าตักแล้ว • เปิดไพ่ต่อเนื่อง</span></div>';

      sections.push(`
        <div class="hh-street-card">
          <div class="hh-street-head">
            <div class="hh-street-left">
              <span class="hh-street-name">${label}</span>
              ${streetCardsHtml}
            </div>
            <span class="hh-street-pot">กองกลาง ${fmt(st.potAtEnd || st.potAtStart || 0)}</span>
          </div>
          <div class="hh-action-list">${rowsHtml}</div>
        </div>
      `);
    });

    // Showdown / Result Section
    if (hand.resultType !== 'in_progress') {
      const showdownPlayers = (hand.players || []).filter((p) => p.isWinner || !p.folded || p.shownPublicly);
      const sdRows = showdownPlayers.map((p) => {
        const cardsHtml = p.holeCards && p.holeCards.length === 2
          ? `<div class="hh-mini-cards">${renderHhMiniCard(p.holeCards[0], true)}${renderHhMiniCard(p.holeCards[1], true)}</div>`
          : `<div class="hh-mini-cards">${renderHhMiniCard(null, true)}${renderHhMiniCard(null, true)}</div>`;
        const rankHtml = p.handNameTh
          ? `<span class="hh-sd-rank">${escapeHtml(p.handNameTh)}</span>`
          : (p.mucked ? '<span class="hh-pos-tag">คว่ำไพ่</span>' : '');
        const winHtml = p.won > 0 ? `<span class="hh-sd-win">+${fmt(p.won)}</span>` : '';
        return `
          <div class="hh-sd-row${p.isWinner ? ' is-win' : ''}">
            <div class="hh-actor">
              <img src="${avatarSrc(p.avatar)}" alt="" />
              <span class="hh-actor-name">${escapeHtml(p.name)}</span>
              ${cardsHtml}
            </div>
            <div class="hh-sd-right">
              ${rankHtml}
              ${winHtml}
            </div>
          </div>
        `;
      }).join('');

      sections.push(`
        <div class="hh-street-card">
          <div class="hh-street-head">
            <span class="hh-street-name">${hand.resultType === 'fold' ? 'สรุปผลตา' : 'Showdown'}</span>
            <span class="hh-street-pot">รวม ${fmt(hand.totalPot)}</span>
          </div>
          <div class="hh-action-list">${sdRows}</div>
        </div>
      `);
    }

    const prevDetailScroll = hhLastRenderedHandNum === hand.handNumber ? detailEl.scrollTop : 0;
    const prevListScroll = listEl.scrollTop;
    hhLastRenderedHandNum = hand.handNumber;
    detailEl.innerHTML = sections.join('');
    detailEl.scrollTop = prevDetailScroll;

    // Render Session Hand List View
    listEl.innerHTML = hhHands
      .map((h) => {
        const meH = (h.players || []).find((p) => p.id === myPlayerId);
        const isSel = h.handNumber === hand.handNumber;
        const myCards = meH && meH.holeCards && meH.holeCards.length === 2
          ? `<div class="hh-mini-cards">${renderHhMiniCard(meH.holeCards[0], true)}${renderHhMiniCard(meH.holeCards[1], true)}</div>`
          : '';
        const brdCards = (h.board || []).length
          ? `<div class="hh-mini-cards">${h.board.map((c) => renderHhMiniCard(c, true)).join('')}</div>`
          : '<span class="hh-list-sub">จบก่อนเปิดกองกลาง</span>';

        let pill = '';
        if (h.resultType === 'in_progress') {
          pill = '<span class="hh-net-pill live">กำลังเล่น</span>';
        } else if (meH) {
          const n = meH.net || 0;
          const cls = n > 0 ? 'pos' : (n < 0 ? 'neg' : 'zero');
          pill = `<span class="hh-net-pill ${cls}">${n > 0 ? '+' : ''}${fmt(n)}</span>`;
        } else {
          pill = `<span class="hh-net-pill zero">กองกลาง ${fmt(h.totalPot)}</span>`;
        }

        const winTxt = (h.winners || []).length
          ? h.winners.map((w) => `${w.name}${w.handNameTh ? ` (${w.handNameTh})` : ''}`).join(', ')
          : 'กำลังดำเนินเกม';

        return `
          <button type="button" class="hh-list-item${isSel ? ' is-selected' : ''}" data-hh-num="${h.handNumber}">
            <div class="hh-list-top">
              <div>
                <span class="hh-list-num">ตา #${h.handNumber}</span>
                <span class="hh-list-sub"> • ${fmtHhTime(h.timestamp)} • ${escapeHtml(winTxt)}</span>
              </div>
              ${pill}
            </div>
            <div class="hh-list-bottom">
              ${myCards}
              ${brdCards}
            </div>
          </button>
        `;
      })
      .join('');

    listEl.querySelectorAll('[data-hh-num]').forEach((btn) => {
      btn.addEventListener('click', () => {
        hhSelectedHandNum = Number(btn.dataset.hhNum);
        setHhTab('detail');
        renderHandHistoryUI();
      });
    });
    listEl.scrollTop = prevListScroll;
  }

  function fetchAndRenderHandHistory(selectLatest = false) {
    if (!currentRoomCode) return;
    socket.emit('get_hand_history', { roomCode: currentRoomCode }, (res) => {
      if (!res || !res.ok) return;
      hhHands = Array.isArray(res.hands) ? res.hands : [];
      if (selectLatest && hhHands.length > 0) {
        hhSelectedHandNum = hhHands[0].handNumber;
      }
      renderHandHistoryUI();
    });
  }

  function openHandHistoryModal() {
    if (window.pokerSfx) window.pokerSfx.playUiClick();
    setHhTab('detail');
    openModal('modal-history');
    fetchAndRenderHandHistory(true);
  }

  if ($('btn-open-history')) $('btn-open-history').addEventListener('click', openHandHistoryModal);
  if ($('btn-table-history')) $('btn-table-history').addEventListener('click', openHandHistoryModal);
  if ($('board-pot-pill')) $('board-pot-pill').addEventListener('click', openHandHistoryModal);
  if ($('table-pot-pill')) $('table-pot-pill').addEventListener('click', openHandHistoryModal);
  if ($('hh-tab-detail')) $('hh-tab-detail').addEventListener('click', () => setHhTab('detail'));
  if ($('hh-tab-list')) $('hh-tab-list').addEventListener('click', () => setHhTab('list'));

  if ($('hh-prev-btn')) {
    $('hh-prev-btn').addEventListener('click', () => {
      const idx = hhHands.findIndex((h) => h.handNumber === hhSelectedHandNum);
      if (idx !== -1 && idx < hhHands.length - 1) {
        hhSelectedHandNum = hhHands[idx + 1].handNumber;
        renderHandHistoryUI();
      }
    });
  }
  if ($('hh-next-btn')) {
    $('hh-next-btn').addEventListener('click', () => {
      const idx = hhHands.findIndex((h) => h.handNumber === hhSelectedHandNum);
      if (idx > 0) {
        hhSelectedHandNum = hhHands[idx - 1].handNumber;
        renderHandHistoryUI();
      }
    });
  }

  initLobby();
})();
