const test = require('node:test');
const assert = require('node:assert/strict');
const { evaluateBestHand } = require('../server/game/handEvaluator');
const { PokerTable } = require('../server/game/pokerEngine');
const { calculateSettlement } = require('../server/game/settlement');
const { calculateAllInEquity, calculateAllInOuts } = require('../server/game/equity');

function parseCards(str) {
  const rankMap = {
    '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9, 'T': 10,
    'J': 11, 'Q': 12, 'K': 13, 'A': 14
  };
  return str.trim().split(/\s+/).map((tok) => {
    const r = rankMap[tok[0]];
    const s = tok[1];
    const label = tok[0] === 'T' ? '10' : tok[0];
    return { rank: r, suit: s, code: `${label}${s}` };
  });
}

test('Hand evaluator ranks all 10 Texas Holdem categories accurately', () => {
  const royal = evaluateBestHand(parseCards('As Ks Qs Js Ts 2d 3c'));
  const sf = evaluateBestHand(parseCards('9h 8h 7h 6h 5h As Kd'));
  const wheelSf = evaluateBestHand(parseCards('Ah 2h 3h 4h 5h Ks Qd'));
  const quads = evaluateBestHand(parseCards('Ac Ad Ah As 2c 3d 4h'));
  const fullHouse = evaluateBestHand(parseCards('Kc Kd Kh Qs Qd 2c 3c'));
  const flush = evaluateBestHand(parseCards('As 9s 7s 4s 2s Kh Qd'));
  const straight = evaluateBestHand(parseCards('9c 8d 7h 6s 5c 2d 2h'));
  const wheel = evaluateBestHand(parseCards('Ac 2d 3h 4s 5c Kd Qh'));
  const trips = evaluateBestHand(parseCards('Jc Jd Jh As 9c 4d 2s'));
  const twoPair = evaluateBestHand(parseCards('As Ad Ks Kd 9c 4d 2s'));
  const onePair = evaluateBestHand(parseCards('Qs Qd As 9c 5d 3h 2s'));
  const highCard = evaluateBestHand(parseCards('As Kd Qs 9c 7d 4h 2s'));

  assert.equal(royal.category, 9);
  assert.equal(sf.category, 8);
  assert.equal(wheelSf.category, 8);
  assert.ok(sf.score > wheelSf.score);
  assert.equal(quads.category, 7);
  assert.equal(fullHouse.category, 6);
  assert.equal(flush.category, 5);
  assert.equal(straight.category, 4);
  assert.equal(wheel.category, 4);
  assert.ok(straight.score > wheel.score);
  assert.equal(trips.category, 3);
  assert.equal(twoPair.category, 2);
  assert.equal(onePair.category, 1);
  assert.equal(highCard.category, 0);

  const ordered = [royal, sf, wheelSf, quads, fullHouse, flush, straight, wheel, trips, twoPair, onePair, highCard];
  for (let i = 0; i < ordered.length - 1; i++) {
    assert.ok(ordered[i].score > ordered[i + 1].score, `Rank ${i} should beat ${i + 1}`);
  }
});

test('Hand evaluator breaks kicker ties properly', () => {
  const h1 = evaluateBestHand(parseCards('As Kd Ah 9c 5d 3h 2s')); // Pair of A, K-9-5 kickers
  const h2 = evaluateBestHand(parseCards('As Qd Ah 9c 5d 3h 2s')); // Pair of A, Q-9-5 kickers
  assert.ok(h1.score > h2.score);

  const tie1 = evaluateBestHand(parseCards('2c 3d As Kd Qc Js 9h')); // Board plays A-K-Q-J-9
  const tie2 = evaluateBestHand(parseCards('4c 5d As Kd Qc Js 9h'));
  assert.equal(tie1.score, tie2.score);
});

