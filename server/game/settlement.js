/**
 * Computes net profit/loss for each player and the minimum number of
 * peer-to-peer transfers needed to settle all debts at the end of the night.
 */
function calculateSettlement(players) {
  const summary = players.map((p) => {
    const totalBuyIn = Math.round(p.totalBuyIn || 0);
    const chips = Math.round(p.chips || 0);
    const net = chips - totalBuyIn;
    return {
      id: p.id,
      name: p.name,
      avatar: p.avatar,
      totalBuyIn,
      chips,
      net
    };
  });

  summary.sort((a, b) => b.net - a.net);

  const creditors = summary
    .filter((p) => p.net > 0)
    .map((p) => ({ ...p, remaining: p.net }));
  const debtors = summary
    .filter((p) => p.net < 0)
    .map((p) => ({ ...p, remaining: -p.net }))
    .sort((a, b) => b.remaining - a.remaining);

  const transfers = [];
  let ci = 0;
  let di = 0;

  while (ci < creditors.length && di < debtors.length) {
    const cred = creditors[ci];
    const debt = debtors[di];
    const amount = Math.min(cred.remaining, debt.remaining);

    if (amount > 0) {
      transfers.push({
        fromId: debt.id,
        fromName: debt.name,
        toId: cred.id,
        toName: cred.name,
        amount
      });
    }

    cred.remaining -= amount;
    debt.remaining -= amount;

    if (cred.remaining === 0) ci++;
    if (debt.remaining === 0) di++;
  }

  const totalBuyInAll = summary.reduce((s, p) => s + p.totalBuyIn, 0);
  const totalChipsAll = summary.reduce((s, p) => s + p.chips, 0);

  return {
    summary,
    transfers,
    totalBuyInAll,
    totalChipsAll,
    balanced: totalBuyInAll === totalChipsAll
  };
}

module.exports = { calculateSettlement };
