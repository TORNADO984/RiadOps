import {
  Furnishings,
  brass,
  cedar,
  clay,
  ivory,
  jade,
  plaster,
  taupe,
  travertine,
} from "./riad-floor-furnishings";

const quarter = Math.PI / 2;
const hues = [
  0xae4328, 0xd08921, 0x507356, 0xccac74, 0x1f51a3, 0xc87373, 0x137477,
  0x483c43, 0x793041, 0x7daabd, 0x2d866e, 0xb45433,
];

function bed(m: Furnishings, x: number, z: number, yaw: number, style: number) {
  const color = hues[style];
  const twin = style === 1 || style === 6;
  const canopy = style === 0;
  const w = twin ? 1.67 : style > 9 ? 2.52 : 2.85;
  m.place([x, 0, z], yaw, () => {
    m.rug(0, 0.44, twin ? 2.12 : 3.97, 4.13, style === 7 ? cedar : color);
    m.box(0, 0.28, 0, w + 0.12, 0.41, 3.11, cedar);
    m.box(
      0,
      0.86,
      -1.54,
      w + 0.2,
      1.55,
      0.23,
      style === 3 ? travertine : cedar,
    );
    m.box(0, 1.06, -1.407, w - 0.12, 0.94, 0.08, color);
    m.box(0, 0.66, 0, w, 0.43, 3.04, ivory);
    m.box(0, 0.89, 0.87, w + 0.05, 0.11, 1.36, color);
    m.box(0, 0.74, 1.55, w + 0.05, 0.4, 0.08, color);
    for (const zz of [0.35, 1.39])
      m.box(0, 0.956, zz, w, 0.019, 0.064, plaster);
    for (const side of [-1, 1]) {
      if (!twin || side === 1) {
        const px = twin ? 0 : side * 0.65;
        m.box(px, 1.035, -1.03, 1.15, 0.32, 0.68, 0xfffbef, -0.16);
        m.box(px * 0.91, 1.057, -0.66, 0.73, 0.29, 0.36, color, -0.28);
      }
      if (!twin && style !== 10) {
        const sx = side * (w / 2 + 0.44);
        m.box(sx, 0.4, -1.06, 0.68, 0.8, 0.74, cedar);
        m.drum(sx, 0.92, -1.06, 0.115, 0.25, brass, 1, 6);
        m.drum(sx, 1.2, -1.06, 0.23, 0.36, 0xffd194, 0.7, 8);
      }
      if (canopy) {
        for (const end of [-1, 1]) {
          m.box(side * 1.54, 1.27, end * 1.6, 0.11, 2.54, 0.11, cedar);
          m.drum(side * 1.54, 2.65, end * 1.6, 0.103, 0.25, brass, 0.32, 7);
        }
        m.box(side * 1.54, 2.5, 0, 0.14, 0.15, 3.3, cedar);
        m.box(0, 2.49, side * 1.6, 3.13, 0.16, 0.14, cedar);
        m.box(side * 1.31, 2.55, 0, 0.45, 0.06, 3.25, ivory);
      }
    }
  });
}

function bath(
  m: Furnishings,
  x: number,
  z: number,
  yaw: number,
  style: number,
) {
  const color = hues[style];
  m.place([x, 0, z], yaw, () => {
    m.box(0, 0.065, 0, 3.55, 0.12, 3.03, color);
    m.box(0, 0.137, 0, 3.33, 0.034, 2.82, travertine);
    m.box(0, 0.78, -1.45, 3.5, 1.52, 0.17, color);
    m.box(0, 1.57, -1.45, 3.62, 0.11, 0.25, ivory);
    m.box(-1.68, 0.66, -0.39, 0.18, 1.31, 2.12, plaster);
    for (let i = 0; i < 8; i++) {
      m.box(
        i * 0.41 - 1.43,
        1.25,
        -1.35,
        0.165,
        0.165,
        0.05,
        ivory,
        0,
        0,
        Math.PI / 4,
      );
      m.box(
        i * 0.41 - 1.43,
        0.165,
        1.22,
        0.165,
        0.018,
        0.165,
        color,
        0,
        Math.PI / 4,
      );
    }
    if ([1, 6, 9, 10].includes(style)) {
      m.box(-0.49, 0.2, -0.18, 2.05, 0.17, 2.15, 0xe7e5cd);
      m.box(0.53, 0.93, -0.35, 0.11, 1.63, 1.98, color);
      m.drum(-0.49, 1.13, -1.22, 0.048, 1.92, brass);
      m.box(-0.49, 2.09, -0.89, 0.08, 0.08, 0.74, brass);
      m.drum(-0.49, 1.99, -0.55, 0.32, 0.11, brass);
      m.box(1.14, 0.56, -0.63, 0.93, 0.83, 1.25, cedar);
      m.drum(1.14, 1.06, -0.63, 0.31, 0.23, ivory, 1.3);
    } else if (style === 4 || style === 11) {
      m.drum(0, 0.42, -0.06, 1.29, 0.56, color, 1, 24);
      m.drum(0, 0.77, -0.06, 1.32, 0.16, ivory, 1, 24);
      m.drum(0, 0.859, -0.06, 1.07, 0.04, 0x68b4b1, 1, 24);
    } else if (style === 2 || style === 5) {
      m.round(
        0,
        0.41,
        -0.2,
        1.48,
        0.58,
        0.88,
        style === 2 ? 0xae6638 : ivory,
        1,
      );
      m.round(0, 0.77, -0.2, 1.4, 0.29, 0.83, ivory, 1);
      m.round(0, 0.86, -0.2, 1.22, 0.22, 0.69, 0x8fc2bb, 1);
    } else {
      m.box(0, 0.41, -0.22, 2.8, 0.57, 1.89, style === 8 ? color : jade);
      m.box(0, 0.71, -0.22, 2.93, 0.14, 2.03, ivory);
      m.box(0, 0.79, -0.22, 2.53, 0.03, 1.62, 0x67aba7);
    }
    if (![1, 6, 9, 10].includes(style)) {
      m.drum(0.59, 0.87, -1.23, 0.054, 0.52, brass, 1, 7);
      m.box(0.59, 1.12, -1.05, 0.103, 0.09, 0.44, brass);
    }
  });
}

