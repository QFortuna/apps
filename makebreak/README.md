# Make 'n' Break 🧱

**8 blocks, 60 figures, zero mercy.** 😈

Look at the card, build it, knock it down, next! Be quicker than your friends, or at least louder. 📣

The app deals the cards: 60 brand-new figures every round, so "Oh, I know this one!" is officially dead. 🪦 Tap for the next card. ⏱️ Finish all 60 and it remembers your time, whether you like it or not.

## How many figures are there?

| Blocks | Different figures |
|---:|---:|
| 4 | 277 |
| 5 | 1,737 |
| 6 | 10,824 |
| 7 | 66,878 |
| 8 | 402,596 |

Counted by exhaustive enumeration under these rules:

- flat figures of 1×3 blocks, lying or standing, on a whole-cube grid (no half-cube shifts);
- all blocks form one connected figure (touching side by side counts);
- every block above the table has its centre within the outer edges of what supports it;
- at most 9 cubes high and 12 wide;
- colours are ignored, and mirror images count once.

The support rule checks each block on its own, not the balance of the whole structure. The game's generator ([gen.js](gen.js)) uses stricter checks and sometimes shifts blocks by half a cube, so these are not the numbers of figures the game itself can make.

*Unofficial personal tool for the Ravensburger game Make 'n' Break, not affiliated with Ravensburger.*
