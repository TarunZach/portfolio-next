import {
  CanvasTexture, Mesh, NearestFilter, OrthographicCamera, PlaneGeometry, Raycaster, Scene,
  ShaderMaterial, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget,
} from "three";
import { makeScene } from "./scene";

const alphabet = " .·:;+x*ot%8#@MW/\\|-";

function makeAtlas() {
  const tile = 48;
  const canvas = document.createElement("canvas");
  canvas.width = tile * alphabet.length;
  canvas.height = tile;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "white";
  ctx.textAlign = "center";
  const mono = getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono");
  for (let i = 1; i < alphabet.length; i++) {
    ctx.font = `${i >= 12 && i < 16 ? 900 : 650} 57px ${mono || "monospace"}`;
    const metrics = ctx.measureText(alphabet[i]);
    const y = i === 1 ? 29 : 24 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
    ctx.fillText(alphabet[i], (i + .5) * tile, y);
    if (i >= 13 && i < 16) {
      ctx.lineWidth = 4;
      ctx.strokeStyle = "white";
      ctx.strokeText(alphabet[i], (i + .5) * tile, y);
    }
  }
  return new CanvasTexture(canvas);
}

// First pass stores ink, accent and cutaway at one pixel per character.
// Resolve edges and stamp the corresponding glyph without a GPU readback.
export function createRenderer(canvas: HTMLCanvasElement, context: WebGL2RenderingContext) {
  const renderer = new WebGLRenderer({ canvas, context, alpha: true, premultipliedAlpha: false });
  const model = makeScene();
  const grid = new WebGLRenderTarget(1, 1, { magFilter: NearestFilter, minFilter: NearestFilter });
  const atlas = makeAtlas();
  const uniforms = {
    source: { value: grid.texture }, atlas: { value: atlas }, cells: { value: new Vector2() },
    glow: { value: 0 }, mobile: { value: false }, ink: { value: new Vector3() }, accent: { value: new Vector3() },
  };
  const material = new ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0., 1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D source, atlas;
      uniform vec2 cells;
      uniform vec3 ink, accent;
      uniform float glow;
      uniform bool mobile;
      varying vec2 vUv;

      // Green stores 0 for ink, 0.5 for paint and 1 for the tail lamps.
      float lamp(vec2 uv) {
        return step(.9, texture2D(source, uv).g);
      }

      void main() {
        vec2 cell = floor(vUv * cells);
        vec2 uv = (cell + .5) / cells;
        vec4 sampleColor = texture2D(source, uv);
        if (sampleColor.a < .02) discard;
        vec2 dx = vec2(1. / cells.x, 0.);
        vec2 dy = vec2(0., 1. / cells.y);
        vec2 grad = vec2(texture2D(source, uv + dx).r - texture2D(source, uv - dx).r,
                         texture2D(source, uv + dy).r - texture2D(source, uv - dy).r);
        float edge = length(grad);
        float noise = fract(52.982 * fract(dot(cell, vec2(.06711, .00584))));
        float tone = sampleColor.r;
        float value = smoothstep(.105, .93, tone);
        float kind = floor(clamp(value * 14.5 + noise * 3.7 - .6, 0., 15.));
        if (tone < .58 && edge > .49 && sampleColor.a > .99) {
          kind = abs(grad.x) < .16 ? 19. : abs(grad.y) < .16 ? 18. : grad.x * grad.y < 0. ? 16. : 17.;
        }
        float bounds = mobile ? smoothstep(.49, .68, uv.y) : 1. - smoothstep(.21, .32, abs(uv.x - .5));
        float density = mix(1., edge > .32 ? .23 * bounds : .004, sampleColor.b);
        vec2 local = fract(vUv * cells);
        local.x = clamp((local.x - .5) * .76 + .5, .02, .98);
        float glyph = texture2D(atlas, vec2((kind + local.x) / ${alphabet.length}.0, local.y)).a;
        float light = 0.;
        if (glow > 0.) {
          light = lamp(uv) + .24 * (lamp(uv - dx) + lamp(uv + dx) + lamp(uv - dy) + lamp(uv + dy));
        }
        vec3 color = mix(ink, accent, min(1., 2. * sampleColor.g + light * glow));
        gl_FragColor = vec4(color, sampleColor.a * density * min(1., glyph + light * glow * .52));
      }
    `,
  });
  const output = new Scene();
  const screen = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new Mesh(new PlaneGeometry(2, 2), material);
  output.add(quad);

  const viewport = new Vector2();
  function resize(width: number, height: number, coarse: boolean) {
    viewport.set(width, height);
    uniforms.mobile.value = width <= 760;
    const pixelRatio = Math.min(devicePixelRatio, coarse ? 1.25 : 2, 2450 / width);
    renderer.setSize(Math.round(width * pixelRatio), Math.round(height * pixelRatio), false);
    const cell = Math.max(1.78, Math.min(width * .0028, 4.0), width / 448) * (coarse ? 1.28 : 1);
    grid.setSize(Math.round(width / cell), Math.round(height / (cell * 1.38)));
    uniforms.cells.value.set(grid.width, grid.height);
  }

  function draw(progress: number, drag: number, dark: boolean, project: number, glow: number, windowTravel: number) {
    model.pose(progress, viewport.x, viewport.y, drag, project, windowTravel);
    uniforms.glow.value = glow;
    uniforms.ink.value.setScalar(dark ? .96 : .043);
    if (dark) uniforms.accent.value.set(1, .5, .29);
    else uniforms.accent.value.set(.812, .278, .059);
    renderer.setRenderTarget(grid);
    renderer.render(model.scene, model.camera);
    renderer.setRenderTarget(null);
    renderer.render(output, screen);
  }

  // Project the intake, rear manifold and valve cover with the same
  // camera that drew the grid. Coordinates here are relative to the V8.
  const anchors = [new Vector3(-.25, .21, -.298), new Vector3(.395, .21, .21), new Vector3(-.169, .07, .475)];
  function projectAnchor(index: number) {
    const point = anchors[index].clone().applyMatrix4(model.engine.matrixWorld).project(model.camera);
    return { x: (1 + point.x) * viewport.x / 2, y: (1 - point.y) * viewport.y / 2 };
  }

  // Keep the same hit surface when the glass is completely lowered.
  const ray = new Raycaster();
  function overWindow(x: number, y: number) {
    ray.setFromCamera(new Vector2(2 * x / viewport.x - 1, 1 - 2 * y / viewport.y), model.camera);
    return ray.intersectObject(model.pane, false).length > 0;
  }

  function dispose() {
    model.scene.traverse(node => {
      if (node instanceof Mesh) {
        node.geometry.dispose();
        node.material.dispose();
      }
    });
    grid.dispose();
    atlas.dispose();
    quad.geometry.dispose();
    material.dispose();
    renderer.dispose();
  }

  return { draw, resize, projectAnchor, overWindow, dispose };
}