test('Split pot awards odd chip to first winner clockwise left of dealer', () => {
  const table = new PokerTable('SPLT', { startingChips: 1000, smallBlind: 10, bigBlind: 20 });
  table.addPlayer({ id: 'p1', name: 'BTN' });
  table.addPlayer({ id: 'p2', name: 'SB' });
  table.addPlayer({ id: 'p3', name: 'BB' });

  assert.equal(table.startNewHand().ok, true);
  // Dealer=0(p1), SB=1(p2), BB=2(p3)
  // p1 raises to 21? Wait, let's make pot odd: p1 folds (0), p2 calls 20 -> wait pot=40 (even).
  // Make p1 put 25, p2 call 25, p3 fold (leaves 20 in pot) -> total pot = 25 + 25 + 20 = 70 (even).
  // Make p2 raise to 25 (from 10), p3 fold (20), p1 call 25 -> pot = 70. Wait: p1 raises to 35, p2 folds (10), p3 calls 35 -> pot = 80.
  // Set starting blinds odd!
  const oddTable = new PokerTable('ODD1', { startingChips: 1000, smallBlind: 5, bigBlind: 10 });
  oddTable.addPlayer({ id: 'p1', name: 'BTN' });
  oddTable.addPlayer({ id: 'p2', name: 'SB' });
  oddTable.addPlayer({ id: 'p3', name: 'BB' });
  assert.equal(oddTable.startNewHand().ok, true);
  // p1 (BTN) calls 10, p2 (SB) folds (leaves 5 in pot!), p3 (BB) checks -> pot = 10 + 5 + 10 = 25 (ODD!)
  oddTable.getPlayerById('p1').holeCards = parseCards('2c 3d');
  oddTable.getPlayerById('p3').holeCards = parseCards('4c 5d');
  oddTable.deck = parseCards('9h 6c Js 7d Qc 8d Kd Ac 2s'); // Board: Ac Kd Qc Js 9h (Wait: pops from end!)
  // Deck pop order: burn(1), flop(3), burn(1), turn(1), burn(1), river(1) -> 8 cards from end:
  // end-1=burn, end-2=flop1, end-3=flop2, end-4=flop3, end-5=burn, end-6=turn, end-7=burn, end-8=river
  oddTable.deck = parseCards('9h 6c Js 7d Qc Kd Ac 8d');
  assert.equal(oddTable.handleAction('p1', 'call').ok, true);
  assert.equal(oddTable.handleAction('p2', 'fold').ok, true);
  assert.equal(oddTable.handleAction('p3', 'check').ok, true);
  // Check down flop, turn, river (BB acts first postflop)
  for (let s = 0; s < 3; s++) {
    assert.equal(oddTable.handleAction('p3', 'check').ok, true);
    assert.equal(oddTable.handleAction('p1', 'check').ok, true);
  }
  assert.equal(oddTable.phase, 'showdown');
  // Pot = 25 split between p3 (seat 2) and p1 (seat 0). Dealer is seat 0.
  // First clockwise left of Dealer (seat 0) is seat 2 (p3), so p3 gets 13 and p1 gets 12!
  assert.equal(oddTable.getPlayerById('p3').chips, 1003); // 990 + 13
  assert.equal(oddTable.getPlayerById('p1').chips, 1002); // 990 + 12
  assert.equal(oddTable.getPlayerById('p2').chips, 995);
  assert.equal(1003 + 1002 + 995, 3000);
});

test('Heads-up rules: Dealer posts SB and acts first preflop, BB acts first postflop', () => {
  const table = new PokerTable('TEST', { startingChips: 1000, smallBlind: 10, bigBlind: 20 });
  table.addPlayer({ id: 'p1', name: 'Alice' });
  table.addPlayer({ id: 'p2', name: 'Bob' });

  const start = table.startNewHand();
  assert.equal(start.ok, true);
  assert.equal(table.dealerSeat, 0);
  assert.equal(table.sbSeat, 0);
  assert.equal(table.bbSeat, 1);
  assert.equal(table.currentTurnSeat, 0); // Dealer/SB acts first preflop

  // Privacy check: Table View & p2 cannot see p1's cards
  const tableState = table.getStateFor(null);
  assert.equal(tableState.players[0].holeCards, null);
  assert.equal(tableState.players[1].holeCards, null);
  const p1State = table.getStateFor('p1');
  assert.equal(p1State.players[0].holeCards.length, 2);
  assert.equal(p1State.players[1].holeCards, null);

  // p1 calls 10, p2 checks -> Flop
  assert.equal(table.handleAction('p1', 'call').ok, true);
  assert.equal(table.currentTurnSeat, 1);
  assert.equal(table.handleAction('p2', 'check').ok, true);
  assert.equal(table.phase, 'flop');
  assert.equal(table.communityCards.length, 3);
  assert.equal(table.currentTurnSeat, 1); // BB acts first postflop
});

