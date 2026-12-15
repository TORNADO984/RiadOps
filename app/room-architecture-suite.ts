import { Interior } from "./room-architecture-interior";
import {
  brass,
  glow,
  mirrorGlass,
  porcelain,
  side,
  water,
} from "./room-architecture";

type Bath = "plunge" | "shower" | "copper" | "hammam" | "oval" | "spa";

export class Suite extends Interior {
  mirrorYaw = 0;
  // Local rear edge is the plumbing wall. The vanity and partition can be
  // reversed independently of which wall carries the whole bathroom.
  bathroom(
    x: number,
    z: number,
    yaw: number,
    w: number,
    d: number,
    type: Bath,
    vanityRight = false,
    divider: "left" | "right" | "none" = "left",
  ) {
    const { tile, cedar, accent, plaster } = this.theme;
    const id = "bath";
    const b = this.box.bind(this, id);
    const ivory = 0xf6e6ce;
    const masonry = type === "hammam" || type === "spa";
    const shower = type === "shower";
    this.at(x, 0, z, yaw, () => {
      this.mosaic(id, w / 2, d / 2, w, d, tile);
      if (divider !== "none") {
        const dx = divider === "left" ? 0.044 : w - 0.044;
        const length = d * 0.78;
        b(dx, 0.65, length / 2, 0.14, 1.3, length, plaster);
        b(dx, 1.327, length / 2, 0.186, 0.095, length + 0.066, ivory);
        b(dx, 0.643, length / 2, 0.158, 1.19, length - 0.095, tile);
        for (let i = 0; i < 7; i++)
          for (let j = 0; j < 3; j++)
            b(
              dx,
              0.29 + j * 0.337,
              (length * (i + 0.5)) / 7,
              0.167,
              0.146,
              0.146,
              (i + j) % 2 ? accent : ivory,
              0,
              0,
              side / 2,
            );
      }
      const vx = vanityRight ? w - 0.69 : 0.69;
      const span = w - 1.46;
      const tx = vanityRight ? 0.105 + span / 2 : w - 0.105 - span / 2;
      const tz = d * (shower ? 0.367 : 0.528);
      const height = shower ? 2.49 : 1.28;
      b(tx, height / 2, 0.052, span, height, 0.098, tile);
      const cols = Math.max(4, Math.round(span / 0.205)),
        rows = Math.round(height / 0.215);
      for (let c = 0; c < cols; c++)
        for (let r = 0; r < rows; r++) {
          const px = tx + span * ((c + 0.5) / cols - 0.5);
          const py = (height * (r + 0.5)) / rows;
          const base = (c + r) % 2 === 0 ? tile : tile + 0x0a0a0a;
          b(
            px,
            py,
            0.102,
            span / cols - 0.009,
            height / rows - 0.01,
            0.02,
            r === rows - 2 ? accent : base,
          );
          if ((c + r) % 2 === 0)
            b(px, py, 0.117, 0.085, 0.085, 0.014, ivory, 0, 0, 0, side / 2);
        }
      b(tx, height + 0.026, 0.074, span + 0.066, 0.06, 0.2, ivory);
      if (shower) {
        b(tx, 0.086, tz, span, 0.067, d * 0.62, ivory, 0.025);
        b(tx, 0.124, tz, span - 0.139, 0.024, d * 0.62 - 0.153, 0xcdb294);
        this.disk(id, tx, 0.139, tz, 0.079, 0.013, brass, 8);
        this.disk(id, tx, 1.515, 0.189, 0.025, 1.41, brass, 8);
        this.rod(id, [tx, 2.22, 0.19], [tx, 2.22, 0.7], 0.024, brass);
        this.disk(id, tx, 2.166, 0.7, 0.207, 0.065, brass, 16, 0.45);
        for (const s of [-1, 1]) {
          this.disk(
            id,
            tx + s * 0.149,
            1.114,
            0.19,
            0.046,
            0.092,
            brass,
            12,
            1,
            true,
          );
          const px = tx + s * (span / 2 - 0.034);
          this.disk(id, px, 1.08, tz, 0.027, 2.14, brass, 8);
        }
        this.arch(id, tx, 0.092, tz, span, 2.317, 0.061, brass, 0.041);
      } else if (masonry) {
        const r = Math.min(span * 0.469, d * 0.393);
        this.vessel(
          id,
          tx,
          0.064,
          tz,
          [
            [0, 0],
            [r, 0],
            [r, 0.55],
            [r - 0.13, 0.55],
            [r - 0.13, 0.19],
            [0, 0.19],
          ],
          tile,
          1,
          type === "spa" ? 32 : 12,
        );
        this.vessel(
          id,
          tx,
          0.57,
          tz,
          [
            [r - 0.148, 0],
            [r + 0.03, 0],
            [r + 0.03, 0.097],
            [r - 0.148, 0.097],
            [r - 0.148, 0],
          ],
          ivory,
          1,
          32,
        );
        this.disk(id, tx, 0.543, tz, r - 0.135, 0.025, water, 32);
        for (let i = 0; i < 24; i++) {
          const v = (i * Math.PI) / 12;
          b(
            tx + (r - 0.026) * Math.sin(v),
            0.379,
            tz + (r - 0.026) * Math.cos(v),
            0.098,
            0.314,
            0.084,
            i % 2 ? accent : ivory,
            0,
            v,
          );
        }
        if (type === "spa") {
          for (let i = 0; i < 18; i++) {
            const v = i * 2.4;
            const dist = r * (0.33 + 0.44 * this.random());
            this.orb(
              id,
              tx + dist * Math.sin(v),
              0.557,
              tz + dist * Math.cos(v),
              0.072,
              0.026,
              0.068,
              0xb5e1d7,
            );
          }
        }
      } else if (type === "plunge") {
        const tw = span * 0.924,
          td = d * 0.617;
        b(tx, 0.314, tz, tw, 0.494, td, tile, 0.057);
        b(tx, 0.561, tz, tw - 0.14, 0.044, td - 0.14, water);
        for (const s of [-1, 1]) {
          b(
            tx,
            0.598,
            tz + s * (td / 2 - 0.043),
            tw + 0.09,
            0.159,
            0.163,
            ivory,
            0.038,
          );
          b(
            tx + s * (tw / 2 - 0.043),
            0.598,
            tz,
            0.162,
            0.159,
            td - 0.21,
            ivory,
            0.034,
          );
          for (let i = 0; i < 9; i++)
            b(
              tx + ((i - 4) * tw) / 10,
              0.315,
              tz + (s * td) / 2,
              0.13,
              0.13,
              0.02,
              accent,
              0,
              0,
              0,
              side / 2,
            );
        }
      } else {
        const r = Math.min(0.597, span * 0.291);
        const stretch = (span * 0.462) / r;
        this.vessel(
          id,
          tx,
          0.066,
          tz,
          [
            [0, 0],
            [r * 0.63, 0],
            [r * 0.88, 0.17],
            [r, 0.57],
            [r * 0.995, 0.63],
            [r * 0.89, 0.63],
            [r * 0.83, 0.26],
            [r * 0.65, 0.115],
            [0, 0.115],
          ],
          type === "copper" ? 0xb46844 : porcelain,
          stretch,
          32,
        );
        this.vessel(
          id,
          tx,
          0.604,
          tz,
          [
            [0, 0],
            [r * 0.9, 0],
            [r * 0.89, 0.032],
            [0, 0.032],
          ],
          0x79bbba,
          stretch,
          32,
        );
        this.vessel(
          id,
          tx,
          0.663,
          tz,
          [
            [r * 0.994, 0],
            [r * 1.019, 0],
            [r * 1.019, 0.04],
            [r * 0.87, 0.04],
            [r * 0.87, 0],
          ],
          type === "copper" ? brass : ivory,
          stretch,
          32,
        );
      }
      if (!shower) {
        const tap =
          tz -
          (masonry
            ? Math.min(span * 0.469, d * 0.393)
            : type === "plunge"
              ? d * 0.308
              : 0.62) -
          0.04;
        this.disk(id, tx, 0.535, tap, 0.034, 0.915, brass, 10);
        this.rod(id, [tx, 0.985, tap], [tx, 0.985, tap + 0.287], 0.035, brass);
        this.disk(id, tx, 0.934, tap + 0.287, 0.035, 0.136, brass, 10);
      }
      b(vx, 0.405, 0.45, 1.058, 0.672, 0.618, cedar, 0.033);
      b(vx, 0.757, 0.454, 1.121, 0.084, 0.706, ivory, 0.026);
      for (let i = -4; i <= 4; i++)
        b(vx + 0.111 * i, 0.428, 0.775, 0.068, 0.487, 0.054, accent);
      this.vessel(
        id,
        vx,
        0.795,
        0.482,
        [
          [0, 0],
          [0.154, 0],
          [0.267, 0.111],
          [0.276, 0.18],
          [0.241, 0.18],
          [0.193, 0.086],
          [0.123, 0.031],
          [0, 0.031],
        ],
        porcelain,
        1.187,
        18,
      );
      this.disk(id, vx, 0.949, 0.181, 0.026, 0.299, brass, 8);
      this.rod(id, [vx, 1.077, 0.177], [vx, 1.077, 0.368], 0.027, brass);
      const mirror = "mirror";
      this.mirrorYaw = yaw;
      if (shower || type === "oval" || type === "spa") {
        this.arch(mirror, vx, 1.138, 0.047, 0.985, 1.382, 0.072, brass);
        this.arch(mirror, vx, 1.211, 0.12, 0.843, 1.223, 0.035, mirrorGlass);
        this.arch(
          mirror,
          vx,
          1.252,
          0.157,
          0.763,
          1.132,
          0.019,
          0xe7eded,
          0.016,
        );
      } else {
        const sides = type === "hammam" ? 8 : 32;
        this.disk(
          mirror,
          vx,
          1.737,
          0.083,
          0.534,
          0.097,
          brass,
          sides,
          1,
          true,
        );
        this.disk(
          mirror,
          vx,
          1.737,
          0.142,
          0.447,
          0.037,
          mirrorGlass,
          sides,
          1,
          true,
        );
        for (let i = 0; i < 16; i++) {
          const a = (i * Math.PI) / 8;
          this.orb(
            mirror,
            vx + Math.sin(a) * 0.48,
            1.737 + Math.cos(a) * 0.48,
            0.134,
            0.019,
            0.019,
            0.019,
            ivory,
          );
        }
      }
      this.box(
        mirror,
        vx - 0.061,
        1.81,
        0.166,
        0.044,
        0.527,
        0.011,
        0xe3eeea,
        0,
        0,
        0,
        -0.48,
      );
      this.box(
        mirror,
        vx + 0.063,
        1.76,
        0.166,
        0.018,
        0.358,
        0.011,
        0xe3eeea,
        0,
        0,
        0,
        -0.48,
      );
      this.mark("mirror", vx, 1.747, 0.179, vanityRight ? -0.22 : 0.22);
      this.mark(
        "bath",
        tx,
        shower ? 1.186 : 0.694,
        tz,
        vanityRight ? 0.15 : -0.1,
      );
      this.lamp(
        "bath",
        vx + (vanityRight ? -0.418 : 0.418),
        0.801,
        0.445,
        0.077,
      );
    });
  }

