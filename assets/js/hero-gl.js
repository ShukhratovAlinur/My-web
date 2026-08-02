/* ==========================================================================
   NOCTUARY — Hero WebGL field.
   A single full-screen fragment shader: drifting fbm smoke lit from one side.
   Cheap by design (one quad, capped DPR, paused offscreen). If WebGL is
   unavailable, disabled by motion preference, or the device looks low powered,
   the CSS gradient underneath is left visible and nothing is initialised.
   ========================================================================== */
(function () {
  "use strict";
  var canvas = document.querySelector(".hero__canvas");
  if (!canvas) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (navigator.deviceMemory && navigator.deviceMemory < 2) return;
  if (window.matchMedia("(pointer: coarse)").matches && window.innerWidth < 480) return;

  var gl = null;
  try {
    gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" })
      || canvas.getContext("experimental-webgl");
  } catch (e) { return; }
  if (!gl) return;

  var VERT = [
    "attribute vec2 p;",
    "void main(){ gl_Position = vec4(p, 0.0, 1.0); }"
  ].join("\n");

  var FRAG = [
    "precision mediump float;",
    "uniform vec2 u_res;",
    "uniform float u_time;",
    "uniform vec2 u_mouse;",
    "float hash(vec2 v){ return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453123); }",
    "float noise(vec2 v){",
    "  vec2 i = floor(v); vec2 f = fract(v);",
    "  vec2 u = f * f * (3.0 - 2.0 * f);",
    "  float a = hash(i), b = hash(i + vec2(1.0, 0.0)), c = hash(i + vec2(0.0, 1.0)), d = hash(i + vec2(1.0, 1.0));",
    "  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);",
    "}",
    "float fbm(vec2 v){",
    "  float s = 0.0, a = 0.5;",
    "  for (int i = 0; i < 5; i++){ s += a * noise(v); v *= 2.02; v.x += 0.13; a *= 0.5; }",
    "  return s;",
    "}",
    "void main(){",
    "  vec2 uv = gl_FragCoord.xy / u_res;",
    "  vec2 st = vec2(uv.x * (u_res.x / u_res.y), uv.y);",
    "  float t = u_time * 0.028;",
    "  vec2 q = st * 1.55;",
    "  q += vec2(fbm(q * 1.2 + vec2(t, -t * 0.6)), fbm(q * 1.1 - vec2(t * 0.8, t))) * 0.45;",
    "  float f = fbm(q + vec2(0.0, -t * 1.4));",
    "  float veil = smoothstep(0.16, 0.92, f);",
    "  vec2 lightPos = vec2(0.74 + u_mouse.x * 0.05, 0.30 + u_mouse.y * 0.04);",
    "  float d = distance(vec2(st.x / (u_res.x / u_res.y), st.y), lightPos);",
    "  float glow = pow(max(0.0, 1.0 - d * 1.28), 2.6);",
    "  vec3 ink = vec3(0.078, 0.062, 0.058);",
    "  vec3 ember = vec3(0.710, 0.313, 0.172);",
    "  vec3 brass = vec3(0.788, 0.643, 0.416);",
    "  vec3 col = ink;",
    "  col = mix(col, ember, glow * 0.92 * (0.55 + 0.45 * veil));",
    "  col = mix(col, brass, glow * glow * 0.30);",
    "  col += veil * 0.055;",
    "  float shaft = exp(-pow((uv.y - 0.36) * 6.2, 2.0)) * 0.055 * (0.4 + veil);",
    "  col += shaft * vec3(1.0, 0.92, 0.80);",
    "  col *= 1.0 - 0.42 * pow(distance(uv, vec2(0.5)) * 1.28, 2.0);",
    "  float grain = (hash(gl_FragCoord.xy + fract(u_time)) - 0.5) * 0.035;",
    "  col += grain;",
    "  float alpha = clamp(0.55 + veil * 0.5 + glow, 0.0, 1.0);",
    "  gl_FragColor = vec4(col, alpha);",
    "}"
  ].join("\n");

  function compile(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { gl.deleteShader(s); return null; }
    return s;
  }
  var vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return;
  var prog = gl.createProgram();
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
  gl.useProgram(prog);

  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

  var uRes = gl.getUniformLocation(prog, "u_res");
  var uTime = gl.getUniformLocation(prog, "u_time");
  var uMouse = gl.getUniformLocation(prog, "u_mouse");
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

  var mx = 0, my = 0, tmx = 0, tmy = 0, raf = null, visible = true, start = 0;
  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5) * 0.72;
    var w = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    var h = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    gl.uniform2f(uRes, canvas.width, canvas.height);
  }
  function frame(now) {
    if (!start) start = now;
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    size();
    gl.uniform1f(uTime, (now - start) / 1000);
    gl.uniform2f(uMouse, mx, my);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = visible ? requestAnimationFrame(frame) : null;
  }
  function play() { if (!raf && visible) raf = requestAnimationFrame(frame); }
  function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }

  window.addEventListener("mousemove", function (e) {
    tmx = (e.clientX / window.innerWidth - 0.5) * 2;
    tmy = (e.clientY / window.innerHeight - 0.5) * -2;
  }, { passive: true });
  window.addEventListener("resize", size);
  document.addEventListener("visibilitychange", function () {
    visible = !document.hidden; visible ? play() : stop();
  });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting && !document.hidden;
      visible ? play() : stop();
    }, { threshold: 0.01 }).observe(canvas);
  }
  size();
  canvas.classList.add("is-ready");
  play();
})();
