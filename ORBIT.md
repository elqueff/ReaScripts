# Orbit · four-part harmony

Tap **C**. The bass plays C F G C A D G, then the first C again. Each note lasts two beats. The white dots count four beats to a bar. Seven notes take fourteen beats, so every other pass starts halfway through a bar. Two passes fill seven bars.

Choose **Now** and tap **G** while F is sounding. That F becomes C because both are the fourth note of their respective major scales. The next note is D, the fifth in G. The clock keeps running. Stop returns to the beginning.

The horizontal strip shows the musical job of each step in this particular progression. Green feels like home or a substitute for home. Blue prepares the orange dominant, which pulls back home. Lowercase vi and ii mean minor chords. The tenor and alto fill out the three notes of each chord. The bass stays within E1 to G2 and sometimes jumps an octave relative to a rising scale.

## Hear the four lines

Tap **Solo** under Soprano and sing C C B C E F D. Tap **Bass** to add the lowest line. Each voice button switches its part on or off. **Hear all** restores the quartet. The four curves follow the same colour order as the buttons and use separate pitch scales. The voice names describe musical roles, not strict choral ranges.

Try the tenor and alto together. Listen to the alto hold G as the bass moves from G to C. Inner voices can connect two chords by keeping a shared note. The arrangement favours small movements and penalizes parallel perfect intervals. It keeps all four voices ordered and includes the root, third and fifth.

- C to F in the bass while the upper C repeats is **oblique motion**. The repeated pitch changes its role from root to fifth.
- F to G in the bass against C to B above is **contrary motion**. Each line moves in the opposite direction.
- The upper B rises to C on the next chord. In minor, Orbit raises the seventh degree here to keep that half-step pull home.

Orbit treats that melody as a starting point. At each change it compares chord tones above different octaves of the written bass root. It favours small steps, held notes and contrary motion, penalizes parallel fifths and octaves, and checks the move back into the loop. The one-time dominant before a new loop resolves its leading tone up by a semitone. Larger leaps can still occur, especially across distant keys.

The search caches the best seven-step cycle for each opening pair. Run `python tests/leading.py` against the local server to compare the original and adaptive approaches from the same starting notes. `node tests/voice_budget.js` estimates search costs for hypothetical larger ensembles without audio or loop closure.

## Smoothness

Start in C. With **Lead me there → Loop start**, request G during the opening C. Try the same cue with three settings.

| Smoothness | What happens before the next G |
| --- | --- |
| 0 | Finish the current progression and go directly to G. |
| 0.50 | Use the last two available slots for Am and D. |
| 1 | Use up to three slots for Em, Am and D. Plan the movement of both voices into G. |

Smoothness changes the pitches and preparation time. The beat and landing stay fixed. If you ask during ii, only one preparation slot remains. If you ask during the last V, there is no room to prepare. Nearby settings can sound identical because the choices are discrete notes.

For fixed targets, Orbit scores the path from the outgoing pair to the exact destination notes and octaves. At the landing, the normal loop takes over. Moving the slider updates a queued request until the approach starts. **Now** and **Next note** have no advance preparation, so smoothing can reshape up to two incoming notes before the next loop. **Free timing** follows its own cadence length. Set the slider to zero to skip that cadence.

## Cue the player

**Lead me there → Loop start** is the default. Choose **Land on** before requesting a key during playback. Orbit keeps the loop’s position and uses up to three available slots before the destination to prepare it. If you ask during the last available note, Orbit goes straight to the target. An outline and countdown mark the destination.

- **Loop start** means step 1 on the next pass. Ask for G while Dm is playing in C. The bass plays D–D–G while the upper voice plays F–F♯–G. The F♯ is the leading tone of G.
- **Step 2–7** means the next occurrence of that exact position. Step 4 is a second tonic, distinct from step 1. Choosing the current step gives the transition a full loop.
- **Free timing** lets the musical route determine the arrival time. Start in C and ask for G while C is sounding. Orbit finishes C, plays Am and D, then lands on G and continues the loop. Am belongs to both keys. Ask while Am is already playing and Orbit goes directly to D, then G. The white dots keep counting throughout.

Tap a chord in the horizontal strip to stay in the same key. Orbit uses the preceding chord in the phrase as a lead-in if needed, then continues from the requested chord. Tonic requests use a cadence. A new request replaces a queued one.

In free timing, Orbit looks for preparation chords shared by the two written loops, then plays the dominant and the new tonic. If there is no shared preparation, it can use the destination’s ii–V–I or ii°–V–i. This is a small rule set. The inner voices follow the selected route.

## Compare the views

**Map** groups all seven scale degrees into three regions. The upper left prepares a cadence. The upper right creates tension. The lower region feels like home. Follow Dm → G → C in C major. Tap a bright chord to cue it without leaving the key. Dim chords provide context only. In minor the dominant region uses the raised seventh. These are common roles, and the same chord can serve another purpose in a different phrase.

**Fifths** places each relative minor inside its major key. Watch Am and Dm light up while the key stays C major. Clicking Am deliberately changes the key. Minor keys use i–iv–V–i–VI–ii°–V, with the raised leading tone implied in V. The dotted ° chord is diminished.

**Functions** groups chords by their role in this phrase. **Routes** separates the short I–IV–V–I path from I–vi–ii–V–I. In C the latter ends with a chain of falling fifths, A–D–G–C. A chord can play a different role in a different phrase. See [Mapping Tonal Harmony](https://mdecks.com/mapharmony.phtml) for the ideas behind these views.

Try **Next note** and select G major while Am is glowing in C. The next chord is Am again, now ii in G, followed by D and G. The same bass note connects the two keys. Next note preserves the step number. Lead me there chooses a route instead.

## What to try next

1. **Compare two ways to land.** Compare Now with Next note. Switch from C to G on beat two and listen for which timing better fits a melody.
2. **Hear the harmony.** Try each inner line alone and then together. Compare C → Am → Dm → G → C with the bass alone.
3. **Map a route between keys.** Draw connected chords by musical function. Offer a shared chord and a cadence into the destination. For C to G try Am (vi in C, ii in G), D7, G. Compare against an instant switch. Keep a direct route for distant keys.
4. **Bring the winner into REAPER.** First export two passes as editable MIDI, seven bars in 4/4. Check the notes against the browser in reaper-sandbox. For live performance, build a MIDI JSFX before a virtual instrument, following project tempo and releasing all notes on stop, seek and key changes.

## Development

Serve with `python3 -m http.server 3000 --directory web`. In another terminal run `python tests/orbit.py` with Python Playwright and Chromium installed. The tests exercise the running browser. Listening remains a separate check.

The repository includes session, render and test skills from [reaper-sandbox](https://github.com/thareeqroshan/reaper-sandbox/tree/1589a62977a1fee06808bd95da183ba5f1d1a50c/skills) under .agents with the upstream license and notice. The optional [MCP server](https://github.com/thareeqroshan/reaper-sandbox/blob/1589a62977a1fee06808bd95da183ba5f1d1a50c/docs/editor.md) lets a coding assistant run trusted Lua in a disposable REAPER project. Its configuration is machine-specific. The browser needs none of these tools.
