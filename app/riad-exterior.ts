import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { Masonry } from "./riad-exterior-masonry";
import { palace } from "./riad-exterior-palace";
import { garden, surroundings } from "./riad-exterior-garden";

// The low viewpoint is inside the courtyard. As the camera rises, pull
// back above the arcades to show the complete footprint and roof terraces.
export function fitExteriorCamera(
  camera: THREE.PerspectiveCamera,
  aspect: number,
  angle: number,
  elevation: number,
  zoom: number,
) {
  const lift = THREE.MathUtils.smoothstep(elevation, 0.27, 0.56);
  // First rise over the courtyard palms before backing out past the gate.
  const clearance =
    7.8 * THREE.MathUtils.smoothstep(elevation, 0.144, 0.37) * (1 - lift);
  const narrow = 1 - THREE.MathUtils.smoothstep(aspect, 0.99, 2.455);
  const yaw = THREE.MathUtils.lerp(
    THREE.MathUtils.clamp(angle, -0.605, 0.605),
    angle,
    lift,
  );
  const radius = THREE.MathUtils.lerp(14.538, 46.2 + narrow * 4.8, lift);
  const offset = radius * Math.cos(elevation);
  const targetY = THREE.MathUtils.lerp(3.54, 1.52, lift);
  camera.position.set(
    Math.sin(yaw) * offset,
    THREE.MathUtils.lerp(0.495, 2.71, lift) +
      radius * Math.sin(elevation) +
      clearance,
    Math.cos(yaw) * offset - 2.589,
  );
  camera.aspect = aspect;
  camera.fov = THREE.MathUtils.lerp(
    Math.max(36.25, 2 * THREE.MathUtils.radToDeg(Math.atan(0.73 / aspect))),
    Math.max(35.2, 2 * THREE.MathUtils.radToDeg(Math.atan(0.357 / aspect))),
    lift,
  );
  camera.zoom = zoom;
  camera.near = 0.12;
  camera.far = 238;
  camera.lookAt(0, targetY, -2.589);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}

