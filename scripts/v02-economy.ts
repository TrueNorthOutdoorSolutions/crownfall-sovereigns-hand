// Run with npx tsx scripts/v02-economy.ts. No player profile is modified.
import { SET1_PRINTINGS } from '../src/v02/content/printings';
import { BUNDLES, PACK_PRICE } from '../src/v02/economy/odds';
import { openBundle } from '../src/v02/economy/packs';
import { salvageValue, STARSTONE_OFFERS } from '../src/v02/economy/profile';

const prints = new Map(SET1_PRINTINGS.map(p => [p.id, p]));
const samples = 50_000;
const mean = (total: number, n: number) => Number((total / n).toFixed(2));
console.table(BUNDLES.map(bundle => {
  let plain = 0, full = 0, proposed = 0, selfFunding = 0, count = 0;
  for (let i = 1; i <= Math.ceil(samples / bundle.packs); i++) {
    const packs = openBundle(Math.imul(i, 2654435761) >>> 0, bundle);
    for (const pack of packs) {
      count++;
      let payout = 0;
      for (const card of pack) {
        const p = prints.get(card.printing)!;
        if (p.kind !== 'base') continue;
        const value = salvageValue(p.rarity, card.finish);
        if (card.finish === 'normal') plain += value;
        payout += value;
        // PROPOSED sensitivity check only. This does not affect a player's rewards.
        proposed += Math.floor(value / 10);
      }
      if (payout >= PACK_PRICE.valor) selfFunding++;
      full += payout;
    }
  }
  return { bundle: bundle.packs, count, cost: PACK_PRICE.valor, plain: mean(plain, count),
    full: mean(full, count), selfFunding, proposed: mean(proposed, count) };
}));
console.table(STARSTONE_OFFERS.map(({ price, stones }) => ({
  CAD: price, stones, packs: Math.floor(stones / PACK_PRICE.starstones),
  unused: stones % PACK_PRICE.starstones,
  CADPerPackAtFullUse: Number((price * PACK_PRICE.starstones / stones).toFixed(3)),
})));