function garden(
  m: Furnishings,
  x: number,
  z: number,
  width: number,
  depth: number,
) {
  m.box(x, 0.08, z, width, 0.13, depth, taupe);
  m.box(x, 0.16, z, width - 0.33, 0.08, depth - 0.33, 0x78943e);
  for (const j of [-1, 0, 1])
    m.box(
      x + width / 4,
      0.21,
      z + j * 0.27 * depth,
      width / 4,
      0.08,
      depth * 0.21,
      plaster,
    );
  m.tree(x - width * 0.16, z, 1.72);
  m.tree(x - width * 0.27, z + depth * 0.24, 0.98, true);
}

function salon(
  m: Furnishings,
  x: number,
  z: number,
  yaw: number,
  color: number,
) {
  m.place([x, 0, z], yaw, () => {
    m.rug(0, 0.17, 3.81, 2.8, color);
    m.divan(0, -1.02, 0, color, 3.25);
    m.tea(0, 0.32);
    for (const side of [-1, 1]) {
      m.drum(side * 1.18, 0.34, 0.81, 0.42, 0.57, clay, 1.05, 8);
      m.drum(side * 1.18, 0.65, 0.81, 0.4, 0.072, plaster, 1, 8);
    }
  });
}

// These are miniature 10 × 8 plans in local coordinates. Their entire
// destination mesh is resized once, to fit its own section of the building.
export function guestRoom(m: Furnishings, style: number, back: boolean) {
  const color = hues[style];
  const wall = [
    plaster,
    0xdba867,
    0x97a377,
    0xf6e7c8,
    0x88a1ba,
    0xefad94,
    0x9ac1af,
    0xf5e3c6,
    0xc19269,
    0xb6cfcd,
    0xa3c2a8,
    0xe19b71,
  ][style];
  const h = back ? 2.86 : 1.25;
  m.box(
    0,
    -0.09,
    0,
    10,
    0.2,
    8,
    style === 8 || style === 7 ? taupe : travertine,
  );
  m.box(0, h / 2, -3.93, 10, h, 0.16, wall);
  m.box(0, h + 0.036, -3.93, 10, 0.1, 0.21, ivory);
  m.box(-4.93, 0.6, 0, 0.14, 1.21, 8, wall);
  m.box(-4.93, 1.24, 0, 0.17, 0.09, 8, ivory);
  m.box(4.93, 0.35, 0, 0.14, 0.71, 8, wall);
  m.box(0, 0.17, 3.93, 10, 0.33, 0.14, wall);
  m.box(0, 0.36, 3.93, 10, 0.08, 0.17, ivory);
  if (back) {
    for (const x of [-3.6, -1.2, 1.2, 3.6]) {
      m.box(x, 1.21, -3.82, 1.55, 2.24, 0.07, color);
      m.box(x, 1, -3.76, 0.07, 1.86, 0.08, brass);
      m.arch(x, 1.09, -3.77, 0.89, 0.11, wall);
      m.arch(x, 1.09, -3.65, 0.89, 0.07, ivory, 0.09);
      for (const i of [-1, 1])
        m.box(x + i * 0.83, 0.55, -3.63, 0.1, 1.09, 0.08, ivory);
    }
  }
  switch (style) {
    case 0:
      bed(m, -2.5, -1.84, 0, style);
      bath(m, 2.64, -1.96, 0, style);
      salon(m, 2.6, 1.97, -quarter, color);
      m.tree(-3.86, 2.94, 1.75);
      break;
    case 1:
      bath(m, -2.73, -1.95, 0, style);
      for (const x of [0.83, 3.36]) bed(m, x, -1.84, 0, style);
      salon(m, -2.49, 1.84, quarter, color);
      m.tree(4, 2.83);
      break;
    case 2:
      bed(m, -2.88, -1.31, quarter, style);
      bath(m, 2.73, -1.93, 0, style);
      garden(m, -2.49, 2.26, 4.36, 2.88);
      salon(m, 2.7, 1.84, -quarter, color);
      break;
    case 3:
      bath(m, -2.73, -1.97, 0, style);
      garden(m, 2.73, -1.86, 3.86, 3.61);
      bed(m, -2.69, 1.59, quarter, style);
      m.tea(2.43, 1.89);
      for (const i of [-1, 1])
        m.divan(2.43 + i * 1.38, 1.89, -i * quarter, color, 1.49);
      break;
    case 4:
      bed(m, -0.21, -1.55, 0, style);
      bath(m, -3.05, 1.77, quarter, style);
      salon(m, 3.03, 0.6, -quarter, color);
      m.tree(-3.73, -2.55);
      m.rug(0.12, 2.83, 2.31, 1.38, color);
      break;
    case 5:
      bed(m, -2.8, -1.86, quarter, style);
      bath(m, -2.55, 1.97, 0, style);
      for (const i of [-1, 0, 1])
        m.divan(
          3.89 - Math.abs(i) * 0.84,
          i * 1.91,
          -quarter - i * 0.88,
          color,
          2.11,
        );
      m.tea(2.39, 0);
      m.tree(0.26, -2.75, 1.9, true);
      break;
    case 6:
      for (const z of [-1.89, 1.89]) bed(m, -2.79, z, quarter, style);
      bath(m, 2.7, -2.02, 0, style);
      salon(m, 2.74, 1.97, -quarter, color);
      break;
    case 7:
      m.place([2.28, 0.28, -1.67], 0, () => {
        m.box(0, -0.15, 0, 4.97, 0.3, 4.43, plaster);
        bed(m, 0, -0.17, 0, style);
      });
      m.box(-0.5, 0.08, -1.68, 0.64, 0.16, 4.43, plaster);
      m.box(-2.83, 0.95, -3.27, 2.74, 1.9, 0.92, ivory);
      m.box(-2.83, 0.68, -2.78, 1.82, 1.21, 0.08, 0x38231a);
      m.box(-2.83, 1.9, -3.19, 3.07, 0.18, 1.19, cedar);
      m.divan(-3.96, -1.35, quarter, color, 2.35);
      m.tea(-2.32, -1.49, 0.81);
      bath(m, -2.77, 1.87, quarter, style);
      garden(m, 2.37, 2.26, 4.55, 2.85);
      break;
    case 8:
      bed(m, -1.43, -1.87, 0, style);
      bath(m, -2.77, 1.91, quarter, style);
      salon(m, 2.89, 0.39, -quarter, color);
      m.tree(3.81, -2.84);
      break;
    case 9:
      bath(m, -2.84, -1.94, 0, style);
      bed(m, -2.71, 1.65, quarter, style);
      m.divan(0.87, -2.91, 0, color);
      m.tea(0.87, -1.32);
      garden(m, 3.55, 0.2, 2.39, 6.97);
      m.lounger(1.04, 2.16, -0.27);
      break;
    case 10:
      bed(m, 0, -1.85, 0, style);
      bath(m, 3.09, -1.94, 0, style);
      m.divan(-4.09, -1.28, quarter, color);
      m.divan(-3.01, -2.99, 0, color, 2.36);
      m.tea(-2.78, -1.51);
      m.pergola(-3.19, -1.88, 2.92, 2.86);
      m.pool(2.33, 1.97, 3.85, 2.88);
      for (const x of [-2.05, -0.89]) m.lounger(x, 2.21, 0.12);
      m.tree(-3.95, 2.77, 2.08);
      break;
    case 11:
      bed(m, -2.93, -1.09, quarter, style);
      bath(m, 0.42, -2.06, 0, style);
      salon(m, 3.51, -0.27, -quarter, color);
      m.box(-1.06, 0.48, 2.41, 3.44, 0.89, 1.14, cedar);
      for (const x of [-2.25, -1.08, 0.09]) {
        m.drum(x, 0.95, 2.41, 0.23, 0.04, ivory);
        for (const i of [-1, 1])
          m.divan(x, 2.41 + i * 0.94, i === 1 ? Math.PI : 0, color, 0.96);
      }
      m.umbrella(1.63, 2.63, 1.27);
      m.tree(3.91, 2.81, 1.65, true);
  }
}

export function suiteStyle(id: string, fallback: number) {
  const index = Number(id.match(/^nour-(\d+)$/)?.[1]) - 101;
  return index >= 0 && index < hues.length ? index : fallback % hues.length;
}
