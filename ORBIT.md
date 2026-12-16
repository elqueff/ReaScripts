# Orbit · a bass line you can steer

Tap **C**. You hear C F G C A D G, then the first C again. Each note lasts two beats. The white dots count four beats to a bar. Seven notes take fourteen beats, so every other pass starts halfway through a bar. Two passes fill seven bars.

Tap **G** while F is sounding. That F becomes C because both are the fourth note of their respective major scales. The next note is D, the fifth in G. The clock keeps running. Stop returns to the beginning.

The horizontal strip shows the musical job of each step in this particular progression. Green feels like home or a substitute for home. Blue prepares the orange dominant, which pulls back home. Lowercase vi and ii mean minor chords. You hear only their bass notes, so the chord colours are implied. The bass stays within E1 to E♭2 and sometimes jumps an octave relative to a rising scale.

## Compare the views

**Fifths** places each relative minor inside its major key. Watch Am and Dm light up while the key stays C major. Clicking Am deliberately changes the key. Minor keys use i–iv–V–i–VI–ii°–V, with the raised leading tone implied in V. The dotted ° chord is diminished.

**Functions** groups chords by their role in this phrase. **Routes** separates the short I–IV–V–I path from I–vi–ii–V–I. In C the latter ends with a chain of falling fifths, A–D–G–C. A chord can play a different role in a different phrase. See [Mapping Tonal Harmony](https://mdecks.com/mapharmony.phtml) for the ideas behind these views.

Try **Next note** and select G major while Am is glowing in C. The next chord is Am again, now ii in G, followed by D and G. The same bass note connects the two keys. This is a timing choice. Orbit does not yet search for shared chords automatically.

## What to try next

1. **Compare two ways to land.** Compare Now with Next note. Switch from C to G on beat two and listen for which timing better fits a melody.
2. **Hear the harmony.** Add a switch for quiet three-note chords above the bass. Hold shared notes and move other voices as little as possible without crossing. Compare C → Am → Dm → G → C with the bass alone.
3. **Map a route between keys.** Draw connected chords by musical function. Offer a shared chord and a cadence into the destination. For C to G try Am (vi in C, ii in G), D7, G. Compare against an instant switch. Keep a direct route for distant keys.
4. **Bring the winner into REAPER.** First export two passes as editable MIDI, seven bars in 4/4. Check the notes against the browser in reaper-sandbox. For live performance, build a MIDI JSFX before a virtual instrument, following project tempo and releasing all notes on stop, seek and key changes.

## Development

Serve with `python3 -m http.server 3000 --directory web`. In another terminal run `python tests/orbit.py` with Python Playwright and Chromium installed. The tests exercise the running browser. Listening remains a separate check.

The repository includes session, render and test skills from [reaper-sandbox](https://github.com/thareeqroshan/reaper-sandbox/tree/1589a62977a1fee06808bd95da183ba5f1d1a50c/skills) under .agents with the upstream license and notice. The optional [MCP server](https://github.com/thareeqroshan/reaper-sandbox/blob/1589a62977a1fee06808bd95da183ba5f1d1a50c/docs/editor.md) lets a coding assistant run trusted Lua in a disposable REAPER project. Its configuration is machine-specific. The browser needs none of these tools.
