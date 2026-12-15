import { Masonry } from "./riad-exterior-masonry";

export const plaster = 0xe5c096;
export const travertine = 0xf4deb8;
export const cedar = 0x743f27;
export const brass = 0xc68d41;
export const jade = 0x1a6359;
export const ivory = 0xfff0d0;
export const clay = 0xc17350;
export const taupe = 0xb5906e;

// Furniture is drawn in local coordinates with the back against -Z.
// The same primitives serve both the guest suites and the public rooms.
export class Furnishings extends Masonry {
  rug(x: number, z: number, w: number, d: number, color: number) {
    this.box(x, 0.035, z, w, 0.045, d, color);
    this.box(x, 0.063, z, w - 0.2, 0.02, d - 0.2, ivory);
    this.box(x, 0.079, z, w - 0.34, 0.016, d - 0.34, color);
    const size = Math.min(w / 6, d / 2.4);
    for (const i of [-1, 0, 1]) {
      this.box(
        x + i * w * 0.26,
        0.091,
        z,
        size,
        0.015,
        size,
        i ? plaster : ivory,
        0,
        Math.PI / 4,
      );
      this.box(
        x + i * w * 0.26,
        0.103,
        z,
        size * 0.58,
        0.01,
        size * 0.58,
        color,
        0,
        Math.PI / 4,
      );
    }
  }

  tree(x: number, z: number, height = 1.75, flowers = false) {
    this.drum(x, 0.24, z, 0.31, 0.5, clay, 1.27, 8);
    this.drum(x, 0.49, z, 0.41, 0.09, plaster, 1, 8);
    this.drum(x, height / 2, z, 0.087, height, cedar, 0.65, 6);
    this.round(x, height, z, 0.61, 0.78, 0.6, 0x44643a);
    for (let i = 0; i < 7; i++) {
      const a = i * 2.4;
      const xx = x + Math.cos(a) * 0.39;
      const zz = z + Math.sin(a) * 0.38;
      this.round(
        xx,
        height - 0.35 + i * 0.1,
        zz,
        0.43,
        0.47,
        0.41,
        [0x657138, 0x799243, 0x496c36][i % 3],
      );
      if (flowers || i % 2) {
        this.round(
          xx + 0.26 * Math.cos(a),
          height - 0.05 + i * 0.1,
          zz + 0.26 * Math.sin(a),
          0.13,
          0.12,
          0.12,
          flowers ? 0xe56280 : 0xee8e2b,
        );
      }
    }
  }

  palm(x: number, z: number, h: number, radius: number) {
    this.drum(x, h / 2, z, 0.18, h, 0x8c5933, 0.61, 7);
    for (let i = 0; i < 18; i++) {
      const a = 2.4 * i;
      const length = radius * (1 - (i % 4) * 0.1);
      const dx = Math.cos(a),
        dz = Math.sin(a);
      const drop = (i % 3) * 0.27;
      const leaf = [0x20563c, 0x5a7f3e, 0x789643, 0x385e35][i % 4];
      for (let j = 0; j < 4; j++) {
        const outline = (k: number, side: number): [number, number, number] => {
          const t = k / 4;
          const width = Math.sin(t * Math.PI) * 0.13 * side;
          return [
            x + length * (t * dx - width * dz),
            h + length * (t * (1.5 - drop) - 1.48 * t * t),
            z + length * (t * dz + width * dx),
          ];
        };
        this.face(
          outline(j, 1),
          outline(j + 1, 1),
          outline(j + 1, -1),
          outline(j, -1),
          leaf,
          0.74,
        );
      }
    }
  }

  // An open horseshoe with reveal, stepped capitals and turned feet.
  arcade(x: number, z: number, count: number, spacing: number) {
    const spring = 1.56;
    for (let i = 0; i <= count; i++) {
      const cx = x + (i - count / 2) * spacing;
      this.box(cx, 0.8, z, 0.29, 1.6, 0.31, plaster);
      this.box(cx, 0.25, z, 0.4, 0.5, 0.41, jade);
      this.box(cx, 0.51, z, 0.43, 0.07, 0.44, travertine);
      this.box(cx, spring - 0.08, z, 0.45, 0.18, 0.43, travertine);
      if (i < count) {
        const half = spacing / 2.36;
        this.arch(cx + spacing / 2, spring, z - 0.16, half, 0.32, plaster);
        this.arch(cx + spacing / 2, spring, z + 0.152, half, 0.065, ivory, 0.1);
      }
    }
    const roof = spring + (1.65 * spacing) / 2.36;
    this.box(x, roof, z, count * spacing + 0.4, 0.12, 0.5, cedar);
    this.box(x, roof + 0.11, z, count * spacing + 0.6, 0.12, 0.64, jade);
  }

