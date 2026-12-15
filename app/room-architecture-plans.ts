import { brass, porcelain, side } from "./room-architecture";
import { Suite } from "./room-architecture-suite";
import type { Theme } from "./room-architecture-interior";

// Coordinates are metres from the back left corner. Each entry owns its
// footprint, interior elevations, wet wall and circulation between spaces.
type Plan = {
  width: number;
  depth: number;
  outside?: "garden" | "terrace" | "pool";
  colors: Theme;
  build: (room: Suite, palette: Theme) => void;
};

export const plans: Plan[] = [
  {
    // 101 · Ambre
    width: 8.6,
    depth: 6.4,
    colors: {
      plaster: 0xd3975e,
      cedar: 0x653420,
      silk: 0xad4831,
      tile: 0x236455,
      accent: 0xd79b58,
      floor: 0xe0bd95,
    },
    build(s, t) {
      s.shell(3.1, 6.4, 8.6, "stone");
      s.bed(2.26, 0.18, 0, 2.33, "canopy");
      s.lightwell(0, 4.55, side, 1.86, 1, true);
      s.ac(0, 1.59, side, 2.53);
      s.bathroom(4.96, 0.17, 0, 3.58, 2.98, "plunge");
      s.rug("floor", 2.32, 4.4, 3.03, 2.1, t.silk, porcelain, 0, "medallion");
      s.mark("floor", 2.28, 0.06, 4.879);
      s.sofa(6.39, 3.77, 0, 3.15, t.accent);
      s.sofa(4.72, 4.991, side, 1.617, t.accent);
      s.tea(6.32, 4.983, 0.589);
      s.pouf(7.582, 5.618, 0.357, t.silk);
      s.planter("furniture", 8.038, 4.63, 0.9);
      s.planter("walls", 4.372, 0.618, 1.224);
      s.lamp("walls", 4.381, 1.85, 0.281, 0.151);
    },
  },
  {
    // 102 · Safran
    width: 6.75,
    depth: 5,
    colors: {
      plaster: 0xd5a456,
      cedar: 0x68412c,
      silk: 0xcb7c21,
      tile: 0x626c42,
      accent: 0xe7b74c,
      floor: 0xf1d6a6,
    },
    build(s, t) {
      s.shell(2.87, 5, 6.75, "stone");
      s.bathroom(0.2, 0.16, 0, 2.704, 2.593, "shower", true, "right");
      s.bed(4.877, 0.173, 0, 3.116, "twins");
      s.lightwell(0, 3.59, side, 1.36);
      s.ac(0, 1.42, side, 2.412);
      s.rug("floor", 4.83, 3.779, 2.64, 1.38, t.tile, porcelain, 0, "kilim");
      s.mark("floor", 4.92, 0.069, 3.979);
      s.pouf(0.946, 3.343, 0.385, t.tile);
      s.pouf(2.47, 4.06, 0.381, t.silk);
      s.tea(1.657, 3.875, 0.405);
      s.planter("furniture", 3.148, 2.91, 0.815);
    },
  },
  {
    // 103 · Cèdre
    width: 7.8,
    depth: 7.6,
    outside: "garden",
    colors: {
      plaster: 0x9eaf85,
      cedar: 0x593322,
      silk: 0x56725c,
      tile: 0x326450,
      accent: 0xba7852,
      floor: 0xeecfae,
    },
    build(s, t) {
      s.shell(3.14, 4.057, 7.8, "diamond");
      s.bed(0.194, 2.132, side, 2.29, "cedar");
      s.ac(3.277, 0, 0, 2.487);
      s.lightwell(1.529, 0, 0, 1.589);
      s.bathroom(4.084, 0.177, 0, 3.63, 3.094, "copper", true);
      s.rug("floor", 3.31, 2.053, 2.62, 1.132, porcelain, t.tile, side);
      s.mark("floor", 3.24, 0.076, 3.12);
      s.pavedGarden(1.918, 5.774, 3.794, 3.572);
      s.planter("terrace", 1.318, 5.29, 1.36, true);
      s.planter("terrace", 0.449, 6.938, 0.801);
      s.planter("terrace", 2.71, 4.402, 0.844);
      s.fountain(2.741, 6.171, 0.717);
      s.niche(3.284, 0, 0, 1.032, 0.473);
      s.box("terrace", 0.105, 0.296, 5.824, 0.21, 0.583, 3.5, t.plaster);
      s.box("terrace", 1.876, 0.19, 7.452, 3.749, 0.361, 0.236, t.plaster);
      s.box("terrace", 1.876, 0.41, 7.452, 3.749, 0.096, 0.263, porcelain);
      s.mark("terrace", 1.959, 1.012, 5.867);
      s.sofa(5.814, 3.963, 0, 2.818, porcelain);
      s.sofa(4.371, 5.639, side, 2.399, porcelain);
      s.tea(5.836, 5.516, 0.581);
      s.pouf(6.978, 6.321, 0.429, t.accent);
      s.planter("furniture", 7.418, 3.856, 0.772);
    },
  },
  {
    // 104 · Jasmin
    width: 5.3,
    depth: 6.5,
    outside: "garden",
    colors: {
      plaster: 0xf7ead5,
      cedar: 0x986b46,
      silk: 0x99a471,
      tile: 0x728766,
      accent: 0xd3a277,
      floor: 0xf4e8cf,
    },
    build(s, t) {
      s.shell(3.036, 6.5, 3.28, "stone");
      s.bathroom(0.188, 0.17, 0, 2.912, 2.509, "shower", false, "right");
      s.bed(0.17, 4.617, side, 2.416, "daybed");
      s.lightwell(0, 4.617, side, 0.937, 3);
      s.ac(0, 1.74, side, 2.587);
      s.pavedGarden(4.241, 1.397, 2.054, 2.714);
      s.box("terrace", 4.271, 0.392, 0.132, 1.986, 0.775, 0.221, t.plaster);
      s.planter("terrace", 4.133, 1.114, 1.23, true);
      s.planter("terrace", 4.921, 2.217, 0.83);
      s.planter("terrace", 3.513, 2.23, 0.611);
      s.mark("terrace", 4.133, 1.168, 1.391, 0.46);
      s.rug(
        "floor",
        2.48,
        4.698,
        2.23,
        1.079,
        t.accent,
        porcelain,
        side,
        "kilim",
      );
      s.mark("floor", 2.53, 0.073, 5.366);
      s.sofa(4.352, 3.573, -0.241, 1.342, porcelain);
      s.pouf(3.738, 5.689, 0.403, t.tile);
      s.tea(4.029, 4.739, 0.435);
    },
  },
  {
    // 105 · Majorelle
    width: 10.1,
    depth: 6.7,
    colors: {
      plaster: 0x3557a7,
      cedar: 0x3d3730,
      silk: 0x2345ad,
      tile: 0x184392,
      accent: 0xf4b939,
      floor: 0xeee2cb,
    },
    build(s, t) {
      s.shell(3.353, 6.7, 10.1, "stone");
      s.bathroom(0.184, 4.508, side, 4.28, 3.288, "hammam", false, "left");
      s.rug("floor", 5.302, 3.765, 3.374, 4.207, t.tile, porcelain, 0, "woven");
      s.mark("floor", 5.31, 0.071, 5.334);
      s.bed(5.328, 1.646, 0, 2.207, "island", 0.055);
      s.lightwell(5.305, 0, 0, 1.063, 3);
      s.ac(7.635, 0, 0, 2.746);
      s.sofa(8.461, 1.292, 0, 2.418, porcelain);
      s.sofa(9.519, 3.104, -side, 1.847, porcelain);
      s.tea(8.233, 2.635, 0.536);
      s.pouf(8.136, 3.828, 0.372, t.accent);
      s.planter("furniture", 7.597, 5.571, 1.13);
      s.planter("walls", 2.053, 5.842, 0.999);
      s.niche(1.731, 0, 0, 1.386, 1.189);
      s.niche(8.802, 0, 0, 1.391, 1.013);
      for (const x of [3.509, 7.062]) {
        s.box("walls", x, 1.521, 0.215, 0.213, 3.011, 0.355, porcelain);
        s.lamp("walls", x, 1.665, 0.455, 0.118);
      }
    },
  },
  {
    // 106 · Rose
    width: 6.2,
    depth: 6.8,
    colors: {
      plaster: 0xe09a8c,
      cedar: 0x845044,
      silk: 0xb65163,
      tile: 0x328479,
      accent: 0xdb877d,
      floor: 0xf2d8b8,
    },
    build(s, t) {
      s.shell(2.992, 6.8, 6.2, "diamond");
      s.bed(0.197, 1.823, side, 1.998, "fan");
      s.lightwell(4.514, 0, 0, 1.794, 1, true);
      s.ac(1.661, 0, 0, 2.427);
      s.bathroom(0.166, 6.674, side, 3.164, 2.978, "oval", true, "right");
      s.rug(
        "floor",
        4.659,
        5.237,
        2.053,
        1.741,
        porcelain,
        t.silk,
        0,
        "medallion",
      );
      s.niche(1.662, 0, 0, 1.084, 0.53);
      s.mark("floor", 4.681, 0.046, 5.581);
      for (let i = -1; i <= 1; i++) {
        const a = i * 0.666;
        s.sofa(
          4.447 + Math.sin(a) * 1.54,
          2.518 - Math.cos(a) * 1.54,
          -a,
          1.067,
          porcelain,
        );
      }
      s.tea(4.427, 2.471, 0.462);
      s.pouf(5.326, 3.246, 0.384, t.silk);
      s.planter("walls", 0.74, 3.332, 0.617);
    },
  },
  {
    // 107 · Zellige
    width: 7.8,
    depth: 5,
    colors: {
      plaster: 0xede2c1,
      cedar: 0x56392c,
      silk: 0x087887,
      tile: 0x056067,
      accent: 0xdb924b,
      floor: 0xdfc7a2,
    },
    build(s, t) {
      s.shell(2.992, 5, 7.8, "diamond");
      s.bed(0.189, 2.597, side, 3.537, "twins");
      s.bathroom(4.667, 0.165, 0, 3.04, 2.666, "shower");
      s.lightwell(3.221, 0, 0, 1.714);
      s.ac(1.228, 0, 0, 2.494);
      s.mosaic("floor", 3.636, 2.703, 1.632, 4.214, t.tile);
      s.mark("floor", 3.671, 0.069, 3.931);
      s.sofa(5.156, 3.782, 0.99, 1.337, t.accent);
      s.pouf(7.163, 3.876, 0.4, t.tile);
      s.tea(6.139, 3.936, 0.439);
      s.planter("furniture", 7.366, 2.875, 0.788);
    },
  },

  {
    // 108 · Atlas
    width: 10.25,
    depth: 7.5,
    outside: "garden",
    colors: {
      plaster: 0xe7d8c1,
      cedar: 0x412b20,
      silk: 0x433d36,
      tile: 0x303b3b,
      accent: 0xb78551,
      floor: 0xc19164,
    },
    build(s, t) {
      s.shell(3.481, 7.5, 10.25, "wood");
      s.fireplace(2.434, 0.161);
      s.ac(4.591, 0, 0, 2.796);
      s.box("floor", 7.772, 0.19, 1.928, 4.956, 0.384, 3.856, t.cedar);
      s.box("floor", 7.772, 0.407, 1.928, 4.956, 0.073, 3.856, porcelain);
      for (let i = 0; i < 2; i++)
        s.box(
          "floor",
          7.487,
          0.072 + i * 0.073,
          4.335 - i * 0.308,
          3.204,
          0.146 * (i + 1),
          0.318,
          t.accent,
        );
      s.bed(7.768, 0.188, 0, 2.584, "platform", 0.446);
      for (const x of [5.63, 9.913])
        s.box("walls", x, 1.777, 0.23, 0.239, 3.452, 0.291, t.cedar);
      s.lightwell(7.768, 0, 0, 1.048, 3);
      s.rug("floor", 2.726, 2.585, 3.706, 2.468, porcelain, t.silk, 0, "woven");
      s.mark("floor", 6.612, 0.442, 3.452);
      s.niche(0, 2.46, side, 1.556, 1.127);
      s.sofa(0.824, 2.437, side, 2.44, porcelain);
      s.sofa(4.455, 2.209, -side, 1.983, porcelain);
      s.tea(2.594, 2.427, 0.589);
      s.bathroom(0.162, 7.414, side, 3.334, 3.293, "plunge", false, "right");
      s.pavedGarden(7.083, 6.096, 6.152, 2.742);
      s.planter("terrace", 4.88, 6.281, 1.09, true);
      s.planter("terrace", 9.678, 5.331, 1.024);
      s.sofa(7.61, 6.944, Math.PI, 2.786, t.accent, 0.06);
      s.pouf(6.246, 5.433, 0.411, t.silk);
      s.lamp("terrace", 9.487, 0.06, 6.894, 0.195);
      s.mark("terrace", 7.332, 0.741, 6.087, 2.665);
    },
  },
  {
    // 109 · Oud
    width: 5.5,
    depth: 6.7,
    colors: {
      plaster: 0xc28255,
      cedar: 0x4c2621,
      silk: 0x772a39,
      tile: 0x722c33,
      accent: 0xc99140,
      floor: 0xcb995d,
    },
    build(s, t) {
      s.shell(3.169, 6.7, 5.5, "wood");
      s.bed(2.275, 0.195, 0, 2.284, "cedar");
      s.viewAngles.linen = 0.906;
      s.lightwell(4.604, 0, 0, 1.254);
      s.ac(0, 1.52, side, 2.692);
      s.bathroom(0.167, 6.581, side, 3.395, 2.446, "plunge", false, "right");
      s.rug("floor", 3.819, 4.645, 1.869, 2.802, t.tile, t.accent, 0, "kilim");
      s.niche(0, 1.519, side, 1.201, 0.726);
      s.mark("floor", 3.599, 0.052, 5.537);
      s.sofa(4.099, 3.025, 0.06, 1.973, t.silk);
      s.tea(4.011, 4.103, 0.491);
      s.pouf(4.724, 5.149, 0.402, t.accent);
      s.planter("walls", 4.978, 1.469, 1.219);
      for (const x of [0.459, 3.704]) {
        s.box("walls", x, 1.527, 0.218, 0.139, 3.074, 0.265, t.cedar);
        s.lamp("walls", x, 1.773, 0.375, 0.11);
      }
    },
  },
  {
    // 110 · Néroli
    width: 8.85,
    depth: 5.3,
    outside: "terrace",
    colors: {
      plaster: 0xbcdae1,
      cedar: 0xa78465,
      silk: 0x648fab,
      tile: 0x428198,
      accent: 0xe3ba79,
      floor: 0xf0e0c9,
    },
    build(s, t) {
      s.shell(2.981, 5.3, 5.975, "stone");
      s.bathroom(0.173, 0.164, 0, 2.918, 2.185, "shower", true, "right");
      s.bed(0.198, 3.879, side, 1.661, "platform");
      s.ac(0, 3.893, side, 2.416);
      s.lightwell(4.536, 0, 0, 1.932);
      s.sofa(4.633, 1.004, 0, 2.084, porcelain);
      s.tea(4.541, 2.264, 0.472);
      s.pouf(3.473, 2.514, 0.351, t.silk);
      s.rug("floor", 4.312, 4.031, 2.454, 1.587, t.silk, porcelain);
      s.mark("floor", 4.101, 0.076, 4.24);
      s.pavedGarden(7.403, 2.642, 2.793, 5.226);
      s.planter("terrace", 6.795, 0.853, 1.191, true);
      s.planter("terrace", 8.353, 0.599, 0.772);
      s.chaise(7.47, 3.122, 0.224);
      s.planter("terrace", 8.346, 4.814, 0.892);
      s.mark("terrace", 7.312, 0.664, 2.633);
      s.box("terrace", 8.748, 0.322, 2.658, 0.195, 0.652, 5.315, t.plaster);
      s.box("terrace", 8.74, 0.662, 2.658, 0.218, 0.092, 5.315, porcelain);
    },
  },
  {
    // 111 · Menthe
    width: 13.3,
    depth: 8.6,
    outside: "pool",
    colors: {
      plaster: 0x94baa0,
      cedar: 0x5f4630,
      silk: 0x428a73,
      tile: 0x176557,
      accent: 0xd49e55,
      floor: 0xeee1cb,
    },
    build(s, t) {
      s.shell(3.576, 5.214, 13.3, "stone");
      s.ac(0, 2.497, side, 2.979);
      s.pergola(2.687, 2.551, 4.034, 3.871);
      s.rug("floor", 2.683, 2.741, 3.664, 3.459, t.tile, porcelain);
      s.sofa(3.144, 1.214, 0, 2.813, porcelain);
      s.sofa(1.268, 2.778, side, 3.141, porcelain);
      s.tea(2.88, 2.799, 0.644);
      s.viewAngles.furniture = 0.18;
      s.pouf(4.161, 3.437, 0.429, t.accent);
      s.lamp("walls", 2.64, 1.661, 0.291, 0.139);
      s.bed(7.165, 0.241, 0, 2.532, "drapes");
      s.lightwell(7.165, 0, 0, 1.103, 3);
      s.bathroom(9.411, 0.186, 0, 3.811, 3.317, "shower", true);
      s.rug("floor", 7.036, 3.983, 3.176, 1.486, t.silk, porcelain);
      s.mark("floor", 6.369, 0.077, 4.318);
      s.planter("walls", 9.311, 3.759, 0.978);
      s.box("terrace", 6.679, 0.036, 6.845, 13.227, 0.071, 3.453, 0xc99360);
      for (let i = 0; i < 13; i++)
        s.box(
          "terrace",
          6.679,
          0.075,
          5.223 + i * 0.265,
          13.227,
          0.011,
          0.014,
          t.cedar,
        );
      s.pool(9.942, 6.707, 5.793, 2.911);
      s.chaise(4.421, 6.874, -0.287);
      s.chaise(5.762, 6.874, -0.287);
      s.planter("terrace", 0.869, 6.262, 1.214, true);
      s.planter("terrace", 1.777, 7.831, 0.831);
      s.planter("terrace", 2.593, 5.683, 0.91);
      s.fountain(2.418, 6.973, 0.764);
      s.lamp("terrace", 6.551, 0.074, 7.873, 0.134);
      s.lamp("terrace", 12.719, 0.071, 4.531, 0.169);
    },
  },
  {
    // 112 · Cannelle
    width: 12.2,
    depth: 10.9,
    outside: "terrace",
    colors: {
      plaster: 0xcf805f,
      cedar: 0x71391f,
      silk: 0xa6422a,
      tile: 0x965038,
      accent: 0xe09644,
      floor: 0xf1cda1,
    },
    build(s, t) {
      s.shell(3.574, 6.843, 12.2, "diamond");
      s.box("floor", 1.959, 0.149, 3.379, 3.907, 0.298, 6.735, t.cedar);
      s.box("floor", 1.959, 0.327, 3.379, 3.907, 0.079, 6.735, porcelain);
      s.box("floor", 4.081, 0.101, 3.651, 0.355, 0.202, 3.549, t.accent);
      s.bed(0.201, 3.421, side, 2.674, "fan", 0.369);
      s.lightwell(0, 3.421, side, 1.067, 3);
      s.ac(2.438, 0, 0, 2.786);
      s.planter("walls", 1.162, 5.94, 1.124, false, 0.372);
      s.bathroom(4.188, 0.177, 0, 4.101, 3.628, "spa");
      s.lightwell(10.252, 0, 0, 1.375, 2);
      s.sofa(10.179, 1.221, 0, 3.184, porcelain);
      s.sofa(8.916, 3.506, side, 2.795, porcelain);
      s.sofa(11.659, 3.534, -side, 2.551, t.silk);
      s.tea(10.341, 3.097, 0.647);
      s.pouf(10.52, 4.555, 0.467, t.accent);
      s.rug(
        "floor",
        6.461,
        5.423,
        3.483,
        1.856,
        t.silk,
        porcelain,
        0,
        "medallion",
      );
      s.niche(1.117, 0, 0, 1.191, 1.067);
      s.niche(3.495, 0, 0, 1.191, 1.067);
      s.niche(6.784, 0, 0, 1.425, 1.469);
      s.mark("floor", 6.516, 0.075, 5.587);
      s.pavedGarden(6.093, 8.894, 12.122, 3.871);
      s.dining(4.741, 8.746);
      s.parasol(2.307, 8.751, 1.601);
      s.planter("terrace", 0.622, 7.691, 1.118, true);
      s.planter("terrace", 0.787, 10.219, 0.852);
      s.planter("terrace", 11.35, 6.869, 1.366, true);
      s.chaise(8.53, 8.632, 0.367);
      s.chaise(10.101, 8.632, 0.367);
      s.lamp("terrace", 7.145, 0.073, 9.941, 0.16);
      for (const i of [1, 7.024, 11.681]) {
        s.box("terrace", i, 0.329, 10.602, 0.377, 0.628, 0.377, t.plaster);
        s.box("terrace", i, 0.643, 10.602, 0.438, 0.07, 0.438, brass);
      }
    },
  },
];
