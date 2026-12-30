const { RANK_LABELS } = require('./deck');

const HAND_CATEGORIES = {
  9: { en: 'Royal Flush', th: 'รอยัลฟลัช' },
  8: { en: 'Straight Flush', th: 'สเตรทฟลัช' },
  7: { en: 'Four of a Kind', th: 'โฟร์การ์ด' },
  6: { en: 'Full House', th: 'ฟูลเฮาส์' },
  5: { en: 'Flush', th: 'ฟลัช (สี)' },
  4: { en: 'Straight', th: 'สเตรท (เรียง)' },
  3: { en: 'Three of a Kind', th: 'ตอง' },
  2: { en: 'Two Pair', th: 'สองคู่' },
  1: { en: 'One Pair', th: 'หนึ่งคู่' },
  0: { en: 'High Card', th: 'ไพ่สูง' }
};

function encodeScore(category, tiebreakers) {
  const BASE = 15;
  let score = category;
  for (let i = 0; i < 5; i++) {
    score = score * BASE + (tiebreakers[i] || 0);
  }
  return score;
}

function formatDetailedHandNameTh(category, tiebreakers) {
  const r0 = RANK_LABELS[tiebreakers[0]] || '';
  const r1 = RANK_LABELS[tiebreakers[1]] || '';
  switch (category) {
    case 9: return 'รอยัลฟลัช';
    case 8: return `สเตรทฟลัช สูง ${r0}`;
    case 7: return `โฟร์การ์ด ${r0}`;
    case 6: return `ฟูลเฮาส์ ${r0} เต็ม ${r1}`;
    case 5: return `ฟลัช (สี) สูง ${r0}`;
    case 4: return `สเตรท (เรียง) สูง ${r0}`;
    case 3: return `ตอง ${r0}`;
    case 2: return `สองคู่ ${r0} & ${r1}`;
    case 1: return `คู่ ${r0}`;
    default: return `ไพ่สูง ${r0}`;
  }
}

function evaluateFiveCards(cards) {
  // Sort descending by rank
  const sorted = cards.slice().sort((a, b) => b.rank - a.rank);
  const ranks = sorted.map((c) => c.rank);
  const suits = sorted.map((c) => c.suit);

  const isFlush = suits.every((s) => s === suits[0]);

  // Check straight (including A-2-3-4-5 wheel)
  let isStraight = false;
  let straightHigh = 0;
  const uniqueRanks = [...new Set(ranks)];
  if (uniqueRanks.length === 5) {
    if (ranks[0] - ranks[4] === 4) {
      isStraight = true;
      straightHigh = ranks[0];
    } else if (
      ranks[0] === 14 &&
      ranks[1] === 5 &&
      ranks[2] === 4 &&
      ranks[3] === 3 &&
      ranks[4] === 2
    ) {
      isStraight = true;
      straightHigh = 5;
    }
  }

  // Count rank frequencies
  const countMap = new Map();
  for (const r of ranks) {
    countMap.set(r, (countMap.get(r) || 0) + 1);
  }
  // Sort groups by count desc, then rank desc
  const groups = [...countMap.entries()].sort((a, b) => {
    if (b[1] !== a[1]) return b[1] - a[1];
    return b[0] - a[0];
  });

  let category = 0;
  let tiebreakers = [];

  if (isFlush && isStraight) {
    if (straightHigh === 14) {
      category = 9; // Royal Flush
      tiebreakers = [14];
    } else {
      category = 8; // Straight Flush
      tiebreakers = [straightHigh];
    }
  } else if (groups[0][1] === 4) {
    category = 7; // Four of a Kind
    tiebreakers = [groups[0][0], groups[1][0]];
  } else if (groups[0][1] === 3 && groups[1][1] === 2) {
    category = 6; // Full House
    tiebreakers = [groups[0][0], groups[1][0]];
  } else if (isFlush) {
    category = 5; // Flush
    tiebreakers = ranks;
  } else if (isStraight) {
    category = 4; // Straight
    tiebreakers = [straightHigh];
  } else if (groups[0][1] === 3) {
    category = 3; // Three of a Kind
    tiebreakers = [groups[0][0], groups[1][0], groups[2][0]];
  } else if (groups[0][1] === 2 && groups[1][1] === 2) {
    category = 2; // Two Pair
    tiebreakers = [groups[0][0], groups[1][0], groups[2][0]];
  } else if (groups[0][1] === 2) {
    category = 1; // One Pair
    tiebreakers = [groups[0][0], groups[1][0], groups[2][0], groups[3][0]];
  } else {
    category = 0; // High Card
    tiebreakers = ranks;
  }

  return {
    category,
    score: encodeScore(category, tiebreakers),
    nameEn: HAND_CATEGORIES[category].en,
    nameTh: formatDetailedHandNameTh(category, tiebreakers),
    bestCards: sorted,
    tiebreakers
  };
}

function evaluateBestHand(cards) {
  if (!cards || cards.length < 5) {
    return null;
  }
  if (cards.length === 5) {
    return evaluateFiveCards(cards);
  }

  let best = null;
  const n = cards.length;
  for (let a = 0; a < n - 4; a++) {
    for (let b = a + 1; b < n - 3; b++) {
      for (let c = b + 1; c < n - 2; c++) {
        for (let d = c + 1; d < n - 1; d++) {
          for (let e = d + 1; e < n; e++) {
            const res = evaluateFiveCards([cards[a], cards[b], cards[c], cards[d], cards[e]]);
            if (!best || res.score > best.score) {
              best = res;
            }
          }
        }
      }
    }
  }
  return best;
}

function describePlayerHand(holeCards, communityCards) {
  if (!holeCards || holeCards.length < 2) return null;
  const all = [...holeCards, ...(communityCards || [])];
  if (all.length >= 5) {
    const best = evaluateBestHand(all);
    return {
      category: best.category,
      nameEn: best.nameEn,
      nameTh: best.nameTh,
      bestCardCodes: best.bestCards.map((c) => c.code)
    };
  }
  // Pre-flop summary (2 cards)
  const sorted = holeCards.slice().sort((a, b) => b.rank - a.rank);
  const r1 = RANK_LABELS[sorted[0].rank];
  const r2 = RANK_LABELS[sorted[1].rank];
  if (sorted[0].rank === sorted[1].rank) {
    return {
      category: 1,
      nameEn: `Pocket ${r1}s`,
      nameTh: `คู่ ${r1} ในมือ`,
      bestCardCodes: sorted.map((c) => c.code)
    };
  }
  const suited = sorted[0].suit === sorted[1].suit;
  return {
    category: 0,
    nameEn: `${r1}-${r2}${suited ? ' Suited' : ''}`,
    nameTh: `${r1}-${r2}${suited ? ' ดอกเดียวกัน' : ''}`,
    bestCardCodes: sorted.map((c) => c.code)
  };
}

module.exports = {
  HAND_CATEGORIES,
  evaluateFiveCards,
  evaluateBestHand,
  describePlayerHand
};