  pergola(x: number, z: number, w: number, d: number) {
    const id = "terrace";
    const { cedar } = this.theme;
    this.at(x, 0, z, 0, () => {
      for (const i of [-1, 1]) {
        this.box(id, (i * w) / 2, 2.635, 0, 0.115, 0.144, d + 0.3, cedar);
        this.box(id, 0, 2.575, (i * d) / 2, w + 0.3, 0.163, 0.132, cedar);
        for (const j of [-1, 1]) {
          this.box(
            id,
            (i * w) / 2,
            1.31,
            (j * d) / 2,
            0.112,
            2.62,
            0.112,
            cedar,
          );
          this.box(
            id,
            (i * w) / 2,
            0.25,
            (j * d) / 2,
            0.19,
            0.5,
            0.19,
            porcelain,
          );
          this.box(
            id,
            (i * w) / 2,
            2.421,
            (j * d) / 2,
            0.19,
            0.15,
            0.19,
            brass,
          );
        }
      }
      for (let i = -4; i <= 4; i++)
        this.box(id, 0, 2.74, (i * d) / 9, w + 0.39, 0.087, 0.087, cedar);
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          this.box(
            id,
            s * (w / 2 - 0.09 - i * 0.075),
            1.358,
            d / 2 + Math.sin(i) * 0.082,
            0.12,
            2.305,
            0.076,
            porcelain,
            0.029,
          );
    });
  }

