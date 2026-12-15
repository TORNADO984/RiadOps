import type { Masonry, Point } from "./riad-exterior-masonry";
import { lantern } from "./riad-exterior-palace";

const tau = Math.PI * 2;
const greens = [0x20462a, 0x426321, 0x60822b, 0x365d22, 0x588139, 0x56772a];
const ivory = 0xffedd3,
  wood = 0x764024;

function pot(m: Masonry, r: number, h: number) {
  m.drum(0, 0.26 * h, 0, 0.61 * r, 0.52 * h, 0xb46c46, 1.64);
  m.drum(0, 0.737 * h, 0, r, 0.438 * h, 0xc88159, 0.803);
  m.drum(0, 0.959 * h, 0, 0.87 * r, 0.095 * h, 0xd59974);
  m.drum(0, 1.01 * h, 0, 0.75 * r, 0.016 * h, 0x553423);
}

function banana(m: Masonry, y: number, s: number) {
  for (let i = 0; i < 12; i++) {
    const a = i * 2.4;
    const rise = s * (0.674 + i * 0.067);
    const reach = s * (1.14 - i * 0.054);
    const color = greens[1 + (i % 5)];
    m.place([0, y, 0], a, () => {
      const coords = (t: number, side: number): Point => [
        side * s * 0.124 * Math.pow(Math.sin(t * Math.PI), 0.65),
        rise * (1.66 * t - 0.77 * t * t + 0.12 * Math.sin(3.77 * t)) -
          Math.abs(side) * s * 0.058 * t,
        t * t * reach,
      ];
      for (let n = 0; n < 7; ++n) {
        const t = n / 7,
          u = t + 1 / 7;
        for (const v of [-1, 1])
          m.face(
            coords(t, 0),
            coords(t, v),
            coords(u, v),
            coords(u, 0),
            color,
            1.24,
          );
      }
      m.rod([0, 0, 0], coords(0.35, 0), 0.013 * s, 0x73862c, 0.54, 5);
    });
  }
}

function olive(m: Masonry) {
  pot(m, 0.54, 1.082);
  m.rod([0, 0.97, 0], [0.129, 2.166, -0.059], 0.099, 0x744631, 0.63);
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4;
    const x = Math.sin(a) * 0.686,
      z = Math.cos(a) * 0.643;
    const y = 2.442 + m.random() * 0.975;
    m.rod([0.12, 1.725 + i * 0.051, 0], [x, y, z], 0.041, 0x6b5232, 0.488, 5);
    for (let n = 0; n < 6; ++n) {
      const r = 0.213 + m.random() * 0.23;
      m.round(
        x + m.random() * 0.48 - 0.24,
        y + m.random() * 0.56 - 0.28,
        z + m.random() * 0.5 - 0.25,
        r,
        r * 1.11,
        r,
        greens[(i + n) % 6],
      );
    }
  }
}

// Broad blades are split into individually folded leaflets, giving palms
// a porous silhouette and casting long, broken afternoon shadows.
function palm(m: Masonry, height: number, s: number, detail: boolean) {
  const wood = 0x775035;
  m.rod([0, 0, 0], [0.224, height, 0], 0.294 * s, wood, 0.747, 10);
  if (detail)
    for (let i = 0; i < height / 0.22; ++i) {
      const t = (i * 0.22) / height;
      m.drum(
        0.224 * t,
        i * 0.22,
        0,
        (0.281 - 0.059 * t) * s,
        0.202,
        i % 2 ? 0x98633c : 0x865430,
        1.18,
        8,
      );
    }
  m.round(0.224, height - 0.28, 0, 0.411 * s, 0.693 * s, 0.411 * s, wood, 1);
  const count = detail ? 21 : 12;
  for (let i = 0; i < count; ++i) {
    const k = i / count;
    const reach = (3.244 - 0.935 * k + m.random() * 0.506) * s;
    const rise = (1.498 + k * 2.184) * s;
    const drop = (3.197 - k * 2.6) * s;
    const leafColor = greens[i % 6];
    m.place([0.224, height, 0], i * 2.39996, () => {
      const frond = (t: number, side = 0): Point => {
        const v = Math.sin(t * Math.PI);
        const w = side * Math.pow(Math.max(0, v), 0.559) * s;
        return [
          w * 0.528,
          rise * 1.52 * t -
            rise * 0.523 * t * t -
            drop * t * t -
            0.453 * Math.abs(w),
          reach * t + Math.abs(w) * 0.283,
        ];
      };
      const n = detail ? 26 : 13;
      for (let j = 0; j < n; ++j) {
        const t = j / n,
          q = (j + 1) / n;
        for (const side of [-1, 1]) {
          const v = side * (0.68 + 0.32 * m.random());
          m.face(
            frond(t),
            frond(t, v),
            frond(t + 0.36 / n, v * 0.95),
            frond(q),
            leafColor,
            1.35,
          );
        }
        if (detail)
          m.face(
            frond(t, -0.063),
            frond(t, 0.063),
            frond(q, 0.063),
            frond(q, -0.063),
            0x828239,
            1.44,
          );
      }
    });
  }
}