test('Multi-way All-In creates accurate Main Pot and Side Pot with exact payouts', () => {
  const table = new PokerTable('SIDE', { startingChips: 1000, smallBlind: 10, bigBlind: 20 });
  table.addPlayer({ id: 'p1', name: 'Short' });
  table.addPlayer({ id: 'p2', name: 'Mid' });
  table.addPlayer({ id: 'p3', name: 'Deep' });

  // Customize stacks before hand
  table.getPlayerById('p1').chips = 100;
  table.getPlayerById('p2').chips = 300;
  table.getPlayerById('p3').chips = 1000;

  assert.equal(table.startNewHand().ok, true);
  // Seat 0 = Dealer (Short, 100), Seat 1 = SB (Mid, 300 -> 290), Seat 2 = BB (Deep, 1000 -> 980)
  // First to act preflop = Seat 0 (Short)

  // Override hole cards & remaining deck so outcome is deterministic:
  // Short gets AA (wins main pot), Mid gets KK (wins side pot), Deep gets QQ (loses both, gets uncalled refunded)
  table.getPlayerById('p1').holeCards = parseCards('As Ah');
  table.getPlayerById('p2').holeCards = parseCards('Ks Kh');
  table.getPlayerById('p3').holeCards = parseCards('Qs Qh');

  // Deck pops from end: burn, flop1, flop2, flop3, burn, turn, burn, river
  // Board: 2c 7d 9s 4c 8h (no straight/flush, AA > KK > QQ)
  table.deck = parseCards('8h 3d 4c 5d 9s 7d 2c 6d');

  // p1 (Short) goes all-in 100
  assert.equal(table.handleAction('p1', 'allin').ok, true);
  // p2 (Mid) goes all-in 300
  assert.equal(table.handleAction('p2', 'allin').ok, true);
  // p3 (Deep) calls 300
  assert.equal(table.handleAction('p3', 'call').ok, true);

  assert.equal(table.isRunout, true);
  table.completeRunoutImmediately();
  assert.equal(table.phase, 'showdown');

  // Main pot = 100 * 3 = 300 -> Short wins 300
  // Side pot = 200 * 2 = 400 -> Mid wins 400
  // Deep paid 300 from 1000 -> 700 left
  assert.equal(table.getPlayerById('p1').chips, 300);
  assert.equal(table.getPlayerById('p2').chips, 400);
  assert.equal(table.getPlayerById('p3').chips, 700);
  // Total chips conserved: 100 + 300 + 1000 = 1400 === 300 + 400 + 700
  assert.equal(300 + 400 + 700, 1400);
});

test('Incomplete all-in raise does not reopen raising for player who already acted', () => {
  const table = new PokerTable('INCR', { startingChips: 1000, smallBlind: 10, bigBlind: 20 });
  table.addPlayer({ id: 'p1', name: 'A' });
  table.addPlayer({ id: 'p2', name: 'B' });
  table.addPlayer({ id: 'p3', name: 'C' });

  table.getPlayerById('p2').chips = 75; // Short stack in SB

  assert.equal(table.startNewHand().ok, true);
  // p1 = BTN (UTG in 3-way preflop), p2 = SB (posted 10, 65 left), p3 = BB (posted 20)
  // p1 raises to 60 (raise size = 40)
  assert.equal(table.handleAction('p1', 'raise', 60).ok, true);
  // p2 goes all-in for 75 (only +15 over 60, less than min raise 40!)
  assert.equal(table.handleAction('p2', 'allin').ok, true);
  // p3 calls 75
  assert.equal(table.handleAction('p3', 'call').ok, true);

  // Back to p1: p1 must call 15 or fold, CANNOT raise!
  const valid = table.getValidActions('p1');
  assert.equal(valid.canCall, true);
  assert.equal(valid.callAmount, 15);
  assert.equal(valid.canRaise, false);
  assert.equal(table.handleAction('p1', 'allin').ok, false);
  assert.equal(table.handleAction('p1', 'call').ok, true);
  assert.equal(table.phase, 'flop');
});

