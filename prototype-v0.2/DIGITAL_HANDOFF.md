# Crownfall · Sovereign’s Hand
## Digital build handoff

**Recommendation for Jerian.** Run a free, invite-only playtest. Keep paid packs off. The build supports a complete solo match and a campaign. The approved salvage update removes the guaranteed refund loop. Progress stays in the current browser and can be lost if its data is cleared.

**Original review**  `e122d27` on `codex/guided-first-match` · [Sovereign’s Hand PR #2](https://github.com/TrueNorthOutdoorSolutions/crownfall-sovereigns-hand/pull/2) · [Arena companion PR #1](https://github.com/TrueNorthOutdoorSolutions/crownfall-arena-of-ascension/pull/1)

## Decisions for Jerian

1. **Release scope.** I recommend advertising the first test as solo play with Set 1 collecting and a Set 2 preview. Avoid promising online duels, shared accounts or Set 2 packs.
2. **Economy.** Measure how long it takes a new player to build a chosen deck using the approved salvage rates.
3. **Art and canon.** Choose the next approved Set 2 batch for digital export. Confirm proposed titles, lore and ability names before featuring them in marketing. The in-game preview labels temporary imagery.
4. **Success criteria.** The design goal is a readable 15–20 minute match. Ask first-time players to explain why their Crown broke, how to block and how to spring a Scheme. Record time to finish, points of confusion and whether they want a rematch.

## Suggested assignments

Sizes are relative estimates. Small means a contained change, medium means several connected screens or systems, and large means a separate delivery project.

| Priority and owner | Work | Acceptance check | Size |
|---|---|---|---|
| Before inviting players · Release lead | Review the two pull requests together. Check inherited Set 2 work against Jerian and Claude’s latest branch. Stage both games on a stable host. | Both directions work, refreshing either route works and no developer controls appear. | Medium |
| Before inviting players · QA | Test real devices, touch input, keyboard, Firefox and Safari. Check portrait scrolling, swiping through the hand and rotating during a decision. | Players can read a hand, choose a blocker, confirm a purchase with Valor and resume after refresh without clipped controls. | Medium |
| Before persistent rewards · Economy designer | Test both salvage paths and time how long it takes to build a chosen deck. | No guaranteed refund loop. New players can still get desired cards through regular play. | Medium |
| Before selling anything · Account and payments team | Make the server responsible for balances, collection, receipts, rewards and random pack results. Define recovery, refunds and migration from local saves. | Refresh, duplicate receipts and two-device retries never charge or grant twice. Recovery tested. | Large |
| Before selling anything · Product and legal | Review prices, platform terms, age and regional requirements, odds disclosures, privacy and support. | Store copy and checkout match actual grants. Approval documented for each intended market. | Medium |
| Before Set 2 packs · Jerian and Claude | Finish and approve art, reconcile the approved files with numbers 001–266 and resolve draft canon. | Approved export manifest, image files and card list agree. No temporary portraits in final printings. | Large |
| After art approval · Digital team | Connect Set 2 printings to collection, deck building, packs and forging. Decide whether cross-set play is offered in each mode. | Every printing opens, displays and saves correctly. Old Set 1 ownership survives upgrades. | Large |
| After the first playtest · Design and QA | Review match pacing, difficulty and the new challenge rewards. Keep future achievements locked until their modes exist. | Report results by starter deck and separate guided sessions from regular matches. | Medium |

## What players can do

- **Learn and fight.** The guided first match uses the real rules and covers Hold the Gate, attacking, blocking, Ascension and Scheme timing. Breakthrough breaks one shard when an attacker defeats its blocker and survives. If both fall, the attack breaks no shards. Other effects can still break shards independently.
- **Play solo.** Six starters span two sets. Act I has eight chapters and 128 bouts. Act II and later difficulty unlocks remain future work. The Arena link changes games. It does not synchronize accounts or inventories.
- **Resume.** One active match can be restored in the same browser and site. Starting another asks before replacing it. Restoring replays saved moves and depends on compatible rules and deck data. An interrupted pack opening can also resume.
- **Collect.** Set 1 has 248 numbered cards, 52 alternate prints and 20 Masterwork or Omega prints. The Collection and Codex offer a searchable preview of all 266 numbered Set 2 entries. The two Set 2 starters are playable. Final Set 2 art is outside this checkout. Do not infer a completion count from the preview.
- **Track progress.** The achievement catalogue contains 135 entries including hidden and future goals. Existing ribbon artwork fills missing assignments. The shop shows actual prices, pack odds, remaining balance and a confirmation step. Real-money sales are disabled in the player build.

## Follow-up based on Claude’s Breakthrough restoration (`2357578`)

The guided match now highlights the expected decision, including declining a block and passing a response. Narrow screens use a scrolling board with a swipeable hand. Landscape phones put controls alongside the board. Check on physical devices before launch.

Player builds exclude both autoplay shortcuts and disable Starstone pack spending. Developer builds can still simulate purchases. Match rewards run after the results screen renders and reuse the receipt for that match in memory. The local profile still needs server protection before taking payments.

## Shop, Codex and combat feedback

- The shop separates the painted mask from the contents and cost. Player builds show Valor offers only. The Starstone notice, odds and review step remain.
- Origins & Classes uses both set lists. Set 2 uses Set 1 portraits for now. New trait icons come from Arena’s public/assets/traits. A generic class symbol stands in where no matching icon exists.
- The battlefield compares live Might and Guard with the printed form. Upright badges show net changes, including stacked effects. Attack motion and the bonus glow respect reduced motion. The battle log highlights Might, Guard and Command gains.
- Both players can trigger entrance and two-star audio. Each side gets one entrance per champion per match session. The newest queued line expires after 1.6 seconds to avoid late dialogue. See [Champion voice sessions](CHAMPION_VOICES.md) for the proposed script and coverage.

## Combat, sound and mastery

- The two faces on a clash come from the field before resolution. The outcomes come from the engine report. The block forecast is a prediction before responses. A new block choice clears the earlier clash. Portrait phones scroll to the response panel and use a compact card announcement during decisions.
- The seven ACT01 clips in public/v02/audio are from Arena’s public/audio/campaign/default/en. Kael, Rowan, Aurelia and General Varr have first-deployment lines. Kael, Rowan and Varr also have two-star lines. The announcer covers three stars. Dialogue can be skipped when another voice is speaking. Listen on device before approving the mix. The existing track speeds up as shards run low. Sound effects are synthesized locally.
- Codex mastery is cosmetic. Deploy, win with the champion and reach three stars across completed matches. The Unmastered filter uses existing local records. Edition completion uses the entire edition, independent of search and rarity filters. Neither badge grants currency.
- Browser checks covered the guided match to victory at 1600 × 900 and 390 × 844, opening a campaign bout, saved-game return through Arena, settings persistence, audio decoding and mute. The phone switched to landscape for Arena. Arena’s external Google Fonts request failed certificate validation in the test environment. Verify on the production host and check fallback type. The pack check covered a suspended opening, inspection and the collection exit.

### PROPOSED next steps for a connected release

1. Keep the paired build playable as a guest. On a shared test host, choose the account service with the Arena team. Use one player ID and separate saves for each game. Show both saves before letting players link or replace local progress. Verify sign-out, account recovery and conflicting changes on two devices.
2. Make the server validate match actions, issue pack results and record ownership and rewards. Give each grant a unique receipt so reconnecting cannot repeat it. Test recovery after an interrupted opening and retrying a claim in two tabs. Keep local balances out of paid accounts until migration is reviewed.
3. Pilot a cosmetic achievement earned in one game and displayed in the other. Check the same unlock after reconnecting and after the season changes. Use this path for seasonal events only after duplicate and expired grants are handled.
4. For multiplayer, validate each move against the server’s current game and send each player only their own hand and public events. Test disconnects during a Scheme response. Keep solo and campaign saves separate. Review rival strategies and final boss presentation with the owner before changing encounter behavior.

## Match history

Home → Match history saves the last ten AI and campaign games completed in this browser from this update onward. Guided and assisted games are excluded. Players can filter by mode, review shard losses and individual rounds, and inspect cards linked in the log. AI games between starter decks offer a fresh rematch with the usual warning if a save would be replaced. Reviewing a match grants no rewards. Resetting the profile clears history.

## Pack navigation and saves

A purchase adds the cards immediately. Home pauses an unfinished opening. Resume packs on Home or in the shop restores the same cards and revealed positions. If the player buys another bundle, finishing it restores the earlier opening for later. From results, players can return Home, buy another pack in the shop or inspect their collection. Progress is local to that browser.

## Original review

**Daily and weekly challenges** now show all six objectives together, with a painting tied to each objective, the target, current progress, Valor and local reset time. Rerolling requires confirmation. One free reroll is shared across both groups each day. A weekly replacement now excludes previously discarded objectives, preventing a repeat loop.

**Champion challenges** have an eight-champion selector. Each legend shows two permanent objectives, three reward levels per objective and the starter decks containing that champion, where available. Claim all collects eligible timed and champion rewards together. Art uses the existing approved portraits. No card faces, locked templates, card definitions, combat rules or test files changed in this pass.

## Why paid packs must wait

Claude’s approved salvage update (`4f0c7fd`) sets the base returns at 2, 4, 10, 25 and 60 Valor, from Common through Mythic. In a run of `scripts/v02-economy.ts` over 350,000 packs, selling every eligible card individually returned an average of 73.90 Valor for single packs and 99.53 per pack in the 250-pack bundle. Each pack costs 150 Valor. Some packs still return the full cost or more. Bulk salvage excludes foils and keeps copies for deck building.

The proposed CAD offers work out to roughly $0.75–$0.94 per pack if all Starstones are spent. Four offers leave five Starstones after buying whole packs. No sales, fees, demand or retention data demonstrate profitability. The original tables in [the economy review](SHOP_REVIEW.md) predate the salvage update. The 10-pack guarantee accepts a special printing even when its rarity is below Epic.

## Verification and limits

| Evidence | Result |
|---|---|
| TypeScript and production build | Passed |
| Automated suite | 235 passed across 14 files |
| Prototype validation | 12,839 passed, 0 failed |
| Guided replay in Chromium | Reached Take command with four shards at 360 × 740, 844 × 390 and 1600 × 900. Used the highlighted block, response and target decisions. |
| Player build | Both URL shortcuts left the player in control. All seven Starstone pack offers were disabled. Checked the Valor confirmation and opening flow. |
| Development build | Separate fresh profiles received 30 Valor on defeat and 160 on first victory, with no extra grant on return from match review. |
| Desktop Chromium (earlier build) | Completed the guided match, checked six starter selections and traveled to Arena and back |
| Challenge checks | Cancelled a reroll, confirmed a weekly replacement, refreshed and verified the daily limit. Opened all eight legend panels. |
| Reward check | A separate browser profile with simulated progress claimed three tiers across two champions for 200 Valor once. Refresh preserved the balance. |
| Rotation simulation | 1,400 weekly rerolls across 200 simulated weeks with six distinct objectives after each swap |
| Previous pass | 135 simulated matches and 1,312 save comparisons including 414 block decisions. The previous shop check confirmed one Valor purchase survived refresh. |

The browser checks used local builds and isolated profiles. These checks do not establish live payment security, mobile usability, long-term balance or public hosting readiness. The screenshots are review material. Some show proposed content and temporary art.

## Engineering notes

- Read `CODEX_HANDOFF.md` and `AGENTS.md` first. Preserve Jerian and Claude's art branch `design/set2-season-remix`. The digital branch started at `66d17d0` and targets `redesign/v0.2`. The PR includes inherited design work. Review the digital-only range with `git diff 66d17d0..e122d27` before merging.
- Arena uses `codex/sovereigns-hand-link` at `2558eed`. Paired hosting serves Arena at `/` and this game at `/sovereigns-hand/`. Separate hosts need `VITE_ARENA_URL` and `VITE_SOVEREIGNS_HAND_URL`. Keep developer tools off for player builds.
- Run `npm install`, `npm test`, `npm run proto:validate` and `npx tsc --noEmit`. Start development with `npm run dev`. Build the paired route with `npx vite build --base /sovereigns-hand/`. Repeat the economy comparison with `npx tsx scripts/v02-economy.ts`.
- Card definitions live in `src/v02/content/cards.ts` and feed both print and digital versions. Check the master lists and `prototype-v0.2/data/canon-snapshot.json`. Do not change cards, tests or engine rules without Jerian's approval. Preserve the locked Bramble 001–003 frame and the original v0.1 branch and tag.
- Challenge UI lives in `src/v02/ui/progress/Challenges.tsx` and `challenges.css`. Rotation, claims and stats are in `src/v02/progress/`. Wallet and pack logic are in `src/v02/economy/`. Match recovery lives in `src/v02/ui/session.ts`.
- Art handoff stays with Jerian and Claude. Leave `DONE.txt`, `ORDER.md` and `set2-printed.json` to their workflow. Use only approved source art. No production deployment, merge or external announcement is included in this handoff.
