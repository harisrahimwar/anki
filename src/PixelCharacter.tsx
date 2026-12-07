// Pixel art podium characters with a game-style idle animation.
//
// Each character is a 16 × 20 pixel sprite written as text: one string per
// row, one letter per pixel. "." is empty; every other letter is a colour
// from the character's palette. A dark 1-pixel outline is added around the
// sprite automatically, so the drawing is 18 × 22 pixels in the end.
//
// The idle loop is FRAME_COUNT frames long. Every frame is drawn into the
// same SVG (as a <g>), and CSS shows one frame at a time (see
// "Pixel podium characters" in styles/app.css). No React timers are needed,
// and the loop stops on devices set to reduce motion.

export type CharacterName = "santa" | "frost" | "elf";

type Sprite = {
  label: string;
  palette: Record<string, string>;
  rows: string[]; // 20 rows of 16 pixels
  headEnd: number; // last row of the head; rows 0..headEnd bob down when breathing
  skin: string; // palette letter that replaces the eyes ("E") when blinking
  phase: number; // frames to shift this character's loop, so they don't move in sync
  extra: (rows: string[], frame: number) => void; // character-specific detail
};

const OUTLINE = "#1a1433";
const FRAME_COUNT = 16;
const BLINK_FRAME = 13;

// Replaces one pixel in a row string
function setPixel(rows: string[], row: number, col: number, letter: string) {
  rows[row] = rows[row].slice(0, col) + letter + rows[row].slice(col + 1);
}

const SPRITES: Record<CharacterName, Sprite> = {
  // 1st place: Santa wearing a gold crown with blue gems
  santa: {
    label: "Santa with a crown",
    palette: {
      Y: "#ffd60a", // gold
      y: "#d49b00", // dark gold
      G: "#3a86ff", // gem
      W: "#f8f9fa", // white fur / beard
      w: "#c9ced6", // beard shade
      S: "#f4c7a1", // skin
      s: "#d99a74", // skin shade (nose)
      P: "#f28482", // rosy cheeks
      E: "#1a1433", // eyes
      R: "#d62828", // red suit
      B: "#2b2d42", // belt, boots
    },
    rows: [
      "....Y..YY..Y....",
      "....YY.YY.YY....",
      "....YYYYYYYY....",
      "....YYGYYGYY....",
      "....yyyyyyyy....",
      "...WWWWWWWWWW...",
      "...WSSSSSSSSW...",
      "...WSESSSSESW...",
      "...WPSSssSSPW...",
      "...WWWWWWWWWW...",
      "..WWWwWWWWwWWW..",
      "..RWWWWWWWWWWR..",
      ".RRRWWWWWWWWRRR.",
      ".RRRRWWWWWWRRRR.",
      ".SRRRRRWWRRRRRS.",
      "..BBBBBYYBBBBB..",
      "..RRRRRRRRRRRR..",
      "..WWWWWWWWWWWW..",
      "...BBB....BBB...",
      "..BBBB....BBBB..",
    ],
    headEnd: 10,
    skin: "S",
    phase: 0,
    // A crown gem glints white for 2 frames out of every 8
    extra: (rows, frame) => {
      if (frame % 8 < 2) setPixel(rows, 3, 6, "W");
    },
  },

  // 2nd place: Jack Frost
  frost: {
    label: "Jack Frost",
    palette: {
      H: "#eaf8ff", // icy hair
      h: "#8ecae6", // hair shade
      F: "#cde9f7", // pale blue skin
      f: "#94c4e2", // skin shade (nose)
      E: "#1a1433", // eyes
      M: "#4a6fa5", // smirk
      T: "#3d5a80", // tunic
      t: "#26324a", // tunic shade
      I: "#48cae4", // ice (collar, boots)
      X: "#ffffff", // snow sparkle
    },
    rows: [
      "...H..H..H..H...",
      "..HHHhHHHHhHHH..",
      "..HhHHHHHHHHhH..",
      ".HHHFFFFFFFFHHH.",
      "..HFFFFFFFFFFH..",
      "..HFFEFFFFEFFH..",
      "..HFFFFffFFFFH..",
      "...FFFFMMMFFF...",
      "....FFFFFFFF....",
      "...IIttttttII...",
      "..TTIITTTTIITT..",
      ".TTTTTTIITTTTTT.",
      ".TTtTTTIITTTtTT.",
      ".FTtTTTIITTTtTF.",
      "..TTTTTIITTTTT..",
      "..tttttttttttt..",
      "...TTTT..TTTT...",
      "...TTT....TTT...",
      "...III....III...",
      "..IIII....IIII..",
    ],
    headEnd: 8,
    skin: "F",
    phase: 1,
    // A snow sparkle hops between three spots around him
    extra: (rows, frame) => {
      const spot = frame % 8;
      if (spot < 2) setPixel(rows, 0, 0, "X");
      else if (spot >= 4 && spot < 6) setPixel(rows, 12, 15, "X");
      else if (spot >= 6) setPixel(rows, 6, 15, "X");
    },
  },

  // 3rd place: an elf with a floppy belled hat
  elf: {
    label: "Elf",
    palette: {
      G: "#2b9348", // green hat and tunic
      g: "#11643a", // dark green hem
      R: "#d62828", // red trim, stockings
      W: "#f8f9fa", // white stripes
      S: "#f4c7a1", // skin
      s: "#d99a74", // skin shade (nose)
      P: "#f28482", // rosy cheeks
      E: "#1a1433", // eyes
      B: "#7a4a1e", // belt, curled shoes
      Y: "#ffd60a", // bell, buckle
    },
    rows: [
      "...........Y....",
      "..........GG....",
      ".........GGG....",
      "........GGGG....",
      "......GGGGG.....",
      ".....GGGGGGG....",
      "...RWRWRWRWRW...",
      ".S..SSSSSSSS..S.",
      "..SSSESSSSESSS..",
      "...SPSSssSSPS...",
      "....SSSRRSSS....",
      ".....SSSSSS.....",
      "...RRRRRRRRRR...",
      "..GGGGGGGGGGGG..",
      ".SGBBBBYYBBBBGS.",
      "..GgGgGgGgGgGg..",
      "...RWRW..WRWR...",
      "...WRWR..RWRW...",
      "..BBBB....BBBB..",
      ".BBBB......BBBB.",
    ],
    headEnd: 11,
    skin: "S",
    phase: 3,
    // The hat tip and bell sway one pixel left every other beat
    extra: (rows, frame) => {
      if (frame % 4 >= 2) {
        for (let row = 0; row < 4; row++) rows[row] = rows[row].slice(1) + ".";
      }
    },
  },
};

