# one left

a short free game about the last animal in a coin-operated pet shop.

**play it: https://cole-godfrey.github.io/one-left/**

![a small black animal in a hat and scarf, sitting in a lit round window](preview.jpg)

everyone else has been sold. at night you turn the windows so its lamp shines into their empty rooms, and it goes to see what they left behind.

on sunday the shop closes. the last window costs a dollar and opens once, for everyone. whoever opens it names the animal and picks the ending. `door.json` says if that has happened yet.

## how it's made

made with claude code. it's plain javascript and webgl 2, with no libraries and no build step. every picture is drawn in code and every sound is made in code, so the game loads no image or audio files. the tune is auld lang syne.

to run it, serve the folder with anything, for example `python3 -m http.server`.

- `src/wall.js` works out where the light goes and solves the puzzles
- `src/story.js` is the week, scene by scene
- `src/words.js` is the text
- `src/animal.js` draws the animal
- `src/sound.js` makes the sounds

`home.html` is where it lives if somebody takes it home. `keep.html` is the same page as a single file, made by `build-keep.mjs`.

## licence

the code is mit. the fonts are goudy bookletter 1911 by barry schwartz and covered by your grace by kimberly geswein, both under the open font licence. their licences are in `fonts/`.
