// small webgl2 helper: everything on screen is a quad placed on the wall
const VERT = `#version 300 es
in vec2 corner;
uniform vec4 place;   // centre x, y, half width, half height
uniform float spin;
uniform vec3 cam;     // centre x, y, pixels per wall unit
uniform vec2 screen;
out vec2 p;           // offset from the quad's centre
out vec2 uv;
void main() {
  p = corner * place.zw;
  uv = corner * .5 + .5;
  float c = cos(spin), s = sin(spin);
  vec2 w = place.xy + mat2(c, s, -s, c) * p;
  vec2 v = (w - cam.xy) * cam.z * 2. / screen;
  gl_Position = vec4(v.x, -v.y, 0, 1);
}`;

const HEAD = `#version 300 es
precision highp float;
in vec2 p;
in vec2 uv;
out vec4 o;
uniform float px;     // one screen pixel in wall units
uniform float time;
uniform float day;
const vec3 WARM = vec3(1., .72, .40);
const vec3 NIGHT = vec3(.38, .48, .68);
const vec3 DAY = vec3(.80, .86, .92);
float hash(vec2 v) { v = fract(v * vec2(123.34, 456.21)); v += dot(v, v + 45.32); return fract(v.x * v.y); }
float noise(vec2 v) {
  vec2 i = floor(v), f = fract(v); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
float cover(float d) { return clamp(.5 - d / px, 0., 1.); }
float box(vec2 v, vec2 h, float r) { v = abs(v) - h + r; return length(max(v, 0.)) + min(max(v.x, v.y), 0.) - r; }
vec3 film(vec3 c) { return 1. - exp(-c * 1.25); }
vec3 ambient() { return mix(NIGHT, DAY, day); }
`;

export function createGL(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' });
  if (!gl) return null;

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function compile(type, source) {
    const s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }

  function program(body) {
    const id = gl.createProgram();
    gl.attachShader(id, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(id, compile(gl.FRAGMENT_SHADER, HEAD + body));
    gl.bindAttribLocation(id, 0, 'corner');
    gl.linkProgram(id);
    if (!gl.getProgramParameter(id, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(id));
    const at = {};
    const n = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const { name, type } = gl.getActiveUniform(id, i);
      at[name.replace('[0]', '')] = { loc: gl.getUniformLocation(id, name), type };
    }
    return { id, at };
  }

  function set(prog, values) {
    let unit = 0;
    for (const name in values) {
      const u = prog.at[name];
      if (!u) continue;
      const v = values[name];
      if (u.type === gl.SAMPLER_2D) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v);
        gl.uniform1i(u.loc, unit++);
      } else if (typeof v === 'number') gl.uniform1f(u.loc, v);
      else if (u.type === gl.FLOAT) gl.uniform1fv(u.loc, v);
      else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.loc, v);
      else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.loc, v);
      else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.loc, v);
    }
  }

  let frame = {};
  const seen = new Set();

  return {
    gl,
    program,
    begin(shared) {
      frame = shared;
      seen.clear();
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0.02, 0.03, 0.05, 1);
      gl.clear(gl.COLOR_BUFFER_BIT);
    },
    quad(prog, place, values = {}, spin = 0) {
      gl.useProgram(prog.id);
      if (!seen.has(prog)) { set(prog, frame); seen.add(prog); }
      set(prog, { place, spin, ...values });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    texture(source, { mipmap = true } = {}) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mipmap ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
      if (mipmap) gl.generateMipmap(gl.TEXTURE_2D);
      return t;
    },
    update(t, source) {
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    },
  };
}
