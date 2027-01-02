# Set 1 rarity check, card by card (2026-12-24)

**STATUS: APPLIED 2026-12-24 (approved by Jerian).** Set 1 is now 85 Common, 75 Uncommon, 51 Elite, 25 Epic, 12 Mythic.
- Stats: Rask ★★ 7/6, Grizz ★★ 8/8, Grizz ★★★ 12/11, Solenne Ash ★★★ 12/9, Pyrax ★ 6/4.
- To Uncommon: 092, 180, 185, 188, 224 (from Common) and 199 (from Elite).
- To Elite: 018, 038, 093, 116, 138, 148 (from Uncommon) and 232, 233 (from Common).
- To Common: 192, 196 (from Uncommon).
- Not applied: Shade ★, Solenne Ash ★ and Seren ★★ (withdrawn after re-testing).

Jerian asked for every Set 1 card to be checked again, rarity by rarity: is any lower-rarity card better than a higher-rarity one? What follows is the original proposal, kept for the record; the list above is what was applied.

## Update, same day: re-tested with a smarter computer player

The computer player was fixed on branch `claude/smarter-ascends` so it no longer wastes attacks by Ascending too early. The new version beat the old one in 54.1% of 3,600 games. Re-testing changed three suggestions. **Where this section and the tables below disagree, this section wins.**

- **Withdrawn: Shade ★ to 4/2.** Veil of Knives rose to 55.5%.
- **Withdrawn: Solenne Ash ★ to 3/4.** Vault Delvers fell to 43.8%.
- **Withdrawn: Seren ★★ to Uncommon.** It now scores like an ordinary Common.
- **Added: 138 Lady Volt ★★★, Uncommon to Elite.** It is now the top-scoring Uncommon ★★★ and can attack again after a kill.

| 15,000 games each | Banner | Ember | Iron | Veil | Vault | Brood |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Today's cards | 51.0% | 49.4% | 53.9% | 52.0% | 45.1% | 48.6% |
| With Pyrax ★ 6/4 and Solenne Ash ★★★ 12/9 | 50.9% | 50.5% | 53.7% | 51.7% | 44.9% | 48.3% |

The Rask and Grizz changes are not in any starter deck, so they don't affect this table. Vault Delvers sits right at the 45% floor even with today's cards.

## What the last review missed

The 2026-12-19 review said no better card sat at a lower rarity, but it only compared champions **without abilities**. This check compares all 248 cards, abilities and spells included.

## How it was checked

1. **Every pair compared.** Same star, same or lower cost, equal or better Might, Guard and keywords, and every effect matched.
2. **Every card played.** The 242 cards that aren't Edicts were each played in 1,000 games in one test deck against the four Set 1 starter decks, then in 600 mirror games (two identical decks, only that card different). Edicts affect both players and are all Uncommon.
3. **Every card read against `RARITY_RUBRIC.md`.**

**Limit of the match test:** the computer player Ascends champions with an "Ascend:" bonus too early and wastes an attack. Taking General Varr ★★★'s bonus away raised that deck from 32.5% to 47.5%. Low scores on "Ascend:" cards, extra-Champion-Zone Tactics and break-your-own-shard Tactics are therefore not evidence against those cards. Mirror scores are accurate to about 4 points either way.

## Proposed: make the higher-rarity card better

| Card | Today | Proposed | Why |
| --- | --- | --- | --- |
| 071 Rask ★★ (Uncommon) | 6/5 | **7/6** | Common Ronin Zero ★★ is 7/6 at the same cost with the same ability. The only strict case in the set. |
| 044 Grizz ★★ (Elite) | 7/7 | **8/8** | Uncommon Knuckle ★★ is 8/8 at the same cost. |
| 045 Grizz ★★★ (Epic) | 11/10 | **12/11** | Elite Pyrax ★★★ is 11/11 with the same attack and an extra Ascend effect. |
| 042 Solenne Ash ★★★ (Elite) | 10/9 | **12/9** | Valkara ★★★ and Pyrax ★★★ (both Elite) do the same or more with bigger stats. |
| 052 Shade ★, 040 Solenne Ash ★, 121 Pyrax ★ (Common) | 3/1, 3/3, 5/4 | **4/2, 3/4, 6/4** | Already proposed on 2026-12-19: another Common beats each one outright. |