test('Rebuy and end-of-night settlement computes exact minimum transfers', () => {
  const table = new PokerTable('SETL', { startingChips: 1000, smallBlind: 10, bigBlind: 20 });
  table.addPlayer({ id: 'p1', name: 'A' });
  table.addPlayer({ id: 'p2', name: 'B' });
  table.addPlayer({ id: 'p3', name: 'C' });

  // Simulate p1 losing everything, rebuying 1000, ending at 600 (net -1400)
  // p2 ending at 2100 (net +1100), p3 ending at 1300 (net +300)
  table.getPlayerById('p1').chips = 0;
  assert.equal(table.rebuy('p1', 1000).ok, true);
  table.getPlayerById('p1').chips = 600;
  table.getPlayerById('p2').chips = 2100;
  table.getPlayerById('p3').chips = 1300;

  const settlement = calculateSettlement(table.players);
  assert.equal(settlement.balanced, true);
  assert.equal(settlement.totalBuyInAll, 4000);
  assert.equal(settlement.totalChipsAll, 4000);
  assert.equal(settlement.transfers.length, 2);
  assert.deepEqual(settlement.transfers[0], {
    fromId: 'p1', fromName: 'A', toId: 'p2', toName: 'B', amount: 1100
  });
  assert.deepEqual(settlement.transfers[1], {
    fromId: 'p1', fromName: 'A', toId: 'p3', toName: 'C', amount: 300
  });
});

test('All-In Equity calculator returns accurate percentages quickly for AA vs KK and Turn flush draw', () => {
  const t0 = Date.now();
  // Pre-flop AA vs KK is ~82% vs 18%
  const eqPre = calculateAllInEquity(
    [
      { id: 'a', holeCards: parseCards('As Ah') },
      { id: 'b', holeCards: parseCards('Ks Kh') }
    ],
    []
  );
  assert.ok(eqPre.a >= 75 && eqPre.a <= 88, `AA preflop equity should be ~82%, got ${eqPre.a}`);
  assert.ok(eqPre.b >= 12 && eqPre.b <= 25, `KK preflop equity should be ~18%, got ${eqPre.b}`);

  // Turn exact enumeration: As Ks vs Qc Qd on 2s 7s 9d 4c -> 9 spades + 3 aces + 3 kings = 15 outs out of 44 (~34%)
  const eqTurn = calculateAllInEquity(
    [
      { id: 'draw', holeCards: parseCards('As Ks') },
      { id: 'pair', holeCards: parseCards('Qc Qd') }
    ],
    parseCards('2s 7s 9d 4c')
  );
  assert.equal(eqTurn.draw, 34); // 15/44 = 34.09% -> 34%
  assert.equal(eqTurn.pair, 66); // 29/44 = 65.91% -> 66%

  const elapsed = Date.now() - t0;
  assert.ok(elapsed < 200, `Equity calculation should be fast, took ${elapsed}ms`);
});

test('Shot Clock turnDeadline, All-In runout equity, and Paid transfer checklist work end-to-end', () => {
  const table = new PokerTable('EQSC', { startingChips: 1000, smallBlind: 10, bigBlind: 20, turnTimeSeconds: 30 });
  table.addPlayer({ id: 'p1', name: 'A' });
  table.addPlayer({ id: 'p2', name: 'B' });

  assert.equal(table.startNewHand().ok, true);
  assert.ok(typeof table.turnDeadline === 'number' && table.turnDeadline > Date.now());

  // Both go All-In preflop -> runoutEquity populated, turnDeadline cleared
  assert.equal(table.handleAction('p1', 'allin').ok, true);
  assert.equal(table.handleAction('p2', 'call').ok, true);
  assert.equal(table.isRunout, true);
  assert.equal(table.turnDeadline, null);
  assert.ok(table.runoutEquity && typeof table.runoutEquity.p1 === 'number' && typeof table.runoutEquity.p2 === 'number');
  assert.ok(table.runoutEquity.p1 + table.runoutEquity.p2 >= 99 && table.runoutEquity.p1 + table.runoutEquity.p2 <= 101);

  table.completeRunoutImmediately();
  assert.equal(table.phase, 'showdown');
  assert.equal(table.runoutEquity, null);

  // Paid transfer toggle
  const key = 'p1->p2:1000';
  assert.equal(table.toggleTransferPaid(key).paid, true);
  assert.ok(table.getStateFor(null).paidTransfers.includes(key));
  assert.equal(table.toggleTransferPaid(key).paid, false);
  assert.equal(table.getStateFor(null).paidTransfers.includes(key), false);
});