function flowers(m: Masonry, length: number) {
  for (let i = 0; i < length * 15; ++i) {
    const x = length * (m.random() - 0.5);
    const y = m.random() * 0.553 - Math.abs(Math.sin(x * 2.773)) * 0.368;
    const r = 0.196 + m.random() * 0.191;
    const z = 0.153 + m.random() * 0.369;
    m.round(x, y, z, r, r * 0.887, r * 0.884, greens[i % 5]);
    for (let j = 0; j < 5; ++j) {
      const v = 0.051 + m.random() * 0.073;
      m.round(
        x + 0.316 * m.random() - 0.158,
        y + 0.456 * m.random() - 0.228,
        z + r * 0.733,
        v,
        v * 0.845,
        v * 0.859,
        [0xb61043, 0xe01764, 0x861036, 0xc7225c][(i + j) % 4],
      );
    }
  }
}

function chaise(m: Masonry) {
  for (const side of [-1, 1])
    for (const end of [-1, 1])
      m.box(0.434 * side, 0.166, 0.897 * end, 0.072, 0.33, 0.072, wood);
  m.box(0, 0.311, 0, 1.028, 0.128, 2.142, wood);
  m.box(0, 0.449, 0.395, 1, 0.168, 1.335, ivory);
  m.box(0, 0.668, -0.65, 1.003, 0.109, 0.974, wood, 0.721);
  m.box(0, 0.778, -0.543, 1, 0.169, 0.969, ivory, 0.721);
  m.box(0, 0.866, -0.314, 0.689, 0.202, 0.432, 0xfbd09e, 0.821);
  m.rod([-0.36, 0.624, 0.799], [0.36, 0.624, 0.799], 0.094, ivory, 1, 10);
}

function sunshade(m: Masonry) {
  const height = 2.592;
  m.drum(0, 0.087, 0, 0.323, 0.172, 0x866249, 0.854);
  m.drum(0, height / 2, 0, 0.042, height, wood, 0.929, 8);
  m.round(0, height + 0.059, 0, 0.082, 0.108, 0.082, 0xcc8945, 1);
  for (let i = 0; i < 10; ++i) {
    const edge = (j: number, r: number, h: number): Point => [
      Math.sin((j * tau) / 10) * r,
      h,
      Math.cos((j * tau) / 10) * r,
    ];
    const a = edge(i, 1.856, height - 0.55),
      b = edge(i + 1, 1.856, height - 0.55);
    m.face(
      edge(i, 0.134, height),
      edge(i + 1, 0.134, height),
      b,
      a,
      i % 2 ? 0xf9e4c7 : ivory,
      0.859,
    );
    m.face(
      a,
      b,
      edge(i + 1, 1.856, height - 0.634),
      edge(i, 1.856, height - 0.634),
      0xf5d4a3,
    );
    m.rod([0, height - 0.013, 0], a, 0.018, wood, 0.78, 5);
    m.rod(
      [0, height - 0.953, 0],
      edge(i, 0.788, height - 0.273),
      0.016,
      0xa56a36,
      1,
      4,
    );
  }
}

