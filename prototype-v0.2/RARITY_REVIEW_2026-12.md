# Rarity and value review (2026-12-19)

Jerian asked for an in-depth check of every card: does each card's rarity match what it does, are there cards that are the same card at different rarities, and can a pile of strong Commons beat a deck of Mythics? Every change below is **PROPOSED** until Jerian approves it.

## How it was checked

1. **Every card scored.** All 514 numbered cards (Set 1: 248, Set 2: 266) were scored with the power formula in `RARITY_RUBRIC.md` (the rarity rulebook Jerian adopted on 2026-10-12). The formula is body for its cost, plus keywords, plus abilities weighted by how often they happen, plus combos.
2. **Every pair of champions compared.** Each champion was checked against every other champion of the same star, in both sets, looking for:
   - exact twins at different rarities;
   - a better card sitting at a lower rarity;
   - "dead" cards, where another card is the same or better in cost, Might, Guard and keywords, so nobody would ever play the weaker one.
3. **Strong Commons tested against high-rarity cards.** A 30-card deck of the best Common cards played 1,000 games against a deck of only Elite, Epic and Mythic cards.
4. **Every proposed fix tested.** Each fix was played through 15,000 games (1,000 for each pairing of the six starter decks) and compared with today's game. Every test was reverted afterwards; nothing in the game has changed.

## What the numbers say

### The rarity system already works the way Jerian described

- Rarity is set **per card and per star form**, by what the card does, not by tier. A Tier I card can be Mythic and a Tier V card can be Common. The three forms of one champion can be any mix: for example Set 2 Kira is Common, Uncommon, Mythic, and Torren is Common, Elite, Mythic.
- **No exact twins.** No two champions share cost, stats and keywords (with no ability) at different rarities.
- **No "better card at a lower rarity".** No ability-free champion beats another on every number while sitting at a lower rarity.
- **Commons can't beat a high-rarity deck.** The best-Commons deck won only **34%** of 1,000 games against the Elite-and-up deck (the high-rarity deck won 2 games in 3).

### Why "1 cost 2/2 = Mythic" doesn't apply in Crownfall

Crownfall uses a bigger stat scale than the example. The standard Tier I ★ card costs 1 with **4 total stats** (1/3, 3/1, 2/2). So a 1-cost 2/2 is a normal Common here, like Rowan.

The rulebook ties rarity mainly to **what the card does**, not to raw stats:

- A card with no ability may be up to 2 stats above normal and still be Common, because a plain body is simple.
- Abilities that repeat every turn, hit the whole board, defeat champions, or bend a rule push a card to Elite, Epic or Mythic.

That's why a big plain card can be Common while a small card with an engine is Epic.

### The real problem Jerian spotted: "dead" cards

Six ability-free ★ champions are matched or beaten on every number by another card, so a player would never pick them:

| Card | Today | Beaten by | Proposed fix | Why |
| --- | --- | --- | --- | --- |
| **Shade ★** (Set 1, 052) | 2 Command · 3/1 · Ambush | **Nyx ★** (Set 1): 1 Command · 3/1 · Ambush, the same card for 1 less | **4/2** · Ambush | A Tier II card that costs 1 more than Nyx should be bigger than Nyx. |
| **Solenne Ash ★** (Set 1, 040) | 3 · 3/3 · Charge | **Ronin Zero ★** (Set 1): 3 · 4/3 · Charge | **3/4** · Charge | Ronin hits harder and Solenne survives better. Neither is strictly better. |
| **Pyrax ★** (Set 1, 121) | 4 · 5/4 | Dreadmouth ★ (5/4 + ability), Knuckle ★ (5/5 + ability), in both sets | **6/4** | The plain Tier IV card gets the biggest Might at 4 Command. |
| **Grimm ★** (Set 2, S2-004) | 2 · 1/4 · Bulwark | **Torren ★** (Set 1): 2 · 1/5 · Bulwark | **2/3** · Bulwark | Torren is the wall and Grimm hits back. Neither is strictly better. |
| Rowan ★ (Set 1, 028) | 1 · 2/2 · Reach | Set 2 Rowan ★ (same + an ability) | **No change** | +1 stat pushed Banner of the Realm to 57–61% wins. The earlier audit already accepted this kind of overlap with the other set (see `AUDIT_CHANGES.md`). |
| Kael ★ (Set 1, 037) | 2 · 3/2 | Set 2 Kael, Dax Meridian, Rask (same + an ability) | **No change** | Same reason as Rowan. |

