import type { Masonry, Point } from "./riad-exterior-masonry";

const clay = 0xce7755,
  apricot = 0xe09067,
  rose = 0x9b4d36;
const stone = 0xf1cda1,
  plaster = 0xe5af80,
  gilt = 0xd69c48;
const dark = 0x3a251d,
  cedar = 0x62351e,
  teak = 0x8b4823;
const glaze = 0x1d563f,
  tile = 0x276554,
  gold = 0xaf712b;
const ivory = 0xffdfb2;

export function lantern(
  m: Masonry,
  x: number,
  y: number,
  z: number,
  scale: number,
) {
  m.drum(x, y, z, 0.168 * scale, 0.39 * scale, 0xffb943, 1, 8);
  for (const side of [-1, 1]) {
    m.drum(
      x,
      y + side * 0.198 * scale,
      z,
      0.203 * scale,
      0.045 * scale,
      gilt,
      1,
      8,
    );
    m.drum(
      x,
      y + side * 0.282 * scale,
      z,
      (side > 0 ? 0.213 : 0.066) * scale,
      0.137 * scale,
      cedar,
      side > 0 ? 0.31 : 3.22,
      8,
    );
    m.drum(
      x,
      y + side * 0.385 * scale,
      z,
      0.045 * scale,
      0.09 * scale,
      gilt,
      1,
      8,
    );
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    m.box(
      x + Math.sin(a) * 0.17 * scale,
      y,
      z + Math.cos(a) * 0.17 * scale,
      0.025 * scale,
      0.4 * scale,
      0.024 * scale,
      cedar,
    );
  }
}

// Sloped rows of glazed barrel tiles below the flat roof parapets.
function cornice(m: Masonry, width: number, y: number) {
  m.box(0, y - 0.34, 0.19, width, 0.24, 0.36, rose);
  m.box(0, y - 0.17, 0.245, width + 0.09, 0.092, 0.54, cedar);
  m.box(0, y - 0.11, 0.28, width + 0.15, 0.055, 0.61, gilt);
  m.box(0, y + 0.06, 0.26, width + 0.16, 0.14, 0.62, glaze, 0.45);
  const count = Math.ceil(width / 0.18);
  for (let i = 0; i < count; ++i) {
    const x = ((i + 0.5) / count - 0.5) * width;
    m.box(
      x,
      y + 0.125,
      0.29,
      0.072,
      0.071,
      0.628,
      i % 3 === 1 ? 0x3b8061 : 0x2b694b,
      0.45,
    );
    if (i % 2 === 0) m.box(x, y - 0.302, 0.35, 0.1, 0.201, 0.24, cedar, -0.13);
  }
}

function column(m: Masonry, x: number, spring: number, radius: number) {
  const r = radius;
  m.box(x, 0.105, 0.12, r * 2.55, 0.21, r * 2.6, stone);
  m.drum(x, 0.43, 0.12, r * 1.11, 0.56, tile, 1, 8);
  m.drum(x, 0.725, 0.12, r * 1.18, 0.062, gilt);
  m.drum(x, 0.796, 0.12, r * 1.15, 0.08, stone);
  m.drum(x, (spring + 0.5) / 2, 0.12, r, spring - 1.1, ivory, 0.89);
  m.drum(x, spring - 0.335, 0.12, r * 1.05, 0.07, plaster);
  m.drum(x, spring - 0.24, 0.12, r, 0.15, ivory, 1.46, 8);
  m.box(x, spring - 0.08, 0.12, r * 3.12, 0.16, 0.42, plaster);
  m.box(x, spring - 0.012, 0.12, r * 3.58, 0.048, 0.5, stone);
}

function door(
  m: Masonry,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  glass: boolean,
) {
  m.box(x, y + h / 2, z, w, h, 0.102, cedar);
  m.box(
    x,
    y + h / 2,
    z + 0.064,
    w - 0.11,
    h - 0.11,
    0.052,
    glass ? 0x253639 : dark,
  );
  for (const side of [-1, 1]) {
    const sx = x + side * 0.228 * w;
    if (!glass) {
      for (let j = 0; j < 3; j++) {
        const cy = y + (h * (j + 0.5)) / 3;
        m.box(sx, cy, z + 0.09, w * 0.42, h * 0.295, 0.036, teak);
        m.box(sx, cy, z + 0.116, w * 0.338, h * 0.252, 0.022, cedar);
        m.box(
          sx,
          cy,
          z + 0.13,
          w * 0.19,
          w * 0.19,
          0.028,
          teak,
          0,
          0,
          Math.PI / 4,
        );
      }
      m.box(
        sx - side * 0.11 * w,
        y + 1.14,
        z + 0.183,
        0.04,
        0.185,
        0.037,
        gilt,
      );
    } else {
      m.box(sx, y + h / 2, z + 0.102, 0.026, h - 0.12, 0.03, teak);
    }
  }
  m.box(x, y + h / 2, z + 0.12, 0.055, h, 0.04, teak);
  for (let j = 1; j < (glass ? 5 : 3); ++j)
    m.box(x, y + (h * j) / (glass ? 5 : 3), z + 0.118, w, 0.04, 0.051, teak);
  m.box(x, y + h + 0.054, z, w + 0.14, 0.099, 0.23, stone);
}

