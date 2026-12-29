# 10. Economy and Trading

## Purpose and requirements
Money circulates between workers, businesses, market and treasury without appearing or vanishing.

## Responsibilities and dependencies
Wallets, market, prices, wages, taxes. Depends on documents 27 and 29.

## Flow
```mermaid
flowchart LR
  WP[Workplaces] -- goods --> M[Market]
  M -- payment --> WP
  WP -- wages --> C[Citizens]
  C -- food money --> M
  C -- income tax --> T[Treasury]
  T -- projects and relief --> M
  T -- builder pay --> C
```

## Prices

| Good | Base price | Target stock |
|---|---|---|
| Food | 4 | 300 |
| Wood | 3 | 80 |
| Stone | 5 | 40 |
| Tools | 12 | 15 |

Once a day: `goal = base × clamp(target / max(stock,1), 0.5, 3)`; price moves at most 10% (at least 1 coin) toward it. The market buys at 80% of the sell price, rounded down.

## Wages
Workplaces pay out 90% of their balance above a 20-coin reserve daily, split by time worked. Income tax (default 10%, rounded down) goes to the treasury.

Merchants share the market's balance above 500 coins, by the same rule.

## Relief
A citizen with no coins or food and hunger below 250 gets 1 food, paid by the treasury. This counts as "can afford" for BUY_FOOD.

## State transitions
Trade: requested, reserved, paid and moved, or cancelled.

## Pseudocode
```ts
function buy(c: Citizen, good: Good, qty: number): boolean {
  const cost = price[good] * qty;
  if (market.stock[good] - reserved(good) < qty || balance(c.walletId) < cost) return false;
  transfer(c.walletId, market.walletId, cost, 'buy:' + good);
  return moveGood(market.stock, c.inventory, good, qty);
}
```

## Example
A poor harvest drops food stock to 100. Price rises 10% a day, and farm pay rises with it.

## Failure and recovery
Market out of coins: it stops buying, and workplaces store goods. Empty treasury: relief and new projects stop, with an alert.

## Performance
Daily price update; trades on demand.

## Tests and acceptance
- [ ] Coin total is constant.
- [ ] Prices stay between half and three times base.
- [ ] No wallet goes negative.
- [ ] Over 60 days the market never stays broke for more than 3 days.

## Implementation order and assets
Milestone 5. Assets: `item.coin`, `ui.trade`, silent `sfx.market.sale`.
