import * as THREE from "three";

// Work in linear light. The secondary panoramas use warm reflected light
// around the sconces, and cool skylight in the openings and on the roof.
export function panoramaMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: {
      photo: { value: null },
      night: { value: false },
      outdoor: { value: false },
      detail: { value: false },
    },
    vertexShader: `
    varying vec2 coords;
    void main(){
      coords=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    uniform sampler2D photo;
    uniform bool night, outdoor, detail;
    varying vec2 coords;
    float glow(vec2 uv,vec2 lamp){
      vec2 dist=(uv-lamp)*vec2(1.9,1.);
      return exp(-31.*dot(dist,dist));
    }
    void main(){
      vec2 uv=coords;
      if(detail){
        uv.x-=.076*sin(6.283185*uv.x);
        uv.y-=.062*sin(6.283185*uv.y);
      }
      // A narrow feather at the rear softens the join on generated panoramas.
      float edge=min(uv.x,1.-uv.x);
      vec3 base=texture2D(photo,uv).rgb;
      if(edge<.018){
        vec3 other=texture2D(photo,vec2(1.-uv.x,uv.y)).rgb;
        base=mix(base,other,.5*(1.-smoothstep(0.,.018,edge)));
      }
      vec3 color=base;
      if(night){
        float lamp=glow(uv,vec2(.19,.52))+glow(uv,vec2(.78,.54))+.92*glow(uv,vec2(.49,.4));
        float warm=smoothstep(.04,.28,base.r-base.b);
        float highlight=smoothstep(.42,.96,base.r)*warm;
        float light=dot(base,vec3(.2126,.7152,.0722));
        float sky=smoothstep(.24,.85,light)*smoothstep(.36,.72,uv.y);
        vec3 moon=mix(base,vec3(light),.5)*vec3(.072,.13,.29);
        vec3 brass=base*vec3(.95,.51,.18)*(lamp*(.56+.52*warm)+highlight*1.6);
        color=moon+brass+vec3(.004,.006,.018);
        if(detail && !outdoor)color+=base*vec3(.14,.085,.055);
        if(outdoor)color=mix(color,vec3(.013,.036,.12)*(.4+light),sky);
      }else if(detail){
        color=base*vec3(1.08,1.046,1.0);
      }
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`,
  });
}
