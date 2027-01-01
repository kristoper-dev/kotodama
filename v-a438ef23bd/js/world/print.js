// How the woodblock print is drawn.
//
// 1. Flat inks. Each model gets one flat colour for its light side and one for its shaded side, deepened by hand-wiped
//    fades and warmed by lamplight. There are no cast shadows, so this costs less than the evening look.
// 2. The key block: thin dark blue lines. Every shape is drawn with its own number in the picture's hidden fourth
//    channel, and a line is drawn where the number changes. Lines cost one pass over the picture, however much is in it.
// 3. Paper: a washi texture that shows through the ink.
//
// 2 and 3 can each be switched off. Without both, the picture is drawn straight to the screen.
import * as THREE from '../three.js';
import { LOOKS } from '../looks.js';
import { seeded } from './kit.js';

const LOOK = LOOKS.print;
const LINE_WIDTH = 1.1; // in points, as on a phone screen
const PAPER_SIZE = 512; // pixels, repeated over the screen

// 1 when drawing straight to the screen, where the fourth channel would let the page behind shine through.
const solid = { value: 0 };

const ink = (hex) => new THREE.Color(hex);

// For see-through things: leaves the hidden channel alone, so a glow or a window pane does not hide the lines behind it.
// The colours come out exactly as with three.js's own blending.
export function keepLines(material) {
  const glowing = material.blending === THREE.AdditiveBlending;
  return Object.assign(material, {
    blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: glowing ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor,
    blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,
  });
}

const vertexShader = /* glsl */`
  attribute vec4 mark;
  varying vec3 vInk, vFacing, vPlace;
  varying float vNumber;
  void main() {
    vInk = color;
    vec4 place = modelMatrix * vec4(position, 1.0);
    vPlace = place.xyz;
    vFacing = mat3(modelMatrix) * mark.xyz;
    vNumber = mark.w;
    gl_Position = projectionMatrix * viewMatrix * place;
  }`;

const fragmentShader = /* glsl */`
  uniform vec3 uShade, uLit, uDusk, uHaze;
  uniform vec2 uHazeReach;
  uniform float uSolid;
  uniform vec4 uLamps[3];
  uniform vec4 uLampInks[3];
  varying vec3 vInk, vFacing, vPlace;
  varying float vNumber;
  void main() {
    vec3 ink = vInk;
    float far = distance(vPlace, cameraPosition);
    #ifndef LIT
      vec3 n = normalize(vFacing);
      // The sky's light comes from above and a little from the west. Flat sides get one tone each, and round things
      // a soft fade, wiped rather than stepped: hard-edged shadows would look like a cartoon.
      float light = dot(n, vec3(-0.38, 0.84, 0.38));
      // Shadow is a wash of blue printed over the ink, so it cools a colour instead of blackening it.
      ink = mix(ink, mix(ink * uShade, uShade * 0.34, 0.4), (1.0 - smoothstep(-0.75, 0.45, light)) * 0.8);
      ink *= mix(vec3(1.0), uLit * 1.08, smoothstep(0.3, 1.0, light));
      // Walls deepen into the dusk towards the top.
      ink = mix(ink, mix(ink * uDusk, uDusk * 0.5, 0.4), smoothstep(0.8, 6.5, vPlace.y) * (1.0 - abs(n.y)) * 0.55);
      for (int i = 0; i < 3; i++) {
        vec3 to = uLamps[i].xyz - vPlace;
        float near = 1.0 - smoothstep(0.0, uLamps[i].w, length(to));
        ink = mix(ink, ink * uLampInks[i].rgb * 1.9 + uLampInks[i].rgb * 0.05, near * near * uLampInks[i].a * (0.55 + 0.45 * smoothstep(-0.5, 0.7, dot(n, normalize(to)))));
      }
    #endif
    float haze = smoothstep(uHazeReach.x, uHazeReach.y, far);
    ink = mix(ink, uHaze, haze * HAZE);
    // Far away the numbers move together, so the lines thin out instead of turning into noise.
    gl_FragColor = vec4(ink, max(uSolid, mix(0.12 + vNumber * 0.88, 0.5, smoothstep(9.0, 48.0, far) * 0.93)));
    #include <colorspace_fragment>
  }`;

