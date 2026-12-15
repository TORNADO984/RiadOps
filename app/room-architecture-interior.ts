import type { RoomPart } from "./room-scene";
import {
  Studio,
  brass,
  glow,
  porcelain,
  side,
  water,
} from "./room-architecture";

export type Theme = {
  plaster: number;
  cedar: number;
  silk: number;
  tile: number;
  accent: number;
  floor: number;
};

const chalk = 0xede0c8;
const ebony = 0x3a2924;
const clay = 0xad5d37;
const linen = 0xf4e7d0;

export class Interior extends Studio {
  roof?: { height: number; width: number; depth: number };
  constructor(
    w: number,
    d: number,
    readonly theme: Theme,
  ) {
    super(w, d);
  }

  shell(
    height: number,
    leftDepth: number,
    rearWidth: number,
    pattern: "stone" | "diamond" | "wood",
  ) {
    const { width: w, depth: d, theme: t } = this;
    this.roof = { height, width: rearWidth, depth: leftDepth };
    const ground = this.box.bind(this, "floor");
    ground(w / 2, -0.29, d / 2, w + 0.14, 0.16, d + 0.14, t.cedar, 0.035);
    ground(w / 2, -0.205, d / 2, w + 0.09, 0.033, d + 0.09, brass);
    ground(w / 2, -0.109, d / 2, w + 0.05, 0.17, d + 0.05, t.plaster);
    ground(w / 2, -0.024, d / 2, w, 0.012, d, 0xb3987e);
    const size = pattern === "wood" ? 1.45 : 0.65;
    const nx = Math.round(w / size),
      nz = Math.round(d / (pattern === "wood" ? 0.24 : size));
    const sx = w / nx,
      sz = d / nz;
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < nz; j++) {
        const variation = Math.floor(
          this.random() * (pattern === "wood" ? 18 : 10),
        );
        ground(
          (i + 0.5) * sx,
          -0.012,
          (j + 0.5) * sz,
          sx - 0.009,
          0.024,
          sz - 0.009,
          t.floor - variation * 0x010101,
        );
        if (pattern === "diamond" && i && j)
          ground(
            i * sx,
            0.002,
            j * sz,
            0.126,
            0.005,
            0.126,
            (i + j) % 2 ? t.tile : t.accent,
            0,
            side / 2,
          );
      }
    }
    this.at(rearWidth / 2, 0, 0, 0, () => this.wall(rearWidth, height));
    this.at(0, 0, leftDepth / 2, side, () => this.wall(leftDepth, height));
    this.mark("walls", rearWidth * 0.55, height - 0.12, 0.12);
  }

  wall(w: number, h: number) {
    const b = this.box.bind(this, "walls");
    const { plaster, cedar, tile } = this.theme;
    b(0, h / 2, 0.07, w, h, 0.14, plaster);
    b(0, h, 0.075, w + 0.05, 0.1, 0.24, chalk);
    b(0, h - 0.11, 0.115, w, 0.105, 0.145, cedar);
    b(0, h - 0.19, 0.15, w, 0.038, 0.08, brass);
    b(0, 0.13, 0.145, w, 0.26, 0.045, tile);
    b(0, 0.285, 0.15, w, 0.042, 0.069, chalk);
    const n = Math.round(w / 0.235);
    for (let i = 0; i < n; i++) {
      const x = ((i + 0.5) * w) / n - w / 2;
      b(x, h - 0.134, 0.19, 0.084, 0.068, 0.055, brass);
      b(x, 0.14, 0.176, 0.095, 0.095, 0.019, porcelain, 0, 0, 0, side / 2);
    }
  }

  ac(x: number, z: number, yaw: number, h: number) {
    this.at(x, h, z, yaw, () => {
      this.box("climate", 0, 0, 0.22, 1.17, 0.32, 0.24, chalk, 0.05);
      this.box("climate", 0, -0.073, 0.338, 1.07, 0.054, 0.03, 0x726558);
      this.box("climate", 0, -0.082, 0.356, 1.07, 0.013, 0.018, 0xc2b19a);
      this.box("climate", 0.46, 0.033, 0.341, 0.052, 0.016, 0.011, water);
      this.mark("climate", 0, 0, 0.34, 0);
    });
  }

  lamp(part: RoomPart, x: number, y: number, z: number, r = 0.13) {
    this.disk(part, x, y + r * 1.64, z, r, r * 2.16, glow, 8);
    this.disk(part, x, y + r * 0.33, z, r * 1.09, r * 0.66, brass, 8);
    this.disk(part, x, y + r * 3.12, z, r * 1.17, r, brass, 8, 0.25);
    this.orb(part, x, y + r * 3.72, z, r * 0.21, r * 0.28, r * 0.21, brass);
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      this.box(
        part,
        x + r * Math.sin(angle),
        y + r * 1.6,
        z + r * Math.cos(angle),
        0.02,
        r * 2.2,
        0.02,
        brass,
      );
    }
    this.disk(part, x, y + r * 1.7, z, r * 1.05, 0.025, brass, 8);
  }

  lightwell(
    x: number,
    z: number,
    yaw: number,
    w: number,
    count = 1,
    shutters = false,
  ) {
    const { cedar, tile } = this.theme;
    const part = "terrace";
    const b = this.box.bind(this, part);
    this.at(x, 0, z, yaw, () => {
      for (let i = 0; i < count; i++) {
        const px = (i - (count - 1) / 2) * (w + 0.09);
        this.arch(part, px, 0.35, 0.134, w, 2.25, 0.055, chalk);
        this.arch(part, px, 0.4, 0.192, w - 0.11, 2.1, 0.04, cedar);
        this.arch(part, px, 0.48, 0.235, w - 0.27, 1.93, 0.03, 0x95cace);
        this.arch(part, px, 0.48, 0.268, w - 0.23, 1.96, 0.03, brass, 0.036);
        b(px, 0.79, 0.275, (w - 0.3) * 0.9, 0.6, 0.025, 0x668976);
        b(px, 0.52, 0.29, (w - 0.3) * 0.9, 0.19, 0.056, tile);
        b(px, 1.15, 0.299, (w - 0.22) * 0.92, 0.064, 0.055, cedar);
        for (const j of [-1, 0, 1])
          b(
            px + j * (w - 0.27) * 0.245,
            1.33,
            0.304,
            0.036,
            j ? 1.62 : 1.88,
            0.055,
            cedar,
          );
        b(px, 0.4, 0.27, w + 0.04, 0.1, 0.36, chalk, 0.02);
        if (shutters)
          for (const j of [-1, 1]) {
            const u = px + j * w * 0.55;
            b(u, 1.24, 0.37, w * 0.32, 1.55, 0.09, tile, 0, -j * 0.47);
            for (let k = 0; k < 11; k++)
              b(
                u,
                0.59 + k * 0.13,
                0.435,
                w * 0.265,
                0.039,
                0.035,
                cedar,
                0,
                -j * 0.47,
              );
          }
      }
      this.mark(part, 0, 1.54, 0.33);
    });
  }

  planter(
    part: RoomPart,
    x: number,
    z: number,
    scale = 1,
    tree = false,
    y = 0,
  ) {
    const s = scale;
    this.at(x, y, z, 0, () => {
      this.disk(part, 0, 0.19 * s, 0, 0.19 * s, 0.38 * s, clay, 12, 1.37);
      this.disk(part, 0, 0.38 * s, 0, 0.28 * s, 0.078 * s, 0xca8557, 12);
      this.disk(part, 0, 0.421 * s, 0, 0.232 * s, 0.02 * s, ebony, 12);
      const high = tree ? 1.42 : 0.6;
      this.rod(
        part,
        [0, 0.34 * s, 0],
        [0, high * s, 0],
        0.044 * s,
        this.theme.cedar,
      );
      const n = tree ? 22 : 11;
      for (let i = 0; i < n; i++) {
        const angle = i * 2.401;
        const reach = tree ? 0.36 : 0.245;
        const radius = (0.55 + this.random() * 0.65) * reach * s;
        const px = Math.sin(angle) * radius,
          pz = Math.cos(angle) * radius;
        const py = (high + 0.43 * (i / n) + this.random() * 0.14) * s;
        const c = [0x476239, 0x668140, 0x38583b, 0x90a34c][i % 4];
        if (tree) {
          this.rod(part, [0, 1.03 * s, 0], [px, py, pz], 0.018 * s, ebony);
          this.orb(
            part,
            px,
            py,
            pz,
            0.218 * s,
            0.235 * s,
            0.196 * s,
            c,
            angle,
            0.4,
          );
          if (i % 2 === 1)
            this.orb(
              part,
              px * 1.48,
              py - 0.06 * s,
              pz * 1.48,
              0.055 * s,
              0.06 * s,
              0.055 * s,
              0xf7941c,
            );
        } else {
          this.orb(
            part,
            px,
            py,
            pz,
            0.104 * s,
            0.37 * s,
            0.058 * s,
            c,
            angle,
            1.08 - 0.055 * i,
          );
        }
      }
    });
  }

  rug(
    part: RoomPart,
    x: number,
    z: number,
    w: number,
    d: number,
    base: number,
    trim: number,
    yaw = 0,
    design: "diamonds" | "medallion" | "kilim" | "woven" = "diamonds",
  ) {
    const b = this.box.bind(this, part);
    this.at(x, 0, z, yaw, () => {
      b(0, 0.02, 0, w, 0.027, d, base);
      for (const sign of [-1, 1]) {
        b(0, 0.034, sign * (d / 2 - 0.103), w - 0.127, 0.009, 0.047, trim);
        b(sign * (w / 2 - 0.095), 0.034, 0, 0.047, 0.009, d - 0.14, trim);
        for (let i = 1; i < 19; i++)
          b(
            (i / 19 - 0.5) * w,
            0.021,
            sign * (d / 2 + 0.05),
            0.025,
            0.023,
            0.115,
            trim,
          );
      }
      if (design === "kilim") {
        for (let j = -3; j <= 3; j++) {
          const u = w * j * 0.117;
          b(u, 0.04, 0, 0.019, 0.01, d - 0.26, trim);
          for (let i = -1; i <= 1; i++) {
            const s = Math.min(w * 0.061, d * 0.093);
            b(
              u,
              0.048,
              d * i * 0.189,
              s,
              0.01,
              s,
              j % 2 ? this.theme.accent : trim,
              0,
              side / 2,
            );
          }
        }
      } else if (design === "medallion") {
        const r = Math.min(w, d) * 0.394;
        for (let i = 0; i < 5; i++) {
          const size = r * (1.171 - i * 0.243);
          for (const a of [0, side / 2])
            b(
              0,
              0.038 + i * 0.005,
              0,
              size,
              0.006,
              size,
              [trim, base, this.theme.accent, base, trim][i],
              0,
              a,
            );
        }
        for (let i = -1; i <= 1; i++) {
          for (const k of [-1, 1]) {
            b(
              w * 0.369 * k,
              0.039,
              d * 0.239 * i,
              r * 0.193,
              0.008,
              r * 0.193,
              trim,
              0,
              side / 2,
            );
            b(
              w * 0.39 * i,
              0.039,
              d * 0.349 * k,
              r * 0.093,
              0.008,
              r * 0.093,
              trim,
              0,
              side / 2,
            );
          }
        }
      } else if (design === "woven") {
        const spacing = Math.min(w, d) * 0.207;
        for (let i = -1; i <= 1; i++) {
          for (let j = -1; j <= 1; j++) {
            const u = w * 0.235 * i,
              v = d * 0.239 * j;
            b(u, 0.039, v, spacing, 0.009, spacing, trim, 0, side / 2);
            b(
              u,
              0.047,
              v,
              spacing - 0.068,
              0.009,
              spacing - 0.068,
              base,
              0,
              side / 2,
            );
          }
        }
      } else
        for (let i = -1; i <= 1; i++) {
          const r = Math.min(0.168 * w, 0.38 * d);
          b(w * 0.266 * i, 0.04, 0, r, 0.01, r, trim, 0, side / 2);
          b(
            w * 0.266 * i,
            0.047,
            0,
            r * 0.74,
            0.01,
            r * 0.74,
            base,
            0,
            side / 2,
          );
          b(
            w * 0.266 * i,
            0.055,
            0,
            r * 0.39,
            0.01,
            r * 0.39,
            trim,
            0,
            side / 2,
          );
        }
    });
  }

  mosaic(
    part: RoomPart,
    x: number,
    z: number,
    w: number,
    d: number,
    color: number,
    y = 0,
  ) {
    const b = this.box.bind(this, part);
    b(x, y + 0.022, z, w, 0.04, d, chalk);
    const n = Math.max(1, Math.round(w / 0.43)),
      m = Math.max(1, Math.round(d / 0.43));
    const s = Math.min(w / n, d / m) * 0.48;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        const u = x + w * ((i + 0.5) / n - 0.5),
          v = z + d * ((j + 0.5) / m - 0.5);
        b(u, y + 0.044, v, s, 0.008, s, color, 0, side / 2);
        b(u, y + 0.049, v, s, 0.008, s, color);
        b(
          u,
          y + 0.055,
          v,
          s * 0.51,
          0.008,
          s * 0.51,
          (i + j) % 2 ? this.theme.accent : porcelain,
          0,
          side / 2,
        );
      }
    }
  }

  bed(
    x: number,
    z: number,
    yaw: number,
    w: number,
    style:
      | "canopy"
      | "twins"
      | "cedar"
      | "daybed"
      | "island"
      | "fan"
      | "platform"
      | "drapes",
    y = 0,
  ) {
    const { cedar, tile, accent, silk, plaster } = this.theme;
    const b = this.box.bind(this, "bed");
    const l = this.box.bind(this, "linen");
    this.at(x, y, z, yaw, () => {
      const twin = style === "twins";
      const width = twin ? (w - 0.52) / 2 : w;
      const depth = style === "daybed" ? 1.41 : 2.29;
      for (const px of twin ? [-(width + 0.52) / 2, (width + 0.52) / 2] : [0]) {
        if (style === "cedar" || twin || style === "canopy") {
          this.arch("bed", px, 0.04, 0, width + 0.34, 2.4, 0.11, chalk);
          this.arch("bed", px, 0.1, 0.11, width + 0.17, 2.25, 0.04, cedar);
          this.arch("bed", px, 0.17, 0.15, width, 2.1, 0.04, tile);
          this.arch(
            "bed",
            px,
            0.19,
            0.19,
            width - 0.05,
            2.03,
            0.032,
            brass,
            0.037,
          );
          for (let i = -4; i <= 4; i++) {
            const h = 0.88 - Math.abs(i) * 0.12;
            b(
              px + i * width * 0.091,
              1.06 + h / 2,
              0.211,
              width * 0.043,
              h,
              0.035,
              i % 2 ? accent : brass,
            );
          }
        } else if (style === "fan") {
          for (let i = -5; i <= 5; i++) {
            const h = 1.95 - 0.026 * i * i;
            b(
              i * w * 0.092,
              h / 2,
              0.08,
              w * 0.09,
              h,
              0.175,
              i % 2 ? silk : accent,
              0.08,
            );
          }
        } else if (style === "island") {
          for (let i = -1; i <= 1; i++) {
            this.arch(
              "bed",
              i * w * 0.35,
              0.09,
              0,
              w * 0.37,
              1.9 - Math.abs(i) * 0.38,
              0.15,
              tile,
            );
            this.arch(
              "bed",
              i * w * 0.35,
              0.14,
              0.15,
              w * 0.35,
              1.78 - Math.abs(i) * 0.38,
              0.04,
              brass,
              0.03,
            );
          }
        } else {
          b(px, 0.79, 0.088, width + 0.22, 1.53, 0.16, cedar, 0.03);
          for (let i = 0; i < 15; i++)
            b(
              px + width * (i / 14 - 0.5),
              1.11,
              0.181,
              width * 0.049,
              0.71,
              0.043,
              accent,
            );
        }
        b(
          px,
          0.15,
          depth / 2 + 0.22,
          width - 0.14,
          0.28,
          depth - 0.08,
          ebony,
          0.025,
        );
        b(
          px,
          0.281,
          depth / 2 + 0.22,
          width + 0.11,
          0.146,
          depth + 0.11,
          cedar,
          0.035,
        );
        b(px, 0.464, depth / 2 + 0.22, width, 0.268, depth, chalk, 0.1);
        b(
          px,
          0.623,
          depth / 2 + 0.46,
          width + 0.034,
          0.185,
          depth - 0.33,
          porcelain,
          0.085,
        );
        const pillows = twin ? 1 : style === "daybed" ? 3 : 2;
        for (let i = 0; i < pillows; i++) {
          const dx = px + ((i + 0.5) / pillows - 0.5) * width;
          b(
            dx,
            0.802,
            0.57,
            (width / pillows) * 0.89,
            0.26,
            0.59,
            linen,
            0.122,
            0,
            0.41,
          );
          b(
            dx,
            0.893,
            0.82,
            (width / pillows) * 0.61,
            0.205,
            0.43,
            i % 2 ? accent : silk,
            0.098,
            0,
            0.68,
          );
        }
        const throwZ = depth - 0.058;
        l(px, 0.749, throwZ, width + 0.078, 0.095, 0.78, silk, 0.039);
        l(px, 0.495, throwZ + 0.359, width + 0.076, 0.536, 0.088, silk, 0.035);
        for (const sign of [-1, 1]) {
          l(
            px + sign * (width / 2 + 0.018),
            0.535,
            throwZ,
            0.075,
            0.465,
            0.769,
            silk,
            0.035,
          );
          for (const offset of [0.268, 0.325])
            l(
              px,
              0.8,
              throwZ + sign * offset,
              width + 0.03,
              0.008,
              0.027,
              accent,
            );
        }
        for (let i = 0; i < 7; i++)
          l(
            px + ((i - 3) * width) / 8,
            0.803,
            throwZ,
            width * 0.052,
            0.011,
            width * 0.052,
            porcelain,
            0,
            side / 2,
          );
        if (style === "daybed")
          for (const k of [-1, 1])
            b(
              (k * width) / 2,
              0.61,
              depth / 2 + 0.22,
              0.17,
              0.84,
              depth + 0.05,
              chalk,
              0.075,
            );
      }
      if (style === "canopy" || style === "drapes") {
        for (const sign of [-1, 1]) {
          const u = sign * (w / 2 + 0.11);
          for (const pz of [0.13, depth + 0.32]) {
            this.disk("bed", u, 1.32, pz, 0.046, 2.64, cedar, 8);
            for (const h of [0.22, 0.44, 2.2, 2.39, 2.62])
              this.disk("bed", u, h, pz, 0.08, 0.08, brass, 8);
            this.orb("bed", u, 2.72, pz, 0.074, 0.098, 0.074, brass);
            if (style === "drapes" || pz < 1)
              for (let i = 0; i < 4; i++)
                b(
                  u - sign * i * 0.069,
                  1.38,
                  pz + Math.sin(i) * 0.09,
                  0.11,
                  2.37,
                  0.08,
                  linen,
                  0.035,
                );
          }
          b(u, 2.51, depth / 2 + 0.22, 0.115, 0.16, depth + 0.34, cedar);
        }
        for (const pz of [0.13, depth + 0.32]) {
          b(0, 2.508, pz, w + 0.41, 0.16, 0.114, cedar);
          b(0, 2.56, pz + 0.057, w + 0.36, 0.023, 0.018, brass);
          if (style === "canopy") {
            for (let i = 0; i < 19; i++) {
              const dx = (i - 9) / 18;
              b(
                w * dx,
                2.421 - 0.63 * dx * dx,
                pz,
                w / 19,
                0.121 + 1.35 * dx * dx,
                0.096,
                cedar,
              );
              b(
                w * dx,
                2.332 - 1.28 * dx * dx,
                pz,
                0.05,
                0.05,
                0.055,
                brass,
                0,
                0,
                0,
                side / 2,
              );
            }
          }
        }
      }
      const first = twin ? -(width + 0.52) / 2 : 0;
      this.mark(
        "bed",
        first / 3,
        0.92,
        style === "daybed" ? 0.715 : 1.08,
        yaw ? -0.24 : 0.18,
      );
      this.mark(
        "linen",
        twin ? -first : -0.23 * w,
        0.78,
        depth,
        yaw ? -0.25 : 0.24,
      );
      for (const px of twin ? [0] : [-w / 2 - 0.396, w / 2 + 0.396]) {
        b(px, 0.284, 0.48, 0.427, 0.54, 0.43, cedar, 0.025);
        b(px, 0.561, 0.48, 0.47, 0.067, 0.49, plaster, 0.018);
        for (const py of [0.198, 0.408]) {
          b(px, py, 0.7, 0.365, 0.167, 0.021, accent);
          this.orb("bed", px, py, 0.731, 0.034, 0.034, 0.034, brass);
        }
        this.lamp("bed", px, 0.598, 0.48);
      }
    });
  }

  sofa(x: number, z: number, yaw: number, width: number, base: number, y = 0) {
    const { cedar, silk, tile, accent } = this.theme;
    const b = this.box.bind(this, "furniture");
    this.at(x, y, z, yaw, () => {
      b(0, 0.167, 0, width, 0.27, 0.846, cedar, 0.035);
      b(0, 0.478, -0.374, width, 0.84, 0.177, base, 0.062);
      b(0, 0.38, 0.055, width, 0.233, 0.775, base, 0.099);
      b(0, 0.25, 0.41, width - 0.085, 0.028, 0.05, brass);
      const n = Math.max(1, Math.floor(width / 0.55));
      for (let i = 0; i < n; i++) {
        const px = width * ((i + 0.5) / n - 0.5);
        b(
          px,
          0.7,
          -0.124,
          Math.min(0.5, width / n - 0.041),
          0.506,
          0.233,
          [silk, chalk, accent, tile][i % 4],
          0.096,
          0,
          -0.33,
          0.09 * (i % 2 ? 1 : -1),
        );
      }
    });
  }

  pouf(x: number, z: number, r = 0.35, color = clay) {
    this.vessel(
      "furniture",
      x,
      0.032,
      z,
      [
        [0, 0],
        [r * 0.87, 0],
        [r, 0.077],
        [r, 0.294],
        [r * 0.86, 0.383],
        [r * 0.55, 0.398],
        [0, 0.387],
      ],
      color,
      1,
      10,
    );
    this.disk("furniture", x, 0.318, z, r * 0.985, 0.022, brass, 10);
    this.disk("furniture", x, 0.399, z, r * 0.39, 0.019, this.theme.accent, 10);
  }

  tea(x: number, z: number, r = 0.48, y = 0) {
    const id = "furniture";
    this.at(x, y, z, 0, () => {
      this.disk(id, 0, 0.266, 0, r * 0.68, 0.47, this.theme.cedar, 8, 0.75);
      this.disk(id, 0, 0.506, 0, r, 0.082, brass, 18);
      this.disk(id, 0, 0.553, 0, r * 0.87, 0.021, this.theme.tile, 18);
      this.disk(id, 0, 0.571, 0, r * 0.69, 0.028, 0xdca953, 18);
      this.orb(id, -0.07, 0.67, 0, 0.11, 0.104, 0.11, brass);
      this.disk(id, -0.07, 0.772, 0, 0.085, 0.065, brass, 12, 0.27);
      this.rod(id, [-0.15, 0.672, 0], [-0.24, 0.742, 0], 0.022, brass);
      for (const dx of [0.09, 0.19]) {
        this.disk(id, dx, 0.639, 0.073, 0.036, 0.109, 0x985535, 10, 1.25);
        this.disk(id, dx, 0.69, 0.073, 0.046, 0.01, glow, 10);
      }
      this.mark(id, 0, 0.65, 0, 0.45);
    });
  }
}