  // Slatted shade leaves the furniture visible from above.
  pergola(x: number, z: number, w: number, d: number) {
    for (const i of [-1, 1]) {
      for (const j of [-1, 1])
        this.box(
          x + i * (w / 2 - 0.13),
          1.25,
          z + (j * d) / 2,
          0.15,
          2.5,
          0.15,
          cedar,
        );
      this.box(x, 2.52, z + (i * d) / 2, w + 0.18, 0.17, 0.19, cedar);
    }
    for (let i = 0; i <= 8; i++)
      this.box(x + w * (i / 8 - 0.5), 2.67, z, 0.125, 0.14, d + 0.54, 0x9b6342);
  }

  divan(x: number, z: number, angle: number, color: number, length = 2.85) {
    this.place([x, 0, z], angle, () => {
      this.box(0, 0.23, 0, length, 0.38, 0.97, cedar);
      this.box(0, 0.5, 0, length, 0.25, 0.99, ivory);
      this.box(0, 0.67, -0.45, length, 0.7, 0.26, color);
      for (const side of [-1, 1]) {
        this.box(side * (length / 2 - 0.11), 0.62, 0, 0.24, 0.53, 1, color);
        this.box(
          side * length * 0.25,
          0.82,
          -0.13,
          0.5,
          0.5,
          0.29,
          side > 0 ? brass : color,
          -0.3,
          side * 0.19,
          0.07,
        );
      }
    });
  }

  tea(x: number, z: number, scale = 1) {
    this.drum(x, 0.32, z, 0.39 * scale, 0.59, cedar, 0.65, 8);
    this.drum(x, 0.63, z, 0.65 * scale, 0.1, brass, 1, 12);
    this.drum(x, 0.7, z, 0.54 * scale, 0.04, jade, 1, 12);
    this.drum(x - 0.09, 0.83, z, 0.13, 0.24, brass, 0.77, 8);
    this.drum(x + 0.18, 0.8, z + 0.13, 0.07, 0.14, travertine, 1.2, 6);
  }

  umbrella(x: number, z: number, radius = 1.48) {
    this.drum(x, 1.24, z, 0.06, 2.48, cedar, 1, 7);
    this.drum(x, 2.43, z, radius, 0.53, ivory, 0.03, 10);
    this.drum(x, 2.16, z, radius, 0.085, plaster, 1, 10);
    this.drum(x, 2.74, z, 0.09, 0.14, brass, 1, 7);
  }

  lounger(x: number, z: number, yaw: number) {
    this.place([x, 0, z], yaw, () => {
      this.box(0, 0.18, 0, 0.9, 0.29, 2.18, cedar);
      this.box(0, 0.41, 0.28, 0.86, 0.17, 1.6, ivory);
      this.box(0, 0.63, -0.79, 0.86, 0.17, 0.78, ivory, 0.55);
      this.box(0, 0.51, 0.66, 0.88, 0.05, 0.38, jade);
    });
  }

  pool(x: number, z: number, w: number, d: number) {
    this.box(x, 0.045, z, w + 0.61, 0.11, d + 0.61, jade);
    this.box(x, 0.111, z, w + 0.46, 0.05, d + 0.46, ivory);
    this.box(x, 0.142, z, w + 0.15, 0.035, d + 0.15, 0x2d7775);
    this.box(x, 0.16, z, w, 0.029, d, 0x2aa5aa);
    for (let j = 0; j < 3; j++) {
      this.box(
        x,
        0.18 + j * 0.01,
        z + d / 2 - 0.17 - 0.31 * j,
        w - 0.12,
        0.01,
        0.31,
        [0x94d4c6, 0x68c4bc, 0x4ab1af][j],
      );
    }
    for (let j = 0; j < 56; j++) {
      const px = x + (this.random() - 0.5) * (w - 0.75);
      const pz = z + (this.random() - 0.5) * (d - 0.13);
      this.box(
        px,
        0.213,
        pz,
        0.08 + this.random() * 0.52,
        0.007,
        0.027,
        j % 3 ? 0x73d3c9 : 0xb0e3d2,
        0,
        this.random() * 0.4 - 0.2,
      );
    }
  }
}
