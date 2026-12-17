# Champion voice sessions

**PROPOSED for Sovereign’s Hand.** This is the playable audition list. The dialogue comes from Arena of Ascension’s src/data/lines.ts at 2558eed and campaign takes. It is separate from the printed card text. Both sets use the same performance at a given star level.

Use Codex → Champions to listen to all three moments. The seven existing Arena takes are marked below. All other clips are temporary synthetic previews generated locally with [Kokoro 82M](https://huggingface.co/hexgrad/Kokoro-82M) using kokoro-onnx. The extra voice files in the original audio folder for Bramble are superseded by the new set. No actor voice was cloned.

Where Arena uses silence, stage directions or growls, this pass calls out the name. It also uses the name at three stars when no ultimate line exists. Review these moments first with the character team. Decide which need a new line, a creature sound or deliberate silence. Confirm pronunciations and commercial permissions before public release.

[Recording sheet for all 165 moments](VOICE_HANDOFF.csv) · [Adding finished MP3s](../src/v02/performances/README.md)

The sheet flags 44 name-only cues for review. The character team can supply one finished clip at a time. A matching file in `src/v02/performances/` takes priority over both Arena and temporary audio in the next build.

## Recording checklist

| Champion | Entrance | Ascension | Awakening | Existing Arena takes |
|---|---|---|---|---|
| Astryon | The eighth star awaits. | My blades multiply. | Seven stars — fall! | — |
| ATLAS-Ω | Awaiting orders. | Weapon systems expanded. | Omega protocol engaged. | — |
| Aurelia | Rally to me! | For the realm! | Aurelia | Entrance |
| Aurex | The last dragon answers. | My wings remember the sky. | Let the world burn! | — |
| Bolt | Unit B-07 online. | Upgrade accepted. | Bolt | — |
| Borin Ironbelly | The forge is hot! | Hammer sings louder! | Borin Ironbelly | — |
| Bramble | Roots first. Then questions. | I grew! | Bramble | — |
| Captain Blacktide | Toll's due, landlubber. | Crew, to the cannons! | Captain Blacktide | — |
| Crownless | Crownless | The rules bend. | I refuse your rules. | — |
| Dax Meridian | This isn't my first reality. | Forty-two realities, one gun. | Dax Meridian | — |
| Dreadmouth | Hungry… | MORE TEETH. | Dreadmouth | — |
| Elara | Who needs mending? | No one falls today. | Elara | — |
| Elysian | No one dies today. | My wings shelter many. | Not yet — live! | — |
| Emberling | Can I burn something? | I'm a real fire now! | Emberling | — |
| Fen | I smell weakness. | The pack grows. | Fen | — |
| Gaia Prime | I remember who built this place. | The forest walks with me. | Worldroot! | — |
| Gearwick-9 | Calculating trajectory. | Additional barrels installed. | Gearwick-9 | — |
| General Varr | Form up! | The line does not break. | Hold the line! | Entrance and Ascension |
| Grimm | Reporting for duty. Again. | Still haven't died properly. | Grimm | — |
| Grizz | Grizz | Grizz | Grizz | — |
| HEX-3 | Reactor stable. Mostly. | Core output increased. | HEX-3 | — |
| Hexie | Who wants to be a toad? | My hat has opinions! | Hexie | — |
| Ignara | Everywhere else is cold. | Burn brighter! | Ignara | — |
| Kael | I will be worthy. | One step closer. | Kael | Entrance and Ascension |
| Kira Volt | Charged and ready! | Double the volts! | Kira Volt | — |
| Knuckle | Surface fighters. Cute. | Champion of two worlds. | Knuckle | — |
| Lady Volt | Shall we duel? | Lightning, en garde. | Thunderstep! | — |
| Maeve | Every gift has a price. | The old bargain holds. | Maeve | — |
| Mirella | The tide turns. | Every ocean sings with me. | Mirella | — |
| Morrow | Death is a waste of soldiers. | My legion grows. | Morrow | — |
| Mother Verdant | Come, my children. | Spring has no end. | Life eternal! | — |
| Noctara | All things end in me. | The void deepens. | Be unmade. | — |
| Nyx | You didn't see me. | Quieter. Sharper. | Nyx | — |
| Orion | I have a star with your name. | The constellations align. | Orion | — |
| Pip | Pip brought explosives! | BIGGER BOOM! | Pip | — |
| Professor Spark | Excessive voltage? Never! | Version two, even better! | Professor Spark | — |
| Pyrax | Grandmother would be proud. | The dragon wakes. | Breathe fire! | — |
| Queen Vespera | Court is in session. | My courtiers grow bold. | Rise, my court! | — |
| Rask | One. Two. Three. | The crowd chants my name. | Rask | — |
| Ronin Zero | Frame ready. | Faster than memory. | Ronin Zero | — |
| Rowan | The wind is kind today. | Clean shots. | Rowan | Entrance and Ascension |
| Seren | The starlings are hungry. | More stars, more friends! | Seren | — |
| Shade | A mark has been chosen. | The mask cracks. Good. | Shade | — |
| Sol | Before anything, there was me. | Brighter than the first morning. | Let there be DAWN! | — |
| Solara | The dawn walks with you. | The light answers me now. | Solara | — |
| Solenne Ash | Shadows, beware. | The dawn burns brighter! | Solenne Ash | — |
| The Unwritten King | Remember my name. | The forgotten answer. | Legion — rise! | — |
| Thorn | Step closer… | In full bloom. | Thorn | — |
| Titan Rho | City status: unknown. Defending anyway. | Fortress systems expanded. | Fortress mode. | — |
| Torren | Stand behind me. | Stone endures. | Torren | — |
| Valkara | Judgment comes from above. | My wings are sharper. | Valkara | — |
| Veilwalker | Veilwalker | Veilwalker | Between here — and there. | — |
| Vessimer | A new experiment! | The formula improves. | Tinctures — away! | — |
| Veyra Sol | Every world has a back door. | I hunt in all of them now. | Between worlds! | — |
| Zyrak | Zyrak | Zyrak | Zyrak | — |

## Audio handoff

- The three files per champion use the canonical ID and star, for example public/v02/audio/cards/sol-1.mp3 through sol-3.mp3. The recorded overrides are in src/v02/ui/cardAudio.ts.
- The other 196 card entries use card- followed by the card ID and .mp3 in the same folder. They announce the name from the card file. Use the Collection, Set 2 preview or a card reader to audition individual names.
- Play an entrance on both sides, then Ascend twice. Test rapid turns, volume, mute and resuming a save. A set Scheme must remain anonymous until it springs. When multiple identical tokens arrive together they share one callout.
- Voices play one at a time. During bursts, short-lived queued clips may expire. Match results and critical warnings take priority. Settings → Sound controls automatic card voices independently of previews and the announcer.