test('All-In Outs calculator finds exact comeback cards on Preflop, Turn, and Drawing Dead', () => {
  // 1. Pre-Flop QQ vs AA -> QQ needs Qd or Qc (2 outs)
  const contendersQQ = [
    { id: 'aa', holeCards: parseCards('As Ah') },
    { id: 'qq', holeCards: parseCards('Qh Qs') }
  ];
  const preOuts = calculateAllInOuts(contendersQQ, [], { aa: 82, qq: 18 });
  assert.equal(preOuts.aa, undefined);
  assert.equal(preOuts.qq.outsCount, 2);
  assert.deepEqual(preOuts.qq.outs.map((c) => c.code), ['Qd', 'Qc']);

  // 2. Turn QQ vs AA on 2c 7d 9s 4h -> exact 2 river outs (Qd, Qc)
  const turnOutsQQ = calculateAllInOuts(contendersQQ, parseCards('2c 7d 9s 4h'), { aa: 95, qq: 5 });
  assert.equal(turnOutsQQ.qq.outsCount, 2);
  assert.deepEqual(turnOutsQQ.qq.outs.map((c) => c.code), ['Qd', 'Qc']);

  // 3. Turn Drawing Dead: 2s 3s vs As Ks on Ah Kh 7d 8c -> 2s 3s has 0% equity (drawingDead = true)
  const contendersDead = [
    { id: 'win', holeCards: parseCards('As Ks') },
    { id: 'dead', holeCards: parseCards('2s 3s') }
  ];
  const deadBoard = parseCards('Ah Kh 7d 8c');
  const eqDead = calculateAllInEquity(contendersDead, deadBoard);
  assert.equal(eqDead.dead, 0);
  const deadOuts = calculateAllInOuts(contendersDead, deadBoard, eqDead);
  assert.equal(deadOuts.dead.drawingDead, true);
  assert.equal(deadOuts.dead.mode, 'dead');
});

test('Official N8 Showdown Order & Auto-Muck: winning aggressor shows alone; losing aggressor + winning caller both show', () => {
  // Case 1: River Aggressor (p2) has winning hand -> p2 shows, losing caller (p1) auto-mucks!
  const t1 = new PokerTable('MUCK1', { startingChips: 1000, smallBlind: 10, bigBlind: 20 });
  t1.addPlayer({ id: 'p1', name: 'Caller' });
  t1.addPlayer({ id: 'p2', name: 'Aggressor' });
  t1.startNewHand();
  t1.phase = 'river';
  t1.communityCards = parseCards('2c 7d 9s 4h Jc');
  t1.getPlayerById('p1').holeCards = parseCards('Kd 3c'); // High card K (loses)
  t1.getPlayerById('p2').holeCards = parseCards('As Ah'); // Pair of Aces (wins)
  t1.resetStreetBets();
  t1.currentTurnSeat = t1.getPlayerById('p2').seatIndex;

  assert.equal(t1.handleAction('p2', 'raise', 50).ok, true);
  assert.equal(t1.handleAction('p1', 'call').ok, true);
  assert.equal(t1.phase, 'showdown');

  const viewForTable1 = t1.getStateFor(null);
  const p1v1 = viewForTable1.players.find((p) => p.id === 'p1');
  const p2v1 = viewForTable1.players.find((p) => p.id === 'p2');
  assert.ok(p2v1.holeCards && p2v1.holeCards.length === 2, 'Winning aggressor must show cards');
  assert.equal(p1v1.holeCards, null, 'Losing caller should auto-muck (hidden from table)');
  assert.equal(p1v1.mucked, true);

  // Case 2: River Aggressor (p2) bluffs and loses -> Aggressor shows first, then winning caller (p1) shows to win!
  const t2 = new PokerTable('MUCK2', { startingChips: 1000, smallBlind: 10, bigBlind: 20 });
  t2.addPlayer({ id: 'p1', name: 'WinnerCaller' });
  t2.addPlayer({ id: 'p2', name: 'Bluffer' });
  t2.startNewHand();
  t2.phase = 'river';
  t2.communityCards = parseCards('2c 7d 9s 4h Jc');
  t2.getPlayerById('p1').holeCards = parseCards('As Ah'); // Wins
  t2.getPlayerById('p2').holeCards = parseCards('Kd 3c'); // Bluffs & loses
  t2.resetStreetBets();
  t2.currentTurnSeat = t2.getPlayerById('p2').seatIndex;

  assert.equal(t2.handleAction('p2', 'raise', 50).ok, true);
  assert.equal(t2.handleAction('p1', 'call').ok, true);
  assert.equal(t2.phase, 'showdown');

  const viewForTable2 = t2.getStateFor(null);
  const p1v2 = viewForTable2.players.find((p) => p.id === 'p1');
  const p2v2 = viewForTable2.players.find((p) => p.id === 'p2');
  assert.ok(p2v2.holeCards && p2v2.holeCards.length === 2, 'Losing aggressor must show first');
  assert.ok(p1v2.holeCards && p1v2.holeCards.length === 2, 'Winning caller must show to claim pot');
  assert.equal(p1v2.mucked, false);
  assert.equal(p2v2.mucked, false);
});