function balustrade(m: Masonry, x: number, width: number) {
  const w = width - 0.33;
  m.box(x, 0.113, 0.054, w, 0.061, 0.06, gold);
  m.box(x, 0.884, 0.054, w, 0.072, 0.078, gilt);
  const cell = w / 5;
  for (let i = 0; i <= 5; i++) {
    const a = x - w / 2 + i * cell;
    m.box(a, 0.5, 0.05, 0.038, 0.737, 0.054, cedar);
    if (i === 5) break;
    for (const side of [-1, 1]) {
      for (const tier of [0.314, 0.685])
        m.box(
          a + cell / 2,
          tier,
          0.058,
          0.029,
          Math.hypot(0.367, cell),
          0.028,
          gold,
          0,
          0,
          side * Math.atan(cell / 0.367),
        );
    }
    m.box(a + cell / 2, 0.5, 0.077, 0.081, 0.081, 0.025, gilt, 0, 0, 0.7854);
  }
}

// Each arcade has a deep shaded passage behind the columns and doors
// recessed a further bay, exposing the masonry in the oblique view.
function gallery(m: Masonry, count: number, width: number, upper: boolean) {
  const length = count * width,
    h = upper ? 3.72 : 4.14;
  const half = width / 2.36,
    spring = h - 1.65 * half - 0.214;
  m.destination = upper ? "Étage 1" : "Patio";
  m.box(0, h / 2, -3.917, length, h, 4.19, upper ? apricot : clay);
  m.box(0, h - 0.092, -0.88, length, 0.184, 2.23, clay);
  m.box(0, h - 0.197, 0.17, length, 0.077, 0.204, plaster);
  m.box(0, 0.036, -0.87, length, 0.072, 2.25, stone);
  m.box(0, 0.064, -1.78, length, 0.128, 0.117, rose);
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * width;
    m.arch(x, spring, -0.076, half, 0.283, plaster);
    m.arch(x, spring, 0.206, half, 0.055, ivory, 0.069);
    m.arch(x, spring, 0.207, half * 1.103, 0.052, stone, 0.034);
    m.box(x, spring + 1.566 * half, 0.24, width * 0.96, 0.048, 0.078, stone);
    for (const sign of [-1, 1]) {
      m.box(
        x + sign * width * 0.478,
        spring + 0.785 * half,
        0.24,
        0.041,
        1.565 * half,
        0.074,
        stone,
      );
      m.box(
        x + sign * width * 0.407,
        spring + 1.234 * half,
        0.247,
        0.175,
        0.175,
        0.075,
        stone,
        0,
        0,
        0.7854,
      );
    }
    door(
      m,
      x,
      0.088,
      -1.76,
      width * 0.584,
      upper ? 2.662 : 2.816,
      (i + Number(upper)) % 2 === 0,
    );
    if (upper) balustrade(m, x, width);
    if ((i % 2 === 1) !== upper) {
      m.drum(x, h - 0.496, -0.57, 0.013, 0.73, dark, 1, 5);
      lantern(m, x, h - 1.13, -0.57, 0.911);
    }
  }
  for (let i = 0; i <= count; ++i)
    column(m, (i - count / 2) * width, spring, upper ? 0.105 : 0.131);
  if (upper) {
    cornice(m, length, h + 0.032);
    m.destination = "Terrasse";
    m.box(0, h + 0.039, -2.983, length, 0.18, 6.08, stone);
    m.box(0, h + 0.235, -0.15, length, 0.286, 0.24, clay);
    m.box(0, h + 0.4, -0.15, length, 0.05, 0.316, stone);
    m.box(0, h + 0.24, -5.8, length, 0.32, 0.3, clay);
  }
}

