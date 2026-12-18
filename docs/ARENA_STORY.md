# Shared Crownfall story

The **Arena story** reader in Campaign and Codex presents the approved Act I dialogue from Arena of Ascension. It follows The Broken Oath through the Crystal Golem and the Chronicle. The oath is a choice of loyalties. Both branches are available for rereading. The bookmark and oath stay in this browser and do not change either game's roster or rewards.

The card game's eight chapters are a separate set of trials. Their proposed notes and Lantern Watch remain distinct from the Arena script. The card battle against Crownless is outside the reader. Arena round instructions, recruitment notices and unlock prompts belong to Arena only.

## Refresh from an approved Arena checkout

Run these commands from Sovereign’s Hand with the trusted Arena repository beside it. The current source revision is recorded in `src/v02/campaign/arenaStory.json`.

```sh
npx tsx scripts/sync-arena-story.ts ../arena --check
npx tsx scripts/sync-arena-story.ts ../arena
```

The first command compares without writing. The second regenerates the dialogue snapshot. Both check the scene approval list and all 55 names, titles and Codex biographies against the canon snapshot. A mismatch requires review before importing. Review the scene order in `Chronicle.tsx` when scenes change. Check both paths against Arena's story wiring, including conditional lines in the finale. Keep unreleased drafts out of the reader.

## Beneath the Arena

Read both editions directly from the card data. All 55 champions keep their origins. The 12 new classes describe their Set 2 roles. Ascendant stays on the legends and Crownless keeps Ascendant alone. Kael remains Kingdom and changes from Duelist to Delver. These are card facts. They do not establish an event, a motivation or new dialogue. Bring the later story across from approved Arena scenes when available.
