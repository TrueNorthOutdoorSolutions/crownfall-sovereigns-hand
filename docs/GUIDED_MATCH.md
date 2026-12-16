# Guided first match

On a fresh browser profile, choose **Begin training** or **Explore on my own**. **Guided match** on the home screen reopens the introduction. **Continue without hints** releases control immediately. The Menu button exits training. Practice never awards currency, achievements or campaign progress.

The Arena Announcer text is PROPOSED. It is displayed on screen. No recorded dialogue or new artwork is required.

## Checking the deck sequence

The tutorial uses Banner of the Realm against Blood & Ember with seed 565 and the human going first. The 34 actions in `src/v02/ui/trainingPlan.ts` come from the engine’s legal moves. Check this sequence after any change to shuffling, starter decks or rules. If a planned move is unavailable the match falls back to ordinary play.

Follow the gold highlights. Don't block Fen (the lesson explains Breakthrough), pass on the Scheme and set the Shardfall Hold the Gate for free. Attack, Ascend after battle, then don't block Fen again: spring Hold the Gate and choose Kael to block. Block Mirella with Rowan, Ascend again, deploy a defender and attack the Crown with the three-star champion. At the handoff the player should have four shards and the rival two. Finish the match, then check the AI deck picker, collection and menu. Replay and leave guidance early to check free play.

## Launching the games together

Each game runs independently. Switching games from the home menu navigates in the same tab. Saves remain separate. Both builds must be served.

- For development, start Arena on port 3240 and Sovereign’s Hand on 5173 using the same hostname. Use `npm run dev` in each checkout.
- For one production site, serve Arena at `/`. Build Sovereign’s Hand with `npm run build -- --base /sovereigns-hand/` and serve its output at `/sovereigns-hand/`. Combine the outputs after building so the Arena build cannot clear the other game’s files. Serve the subfolder before any fallback routing.
- For separate sites or different ports, set `VITE_ARENA_URL` when building Sovereign’s Hand and `VITE_SOVEREIGNS_HAND_URL` when building Arena. Use the full public HTTPS address of the other game. Include any path and trailing slash. These addresses are public.
- On a new device, each game offers its own introduction. Try the Arena panel, enter the Kingdom, then use **Sovereign’s Hand** in the footer to return. Switching to a game that has never loaded requires a connection.
