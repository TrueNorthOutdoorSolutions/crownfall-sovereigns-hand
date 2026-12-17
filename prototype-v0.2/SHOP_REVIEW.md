# Set 1 shop review

**Recommendation — keep payments off.** The proposed cash prices give a modest volume discount. Selling cards back currently funds unlimited packs. Even a single 150 Valor pack always contains five Commons worth 50, three Uncommons worth 75 and a foil worth at least 30. That is at least 155 Valor before the Hero slot. Players can keep every Hero and repeat.

## Valor per pack

Run `npx tsx scripts/v02-economy.ts` from the repository root. The comparison uses 50,000 packs for each bundle, including its guarantee. Every one of the 350,000 packs paid for another pack when every eligible copy was salvaged individually. Alternate Art, Masterworks and Omegas are excluded. Bulk salvage keeps two copies and skips foils, so a new player using only that button will receive less.

| Packs bought together | Plain cards only | All eligible cards | PROPOSED trial |
| ---: | ---: | ---: | ---: |
| 1 | 224.70 | 439.93 | 42.40 |
| 5 | 226.21 | 458.05 | 44.22 |
| 10 | 228.65 | 476.60 | 46.08 |
| 25 | 231.65 | 502.06 | 48.63 |
| 50 | 233.94 | 533.04 | 51.73 |
| 100 | 234.97 | 567.55 | 55.19 |
| 250 | 236.28 | 600.54 | 58.49 |

The trial divides each existing individual payout by ten, rounded down. This returns about 28% to 39% of pack cost on average. It leaves prices, drop rates and match income alone. It also makes unwanted cards less useful for forging, so test how long it takes new players to build a chosen deck before adopting it. Apply any approved change consistently to individual and bulk salvage.

**Update 2026-12-16 (Claude, at Jerian's request; numbers approved by Jerian 2026-12-16):** salvage now pays about 1/25 of the forge price (Common 2, Uncommon 4, Elite 10, Epic 25, Mythic 60, times the same finish steps), for individual and bulk salvage alike. On average a pack now salvages for 49% of its price as a single pack and 66% in the 250-pack bundle, so the loop always loses Valor. About 7–14% of packs still repay themselves, almost always through a high foil, which is intended. Forge prices, drop rates and match income are unchanged. Achievement and challenge targets for salvage were not changed.

## What players would get

Each pack costs 15 Starstones. The final column assumes the player eventually uses the entire balance. Prices are CAD before taxes or fees.

| Price | Starstones | Whole packs | Left over | Effective CAD per pack |
| ---: | ---: | ---: | ---: | ---: |
| $4.99 | 80 | 5 | 5 | $0.936 |
| $9.99 | 170 | 11 | 5 | $0.881 |
| $19.99 | 360 | 24 | 0 | $0.833 |
| $49.99 | 950 | 63 | 5 | $0.789 |
| $99.99 | 2,000 | 133 | 5 | $0.750 |

The largest offer reduces the effective price by about 20%. A 250-pack bundle needs 3,750 stones. Starting from zero, even the largest offer requires two purchases. PROPOSED — offer exact pack quantities or show leftover currency before payment. Keep Valor packs and direct forging available. A new player starts with ten packs' worth of Valor. A first AI win each day earns 160 Valor. Further wins earn 60 each and losses earn 30.

## Before accepting money

- Move balances, grants and pack opening to a trusted server. Validate receipts, prevent duplicate purchases and support account recovery. Browser storage is suitable for this preview only.
- Verify the odds and guarantees for each platform and market. The 10-pack guarantee accepts a special printing even below Epic rarity. The review screen describes that exception.
- Test demand with players and measure repeat purchases, refunds, processing fees and operating costs. The simulation measures in-game value. Profitability remains unknown.