**Balance test of the four fixes** (15,000 games, today → with the fixes):

| Deck | Today | With fixes |
| --- | ---: | ---: |
| Banner of the Realm | 47.0% | 49.0% |
| Blood & Ember | 51.3% | 50.0% |
| Iron Requiem | 49.2% | 48.5% |
| Veil of Knives | 51.4% | 54.1% |
| Vault Delvers | 48.1% | 45.6% |
| Guardians' Brood | 52.9% | 52.8% |
| Games reaching round 10 | 11.3% | 11.9% |

Every deck stays between 45% and 55%.

Other versions were tested and rejected:

| Version tried | Result |
| --- | --- |
| Bigger fixes for Rowan, Kael and Solenne | Banner won 57–61% |
| Side-step fixes for Rowan, Kael and Solenne (moving stats between Might and Guard instead of adding) | Banner won only 40% |
| Grimm at 2/4 | Brood rose to 56% and Vault fell to 42% |

These four cards are already drawn, so each fix also means changing the Might or Guard numbers printed on the card. The art itself is untouched.

### Rarity moves

The scan flagged 29 cards as two rarity steps away from their score. Reading each one:

- **Most are expected blind spots of the formula**, which the rulebook itself lists:
  - Relics like First Realm Crown ("Ascend twice") and Hourglass of Ash bend a rule, so they must be at least Epic.
  - Free-Ascend Tactics and extra-Champion-Zone Tactics are under-scored by the formula.
  - Guardians are Epic by role.
  - Kira ★★★ repeats a Defeat on every attack, which is Mythic by the rulebook.
- **Two are genuinely under-rated.** Both are engines that repeat every turn, which the rulebook puts at Epic:

  | Card | Today | Proposed | What it does |
  | --- | --- | --- | --- |
  | Solara ★★★ (Set 2, S2-165, not drawn yet) | Elite | **Epic** | Shields a champion at the start of every turn, plus Mend 1 |
  | Unwritten King ★ (Set 2, S2-203, not drawn yet) | Elite | **Epic** | Summons a Fallen Warrior every turn, and tokens get +1 Might |

  Neither card is drawn yet, so changing them costs nothing on art. Moving them shifts the numbers of some undrawn Set 2 cards (Set 2 is numbered in rarity blocks). Drawn cards 001–153 keep their numbers.
- **Kept as they are (one step off, already drawn).** Five drawn Set 2 Commons score at the bottom of Uncommon:
  - Grimm ★★, Torren ★★, Titan Rho ★★ and Atlas ★ (the "−1 Might to attackers of your Crown" ward);
  - Rowan ★★★ (Attack: Scorch 2).

  One step off only means "look at it". Raising them would break the drawn numbering and change their footer letter, and the Commons-vs-rares test shows Commons aren't overpowered. Recommendation: keep them.

**Set 2 rarity mix after the two moves:** 88 Common · 76 Uncommon · 56 Elite · 31 Epic · 15 Mythic. Epic is a little above the rulebook's 20–26 target; it was 29 before this review.

## Saved for later: damage

Jerian's idea (2026-12-19): a separate "damage" effect, unlike Scorch, that can defeat a champion outright. Scorch stays "−X Guard this turn". A damage keyword would be a new mechanic and a new card design, not a change to Scorch. Note: a 1,000-match test of a lethal Scorch made Blood & Ember win 64%, so any damage cards would need careful costing (probably Elite or higher).