function mainPortal(m: Masonry) {
  m.destination = "Patio";
  m.box(0, 4.55, -4.57, 7.22, 9.1, 3, clay);
  m.box(0, 0.071, -1.28, 7.01, 0.142, 3.76, stone);
  m.box(0, 0.018, 0.801, 7.4, 0.036, 0.5, plaster);
  m.box(0, 4.18, -1.936, 6.7, 0.24, 2.55, apricot);
  m.box(0, 1.953, -3.031, 5.38, 3.65, 0.104, rose);
  door(m, 0, 0.15, -2.96, 2.92, 3.52, true);
  m.arch(0, 2.02, -2.78, 1.39, 0.24, apricot);
  m.arch(0, 2.02, -2.54, 1.39, 0.06, stone, 0.089);
  for (const sign of [-1, 1]) {
    m.box(sign * 1.546, 1.08, -2.707, 0.53, 1.92, 0.42, clay);
    m.box(sign * 1.32, 1.096, -2.46, 0.112, 1.93, 0.23, stone);
    door(m, sign * 1.86, 0.15, -1.43, 1.02, 3.53, false);
  }
  m.destination = "Étage 1";
  door(m, 0, 4.33, -2.976, 3.74, 3.31, true);
  m.place([0, 4.25, -0.847], 0, () => balustrade(m, 0, 4.835));
  m.destination = "Patio";
  // Full-height iwan with concentric relief borders and an eight-point
  // geometric frieze. The centre stays physically open to the small lobby.
  const r = 2.32,
    spring = 3.48;
  m.arch(0, spring, -0.15, r, 0.706, plaster);
  for (const [scale, trim, shade] of [
    [1, 0.038, ivory],
    [1.05, 0.019, rose],
    [1.082, 0.05, stone],
  ])
    m.arch(0, spring, 0.553, r * scale, 0.083, shade, trim);
  m.box(0, 7.826, 0.192, 5.48, 1.043, 0.72, plaster);
  for (const sign of [-1, 1]) {
    m.box(sign * 2.997, 4.533, -1.255, 1.162, 9.066, 3.55, clay);
    m.box(sign * 2.285, 1.74, 0.164, 0.407, 3.48, 0.693, plaster);
    m.box(sign * 2.639, 1.74, 0.164, 0.548, 3.48, 0.795, plaster);
    m.box(sign * 2.609, 0.38, 0.54, 0.893, 0.76, 0.12, tile);
    m.box(sign * 2.609, 0.8, 0.54, 0.893, 0.067, 0.142, gilt);
    m.place([sign * 2.107, 0, 0.48], 0, () => column(m, 0, spring, 0.163));
    m.box(sign * 2.795, 5.871, 0.52, 0.229, 4.949, 0.092, plaster);
    for (const offset of [2.731, 2.94, 3.087])
      m.box(sign * offset, 5.73, 0.59, 0.075, 5.24, 0.137, stone);
    for (let j = 0; j < 9; ++j) {
      const x = sign * (0.302 + j * 0.27);
      const y = 7.817;
      m.box(x, y, 0.56, 0.16, 0.16, 0.061, stone, 0, 0, 0.7854);
      m.box(x, y, 0.59, 0.093, 0.093, 0.04, plaster);
    }
  }
  for (const [i, y] of [8.054, 8.282, 8.439].entries())
    m.box(0, y, 0.574, 5.57 + i * 0.331, 0.077, 0.154, stone);
  m.box(0, 8.697, -1.27, 7.18, 0.697, 3.586, apricot);
  m.drum(0, 7.53, -0.037, 0.031, 2.991, dark, 1, 6);
  lantern(m, 0, 5.093, -0.037, 2.519);
  m.drum(0, 3.868, -1.959, 0.025, 0.407, dark, 1, 6);
  lantern(m, 0, 3.028, -1.959, 1.63);
  m.destination = "Terrasse";
  m.place([0, 0, 0.497], 0, () => cornice(m, 7.29, 9.177));
  m.box(0, 9.123, -2.776, 7.22, 0.161, 6.392, stone);
}