**Six starter decks, 15,000 games each way:**

| | Banner | Ember | Iron | Veil | Vault | Brood |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Today | 48.5% | 50.2% | 50.3% | 50.9% | 47.4% | 52.6% |
| With the fixes | 50.9% | 49.2% | 49.4% | 53.1% | 45.7% | 51.6% |

Raising Fen ★ to 2/2 was also tested and rejected: Blood & Ember rose to 55.5%.

## Proposed: change the rarity only

| Card | Today | Proposed | Why |
| --- | --- | --- | --- |
| 092 Ronin Zero ★★ | Common | **Uncommon** | It can attack again after a kill. |
| 059 Seren ★★ | Common | **Uncommon** | Flight plus two flying Starlings. |
| 093 Ronin Zero ★★★ | Uncommon | **Elite** | 11/9, Ambush, attacks again after a kill. Tests above most Elites. |
| 018 Fen ★★★ | Uncommon | **Elite** | Same ability for 1 less Command. |
| 038 Kael ★★ | Uncommon | **Elite** | Free to Ascend and hits every rival. Better value than Elite Gearwick-9 ★★. |
| 116 Queen Vespera ★★ | Uncommon | **Elite** | Highest mirror score of any ★★ form. Does everything Aurelia ★★ does, plus a token. |
| 148 ATLAS-Ω ★ | Uncommon | **Elite** | Strongest 6-cost ★ in both tests, close to Elite Mother Verdant ★. |
| 233 Blood Price | Common | **Elite** | Best Common Tactic in both tests. Its sisters Crimson Augury and Dark Bargain are Elite. |
| 232 Living Arena | Common | **Elite** | Two Treants and a team Guard boost. |
| 224 Crown Dummy | Common | **Uncommon** | A 0/5 Bulwark blocker for 1. |
| 180 Bloodscent | Common | **Uncommon** | Free, and also free from a broken shard. |
| 185 Backline Doctrine | Common | **Uncommon** | Does everything Common Chaotic Surge does, and more. |
| 188 Crown of the Fallen | Common | **Uncommon** | Does everything Common Wildkin Pact and Sharpened Steel do, and more. |
| 192 Golden Parting | Uncommon | **Common** | Lucky Draw (Uncommon) is the same card plus Shardfall. |
| 196 Free Rolls | Uncommon | **Common** | Kindling (Uncommon) is better at the same cost. |
| 199 Merchant Prince | Elite | **Uncommon** | Pandora's Satchel (Elite) is the same card plus Shardfall. |

**After all of this:** no lower-rarity card is strictly better than a higher-rarity one. Set 1 would be 84 Common, 77 Uncommon, 50 Elite, 25 Epic, 12 Mythic (today 90/77/44/25/12). A few same-rarity overlaps remain (for example Kael ★ and Fen ★), kept because raising them unbalances the starter decks.

## Every card's results

First number: win % in the test deck against the four starters. Second: win % in the mirror match (50 = a plain card).


### ★ champions