  parasol(x: number, z: number, r: number) {
    const id = "terrace";
    this.disk(id, x, 0.077, z, 0.315, 0.11, 0xcbad8d, 8);
    this.disk(id, x, 1.31, z, 0.043, 2.62, this.theme.cedar, 8);
    this.disk(id, x, 2.302, z, r, 0.515, porcelain, 12, 0.06);
    this.disk(id, x, 2.02, z, r, 0.112, 0xe2c098, 12);
    this.disk(id, x, 2.612, z, 0.098, 0.134, brass, 10);
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      this.rod(
        id,
        [x, 2.607, z],
        [x + r * Math.sin(a), 2.03, z + r * Math.cos(a)],
        0.017,
        0xdcbb86,
      );
    }
  }

  pavedGarden(x: number, z: number, w: number, d: number) {
    this.mosaic("terrace", x, z, w, d, this.theme.tile);
    this.mark("terrace", x, 0.65, z, 0.36);
  }

  fountain(x: number, z: number, radius: number) {
    const id = "terrace";
    const { tile } = this.theme;
    this.at(x, 0.069, z, 0, () => {
      for (const yaw of [0, side / 2]) {
        this.box(
          id,
          0,
          0.088,
          0,
          radius * 1.426,
          0.177,
          radius * 1.426,
          tile,
          0,
          yaw,
        );
        this.box(
          id,
          0,
          0.201,
          0,
          radius * 1.48,
          0.077,
          radius * 1.48,
          porcelain,
          0,
          yaw,
        );
        this.box(
          id,
          0,
          0.247,
          0,
          radius * 1.234,
          0.019,
          radius * 1.234,
          water,
          0,
          yaw,
        );
      }
      this.vessel(
        id,
        0,
        0.249,
        0,
        [
          [0, 0],
          [0.157, 0],
          [0.061, 0.227],
          [0.089, 0.356],
          [0.296, 0.427],
          [0.296, 0.539],
          [0.248, 0.538],
          [0.214, 0.456],
          [0, 0.456],
        ],
        porcelain,
      );
      this.disk(id, 0, 0.761, 0, 0.254, 0.026, water);
      this.disk(id, 0, 0.792, 0, 0.09, 0.094, brass);
      this.orb(id, 0, 0.849, 0, 0.067, 0.084, 0.067, brass);
    });
  }

  niche(x: number, z: number, yaw: number, w: number, base: number) {
    const id = "walls";
    this.at(x, base, z, yaw, () => {
      this.arch(id, 0, 0, 0.14, w, 1.581, 0.056, porcelain);
      this.arch(id, 0, 0.062, 0.199, w - 0.151, 1.414, 0.044, this.theme.tile);
      this.arch(id, 0, 0.105, 0.245, w - 0.216, 1.317, 0.027, brass, 0.026);
      this.box(id, 0, 0.056, 0.289, w, 0.088, 0.432, porcelain, 0.019);
      this.vessel(
        id,
        -0.139,
        0.105,
        0.35,
        [
          [0, 0],
          [0.082, 0],
          [0.132, 0.171],
          [0.037, 0.298],
          [0.043, 0.428],
          [0.057, 0.436],
          [0.047, 0.445],
          [0.03, 0.427],
        ],
        this.theme.accent,
      );
      this.lamp(id, 0.166, 0.105, 0.354, 0.094);
    });
  }

  pool(x: number, z: number, w: number, d: number) {
    const id = "terrace";
    const b = this.box.bind(this, id);
    this.at(x, 0, z, 0, () => {
      b(0, 0.191, 0, w, 0.38, d, 0x247b76);
      b(0, 0.387, 0, w - 0.172, 0.055, d - 0.172, water);
      for (let i = 0; i < 35; i++)
        b(
          (this.random() - 0.5) * (w - 0.881),
          0.418,
          (this.random() - 0.5) * (d - 0.62),
          0.138 + this.random() * 0.354,
          0.008,
          0.03 + this.random() * 0.056,
          i % 2 ? 0x79cdc7 : 0x3aaba7,
          0,
          this.random() * 0.3,
        );
      for (const sign of [-1, 1]) {
        b(0, 0.426, (sign * d) / 2, w + 0.33, 0.154, 0.34, porcelain, 0.028);
        b((sign * w) / 2, 0.426, 0, 0.34, 0.154, d - 0.33, porcelain, 0.028);
      }
      for (let i = 0; i < 20; i++)
        b(
          ((i - 9.5) * w) / 20,
          0.192,
          d / 2,
          0.144,
          0.144,
          0.022,
          0x9aded5,
          0,
          0,
          0,
          side / 2,
        );
      this.mark(id, 0, 0.48, 0, 0.47);
    });
  }

  chaise(x: number, z: number, yaw: number) {
    const b = this.box.bind(this, "terrace");
    this.at(x, 0, z, yaw, () => {
      for (const s of [-1, 1])
        for (const k of [-1, 1])
          b(s * 0.315, 0.126, k * 0.782, 0.083, 0.25, 0.082, this.theme.cedar);
      b(0, 0.279, 0, 0.788, 0.1, 1.987, this.theme.cedar);
      b(0, 0.401, 0.345, 0.764, 0.151, 1.367, porcelain, 0.065);
      b(0, 0.58, -0.647, 0.764, 0.15, 0.755, porcelain, 0.068, 0, 0.54);
      b(0, 0.739, -0.722, 0.623, 0.157, 0.352, this.theme.silk, 0.069, 0, 0.54);
      b(0, 0.49, 0.695, 0.792, 0.065, 0.34, this.theme.silk, 0.03);
    });
  }

  fireplace(x: number, z: number) {
    const id = "walls";
    const b = this.box.bind(this, id);
    this.at(x, 0, z, 0, () => {
      b(0, 1.346, 0.195, 1.74, 2.69, 0.389, porcelain, 0.051);
      b(0, 0.108, 0.339, 2.114, 0.214, 0.775, this.theme.cedar, 0.05);
      this.arch(id, 0, 0.174, 0.391, 1.372, 1.143, 0.092, 0x462d24);
      this.arch(id, 0, 0.175, 0.48, 1.439, 1.211, 0.059, brass, 0.06);
      b(0, 1.501, 0.309, 2.036, 0.136, 0.655, this.theme.cedar, 0.026);
      this.disk(id, 0, 2.119, 0.391, 0.411, 0.097, brass, 12, 1, true);
      this.disk(id, 0, 2.119, 0.451, 0.33, 0.061, this.theme.tile, 12, 1, true);
      for (let i = -3; i <= 3; i++)
        this.orb(
          id,
          i * 0.118,
          0.414,
          0.534,
          0.073,
          0.149 + 0.187 * this.random(),
          0.073,
          i % 2 ? glow : 0xd55422,
        );
      this.lamp(id, -0.64, 1.572, 0.467, 0.087);
      this.lamp(id, 0.64, 1.572, 0.467, 0.087);
    });
  }

  dining(x: number, z: number) {
    const id = "terrace";
    const b = this.box.bind(this, id);
    this.at(x, 0, z, 0, () => {
      b(0, 0.809, 0, 2.551, 0.125, 1.172, this.theme.cedar, 0.053);
      for (const sign of [-1, 1]) {
        for (const j of [-1, 1])
          b(
            j * 1.118,
            0.399,
            sign * 0.431,
            0.142,
            0.808,
            0.113,
            this.theme.cedar,
          );
        for (const j of [-1, 0, 1]) {
          const px = j * 0.81;
          this.disk(id, px, 0.254, sign * 0.901, 0.214, 0.432, 0x836045, 8);
          b(px, 0.454, sign * 0.901, 0.538, 0.163, 0.533, porcelain, 0.05);
          b(
            px,
            0.716,
            sign * 1.14,
            0.538,
            0.713,
            0.111,
            this.theme.accent,
            0.045,
          );
          this.disk(id, px, 0.89, sign * 0.289, 0.205, 0.059, porcelain, 16);
          this.disk(
            id,
            px,
            0.924,
            sign * 0.289,
            0.146,
            0.011,
            this.theme.tile,
            16,
          );
        }
      }
      this.lamp(id, 0, 0.879, 0, 0.115);
      this.mark(id, 0, 0.939, 0, 0.467);
    });
  }
}