function pavilion(m: Masonry, sign: number) {
  m.destination = sign < 0 ? "nour-111" : "nour-112";
  m.box(0, 0.912, 0, 4.164, 1.824, 3.836, apricot);
  for (let i = 0; i < 4; ++i)
    m.place([0, 0, 0], (i * Math.PI) / 2, () => {
      const depth = i % 2 === 0 ? 1.925 : 2.096;
      door(m, 0, 0.05, depth, 1.5, 1.527, true);
      m.box(0, 1.72, depth, 4.15, 0.186, 0.26, cedar);
      m.box(0, 1.846, depth, 4.419, 0.081, 0.52, plaster);
      const a: Point = [-2.244, 1.89, 2.244],
        b: Point = [2.244, 1.89, 2.244];
      const apex: Point = [0, 3.487, 0];
      m.face(a, b, apex, apex, glaze, 1.33);
      m.rod(a, apex, 0.051, gilt, 0.8, 6);
      for (let j = -14; j <= 14; ++j) {
        const x = j * 0.146;
        m.face(
          [x - 0.024, 1.909, 2.248],
          [x + 0.025, 1.909, 2.248],
          [x * 0.04, 3.442, 0.09],
          [x * 0.04 - 0.018, 3.442, 0.09],
          0x417559,
          1.12,
        );
      }
    });
  m.drum(0, 3.689, 0, 0.027, 0.586, gold, 0.85, 8);
  for (let i = 0; i < 3; i++) {
    const r = 0.112 - 0.03 * i;
    m.round(0, 3.594 + 0.141 * i, 0, r, r, r, gilt, 1);
  }
}

function pergola(m: Masonry) {
  for (const x of [-1.776, 1.776]) {
    for (const z of [-2.018, 2.018])
      m.box(x, 0.963, z, 0.138, 1.926, 0.138, teak);
    m.box(x, 1.931, 0, 0.156, 0.16, 4.52, cedar);
  }
  for (let i = -7; i <= 7; ++i)
    m.box(0, 2.055, i * 0.29, 3.962, 0.106, 0.164, teak);
  for (const x of [-0.842, 0.842]) {
    m.box(x, 0.202, 0, 1.26, 0.288, 2.194, cedar);
    m.box(x, 0.418, 0, 1.244, 0.171, 2.166, ivory);
    m.box(x, 0.591, -0.72, 1.054, 0.222, 0.5, clay, -0.092);
  }
}

function outerWall(m: Masonry, length: number, count: number) {
  for (const upper of [false, true]) {
    m.destination = upper ? "Étage 1" : "Patio";
    const base = upper ? 4.14 : 0;
    m.box(0, base + 3.6, 0.024, length, 0.222, 0.154, rose);
    m.box(0, base + 3.742, 0.039, length, 0.074, 0.208, stone);
    m.box(0, base + 0.337, 0.047, length, 0.655, 0.167, rose);
    for (let i = 0; i < count; i++) {
      const x = length * ((i + 0.5) / count - 0.5);
      m.box(x, base + 2.142, 0.081, 1.249, 2.018, 0.115, plaster);
      m.box(x, base + 2.142, 0.139, 1.015, 1.875, 0.084, dark);
      for (const off of [-0.257, 0.257])
        m.box(x + off, base + 2.142, 0.184, 0.466, 1.764, 0.068, glaze);
      for (let j = 0; j < 8; ++j)
        m.box(x, base + 1.383 + 0.204 * j, 0.22, 1.015, 0.047, 0.033, 0x376648);
      m.box(x, base + 1.132, 0.148, 1.432, 0.143, 0.339, stone);
      m.box(x, base + 3.171, 0.128, 1.468, 0.118, 0.311, cedar);
    }
  }
}

function rooftop(m: Masonry, sign: number) {
  m.destination = sign < 0 ? "nour-111" : "nour-112";
  m.place([0, 0, -4.765], 0, () => pergola(m));
  if (sign < 0) {
    m.box(0, 0.133, 0.729, 3.786, 0.272, 4.673, ivory);
    m.box(0, 0.277, 0.729, 3.528, 0.04, 4.422, 0x1b777b);
    m.box(0, 0.305, 0.729, 3.329, 0.024, 4.228, 0x38b3a9);
    for (let i = 0; i < 4; i++)
      m.box(-1.418 + i * 0.15, 0.323, 2.247, 0.157, 0.022, 1.012, 0x89cbc3);
  } else {
    m.drum(0, 0.238, 0.716, 1.799, 0.488, plaster, 1, 28);
    m.drum(0, 0.49, 0.716, 1.584, 0.044, ivory, 1, 28);
    m.drum(0, 0.522, 0.716, 1.428, 0.036, 0x3b9a9d, 1, 28);
    m.drum(0, 0.551, 0.716, 1.154, 0.037, 0x297f86, 1, 28);
  }
  for (const z of [3.79, 5.36]) {
    m.box(0, 0.208, z, 2.527, 0.327, 1.081, teak);
    m.box(0, 0.461, z, 2.48, 0.178, 1.081, ivory);
    m.box(
      sign * 0.91,
      0.663,
      z,
      0.516,
      0.243,
      0.788,
      sign < 0 ? glaze : clay,
      0,
      0,
      sign * 0.28,
    );
  }
  for (const x of [-2.334, 2.334])
    m.box(x, 0.135, 0.729, 0.407, 0.272, 6.31, clay);
}