export function garden(m: Masonry) {
  m.destination = "Patio";
  m.box(0, -0.202, -1.507, 35.64, 0.326, 30.326, 0xad7558);
  // The water sits just below the pale stone coping.
  for (const s of [-1, 1]) {
    m.box(s * 11.21, -0.035, 1.525, 13.22, 0.135, 23.65, 0xdab695);
    m.box(0, -0.035, 1.5 + s * 10.425, 9.21, 0.135, 3.448, 0xdab695);
    m.box(s * 4.626, 0.047, 1.5, 0.32, 0.126, 17.666, 0xf0d0a3);
    m.box(0, 0.047, 1.5 + s * 8.666, 8.95, 0.126, 0.336, 0xf0d0a3);
    m.box(s * 4.855, 0.039, 1.5, 0.118, 0.049, 17.925, 0x207773);
    m.box(0, 0.039, 1.5 + s * 8.891, 9.653, 0.049, 0.119, 0x207773);
    m.box(s * 14.552, 0.012, 9.98, 6.5, 0.156, 6.12, 0x39532a);
    m.box(s * 14.552, 0.788, 12.483, 6.493, 1.554, 0.5, 0xab6848);
    for (let i = 0; i < 2; i++) {
      const z = i === 0 ? -3.923 : 2.21;
      m.place([s * 7.863, 0, z], 0.256 * i, () => sunshade(m));
      for (const j of [-1, 1]) {
        m.place([s * 6.617, 0.04, z + j * 0.766], -s * Math.PI * 0.382, () =>
          chaise(m),
        );
      }
      m.box(s * 6.303, 0.27, z, 0.444, 0.44, 0.383, wood);
      lantern(m, s * 6.303, 0.739, z, 0.566);
    }
    m.place([s * 4.576, 0.04, -8.249], 0, () => olive(m));
    m.place([s * 8.843, 0, 0.407], -s * 0.369, () => palm(m, 6.95, 1.12, true));
    m.place([s * 13.842, 0, 8.698], s * 0.921, () => palm(m, 8.99, 1.34, true));
    for (const x of [8.755, 9.654]) {
      m.place([s * x, 0.048, -6.892 + (x - 8.7) * 0.933], 0, () => {
        pot(m, 0.53, 0.827);
        banana(m, 0.764, 2.66);
      });
      m.place([s * x, 0.041, 4.48 + (x - 8.7) * 0.84], 0, () => {
        pot(m, 0.487, 0.836);
        banana(m, 0.729, 2.04);
      });
    }
    for (const z of [-4.045, 2.606]) {
      m.place([s * 10.454, 4.082, z], (-s * Math.PI) / 2, () =>
        flowers(m, 4.486),
      );
    }
    for (const z of [-7.191, -0.364, 6.098]) {
      m.place([s * 9.654, 0.039, z], 0, () => banana(m, 0, 1.868));
    }
    for (let j = 0; j < 11; j++) {
      const a = (j * tau) / 11;
      const x = s * (9.238 + Math.cos(a) * 0.722),
        z = 0.482 + Math.sin(a) * 0.592;
      m.round(x, 0.454, z, 0.566, 0.704, 0.562, greens[j % 6], 1);
      if (j % 2) m.round(x, 0.977, z, 0.272, 0.242, 0.312, 0xac1950);
    }
    // Low boundary hedges keep the far edge quiet in the aerial view.
    m.box(s * 13.461, 0.448, 10.883, 7.423, 0.867, 1.148, 0x294922);
    for (let i = 0; i < 19; ++i)
      m.round(
        s * (10.156 + i * 0.379),
        0.715,
        10.875,
        0.544,
        0.517,
        0.572,
        greens[i % 4],
      );
    m.destination = s < 0 ? "nour-111" : "nour-112";
    for (const x of [11.383, 16.049])
      for (const z of [-1.856, 3.268]) {
        m.place([s * x, 8.344, z], 0, () => {
          pot(m, 0.269, 0.416);
          banana(m, 0.382, 0.878);
        });
      }
    m.destination = "Patio";
  }
}

export function surroundings(m: Masonry) {
  m.box(0, -0.692, 0, 292, 0.6, 292, 0xb39863);
  for (let k = 0; k < 4; k++)
    m.place([0, 0, 0], (k * Math.PI) / 2, () => {
      const z = k === 0 ? 14.3 : 18.23;
      m.box(0, -0.228, z + 0.283, 39, 0.154, 4.82, 0x63733c);
      for (let i = 0; i < 27; ++i) {
        const x = (i - 13) * 1.438,
          depth = z + m.random() * 1.88;
        if (k === 0 && Math.abs(x) < 7) continue;
        const r = 1.112 + m.random() * 0.637;
        m.round(x, r * 0.737, depth, r, r, r, greens[i % 6], 1);
        if ((i + k) % 5 === 0)
          m.place([x, 0, depth], i, () =>
            palm(m, 4.9 + m.random() * 3.86, 1.197, false),
          );
      }
      for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 19; i++) {
          const x = (i - 9) * 5.973,
            y = 1.219 + m.random() * 3.174;
          const d = 28.9 + j * 10.07 + m.random() * 4.45;
          const width = 4.976 + m.random() * 2.314,
            depth = 4.55 + m.random() * 3.37;
          m.box(
            x,
            y / 2 - 0.28,
            d,
            width,
            y,
            depth,
            [0xd9916c, 0xc07758, 0xad694b, 0xe1b590][i % 4],
          );
          m.box(x, y - 0.25, d, width + 0.062, 0.122, depth + 0.063, 0xe3b98b);
          if (i % 3)
            m.box(
              x + 0.413,
              y + 0.13,
              d,
              width * 0.441,
              0.865,
              1.997,
              0xd7956e,
            );
          if (!j) {
            for (const f of [-1, 1])
              m.round(
                x + f * 1.24,
                1.264,
                d - 5.65,
                2.385,
                1.653 + m.random() * 1.67,
                2.329,
                greens[i % 6],
                1,
              );
          }
        }
      }
    });
}