**Common:** 004 Kira Volt 78.8 / 57.7 · 034 Bolt 77.7 / 55.3 · 022 Nyx 73 / 54.7 · 028 Rowan 79 / 54.3 · 058 Seren 76.9 / 50 · 013 Solara 73.7 / 48.5 · 019 Torren 69.4 / 48.5 · 007 Grimm 74.3 / 46.5 · 031 Hexie 71.8 / 45.7 · 064 Dax Meridian 72 / 45.7 · 082 Professor Spark 70.7 / 45.3 · 091 Ronin Zero 73.8 / 45.3 · 076 Valkara 70.6 / 44.5 · 040 Solenne Ash 71.6 / 44.3 · 094 Ignara 69.4 / 44.3 · 097 Morrow 70.5 / 44 · 037 Kael 72.5 / 44 · 016 Fen 70 / 43.8 · 073 HEX-3 72.7 / 43.3 · 088 Maeve 71.5 / 43.3 · 001 Bramble 71.3 / 43.2 · 067 Elara 70.4 / 43 · 139 Vessimer 69.7 / 43 · 118 Titan Rho 69.2 / 43 · 085 Orion 69.6 / 42.7 · 079 Dreadmouth 69.1 / 42.5 · 109 Zyrak 71.7 / 42.3 · 043 Grizz 72 / 42 · 121 Pyrax 69.2 / 42 · 103 Aurelia 69.1 / 41.8 · 106 Knuckle 70.9 / 41.8 · 100 Captain Blacktide 68.5 / 41.7 · 046 Gearwick-9 69.5 / 41.7 · 070 Rask 70.6 / 41.3 · 049 Mirella 66 / 40.2 · 052 Shade 68.6 / 40 · 025 Emberling 69.6 / 39.2 · 061 Thorn 67.1 / 38.2 · 010 Pip 68.7 / 38.2

**Uncommon:** 148 ATLAS-Ω 73.8 / 56.5 · 154 The Unwritten King 73.3 / 49.2 · 145 Noctara 70.1 / 46.5 · 055 Borin Ironbelly 69.5 / 45.3 · 133 Gaia Prime 69.9 / 45.2 · 124 Elysian 70.9 / 44.5 · 115 Queen Vespera 70.6 / 43.7 · 127 General Varr 68.9 / 43.3 · 163 Crownless 73.6 / 43.3 · 151 Sol 73.2 / 43.2 · 136 Lady Volt 70.5 / 43.2 · 130 Veilwalker 68.9 / 43 · 112 Astryon 68.3 / 42.7 · 157 Veyra Sol 68.1 / 42

**Elite:** 160 Mother Verdant 76.6 / 53.8 · 142 Aurex 71.2 / 46.7


### ★★ forms

**Common:** 017 Fen 71 / 58.8 · 029 Rowan 71.6 / 58.7 · 059 Seren 71.9 / 58.2 · 083 Professor Spark 69.8 / 55.8 · 092 Ronin Zero 73.3 / 55.8 · 023 Nyx 74.3 / 52.2 · 095 Ignara 71.4 / 51 · 005 Kira Volt 70.6 / 50.5 · 098 Morrow 61.5 / 45.7 · 053 Shade 66.9 / 45.3 · 041 Solenne Ash 61.5 / 45.2 · 032 Hexie 67 / 42.8 · 011 Pip 57.3 / 38.8 · 062 Thorn 57.9 / 38.2 · 026 Emberling 64.5 / 37 · 089 Maeve 62.8 / 33.7 · 068 Elara 58 / 30.2 · 050 Mirella 61.6 / 24.2

**Uncommon:** 116 Queen Vespera 76.5 / 76 · 038 Kael 76 / 67.2 · 002 Bramble 75.5 / 61 · 137 Lady Volt 73.8 / 57.2 · 104 Aurelia 72.9 / 56.5 · 071 Rask 70.7 / 55 · 056 Borin Ironbelly 71.9 / 54.5 · 140 Vessimer 68.6 / 54 · 107 Knuckle 73.3 / 53.8 · 080 Dreadmouth 73.1 / 53.7 · 122 Pyrax 69.6 / 53.3 · 035 Bolt 70.7 / 49.3 · 065 Dax Meridian 69.1 / 47.3 · 074 HEX-3 61 / 43.8 · 143 Aurex 68.5 / 42 · 155 The Unwritten King 64.3 / 41 · 014 Solara 69.3 / 40.8 · 110 Zyrak 60.2 / 35.7 · 077 Valkara 61.9 / 35.3 · 152 Sol 54.3 / 20.7

