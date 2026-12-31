/*!
MIT License

Copyright (c) 2026 Forbish

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
(() => {
  const host = document.querySelector(".canyon-flow");
  if (!host) return;

  const query = new URLSearchParams(location.search);
  const inGallery = parent !== window && query.has("preview");
  let initialConfig;
  if (host.dataset.config) {
    try {
      initialConfig = JSON.parse(host.dataset.config);
    } catch (error) {
      console.warn("Invalid Canyon Flow configuration.", error);
    }
  }
  const startSeed = inGallery && query.has("seed") ? Number(query.get("seed")) : initialConfig?.seed;
  const seeded = Number.isInteger(startSeed) && startSeed >= 0 && startSeed <= 0xffffffff;
  let state = startSeed;
  // Mulberry32 keeps a repeatable stream local to this standalone renderer.
  function unitRandom() {
    if (!seeded) return Math.random();
    state = (state + 0x6d2b79f5) | 0;
    let n = Math.imul(state ^ (state >>> 15), state | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  }

  const palettes = {
    original: "Original",
    paper: "Paper",
    spectrum: "Spectrum",
    estuary: "Estuary",
    canyon: "Canyon",
    twilight: "Twilight",
    alpine: "Alpine",
    aurora: "Aurora",
    magma: "Magma",
    lagoon: "Lagoon",
    rose: "Rose",
    custom: "Custom",
  };
  // Five stops per palette, from low to high.
  const ramps = {
    original: [0.11, 0.15, 0.2, 0.28, 0.35, 0.43, 0.56, 0.6, 0.65, 0.82, 0.8, 0.77, 0.97, 0.94, 0.9],
    paper: [0.1, 0.13, 0.18, 0.21, 0.2, 0.21, 0.54, 0.55, 0.58, 0.82, 0.84, 0.87, 0.96, 0.92, 0.89],
    spectrum: [0.38, 0.19, 0.94, 0.05, 0.65, 0.99, 0.1, 0.84, 0.56, 1, 0.78, 0.1, 0.98, 0.19, 0.38],
    estuary: [0.12, 0.33, 0.43, 0.27, 0.63, 0.65, 0.69, 0.82, 0.69, 0.96, 0.86, 0.65, 0.86, 0.46, 0.32],
    canyon: [0.28, 0.16, 0.28, 0.61, 0.25, 0.27, 0.86, 0.46, 0.29, 0.98, 0.72, 0.45, 1, 0.92, 0.71],
    twilight: [0.14, 0.15, 0.37, 0.27, 0.36, 0.64, 0.57, 0.53, 0.8, 0.89, 0.66, 0.8, 1, 0.86, 0.72],
    alpine: [0.04, 0.19, 0.23, 0.12, 0.39, 0.33, 0.47, 0.65, 0.4, 0.79, 0.82, 0.63, 0.96, 0.99, 1],
    aurora: [0.11, 0.04, 0.29, 0.32, 0.14, 0.62, 0.1, 0.46, 0.74, 0.05, 0.83, 0.68, 0.81, 1, 0.54],
    magma: [0.09, 0.04, 0.15, 0.38, 0.06, 0.25, 0.8, 0.09, 0.14, 1, 0.47, 0.04, 1, 0.94, 0.39],
    lagoon: [0.01, 0.12, 0.32, 0.02, 0.36, 0.62, 0.03, 0.69, 0.78, 0.45, 0.9, 0.8, 1, 0.94, 0.74],
    rose: [0.22, 0.09, 0.29, 0.5, 0.17, 0.42, 0.81, 0.36, 0.53, 0.99, 0.66, 0.64, 1, 0.91, 0.78],
  };
  const custom = { palette: ["custom"] };
  const ranges = {
    palette: { label: "Palette", options: palettes, ramps, value: "estuary" },
    low: { label: "Valleys", type: "color", value: "#153269", when: custom },
    high: { label: "Peaks", type: "color", value: "#ffbd69", when: custom },
    contrast: { label: "Contrast", min: 0, max: 200, step: 5, value: 100, unit: "%" },
    colour: { legacy: true, label: "Legacy colour", min: 0, max: 400, step: 5, value: 100, unit: "%" },
    speed: { label: "Speed", min: 0, max: 300, step: 5, value: 75, unit: "%" },
    drift: { label: "Drift rate", min: 0, max: 500, step: 5, value: 100, unit: "%" },
    scale: { label: "Scale", min: 40, max: 300, step: 5, value: 100, unit: "%" },
    layers: { label: "Layers", min: 3, max: 32, step: 1, value: 14 },
    erosion: { label: "Erosion", min: 0, max: 200, step: 5, value: 85, unit: "%" },
    lines: { label: "Contour lines", min: 0, max: 200, step: 5, value: 80, unit: "%" },
    relief: { label: "Relief", min: 0, max: 200, step: 5, value: 70, unit: "%" },
  };
  const fields = Object.entries(ranges);
  const settings = Object.fromEntries(fields.map(([key, range]) => [key, range.value]));
  function ramp() {
    if (settings.palette !== "custom") return ramps[settings.palette];
    const rgb = (hex) =>
      hex
        .slice(1)
        .match(/../g)
        .map((pair) => parseInt(pair, 16) / 255);
    const a = rgb(settings.low),
      b = rgb(settings.high);
    return [0, 0.25, 0.5, 0.75, 1].flatMap((t) => a.map((v, i) => v + (b[i] - v) * t));
  }

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, stencil: false, alpha: false });
  let draw,
    frame,
    last,
    inspected = false;
  let paused = inGallery; // Wait for the gallery’s first configuration before advancing.
  let seed, time, driftTime;
  function shuffle() {
    seed = [unitRandom() * 80, unitRandom() * 80];
    time = driftTime = 0;
  }

  const fragment = `
    precision highp float;
    uniform vec2 resolution, seed;
    uniform vec4 terrain;
    uniform vec4 ink;
    uniform vec3 stops[5];
    uniform vec2 clocks;

    float hash(vec2 p) {
      vec3 v = fract(p.xyx * vec3(.1031,.103,.0973));
      v += dot(v, v.yzx + 33.33);
      return fract((v.x + v.y) * v.z);
    }

    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p);
      f = f*f*f*(f*(f*6.-15.)+10.);
      return mix(mix(hash(i), hash(i+vec2(1,0)), f.x),
                 mix(hash(i+vec2(0,1)), hash(i+1.), f.x), f.y) - .5;
    }

    vec3 palette(float h) {
      vec3 color = mix(stops[0],stops[1],clamp(h*4.,0.,1.));
      color = mix(color,stops[2],clamp(h*4.-1.,0.,1.));
      color = mix(color,stops[3],clamp(h*4.-2.,0.,1.));
      color = mix(color,stops[4],clamp(h*4.-3.,0.,1.));
      return mix(color * (.22 + .42*h) + vec3(.008,.018,.048), .84*color+.16, ink.y);
    }

    void main() {
      vec2 p = (gl_FragCoord.xy - .5*resolution) * (3.6 / sqrt(resolution.x*resolution.y)) / terrain.x + seed;
      float time = clocks.x, driftTime = clocks.y;
      mat2 turn = mat2(.8,.6,-.6,.8);
      if (terrain.z > 0.) {
        // Two currents bend the height field. Opposing octave drift splits and joins islands.
        vec2 flow = vec2(noise(p*.79 + vec2(driftTime,.37*driftTime)),
                         noise(turn*p*.83 + vec2(-.43*driftTime,driftTime) + 5.4));
        p += terrain.z * (.85*flow + .16*vec2(noise(p*2.3+flow+driftTime),noise(p*2.1-flow-driftTime)));
      }
      float h = noise(p + vec2(-.46*time,.31*time));
      p = 2.06*turn*p;
      h += .48*noise(p + .63*time);
      p = 2.09*turn*p;
      h += .235*noise(p - .51*time);
      if (terrain.z > 0.) h += terrain.z * (.105*noise(turn*p*2.08+time) + .042*noise(p*4.31-time));
      float level = clamp(.5 + h*.83,.001,.999)*terrain.y;
      float band = floor(level);
      float f = fract(level);
      float width = clamp(PIXEL_WIDTH,.003,.46);
      vec3 color = palette(band/(terrain.y-1.));
      float border = min(f,1.-f);
      if (border < width) {
        float adjacent = clamp(band + sign(f-.5),0.,terrain.y-1.);
        color = mix(color,palette(adjacent/(terrain.y-1.)),.5*(1.-smoothstep(0.,width,border)));
      }
      if (ink.x != 1.) {
        float grey = dot(color, vec3(.299,.587,.114));
        color = mix(vec3(grey), color, ink.x);
      }
      if (ink.z > 0.) color += ink.z * (.046*exp(-10.*f) - .11*exp(-6.*(1.-f)));
      if (terrain.w > 0.) {
        float edge = 1.-smoothstep(.1*width,1.25*width,border);
        color += edge * terrain.w * mix(.14,-.16,ink.y);
      }
      color += (hash(gl_FragCoord.xy)-.5)*.022;
      if (ink.w != 1.) color = mix(palette(.5), color, ink.w);
      gl_FragColor = vec4(color,1.);
    }
  `;

  function renderer() {
    const program = gl.createProgram();
    function attach(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, "attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}");
    const derivatives = gl.getExtension("OES_standard_derivatives");
    const header = derivatives ? "#extension GL_OES_standard_derivatives : enable\n" : "";
    attach(
      gl.FRAGMENT_SHADER,
      header + fragment.replace("PIXEL_WIDTH", derivatives ? "fwidth(level)" : ".05")
    );
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    const resolution = gl.getUniformLocation(program, "resolution");
    const terrain = gl.getUniformLocation(program, "terrain");
    const stops = gl.getUniformLocation(program, "stops[0]");
    const ink = gl.getUniformLocation(program, "ink");
    const origin = gl.getUniformLocation(program, "seed");
    const clocks = gl.getUniformLocation(program, "clocks");
    return (dt, day) => {
      if (day !== undefined) {
        const { width, height } = canvas;
        gl.viewport(0, 0, width, height);
        gl.uniform2f(resolution, width, height);
        gl.uniform2fv(origin, seed);
        gl.uniform4f(
          terrain,
          settings.scale / 100,
          settings.layers,
          settings.erosion / 100,
          settings.lines / 100
        );
        gl.uniform3fv(stops, ramp());
        gl.uniform4f(ink, settings.colour / 100, Number(day), settings.relief / 100, settings.contrast / 100);
      }
      const step = dt * settings.speed * 0.00048;
      time += step;
      driftTime += (step * settings.drift) / 100;
      gl.uniform2f(clocks, time, driftTime);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
  }

  // Measure delivered frames after throttling. Ignore isolated stalls and allow
  // normal frame quantization on displays that don't divide evenly into our cap.
  let frameBudget = 0;
  let quality = 0,
    windowMs = 0,
    samples = 0,
    healthy = 0;
  function adjustResolution(ms) {
    windowMs += Math.min(ms, 150);
    samples++;
    if (windowMs < 2000) return false;
    const average = windowMs / samples;
    windowMs = samples = 0;
    healthy = average < 53 ? healthy + 1 : 0;
    if (average > 68 && quality < 2) quality++;
    else if (healthy >= 6 && quality > 0) quality--;
    else return false;
    healthy = 0;
    return true;
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    // Carry fractional refresh intervals so 30 Hz can deliver 24 fps.
    const interval = 1000 / 24;
    const budget = now - last + frameBudget;
    if (budget < interval - 0.25) return;
    frameBudget = Math.max(0, Math.min(interval - 0.5, budget - interval));
    const dt = Math.min(100, now - last) / 1000;
    const resizeFrame = adjustResolution(now - last);
    last = now;
    if (resizeFrame) return refresh();
    draw(dt);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    const light = host.dataset.theme === "light";
    canvas.hidden = !draw;
    if (!draw) return;
    const scale =
      (1 - 0.15 * quality) * Math.min(devicePixelRatio, 1.5, Math.sqrt(4000000 / (innerWidth * innerHeight)));
    const w = Math.max(1, Math.floor(innerWidth * scale)),
      h = Math.max(1, Math.floor(innerHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    draw(0, light);
    if (!paused && settings.speed && settings.contrast && !reduced.matches) {
      frameBudget = windowMs = samples = healthy = 0;
      last = performance.now();
      frame = requestAnimationFrame(animate);
    }
  }

  function configure(values) {
    for (const [key, range] of fields) {
      const value = values[key];
      if (range.type === "color") {
        if (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value)) settings[key] = value;
        continue;
      }
      if (range.options) {
        if (typeof value === "string" && Object.hasOwn(range.options, value)) settings[key] = value;
        continue;
      }
      const clamp = (n) => Math.max(range.min, Math.min(range.max, Math.round(n)));
      if (Number.isFinite(value)) settings[key] = clamp(value);
    }
    if (typeof values.paused === "boolean") paused = values.paused;
    if (["light", "dark"].includes(values.theme)) host.dataset.theme = values.theme;
  }

  function describe() {
    const hidden = draw ? [] : Object.keys(ranges);
    parent.postMessage({ type: "wallpaper:controls", ranges, hidden, motion: !!draw, shuffle: !!draw }, "*");
  }

  function start() {
    draw = null;
    if (gl && !gl.isContextLost()) {
      try {
        draw = renderer();
      } catch (error) {
        console.warn("Canyon Flow is using CSS.", error);
      }
    }
    refresh();
    if (inspected) describe();
  }

  if (inGallery) {
    window.addEventListener("message", ({ source, data }) => {
      if (source !== parent) return;
      if (data?.type === "wallpaper:inspect") {
        inspected = true;
        describe();
        return;
      }
      if (data?.type === "wallpaper:configure" && data.values) configure(data.values);
      else if (data?.type === "wallpaper:shuffle") shuffle();
      else return;
      refresh();
    });
  }

  if (initialConfig) configure(initialConfig);
  shuffle();
  host.append(canvas);
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    start();
  });
  canvas.addEventListener("webglcontextrestored", start);
  addEventListener("resize", refresh);
  document.addEventListener("visibilitychange", refresh);
  reduced.addEventListener("change", refresh);
  // Each renderer also runs standalone. A pinned embed needs no observers.
  function followTheme() {
    if (["light", "dark"].includes(host.dataset.theme)) return;
    const dark = matchMedia("(prefers-color-scheme: dark)");
    const parents = [document.body, document.documentElement];
    function pageTheme() {
      for (const el of parents) {
        for (const value of [el.dataset.theme, el.dataset.bsTheme]) {
          if (value === "light" || value === "dark") return value;
        }
        if (el.classList.contains("dark")) return "dark";
        if (el.classList.contains("light")) return "light";
      }
      const scheme = getComputedStyle(host).colorScheme.replace(/^only | only$/g, "");
      return scheme === "light" || scheme === "dark" ? scheme : dark.matches ? "dark" : "light";
    }
    function syncTheme() {
      const next = pageTheme();
      if (host.dataset.theme === next) return;
      host.dataset.theme = next;
      refresh();
    }
    host.dataset.theme = pageTheme();
    if (inGallery) return;
    const observer = new MutationObserver(syncTheme);
    for (const el of parents)
      observer.observe(el, { attributeFilter: ["data-theme", "data-bs-theme", "class", "style"] });
    dark.addEventListener("change", syncTheme);
  }
  followTheme();
  start();
})();
