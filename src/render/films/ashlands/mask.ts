import { Mesh, type PerspectiveCamera, PlaneGeometry, ShaderMaterial } from 'three';

/** The inside of the mask. Only the two eye holes let the morning through. */
export class Mask {
  private readonly uniforms = {
    aspect: { value: 1 },
    call: { value: 0 },
    split: { value: 0 },
  };
  readonly model = new Mesh(
    new PlaneGeometry(2, 2),
    new ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      uniforms: this.uniforms,
      vertexShader: `
        varying vec2 at;
        void main() {
          at = position.xy;
          gl_Position = vec4(at, 0., 1.);
        }
      `,
      fragmentShader: `
        varying vec2 at;
        uniform float aspect, call, split;

        // A point inside each square. Where two points are equally close, the mask can crack.
        vec2 seed(vec2 cell) {
          vec2 n = vec2(dot(cell, vec2(37., 59.)), dot(cell, vec2(71., 17.)));
          return .15 + .7 * fract(sin(n) * 43758.);
        }

        void main() {
          vec2 p = vec2(at.x * max(aspect, 1.3), at.y * max(1., 1.3 / aspect));
          vec2 eye = vec2(abs(p.x) - .76, p.y - .055);
          eye.y -= .18 * eye.x;
          eye.x += .07 * eye.y * eye.y;
          float edge = length(eye * vec2(1.38, 1.24)) - 1.;
          if (edge < -.15) discard;

          vec2 tiles = p * 2.45;
          float near1 = 10., near2 = 10., facet = 0.;
          for (int i = -1; i <= 1; i++) {
            for (int j = -1; j <= 1; j++) {
              vec2 cell = floor(tiles) + vec2(float(i), float(j));
              vec2 point = seed(cell);
              float d = distance(cell + point, tiles);
              if (d < near1) {
                near2 = near1;
                near1 = d;
                facet = point.x;
              } else near2 = min(d, near2);
            }
          }
          float seam = near2 - near1;
          float rim = exp(-18. * abs(edge));
          vec3 violet = vec3(.54, .12, 1.);
          vec3 bone = vec3(.024, .012, .038) * (.5 + facet + .25 * p.y);
          bone += (.17 + call * .8) * rim * violet;
          // A fracture spreads from the bridge to the temples and lets in the sun.
          float open = smoothstep(0., .45, split * 1.55 - .5 * length(p));
          float gold = exp(-seam * 15.) + 1.4 * (1. - smoothstep(.01, .055, seam));
          bone += open * (gold + .28 * rim) * vec3(1., .64, .18);
          gl_FragColor = vec4(bone, smoothstep(-.075, .018, edge));
          #include <colorspace_fragment>
        }
      `,
    }),
  );

  constructor(private readonly camera: PerspectiveCamera) {
    this.model.frustumCulled = false;
    // Above the scene but behind the curtain that ends a shot.
    this.model.renderOrder = 0.5;
    camera.add(this.model);
  }

  show(call: number, split: number): void {
    this.model.visible = true;
    const { uniforms } = this;
    uniforms.aspect.value = this.camera.aspect;
    uniforms.call.value = call;
    uniforms.split.value = split;
  }
}
