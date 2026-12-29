// Miniature-model focus: blur by distance from the focal point, plus soft tilt-shift edges.
// Follows the depth-of-field pass in Paper Terrain by Alexander Chen (MIT).
import * as THREE from './vendor/three.module.min.js';

export function tiltShift(renderer, { maxBlur = 13 } = {}) {
  const size = new THREE.Vector2();
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  target.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const uniforms = {
    tColor: { value: target.texture }, tDepth: { value: target.depthTexture },
    uTexel: { value: new THREE.Vector2() }, uCentre: { value: new THREE.Vector2(.5, .5) },
    uNear: { value: .1 }, uFar: { value: 100 }, uFocus: { value: 10 }, uAmount: { value: 1 }, uMaxPx: { value: maxBlur },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, blending: THREE.NoBlending, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `
      #include <packing>
      uniform sampler2D tColor, tDepth; uniform vec2 uTexel, uCentre;
      uniform float uNear, uFar, uFocus, uAmount, uMaxPx; varying vec2 vUv;
      float distanceAt(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).r, uNear, uFar); }
      float radiusAt(vec2 uv, float d) {
        float depth = smoothstep(.07, .46, abs(d - uFocus) / uFocus);
        float band = smoothstep(.24, .52, abs(uv.y - uCentre.y));
        float side = smoothstep(.38, .60, abs(uv.x - uCentre.x));
        return clamp(max(depth, max(band * .9, side * .6)), 0., 1.) * uAmount * uMaxPx;
      }
      void main() {
        float centre = distanceAt(vUv), own = radiusAt(vUv, centre);
        vec4 sum = texture2D(tColor, vUv);
        float total = 1.;
        float turn = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) * 6.2831853;
        for (int i = 1; i <= 48; i++) {
          float r = sqrt(float(i) / 48.) * uMaxPx * uAmount;
          float a = float(i) * 2.39996323 + turn;
          vec2 uv = vUv + vec2(cos(a), sin(a)) * r * uTexel;
          float d = distanceAt(uv), reach = radiusAt(uv, d);
          if (d > centre) reach = min(reach, own * 2.);   // the background must not bleed over a sharp edge
          sum += mix(sum / total, texture2D(tColor, uv), smoothstep(r - 1.5, r + 1.5, reach));
          total += 1.;
        }
        sum /= total;
        gl_FragColor = vec4(sum.a > 0. ? sum.rgb / sum.a : vec3(0.), sum.a);
        #include <colorspace_fragment>
        gl_FragColor.rgb *= gl_FragColor.a;
      }`,
  });
  const post = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  post.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));

  /** Draw the scene focused at `focus` world units. centre = screen point in focus, 0..1 from bottom left. */
  return function render(scene, camera, focus, amount = 1, centre = [.5, .5]) {
    if (amount < .01) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
    renderer.getDrawingBufferSize(size);
    if (target.width !== size.x || target.height !== size.y) target.setSize(size.x, size.y);
    uniforms.uTexel.value.set(1 / size.x, 1 / size.y);
    uniforms.uMaxPx.value = maxBlur * renderer.getPixelRatio();
    uniforms.uCentre.value.set(...centre);
    uniforms.uNear.value = camera.near; uniforms.uFar.value = camera.far;
    uniforms.uFocus.value = focus; uniforms.uAmount.value = amount;
    renderer.setRenderTarget(target); renderer.render(scene, camera);
    renderer.setRenderTarget(null); renderer.render(post, flat);
  };
}