**Elite:** 020 Torren 75.4 / 59.8 · 008 Grimm 68.6 / 56.3 · 044 Grizz 72.4 / 53.5 · 101 Captain Blacktide 71.9 / 52.8 · 131 Veilwalker 71.8 / 52.7 · 047 Gearwick-9 59.7 / 50.7 · 158 Veyra Sol 71.2 / 49.3 · 161 Mother Verdant 70 / 49.2 · 086 Orion 60.4 / 47.8 · 119 Titan Rho 65.7 / 45.3 · 149 ATLAS-Ω 67.9 / 38.2 · 146 Noctara 58.8 / 29.7

**Epic:** 164 Crownless 80.6 / 71.8 · 113 Astryon 74.5 / 59.8 · 134 Gaia Prime 69.7 / 55.8 · 128 General Varr 66.9 / 45.2 · 125 Elysian 61.4 / 34.3


### ★★★ forms

**Uncommon:** 093 Ronin Zero 75.5 / 56.7 · 072 Rask 75.3 / 55.2 · 018 Fen 75.2 / 55.2 · 060 Seren 73.5 / 54.2 · 105 Aurelia 74.4 / 52.3 · 054 Shade 73 / 50.5 · 138 Lady Volt 71.4 / 49.8 · 096 Ignara 74.2 / 49.7 · 033 Hexie 71.4 / 48.2 · 063 Thorn 70.2 / 46 · 051 Mirella 71 / 43.7

**Elite:** 024 Nyx 76 / 53.8 · 006 Kira Volt 74.4 / 52.8 · 066 Dax Meridian 76 / 52.8 · 075 HEX-3 74.3 / 51.8 · 048 Gearwick-9 74.1 / 51.3 · 012 Pip 72.2 / 50.8 · 111 Zyrak 71.7 / 50.7 · 027 Emberling 71.6 / 50.5 · 117 Queen Vespera 73.5 / 50.5 · 099 Morrow 70.4 / 49 · 081 Dreadmouth 73.9 / 48.8 · 069 Elara 72.3 / 47.8 · 084 Professor Spark 70.6 / 47.7 · 015 Solara 71.9 / 46 · 039 Kael 71.9 / 45.7 · 078 Valkara 71.3 / 45.5 · 030 Rowan 70.2 / 45 · 090 Maeve 71.8 / 45 · 042 Solenne Ash 69.1 / 41.5 · 087 Orion 68.8 / 40.8 · 123 Pyrax 70.7 / 37.8

**Epic:** 147 Noctara 77.1 / 58.3 · 165 Crownless 76 / 54 · 144 Aurex 76.1 / 54 · 057 Borin Ironbelly 74.6 / 51.3 · 045 Grizz 74.1 / 49.3 · 108 Knuckle 74.4 / 48.7 · 102 Captain Blacktide 71.4 / 46.2 · 126 Elysian 73.8 / 43.8 · 141 Vessimer 69.8 / 43.2 · 003 Bramble 70.6 / 42.8 · 009 Grimm 69.7 / 42 · 036 Bolt 69.9 / 39.5 · 129 General Varr 68.1 / 32.5 · 120 Titan Rho 67.5 / 32.5

**Mythic:** 114 Astryon 76.4 / 55.2 · 159 Veyra Sol 75.3 / 53.3 · 156 The Unwritten King 75.5 / 51.3 · 132 Veilwalker 73.5 / 49.2 · 153 Sol 73.8 / 47.3 · 150 ATLAS-Ω 71.4 / 44.3 · 162 Mother Verdant 72.5 / 43.7 · 021 Torren 69.7 / 40.2 · 135 Gaia Prime 69.5 / 39.8


### Tactics and Schemes

