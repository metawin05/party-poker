const { createDeck } = require('./deck');

/**
 * Ultra-fast 7-card Texas Hold'em hand ranker using numeric arrays (no Set/Map allocations)
 * so All-In Equity calculations run in < 10ms on the server.
 */
function scoreFiveFast(c0, c1, c2, c3, c4) {
  let r0 = c0.rank, r1 = c1.rank, r2 = c2.rank, r3 = c3.rank, r4 = c4.rank;
  // Sort 5 ranks descending (sorting network — 9 swaps max, zero allocations)
  let t;
  if (r0 < r1) { t = r0; r0 = r1; r1 = t; }
  if (r3 < r4) { t = r3; r3 = r4; r4 = t; }
  if (r2 < r4) { t = r2; r2 = r4; r4 = t; }
  if (r2 < r3) { t = r2; r2 = r3; r3 = t; }
  if (r0 < r3) { t = r0; r0 = r3; r3 = t; }
  if (r0 < r2) { t = r0; r0 = r2; r2 = t; }
  if (r1 < r4) { t = r1; r1 = r4; r4 = t; }
  if (r1 < r3) { t = r1; r1 = r3; r3 = t; }
  if (r1 < r2) { t = r1; r1 = r2; r2 = t; }

  const s0 = c0.suit;
  const isFlush = s0 === c1.suit && s0 === c2.suit && s0 === c3.suit && s0 === c4.suit;

  const allDistinct = r0 !== r1 && r1 !== r2 && r2 !== r3 && r3 !== r4;
  let isStraight = false;
  let straightHigh = 0;
  if (allDistinct) {
    if (r0 - r4 === 4) {
      isStraight = true;
      straightHigh = r0;
    } else if (r0 === 14 && r1 === 5 && r2 === 4 && r3 === 3 && r4 === 2) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  if (isFlush && isStraight) {
    const cat = straightHigh === 14 ? 9 : 8;
    return (((((cat * 15 + straightHigh) * 15) * 15) * 15) * 15);
  }

  if (allDistinct) {
    const cat = isFlush ? 5 : (isStraight ? 4 : 0);
    if (cat === 4) return (((((4 * 15 + straightHigh) * 15) * 15) * 15) * 15);
    return (((((cat * 15 + r0) * 15 + r1) * 15 + r2) * 15 + r3) * 15 + r4);
  }

  // Check quads, full house, trips, two pair, one pair using sorted ranks
  // Quads: A A A A B or B A A A A
  if (r0 === r3) return (((((7 * 15 + r0) * 15 + r4) * 15) * 15) * 15);
  if (r1 === r4) return (((((7 * 15 + r1) * 15 + r0) * 15) * 15) * 15);

  // Full House: A A A B B or A A B B B
  if (r0 === r2 && r3 === r4) return (((((6 * 15 + r0) * 15 + r3) * 15) * 15) * 15);
  if (r0 === r1 && r2 === r4) return (((((6 * 15 + r2) * 15 + r0) * 15) * 15) * 15);

  if (isFlush) {
    return (((((5 * 15 + r0) * 15 + r1) * 15 + r2) * 15 + r3) * 15 + r4);
  }

  // Trips
  if (r0 === r2) return (((((3 * 15 + r0) * 15 + r3) * 15 + r4) * 15) * 15);
  if (r1 === r3) return (((((3 * 15 + r1) * 15 + r0) * 15 + r4) * 15) * 15);
  if (r2 === r4) return (((((3 * 15 + r2) * 15 + r0) * 15 + r1) * 15) * 15);

  // Two Pair: A A B B C | A A C B B | C A A B B
  if (r0 === r1 && r2 === r3) return (((((2 * 15 + r0) * 15 + r2) * 15 + r4) * 15) * 15);
  if (r0 === r1 && r3 === r4) return (((((2 * 15 + r0) * 15 + r3) * 15 + r2) * 15) * 15);
  if (r1 === r2 && r3 === r4) return (((((2 * 15 + r1) * 15 + r3) * 15 + r0) * 15) * 15);

  // One Pair
  if (r0 === r1) return (((((1 * 15 + r0) * 15 + r2) * 15 + r3) * 15 + r4) * 15);
  if (r1 === r2) return (((((1 * 15 + r1) * 15 + r0) * 15 + r3) * 15 + r4) * 15);
  if (r2 === r3) return (((((1 * 15 + r2) * 15 + r0) * 15 + r1) * 15 + r4) * 15);
  return (((((1 * 15 + r3) * 15 + r0) * 15 + r1) * 15 + r2) * 15);
}

const COMBO_7_5 = [];
for (let a = 0; a < 3; a++) {
  for (let b = a + 1; b < 4; b++) {
    for (let c = b + 1; c < 5; c++) {
      for (let d = c + 1; d < 6; d++) {
        for (let e = d + 1; e < 7; e++) {
          COMBO_7_5.push([a, b, c, d, e]);
        }
      }
    }
  }
}

const COMBO_6_5 = [
  [0, 1, 2, 3, 4],
  [0, 1, 2, 3, 5],
  [0, 1, 2, 4, 5],
  [0, 1, 3, 4, 5],
  [0, 2, 3, 4, 5],
  [1, 2, 3, 4, 5]
];

function bestScore6(cards) {
  let best = -1;
  for (let i = 0; i < 6; i++) {
    const idx = COMBO_6_5[i];
    const s = scoreFiveFast(cards[idx[0]], cards[idx[1]], cards[idx[2]], cards[idx[3]], cards[idx[4]]);
    if (s > best) best = s;
  }
  return best;
}

function bestScore7(cards) {
  let best = -1;
  for (let i = 0; i < 21; i++) {
    const idx = COMBO_7_5[i];
    const s = scoreFiveFast(cards[idx[0]], cards[idx[1]], cards[idx[2]], cards[idx[3]], cards[idx[4]]);
    if (s > best) best = s;
  }
  return best;
}

const SUIT_SORT = { s: 0, h: 1, d: 2, c: 3 };

function sortOutsCards(cards) {
  return cards.slice().sort((a, b) => (b.rank - a.rank) || ((SUIT_SORT[a.suit] || 0) - (SUIT_SORT[b.suit] || 0)));
}

/**
 * Computes exact N8-style Winning Outs for each trailing contender during an All-In runout.
 * Returns { [playerId]: { outs: Card[], outsCount: number, drawingDead: boolean, mode: 'win'|'tie'|'runner'|'dead' } }
 */
function calculateAllInOuts(contenders, communityCards, equityMap) {
  if (!contenders || contenders.length < 2) return null;
  const boardLen = communityCards.length;
  if (boardLen >= 5) return null;

  const knownCodes = new Set();
  for (const c of communityCards) knownCodes.add(c.code);
  for (const p of contenders) {
    if (!p.holeCards || p.holeCards.length !== 2) return null;
    knownCodes.add(p.holeCards[0].code);
    knownCodes.add(p.holeCards[1].code);
  }

  const remaining = createDeck().filter((c) => !knownCodes.has(c.code));
  const numPlayers = contenders.length;
  const maxEq = equityMap ? Math.max(...contenders.map((p) => equityMap[p.id] || 0)) : 50;
  const result = {};

  // 1. Pre-Flop All-In (0 board cards): show iconic N8 rank outs for clear underdogs (e.g. QQ vs AA -> Qd Qc)
  if (boardLen === 0) {
    const leader = contenders.reduce((best, cur) =>
      ((equityMap && equityMap[cur.id]) || 0) > ((equityMap && equityMap[best.id]) || 0) ? cur : best,
      contenders[0]
    );
    const l0 = leader.holeCards[0].rank;
    const l1 = leader.holeCards[1].rank;
    const leaderIsPair = l0 === l1;
    const leaderHigh = Math.max(l0, l1);
    const leaderLow = Math.min(l0, l1);

    for (const p of contenders) {
      const eq = equityMap ? (equityMap[p.id] || 0) : 0;
      if (eq >= maxEq && eq >= 50) continue; // Leader doesn't show comeback outs
      if (eq === 0) {
        result[p.id] = { outs: [], outsCount: 0, drawingDead: true, mode: 'dead' };
        continue;
      }

      const r0 = p.holeCards[0].rank;
      const r1 = p.holeCards[1].rank;
      const isPair = r0 === r1;
      const targetRanks = new Set();

      if (leaderIsPair) {
        if (isPair && r0 < leaderHigh) {
          // Underpair vs Overpair (e.g. QQ vs AA -> needs Q!)
          targetRanks.add(r0);
        } else if (!isPair) {
          // Overcards vs Pair (e.g. AK vs QQ -> needs A or K)
          if (r0 > leaderHigh) targetRanks.add(r0);
          if (r1 > leaderHigh) targetRanks.add(r1);
        }
      } else if (!isPair) {
        // Dominated / unpaired underdog (e.g. KQ vs AK -> needs Q; QJ vs AK -> needs Q or J)
        if (r0 !== leaderHigh && r0 !== leaderLow && r0 > leaderLow) targetRanks.add(r0);
        if (r1 !== leaderHigh && r1 !== leaderLow && r1 > leaderLow) targetRanks.add(r1);
        if (targetRanks.size === 0) {
          if (r0 !== leaderHigh && r0 !== leaderLow) targetRanks.add(r0);
          if (r1 !== leaderHigh && r1 !== leaderLow) targetRanks.add(r1);
        }
      }

      if (targetRanks.size > 0) {
        const outs = sortOutsCards(remaining.filter((c) => targetRanks.has(c.rank)));
        if (outs.length > 0) {
          result[p.id] = { outs, outsCount: outs.length, drawingDead: false, mode: 'win' };
        }
      }
    }
    return Object.keys(result).length > 0 ? result : null;
  }

  // 2. Flop (3 board cards) or Turn (4 board cards): exact single-card comeback outs!
  const currentScores = new Float64Array(numPlayers);
  let currentBest = -1;
  let currentLeaderCount = 0;
  for (let i = 0; i < numPlayers; i++) {
    const p = contenders[i];
    const sc = boardLen === 3
      ? scoreFiveFast(p.holeCards[0], p.holeCards[1], communityCards[0], communityCards[1], communityCards[2])
      : bestScore6([p.holeCards[0], p.holeCards[1], communityCards[0], communityCards[1], communityCards[2], communityCards[3]]);
    currentScores[i] = sc;
    if (sc > currentBest) {
      currentBest = sc;
      currentLeaderCount = 1;
    } else if (sc === currentBest) {
      currentLeaderCount++;
    }
  }

  const evalNext = (pIdx, nextCard) => {
    const p = contenders[pIdx];
    if (boardLen === 3) {
      return bestScore6([p.holeCards[0], p.holeCards[1], communityCards[0], communityCards[1], communityCards[2], nextCard]);
    }
    return bestScore7([p.holeCards[0], p.holeCards[1], communityCards[0], communityCards[1], communityCards[2], communityCards[3], nextCard]);
  };

  for (let i = 0; i < numPlayers; i++) {
    const p = contenders[i];
    const eq = equityMap ? (equityMap[p.id] || 0) : 0;

    if (eq === 0) {
      result[p.id] = { outs: [], outsCount: 0, drawingDead: true, mode: 'dead' };
      continue;
    }

    const isSoleCurrentLeader = currentScores[i] === currentBest && currentLeaderCount === 1;
    // Show comeback outs for everyone strictly behind right now (or tied on Flop/Turn with lower equity)
    if (isSoleCurrentLeader && eq >= maxEq) continue;

    const winOuts = [];
    const tieOuts = [];
    for (let k = 0; k < remaining.length; k++) {
      const card = remaining[k];
      const myScore = evalNext(i, card);
      let maxOpp = -1;
      for (let j = 0; j < numPlayers; j++) {
        if (j === i) continue;
        const oppScore = evalNext(j, card);
        if (oppScore > maxOpp) maxOpp = oppScore;
      }
      if (myScore > maxOpp) {
        winOuts.push(card);
      } else if (myScore === maxOpp && !isSoleCurrentLeader) {
        tieOuts.push(card);
      }
    }

    if (winOuts.length > 0) {
      result[p.id] = { outs: sortOutsCards(winOuts), outsCount: winOuts.length, drawingDead: false, mode: 'win' };
    } else if (tieOuts.length > 0 && boardLen === 4) {
      result[p.id] = { outs: sortOutsCards(tieOuts), outsCount: tieOuts.length, drawingDead: false, mode: 'tie' };
    } else if (boardLen === 3 && eq > 0) {
      // Needs runner-runner (2 cards in a row!)
      result[p.id] = { outs: [], outsCount: 0, drawingDead: false, mode: 'runner' };
    }
  }

  return Object.keys(result).length > 0 ? result : null;
}

/**
 * Calculates win/tie equity percentage (0..100) for each active contender during an All-In runout.
 * - Turn (1 card left): exact enumeration over all remaining cards
 * - Flop (2 cards left, <= 4 players): exact enumeration over all 2-card combos
 * - Preflop / many players: fast 600-trial Monte Carlo
 */
function calculateAllInEquity(contenders, communityCards) {
  if (!contenders || contenders.length < 2) return null;

  const knownCodes = new Set();
  for (const c of communityCards) knownCodes.add(c.code);
  for (const p of contenders) {
    if (!p.holeCards || p.holeCards.length !== 2) return null;
    knownCodes.add(p.holeCards[0].code);
    knownCodes.add(p.holeCards[1].code);
  }

  const remaining = createDeck().filter((c) => !knownCodes.has(c.code));
  const needed = 5 - communityCards.length;
  const numPlayers = contenders.length;
  const wins = new Float64Array(numPlayers);
  let trials = 0;

  const scratch = new Array(7);
  for (let i = 0; i < communityCards.length; i++) {
    scratch[2 + i] = communityCards[i];
  }

  const evaluateBoard = () => {
    let best = -1;
    let tieCount = 0;
    const scores = new Float64Array(numPlayers);

    for (let p = 0; p < numPlayers; p++) {
      scratch[0] = contenders[p].holeCards[0];
      scratch[1] = contenders[p].holeCards[1];
      const sc = bestScore7(scratch);
      scores[p] = sc;
      if (sc > best) {
        best = sc;
        tieCount = 1;
      } else if (sc === best) {
        tieCount++;
      }
    }

    const share = 1 / tieCount;
    for (let p = 0; p < numPlayers; p++) {
      if (scores[p] === best) wins[p] += share;
    }
    trials++;
  };

  if (needed <= 0) {
    evaluateBoard();
  } else if (needed === 1) {
    // Exact River enumeration (~44 boards)
    for (let i = 0; i < remaining.length; i++) {
      scratch[6] = remaining[i];
      evaluateBoard();
    }
  } else if (needed === 2 && numPlayers <= 4) {
    // Exact Turn+River enumeration (~990 boards)
    const len = remaining.length;
    for (let i = 0; i < len - 1; i++) {
      scratch[5] = remaining[i];
      for (let j = i + 1; j < len; j++) {
        scratch[6] = remaining[j];
        evaluateBoard();
      }
    }
  } else {
    // Fast Monte Carlo (600 trials)
    const TRIALS = 600;
    const len = remaining.length;
    for (let t = 0; t < TRIALS; t++) {
      // Partial Fisher-Yates for `needed` cards
      for (let k = 0; k < needed; k++) {
        const pick = k + Math.floor(Math.random() * (len - k));
        const tmp = remaining[k];
        remaining[k] = remaining[pick];
        remaining[pick] = tmp;
        scratch[2 + communityCards.length + k] = remaining[k];
      }
      evaluateBoard();
    }
  }

  if (trials === 0) return null;

  const result = {};
  for (let p = 0; p < numPlayers; p++) {
    result[contenders[p].id] = Math.round((wins[p] / trials) * 100);
  }
  return result;
}

module.exports = { calculateAllInEquity, calculateAllInOuts, bestScore7 };