export function printMaterials() {
  const lamps = LOOK.lamps.map(([, x, y, z, reach]) => new THREE.Vector4(x, y, z, reach));
  const lampInks = LOOK.lamps.map(([hex, , , , , strength]) => { const c = ink(hex); return new THREE.Vector4(c.r, c.g, c.b, strength); });
  const make = (defines) => new THREE.ShaderMaterial({
    vertexShader, fragmentShader, defines, vertexColors: true, toneMapped: false,
    uniforms: {
      uShade: { value: ink(LOOK.shade) }, uLit: { value: ink(LOOK.lit) }, uDusk: { value: ink(LOOK.dusk) },
      uHaze: { value: ink(LOOK.haze.color) }, uHazeReach: { value: new THREE.Vector2(LOOK.haze.near, LOOK.haze.far) },
      uSolid: solid, uLamps: { value: lamps }, uLampInks: { value: lampInks },
    },
  });
  return {
    matte: make({ HAZE: '0.9' }),
    glow: make({ HAZE: '0.55', LIT: '' }),
    glass: keepLines(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.1, depthWrite: false })),
  };
}

// The sky: one smooth fade, as wiped on the block by hand. Wrapped around `geometry`, which is a big ball.
export function printSky(geometry) {
  const { sky, lean } = LOOK;
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, toneMapped: false,
    defines: { STOPS: sky.length },
    uniforms: { uAt: { value: sky.map(([y]) => y) }, uInk: { value: sky.map(([, hex]) => ink(hex)) }, uLean: { value: lean }, uSolid: solid },
    vertexShader: /* glsl */`
      varying vec3 vWay;
      void main() { vWay = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      uniform float uAt[STOPS];
      uniform vec3 uInk[STOPS];
      uniform float uLean, uSolid;
      varying vec3 vWay;
      void main() {
        vec3 way = normalize(vWay);
        float y = way.y + way.z * uLean;
        vec3 ink = uInk[0];
        for (int i = 1; i < STOPS; i++) ink = mix(ink, uInk[i], smoothstep(uAt[i - 1], uAt[i], y));
        // A touch of noise, so the fade has no steps in it.
        ink += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0;
        gl_FragColor = vec4(ink, uSolid);
        #include <colorspace_fragment>
      }`,
  });
  return new THREE.Mesh(geometry, material);
}

