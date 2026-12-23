# Guided first match

On a fresh browser profile, choose **Begin training** or **Explore on my own**. **Guided match** on the home screen reopens the introduction. **Continue without hints** releases control immediately. The Menu button exits training. Practice never awards currency, achievements or campaign progress.

The Arena Announcer text is PROPOSED. It is displayed on screen. No recorded dialogue or new artwork is required.

## Checking the deck sequence

The tutorial uses Banner of the Realm against Blood & Ember with seed 565 and the human going first. The 34 actions in `src/v02/ui/trainingPlan.ts` come from the engine’s legal moves. Check this sequence after any change to shuffling, starter decks or rules. If a planned move is unavailable the match falls back to ordinary play.

Follow the gold highlights. Don't block Fen (the lesson explains Breakthrough), pass on the Scheme and set the Shardfall Hold the Gate for free. Attack, Ascend after battle, then don't block Fen again: spring Hold the Gate and choose Kael to block. Block Mirella with Rowan, Ascend again, deploy a defender and attack the Crown with the three-star champion. At the handoff the player should have four shards and the rival two. Finish the match, then check the AI deck picker, collection and menu. Replay and leave guidance early to check free play.

## Launching the games together

Each game runs independently. The home menu checks the paired Arena player first and opens it in the same tab. Serve its HTML directly with a title containing “Arena of Ascension” or “Vesper” and a script tag. If unavailable, an external VITE_ARENA_URL can open in a separate tab after confirmation. This keeps the current game available through private sign-in. Without an external URL, the player can retry or stay. Saves remain separate.

- Serve the Vesper player at `/vesper/` and Sovereign’s Hand at `/sovereigns-hand/`. Build the latter with `npx vite build --base /sovereigns-hand/`. Route both paths before any catch-all. Keep the two build directories separate.
- For another host or port, set `VITE_ARENA_URL` in an untracked `.env.local` before starting Vite or building. Include the full Vesper path and trailing slash. Keep temporary preview addresses out of Git. The URL is visible in the browser.
- The destination controls navigation only. The existing miniature loader uses `VITE_ARENA_ASSETS_URL` separately. Pointing that loader at raw models will not apply Vesper's equipment and renderer.
- Keep each game on its original origin to retain browser saves. Test the return link with a saved match in each game before release.