function reflectingPool() {
  // Use the actual arcade and palms in a second, clipped render pass.
  // Distort the reflected rays with two scales of ripples in pool space.
  const pool = new Reflector(new THREE.PlaneGeometry(9.198, 17.396), {
    multisample: 0,
    textureWidth: 768,
    textureHeight: 412,
    clipBias: 0.002,
    shader: {
      name: "Courtyard pool",
      uniforms: {
        textureMatrix: { value: null },
        tDiffuse: { value: null },
        color: { value: null },
      },
      vertexShader: `
        uniform mat4 textureMatrix;
        varying vec4 reflected;
        varying vec3 point;
        void main() {
          point=(modelMatrix*vec4(position,1.)).xyz;
          reflected=textureMatrix*vec4(position,1.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        uniform sampler2D tDiffuse;
        varying vec4 reflected;
        varying vec3 point;
        void main(){
          vec2 p=point.xz;
          vec3 eye=normalize(cameraPosition-point);
          vec2 warp=vec2(
            sin(p.x*5.7+p.y*11.+sin(p.y*24.)) + .34*sin(dot(p,vec2(-36.,23.))),
            .58*cos(p.y*18.4+.84*sin(p.x*9.6)) + .48*sin(p.y*37.2+p.x*4.4) + .23*sin(p.y*64.-p.x*17.2)
          );
          vec2 uv=reflected.xy/reflected.w+warp*vec2(.0038,.0148);
          vec3 mirror=texture2D(tDiffuse,uv).rgb;
          vec2 t=fract((p+.048*warp)*5.);
          float grout=smoothstep(.022,.073,min(min(t.x,1.-t.x),min(t.y,1.-t.y)));
          float light=sin(11.*p.x+warp.y)+cos(8.*p.y+1.44*warp.x);
          vec3 bottom=vec3(.005,.286,.224)*(.85+.13*grout+.08*warp.y)
            +vec3(.133,.349,.257)*pow(max(0.,1.-abs(light)),5.);
          float edge=min(4.45-abs(p.x),8.5-abs(p.y-1.5));
          bottom*=.69+.31*smoothstep(.0,.485,edge);
          float fresnel=.09+.907*pow(1.-clamp(eye.y,0.,1.),2.);
          vec3 water=mix(bottom,mirror*vec3(.738,.921,.784),fresnel);
          water+=vec3(.418,.47,.365)*smoothstep(1.055,1.294,warp.y);
          gl_FragColor=vec4(water,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
    },
  });
  pool.position.set(0, 0.008, 1.5);
  pool.rotation.x = -Math.PI / 2;
  pool.userData.destination = "Patio";
  return pool;
}

// Fixed, world-scale material detail keeps the relief aligned across bays.
function finishes(material: THREE.MeshStandardMaterial) {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      "varying vec3 masonry;\n" +
      shader.vertexShader.replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\n masonry=position;",
      );
    shader.fragmentShader =
      "varying vec3 masonry;\n" +
      shader.fragmentShader.replace(
        "#include <color_fragment>",
        `
      #include <color_fragment>
      vec3 key=fract(masonry*vec3(193.362,302.792,148.863));
      float grain=fract(31. * dot(key,key.yzx))-.5;
      diffuseColor.rgb*=1.+.127*grain;
      float side=abs(masonry.x);
      float recess=max(side-10.741,-masonry.z-9.5);
      if(masonry.y<7.83 && masonry.z<6.79) {
        // Darken recessed passageways under the eaves. Keep the outer
        // facades in sunlight when orbiting around the whole property.
        float depth=smoothstep(-.064,1.83,recess)*(1.-smoothstep(3.8,5.7,recess));
        diffuseColor.rgb*=1.-.349*depth;
      }
      if(abs(masonry.y-.0325)<.0007) {
        vec2 pos=masonry.xz / .791;
        vec2 g=abs(fract(pos)-.5);
        float grout=smoothstep(.481,.504,max(g.x,g.y));
        diffuseColor.rgb*=.916 + .127*fract(dot(floor(pos),vec2(.372,.473))) - .276*grout;
        // Short-range contact shadows ground the four sets of sunbeds
        // and the pair of urns even in the shade of the arcade.
        vec2 chaise=vec2(side-6.664,min(abs(masonry.z-2.21),abs(masonry.z+3.923)));
        float shade=length(chaise*vec2(.825,.713));
        float urn=length(vec2(side-4.576,masonry.z+8.249));
        diffuseColor.rgb*=.47+.53*smoothstep(.198,1.364,min(shade,urn*1.744));
      }
      // Repeat a small carved eight-point motif in the warm plaster.
      if(distance(vColor.rgb,vec3(.78354,.42869,.21586))<.007) {
        vec2 uv=vec2(masonry.x+masonry.z,masonry.y)*3.755;
        vec2 q=abs(fract(uv)-.5);
        float d=min(max(q.x,q.y),.7071*(q.x+q.y));
        float groove=1.-smoothstep(.018,.082,abs(d-.354));
        diffuseColor.rgb*=1.193-.337*groove;
      }
      if(distance(vColor.rgb,vec3(.020,.0368,.041))<.005){
        float sky=smoothstep(0.,3.2,mod(masonry.y,4.158));
        diffuseColor.rgb+=vec3(.049,.101,.122)*sky;
      }
      if(distance(vColor.rgb,vec3(1.,.48515,.05613))<.01)
        totalEmissiveRadiance=vec3(1.85,.596,.064);
    `,
      );
  };
}

export function makeExterior() {
  const scene = new THREE.Scene();
  const model = new THREE.Group();
  scene.add(model);
  const masonry = new Masonry();
  palace(masonry);
  garden(masonry);
  const main = masonry.finish(model);
  finishes(main);

  // Surrounds are kept outside the visitor's raycast group.
  const distance = new THREE.Group();
  surroundings(masonry);
  const city = masonry.finish(distance);
  for (const child of distance.children) child.castShadow = false;
  scene.add(distance);
  const pool = reflectingPool();
  model.add(pool);
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(170, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      uniforms: { night: { value: 0 } },
      depthWrite: false,
      toneMapped: false,
      vertexShader: `
        varying vec3 ray;
        void main(){
          ray=position-cameraPosition;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        uniform float night;
        varying vec3 ray;
        void main(){
          vec3 d=normalize(ray);
          vec3 sky=mix(vec3(.91,.854,.706),vec3(.182,.503,.963),smoothstep(-.109,.535,d.y));
          gl_FragColor=vec4(mix(sky,mix(vec3(.05,.068,.16),vec3(.003,.007,.026),smoothstep(0.,.64,d.y)),night),1.);
          #include <colorspace_fragment>
        }
      `,
    }),
  );
  sky.name = "nour-sky";
  scene.add(sky);
  scene.fog = new THREE.Fog(0xf4e4ce, 39, 112);
  const sun = new THREE.DirectionalLight(0xffdfae, 3.526);
  sun.position.set(-12, 22, 18);
  sun.target.position.set(0, 2, -3.256);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -21,
    right: 21,
    top: 21,
    bottom: -21,
    near: 1,
    far: 64,
  });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00016;
  sun.shadow.normalBias = 0.016;
  sun.shadow.radius = 1.423;
  sun.shadow.autoUpdate = false;
  sun.shadow.needsUpdate = true;
  const bounce = new THREE.DirectionalLight(0xffe9d8, 0.485);
  bounce.position.set(8, 4, -1);
  scene.add(
    sun,
    sun.target,
    bounce,
    new THREE.HemisphereLight(0xfff9f3, 0xc79370, 1.632),
  );
  return {
    scene,
    model,
    cleanup() {
      scene.traverse((child) => {
        if (child instanceof THREE.Mesh) child.geometry.dispose();
      });
      main.dispose();
      city.dispose();
      sky.material.dispose();
      pool.dispose();
      sun.shadow.dispose();
    },
  };
}