function entry(m: Masonry) {
  m.destination = "Patio";
  m.place([0, 0, 0], Math.PI, () => {
    m.box(0, 1.405, 0.329, 2.83, 2.81, 0.086, plaster);
    door(m, 0, 0.012, 0.381, 2.164, 2.606, false);
    m.arch(0, 1.321, 0.516, 1.012, 0.138, plaster);
    m.arch(0, 1.321, 0.639, 1.012, 0.072, ivory, 0.071);
    for (const side of [-1, 1]) lantern(m, side * 1.537, 1.79, 0.496, 0.656);
  });
  m.box(0, 1.526, 0, 3.734, 3.052, 0.612, clay);
  m.box(0, 1.405, 0.329, 2.83, 2.81, 0.086, plaster);
  door(m, 0, 0.012, 0.381, 2.164, 2.606, false);
  m.arch(0, 1.321, 0.516, 1.012, 0.138, plaster);
  m.arch(0, 1.321, 0.639, 1.012, 0.072, ivory, 0.071);
  cornice(m, 3.91, 3.071);
  m.box(0, 3.113, -0.14, 3.78, 0.122, 0.655, stone);
  m.box(0, -0.063, 5.591, 4.292, 0.121, 11.199, 0xd4ab81);
  for (const s of [-1, 1]) {
    m.box(9.235 * s, 0.737, 0, 14.986, 1.586, 0.272, clay);
    m.box(9.235 * s, 1.533, 0, 14.986, 0.115, 0.36, stone);
    m.box(16.632 * s, 0.737, -3.293, 0.272, 1.586, 6.598, clay);
    m.box(16.632 * s, 1.533, -3.293, 0.36, 0.115, 6.598, stone);
    for (let i = 0; i < 5; i++) {
      const x = s * (2.084 + i * 3.634);
      m.box(x, 0.89, 0, 0.454, 1.802, 0.454, apricot);
      m.box(x, 1.836, 0, 0.527, 0.105, 0.527, stone);
      m.box(x, 1.936, 0, 0.345, 0.105, 0.345, glaze);
    }
    lantern(m, 1.537 * s, 1.79, 0.496, 0.656);
  }
}

export function palace(m: Masonry) {
  const back = -9.5;
  m.place([0, 0, back], 0, () => mainPortal(m));
  for (const sign of [-1, 1]) {
    // The two galleries meet at their outer columns.
    for (const upper of [false, true]) {
      const y = upper ? 4.14 : 0;
      m.place([sign * 7.13, y, back], 0, () => gallery(m, 3, 2.39, upper));
      m.place([sign * 10.715, y, -1.325], (-sign * Math.PI) / 2, () =>
        gallery(m, 6, 2.725, upper),
      );
      m.box(sign * 13.709, y + 1.858, back - 2.955, 6.03, 3.716, 5.99, clay);
      m.box(sign * 13.709, y + 3.731, back - 2.955, 6.03, 0.238, 5.99, stone);
      m.box(sign * 13.712, y + 1.942, 6.829, 6, 3.884, 0.255, clay);
    }
    m.place([sign * 7.191, 7.984, back - 2.665], 0, () => pavilion(m, sign));
    m.place([sign * 13.704, 8, 0], 0, () => rooftop(m, sign));
    m.place([sign * 16.717, 0, -4.258], (sign * Math.PI) / 2, () =>
      outerWall(m, 22.42, 7),
    );
    m.place([sign * 13.709, 0, 6.946], 0, () => outerWall(m, 6, 2));
    m.destination = "Terrasse";
    m.box(sign * 13.725, 7.928, back - 2.955, 6.052, 0.163, 6.026, stone);
    m.box(sign * 13.725, 8.097, 6.735, 6, 0.46, 0.254, clay);
    m.box(sign * 13.725, 8.097, -15.32, 6, 0.46, 0.254, clay);
    m.box(sign * 16.604, 8.097, -12.35, 0.26, 0.46, 6, clay);
  }
  m.place([0, 0, -15.512], Math.PI, () => outerWall(m, 33.414, 11));
  m.place([0, 0, 13.402], 0, () => entry(m));
  m.destination = "Patio";
}
