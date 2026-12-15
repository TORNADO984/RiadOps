import * as THREE from "three";
import { plans } from "./room-architecture-plans";
import { planFor, type makeRoom } from "./room-scene";

export const eyeHeight = 1.7;
type Spot = [number, number, number?];
// Standing positions in plan metres, measured from the back left.
// Bedroom, bathroom, salon and private garden or window.
const paths: [Spot, Spot, Spot, Spot][] = [
  [
    [3.36, 4.18],
    [6.25, 3.32],
    [3.87, 5.55],
    [2.3, 5.5],
  ],
  [
    [4.14, 4.42],
    [1.87, 2.99],
    [3.74, 4.29],
    [2.94, 3.52],
  ],
  [
    [3.72, 2.83],
    [6.25, 3.49],
    [6.3, 7.03],
    [3.49, 4.41],
  ],
  [
    [2.89, 5.92],
    [1.45, 3.07],
    [2.32, 3.64],
    [3.41, 3.1],
  ],
  [
    [4.55, 5.94],
    [3.6, 3.1],
    [6.69, 4.26],
    [6.36, 1.05],
  ],
  [
    [3.36, 2.59],
    [3.48, 4.83],
    [3.65, 4.38],
    [3.07, 2.24],
  ],
  [
    [3.56, 3.38],
    [6.03, 3.08],
    [4.18, 4.09],
    [3.84, 2.41],
  ],
  [
    [6.15, 3.49, 0.446],
    [3.69, 5.71],
    [3.3, 4.09],
    [6.13, 4.9],
  ],
  [
    [3.47, 2.97],
    [2.94, 5.39],
    [3.36, 6.05],
    [3.92, 2.68],
  ],
  [
    [3.39, 4.26],
    [1.91, 2.56],
    [5.68, 4.12],
    [6.08, 4.37],
  ],
  [
    [6.02, 4.63],
    [11.77, 3.87],
    [3.19, 4.98],
    [6.71, 5.08, 0.08],
  ],
  [
    [4.81, 4.29],
    [5.78, 4.28],
    [8.55, 5.8],
    [7.11, 7.15],
  ],
];
export const courtyardStops = [
  { name: "Entrée", ar: "المدخل", eye: [0, 0, 10.82], look: [0, 3.72, -9] },
  { name: "Piscine", ar: "المسبح", eye: [-5.04, 0, 3.4], look: [4, 2, -3] },
  { name: "Galerie", ar: "الرواق", eye: [0, 0, -8.54], look: [0, 1, 7] },
  {
    name: "Premier étage",
    ar: "الطابق الأول",
    eye: [-11.58, 4.14, 2.76],
    look: [0, 1, 0],
  },
  {
    name: "Toit-terrasse",
    ar: "السطح",
    eye: [11.25, 8, -6.45],
    look: [-2, 2, -2],
  },
] as const;

export function viewpoint(
  id: string,
  room: ReturnType<typeof makeRoom> | undefined,
  index: number,
) {
  if (!room) {
    const { eye, look } = courtyardStops[index];
    return {
      eye: new THREE.Vector3(eye[0], eye[1] + eyeHeight, eye[2]),
      look: new THREE.Vector3(...look),
    };
  }
  const plan = planFor(id);
  const [x, z, y = 0] = paths[plans.indexOf(plan)][index === 4 ? 1 : index];
  const target =
    room.targets[
      (["bed", "bath", "furniture", "terrace", "mirror"] as const)[index]
    ];
  return {
    eye: new THREE.Vector3(
      x - plan.width / 2,
      y + eyeHeight,
      z - plan.depth / 2,
    ),
    look: target,
  };
}