test('Natural8 Interactive River Squeeze picks alive underdog and reveals River cleanly', () => {
  const t = new PokerTable('SQZ1', { startingChips: 1000, smallBlind: 10, bigBlind: 20 });
  t.addPlayer({ id: 'leader', name: 'Leader' });
  t.addPlayer({ id: 'dog', name: 'Underdog' });
  t.startNewHand();
  t.phase = 'turn';
  t.isRunout = true;
  t.communityCards = parseCards('2c 7d 9s 4h');
  t.getPlayerById('leader').holeCards = parseCards('As Ah');
  t.getPlayerById('dog').holeCards = parseCards('Qh Qs');
  t.refreshRunoutEquity();

  assert.equal(t.startRiverSqueeze(new Set(['leader', 'dog']), 10000), true);
  assert.equal(t.riverSqueeze.playerId, 'dog');
  assert.equal(t.riverSqueeze.progress, 0);

  assert.equal(t.updateRiverSqueezeProgress('dog', 45), true);
  assert.equal(t.riverSqueeze.progress, 45);
  assert.equal(t.updateRiverSqueezeProgress('leader', 80), false); // Only underdog can squeeze!

  assert.equal(t.advanceRunoutStep(), true);
  assert.equal(t.phase, 'river');
  assert.equal(t.communityCards.length, 5);
  assert.equal(t.riverSqueeze, null);
});

test('Deal Intro locks betting & shot clock until dealing finishes, then unlocks cleanly', () => {
  const t = new PokerTable('DEAL1', { startingChips: 1000, smallBlind: 10, bigBlind: 20, turnTimeSeconds: 30 });
  t.addPlayer({ id: 'p1', name: 'Alice' });
  t.addPlayer({ id: 'p2', name: 'Bob' });
  assert.equal(t.startNewHand().ok, true);
  assert.equal(t.beginDealIntro(1200), true);

  const actor = t.getPlayerBySeat(t.currentTurnSeat);
  const dealingView = t.getStateFor(actor.id);
  assert.equal(dealingView.isDealing, true);
  assert.equal(dealingView.turnDeadline, null, 'Shot clock should stay paused while dealing');
  assert.equal(dealingView.validActions, null, 'No betting actions allowed while dealing');
  assert.equal(dealingView.players.some((p) => p.isTurn), false, 'No active turn highlight while dealing');
  assert.equal(t.handleAction(actor.id, 'call').ok, false, 'Premature action must be rejected while dealing');

  assert.equal(t.finishDealIntro(), true);
  const readyView = t.getStateFor(actor.id);
  assert.equal(readyView.isDealing, false);
  assert.ok(readyView.turnDeadline && readyView.turnDeadline > Date.now(), 'Fresh shot clock must start after deal finishes');
  assert.ok(readyView.validActions, 'Valid actions must unlock immediately after deal finishes');
  assert.equal(readyView.players.find((p) => p.id === actor.id).isTurn, true);
  assert.equal(readyView.lastEvent.type, 'turn_ready');
  assert.equal(t.handleAction(actor.id, 'call').ok, true);
});

