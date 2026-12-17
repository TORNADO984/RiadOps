import * as THREE from "three";
import { isNight, onLight } from "./daylight";

// Keep camera state and shadow maps when the guest switches lighting.
export function sceneLight(
  scene: THREE.Scene,
  draw: () => void,
  anchors?: THREE.Vector3[],
) {
  const direct = scene.children.filter(
    (c): c is THREE.DirectionalLight => c instanceof THREE.DirectionalLight,
  );
  const ambient = scene.children.find(
    (c) => c instanceof THREE.HemisphereLight,
  ) as THREE.HemisphereLight;
  const exterior = scene.children.find((c) => c.name === "nour-sky") as
    THREE.Mesh<THREE.SphereGeometry, THREE.ShaderMaterial> | undefined;
  const sources =
    anchors ??
    (exterior
      ? [
          [-8, 3, 0],
          [8, 3, 0],
          [0, 3, -9],
          [0, 6, -9],
          [-12, 10, 0],
          [12, 10, 0],
        ].map((v) => new THREE.Vector3(...v))
      : [new THREE.Vector3(-3, 3, 0), new THREE.Vector3(3, 3, 0)]);
  const lamps = sources.map((p, i) => {
    const bulb = new THREE.PointLight(
      i % 2 ? 0xffb66b : 0xffcc85,
      0,
      exterior ? 13 : 6,
    );
    bulb.position.copy(p);
    scene.add(bulb);
    return bulb;
  });
  function update() {
    const dark = isNight();
    ambient.color.set(dark ? 0x879fff : 0xfff7e6);
    ambient.groundColor.set(dark ? 0x7d5260 : 0xb68b72);
    ambient.intensity = dark ? 0.52 : 1.95;
    direct.forEach((light, i) => {
      light.color.set(
        dark ? (i ? 0x9dbbff : 0x91adff) : i ? 0xffefd8 : 0xffd29b,
      );
      light.intensity = dark
        ? i
          ? 0.19
          : 0.55
        : i
          ? 0.61
          : exterior
            ? 3.32
            : 2.46;
    });
    lamps.forEach(
      (l) =>
        (l.intensity = dark
          ? exterior
            ? 83
            : anchors && anchors.length > 3
              ? 23
              : 6
          : 0),
    );
    if (exterior) exterior.material.uniforms.night.value = dark ? 1 : 0;
    if (scene.fog) scene.fog.color.set(dark ? 0x101a39 : 0xf6e1c8);
    if (scene.background instanceof THREE.Color)
      scene.background.set(dark ? 0x101a39 : 0xb5ddff);
    draw();
  }
  update();
  return onLight(update);
}
