# Make 'n' Break — card picker

**Make 'n' Break** is a fast building game by Ravensburger. Each card shows a small structure made of coloured rods. You rebuild it from memory, then take it apart again, trying to be quicker than the others.

This page is only an **automatic card picker**. Every round it makes up 60 new figures (20 per difficulty level, stable and buildable with 8 blocks) and shows them one at a time. Tap the picture to get the next one. No repeats within a round. That's it.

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

*Unofficial personal tool, not affiliated with Ravensburger.*