// Builds one frame of the idle loop as 20 row strings
function buildFrame(sprite: Sprite, frame: number): string[] {
  const t = (frame + sprite.phase) % FRAME_COUNT;
  let rows = [...sprite.rows];

  // Breathing: every other beat the head and shoulders sink 1 pixel
  // (the classic idle "bob"). The row under the head is dropped to make room.
  if (t % 4 >= 2) {
    rows = [
      ".".repeat(16),
      ...rows.slice(0, sprite.headEnd + 1),
      ...rows.slice(sprite.headEnd + 2),
    ];
  }

  // Blinking: once per loop, the eyes become skin for one frame
  if (t === BLINK_FRAME) rows = rows.map((row) => row.replaceAll("E", sprite.skin));

  sprite.extra(rows, t);
  return rows;
}

type Run = { x: number; y: number; w: number; color: string };

// Turns a frame into horizontal runs of same-coloured pixels (one <rect> each),
// with the 1-pixel outline around it. Coordinates include the 1-pixel border.
function toRuns(rows: string[], palette: Record<string, string>): Run[] {
  const filled = (r: number, c: number) =>
    r >= 0 && r < rows.length && c >= 0 && c < 16 && rows[r][c] !== ".";

  // Colour of every cell in the 18 × 22 drawing (null = transparent)
  const grid: (string | null)[][] = [];
  for (let r = -1; r <= rows.length; r++) {
    const line: (string | null)[] = [];
    for (let c = -1; c <= 16; c++) {
      if (filled(r, c)) line.push(palette[rows[r][c]]);
      else if (filled(r - 1, c) || filled(r + 1, c) || filled(r, c - 1) || filled(r, c + 1))
        line.push(OUTLINE); // empty pixel touching the sprite -> outline
      else line.push(null);
    }
    grid.push(line);
  }

  // Merge neighbouring pixels of the same colour into one run
  const runs: Run[] = [];
  grid.forEach((line, y) => {
    let x = 0;
    while (x < line.length) {
      const color = line[x];
      let end = x + 1;
      while (end < line.length && line[end] === color) end++;
      if (color) runs.push({ x, y, w: end - x, color });
      x = end;
    }
  });
  return runs;
}

// Every frame of every character, worked out once when the app loads
const FRAMES: Record<CharacterName, Run[][]> = Object.fromEntries(
  (Object.keys(SPRITES) as CharacterName[]).map((name) => [
    name,
    Array.from({ length: FRAME_COUNT }, (_, frame) =>
      toRuns(buildFrame(SPRITES[name], frame), SPRITES[name].palette),
    ),
  ]),
) as Record<CharacterName, Run[][]>;

// One animated character. Size it with CSS (the drawing is 18 × 22).
function PixelCharacter({ character }: { character: CharacterName }) {
  return (
    <svg
      className={`pxc pxc--${character}`}
      viewBox="0 0 18 22"
      shapeRendering="crispEdges"
      role="img"
      aria-label={SPRITES[character].label}
    >
      {FRAMES[character].map((runs, frame) => (
        // --frame tells the CSS when in the loop this frame is shown
        <g key={frame} className="pxc__frame" style={{ ["--frame" as string]: frame }}>
          {runs.map((run) => (
            <rect
              key={`${run.x}-${run.y}`}
              x={run.x}
              y={run.y}
              width={run.w}
              height={1}
              fill={run.color}
            />
          ))}
        </g>
      ))}
    </svg>
  );
}

export default PixelCharacter;