**Common:** 233 Blood Price 81 / 77.5 · 224 Crown Dummy 72.7 / 75.2 · 180 Bloodscent 78.8 / 72.7 · 232 Living Arena 74.8 / 70.7 · 193 Steady Coffers 75.9 / 67.2 · 185 Backline Doctrine 76 / 66.5 · 216 Wild Gift 70.6 / 66 · 178 Chaotic Surge 75.1 / 63.2 · 182 Cinder Veil 73.7 / 61 · 171 Dawnward Oath 72.9 / 58 · 203 Overflowing Bench 70.8 / 58 · 170 First Light 70.6 / 57.8 · 207 Studious 70.8 / 55.8 · 188 Crown of the Fallen 67.8 / 55.7 · 173 Arrow Volley 67.8 / 55.2 · 176 Wildkin Pact 68.1 / 54.8 · 190 Crown of War 68.8 / 54.2 · 181 Ember Trap 67.6 / 53.8 · 166 Sharpened Steel 67.3 / 53.5 · 183 The Empty Throne 68.4 / 53.3 · 202 Forge Master's Favor 69.2 / 53.2 · 206 Mirror Shard 70.4 / 53 · 169 Frontline Doctrine 71.1 / 52.8 · 167 Reserve Guard 65.4 / 50.8 · 236 Soul Tax 65.2 / 50.2 · 174 Firebolt 66.3 / 50 · 240 Abyssal Hunger 66.1 / 49.7 · 189 Last Stand 66.1 / 49.7 · 239 Glass Crown 64.6 / 48.7 · 186 Executioner's Oath 70.2 / 47 · 168 Royal Dispatch 64 / 44.3 · 221 Dice of the Crownfall 46.6 / 33.7 · 241 Crown of Nothing 47.1 / 31.2

**Uncommon:** 217 Coin Flip 78.4 / 69.3 · 218 Roll of Fate 72.2 / 58.8 · 205 Lucky Draw 73.9 / 58.3 · 192 Golden Parting 73.7 / 57.8 · 179 Kindling 74.1 / 57.7 · 195 Deep Vault 73.3 / 57.5 · 187 Opening Salvo 70.1 / 57.2 · 225 Crest of the Kingdom 69.2 / 55.8 · 238 Void Pact 67.1 / 55.7 · 230 Crest of Blades 67.8 / 55.2 · 226 Crest of Gears 69.3 / 54.7 · 228 Crest of the Grove 68.1 / 54.7 · 229 Crest of the Rift 67.6 / 54 · 175 Wildfire 68.2 / 54 · 204 Tempered by Victory 67.5 / 54 · 212 Star-Touched 66.7 / 53.2 · 177 Rebirth Rite 69.6 / 53.2 · 184 Battle Hymn 69.6 / 52.2 · 227 Crest of the Stars 67.2 / 52.2 · 196 Free Rolls 65.8 / 51.5 · 197 Victor's Spoils 65.3 / 47.3 · 208 Twin Blessing 65.1 / 46.3 · 200 Consolation Prize 61.2 / 43 · 220 Mystery Box 56.8 / 40.7 · 223 Crown's Favor 47.3 / 30.8 · 222 Crown of Chaos 51.5 / 28

**Elite:** 198 Windfall 84.9 / 83.8 · 235 Dark Bargain 78.6 / 79.2 · 191 Royal Treasury 81.1 / 76.2 · 172 Hold the Gate 74.6 / 66.8 · 234 Crimson Augury 71 / 54.8 · 209 Higher Calling 69.3 / 54.5 · 199 Merchant Prince 64.1 / 50.8 · 215 Pandora's Satchel 65.9 / 50.8 · 237 Sacrificial Rite 64.2 / 48.2

**Epic:** 231 Summoner's Pact 82.1 / 72 · 201 Golden Crown 76.4 / 66.3 · 219 Grand Convergence 70.7 / 56.5 · 213 Prodigy's Path 65.1 / 48.8 · 194 Crown Bond 63.9 / 48.3 · 211 Ascension Rite 54.8 / 47.2

**Mythic:** 210 Oath of the Fourth Crown 66.8 / 59.3 · 214 Apex Ascension 61.3 / 43.7 · 242 Unmaking Pact 58.3 / 41.2