// Washi: cloudy pulp, a few long fibres, and the marks of the rubbing pad. Red darkens, green lets bare paper through.
function paperTexture() {
  const size = PAPER_SIZE, rand = seeded(5);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgb(236, 0, 0)';
  ctx.fillRect(0, 0, size, size);
  // Everything is drawn again past each edge, so the paper repeats without a seam.
  const wrapped = (draw) => { for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) { ctx.save(); ctx.translate(dx, dy); draw(); ctx.restore(); } };
  for (let i = 0; i < 90; i++) {
    const x = rand() * size, y = rand() * size, r = 18 + rand() * 60, dark = rand() > 0.5;
    wrapped(() => {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, dark ? 'rgba(205, 0, 0, 0.3)' : 'rgba(255, 0, 0, 0.3)');
      g.addColorStop(1, dark ? 'rgba(205, 0, 0, 0)' : 'rgba(255, 0, 0, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 70; i++) {
    const x = rand() * size, y = rand() * size, a = rand() * 7, l = 8 + rand() * 30, bend = (rand() - 0.5) * 16;
    const strength = 0.06 + rand() * 0.14, width = 0.4 + rand() * 0.6;
    wrapped(() => {
      ctx.strokeStyle = `rgba(20, 255, 0, ${strength})`;
      ctx.lineWidth = width;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + Math.cos(a) * l * 0.5 - Math.sin(a) * bend, y + Math.sin(a) * l * 0.5 + Math.cos(a) * bend, x + Math.cos(a) * l, y + Math.sin(a) * l);
      ctx.stroke();
    });
  }
  const image = ctx.getImageData(0, 0, size, size), { data } = image;
  const grain = Array.from({ length: size }, () => rand()); // the wood of the block, running across
  for (let i = 0; i < data.length; i += 4) {
    const x = (i / 4) % size, y = Math.floor(i / 4 / size), speck = rand(), turn = (x / size) * Math.PI * 2;
    const row = (y + Math.round(Math.sin(turn + y / 40) * 5 + Math.sin(turn * 3) * 2) + size) % size;
    const wood = 0.5 + 0.5 * Math.sin(turn * 2 + (y / size) * Math.PI * 4);
    data[i] = Math.max(0, Math.min(255, data[i] - 10 + speck * 20 - (grain[row >> 1] * 8 + grain[row >> 3] * 9) * wood));
    data[i + 1] = Math.min(255, data[i + 1] + (speck > 0.985 ? 90 * rand() : speck * 26));
  }
  ctx.putImageData(image, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Draws the scene as a print. `lines` and `grain` can be changed at any time.
export function createPress(renderer) {
  const settings = { lines: true, grain: true };
  let target = null, quad, camera, uniforms;

  function setUp() {
    uniforms = {
      uPicture: { value: null }, uPaperMap: { value: paperTexture() },
      uStep: { value: new THREE.Vector2() }, uPaperScale: { value: 1 },
      uLine: { value: ink(LOOK.line) }, uPaper: { value: ink(LOOK.paper) },
      uLines: { value: 1 }, uGrain: { value: 1 },
    };
    const material = new THREE.ShaderMaterial({
      uniforms, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: /* glsl */`
        uniform sampler2D uPicture, uPaperMap;
        uniform vec2 uStep;
        uniform float uPaperScale, uLines, uGrain;
        uniform vec3 uLine, uPaper;
        varying vec2 vUv;
        float number(vec2 off) { return texture2D(uPicture, vUv + off * uStep).a; }
        void main() {
          vec4 picture = texture2D(uPicture, vUv);
          vec3 ink = picture.rgb;
          if (uLines > 0.5) {
            // Four looks across the same spot. Their average gives the line a soft edge instead of a jagged one.
            vec4 change = vec4(
              number(vec2(-0.9, -0.9)) - number(vec2(0.9, 0.9)), number(vec2(-0.9, 0.9)) - number(vec2(0.9, -0.9)),
              number(vec2(-0.6, 0.0)) - number(vec2(0.6, 0.0)), number(vec2(0.0, -0.6)) - number(vec2(0.0, 0.6)));
            vec4 line = smoothstep(0.02, 0.26, abs(change));
            ink = mix(ink, uLine, min(1.0, dot(line, vec4(0.34))) * 0.84);
          }
          if (uGrain > 0.5) {
            vec2 paper = texture2D(uPaperMap, gl_FragCoord.xy * uPaperScale).rg;
            ink *= 1.0 - (1.0 - paper.r) * 0.95;
            ink = mix(ink, uPaper, paper.g * 0.2);
          }
          gl_FragColor = vec4(ink, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    quad.frustumCulled = false;
    camera = new THREE.Camera();
  }

  const size = new THREE.Vector2();
  function fit() {
    renderer.getDrawingBufferSize(size);
    if (target?.width === size.x && target.height === size.y) return;
    target?.dispose();
    const ratio = renderer.getPixelRatio();
    target = new THREE.WebGLRenderTarget(size.x, size.y, { samples: ratio >= 2 ? 2 : 4, colorSpace: THREE.SRGBColorSpace, generateMipmaps: false });
    uniforms.uPicture.value = target.texture;
    uniforms.uStep.value.set((LINE_WIDTH * ratio) / 2 / size.x, (LINE_WIDTH * ratio) / 2 / size.y);
    uniforms.uPaperScale.value = 1 / (PAPER_SIZE * Math.max(1, ratio * 0.75));
  }

  return {
    settings,
    render(scene, view) {
      solid.value = settings.lines || settings.grain ? 0 : 1;
      if (solid.value) { renderer.render(scene, view); return; }
      if (!quad) setUp();
      fit();
      uniforms.uLines.value = Number(settings.lines);
      uniforms.uGrain.value = Number(settings.grain);
      renderer.setRenderTarget(target);
      renderer.render(scene, view);
      renderer.setRenderTarget(null);
      renderer.render(quad, camera);
    },
    // Gives the picture's memory back while the other look is on.
    rest() { target?.dispose(); target = null; },
  };
}