test('Rebuy approval queue blocks chips until host approves and marks approved buy-in paid', () => {
  const t = new PokerTable('RBY1', { startingChips: 1000, smallBlind: 10, bigBlind: 20 });
  t.addPlayer({ id: 'host', name: 'Host' });
  t.addPlayer({ id: 'guest', name: 'Guest' });

  // Guest requests rebuy -> chips stay unchanged until approved
  const reqRes = t.requestRebuy('guest', 1000);
  assert.equal(reqRes.ok, true);
  assert.equal(t.getPlayerById('guest').chips, 1000);
  assert.equal(t.pendingRebuys.length, 1);

  // Approve -> chips increase, buyIn entry added, automatically marked paid
  const appRes = t.approveRebuy(reqRes.request.id);
  assert.equal(appRes.ok, true);
  assert.equal(t.getPlayerById('guest').chips, 2000);
  assert.equal(t.pendingRebuys.length, 0);
  assert.equal(t.paidTransfers.has('buyin:guest:bi-2'), true);

  // Reject -> removed cleanly without changing chips
  const req2 = t.requestRebuy('guest', 500);
  assert.equal(req2.ok, true);
  assert.equal(t.rejectRebuy(req2.request.id).ok, true);
  assert.equal(t.getPlayerById('guest').chips, 2000);
  assert.equal(t.pendingRebuys.length, 0);
});

test('Hand History records street-by-street actions and hides folded/mucked opponent cards', () => {
  const t = new PokerTable('HH01', { startingChips: 1000, smallBlind: 10, bigBlind: 20 });
  t.addPlayer({ id: 'p1', name: 'Alice' });
  t.addPlayer({ id: 'p2', name: 'Bob' });
  assert.equal(t.startNewHand().ok, true);

  // Heads-up: Dealer (p1) posts SB and acts first preflop
  const firstId = t.getPlayerBySeat(t.currentTurnSeat).id;
  const secondId = firstId === 'p1' ? 'p2' : 'p1';

  // Ongoing hand history should already exist and hide opponent's cards
  const liveForFirst = t.getHandHistoryFor(firstId);
  assert.equal(liveForFirst.length, 1);
  assert.equal(liveForFirst[0].resultType, 'in_progress');
  assert.ok(liveForFirst[0].players.find((p) => p.id === firstId).holeCards, 'Hero sees own cards');
  assert.equal(liveForFirst[0].players.find((p) => p.id === secondId).holeCards, null, 'Opponent cards stay hidden live');

  // Call preflop, check to flop, then fold on flop
  assert.equal(t.handleAction(firstId, 'call').ok, true);
  assert.equal(t.handleAction(secondId, 'check').ok, true);
  assert.equal(t.phase, 'flop');
  const flopActor = t.getPlayerBySeat(t.currentTurnSeat).id;
  const flopWinner = flopActor === 'p1' ? 'p2' : 'p1';
  assert.equal(t.handleAction(flopActor, 'fold').ok, true);
  assert.equal(t.phase, 'showdown');

  const doneForActor = t.getHandHistoryFor(flopActor);
  assert.equal(doneForActor.length, 1);
  assert.equal(doneForActor[0].resultType, 'fold');
  assert.equal(doneForActor[0].board.length, 3);
  assert.equal(doneForActor[0].streets.preflop.actions.length >= 4, true); // SB, BB, call, check
  assert.equal(doneForActor[0].streets.flop.actions.length, 1); // fold
  assert.equal(doneForActor[0].players.find((p) => p.id === flopWinner).holeCards, null, 'Winner cards stay hidden after fold win');
  assert.equal(doneForActor[0].players.find((p) => p.id === flopWinner).isWinner, true);
  assert.equal(doneForActor[0].players.find((p) => p.id === flopWinner).net, 20);
  assert.equal(doneForActor[0].players.find((p) => p.id === flopActor).net, -20);
});
