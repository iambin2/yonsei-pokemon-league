/* 홀의 빛: 경기장 그림 위에 겹쳐 그리는 한 장(hall.js가 따로 그린 것)과 바닥의 타일. 기술이 나갈 때만 그 타입의 색으로 켜진다 */
import { compileStart, compileEnd, compiled } from "./gl.js";

const HALL_FS = `#version 300 es
precision highp float; in vec2 vP; uniform sampler2D uL; uniform vec4 uRect; uniform vec2 uWH; uniform float uDim, uUp, uDay, uSoft; uniform vec3 uC; uniform vec3 uAt;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
void main(){
  vec2 uv = (vP - uRect.xy) / uRect.zw; vec4 l = texture(uL, uv); if (uSoft > 0.) { l *= .16; for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, k = sqrt((float(i) + .5) / 12.); l += .07 * texture(uL, uv + vec2(cos(a), sin(a) * 1.7) * k * uSoft * .0042, uSoft * 2.); } }
  float W = uWH.x, H = uWH.y; vec3 col = l.rgb * (1. + uUp * .25); float al = l.a; vec3 glow = l.rgb * l.a;
  float y = vP.y / H - .16;
  if (y > .02) {
    float Z = 1.41 / y, X = (vP.x - W * .5) / H / 1.41 * Z, R = length(vec2(X, Z - 2.9));
    if (R < 3.52) {
      // tiles set in the glass, every other row half a step over: barely there at rest; in a move a ring of its light runs out from the one who moves
      float S = .150; vec2 q = vec2(X, Z) / S; q.x += .5 * mod(floor(q.y), 2.); vec2 id = floor(q), f = fract(q) - .5; vec2 fw = vec2(1. / H * Z / S, Z * Z / 1.41 / H / S); float d = length(f), aa = clamp(length(fw * (f + 1e-3) / max(d, .02)) * (1. + uSoft * 2.5), .01, .45);
      float ink = mix(.36, 1. - smoothstep(.34 - aa, .34 + aa, d), smoothstep(.55, .16, fw.y)), h = fract(sin(dot(id, vec2(12.9898, 78.233))) * 43758.5453);
      float rd = length(vec2(X, Z) - uAt.xy), ring = exp(-pow((rd - uAt.z) * 1.6, 2.));
      float edge = smoothstep(3.52, 3.2, R), on = ink * uUp * (ring * (.6 + .5 * h) + .10) * edge * mix(.92, .55, uDay), rest = ink * edge * mix(.030, .045, uDay);
      vec3 cc = (uC * on + mix(vec3(.42, .55, .95), vec3(.45, .60, .86), uDay) * rest) * (1. - al);
      glow += uC * on * (1. - al) * .5 * (1. - uDay); col += cc; al += (on + rest) * (1. - al);
    }
  }
  o0 = vec4(col, al) * uDim; o1 = vec4(glow * mix(.22, .0, uDay), al * .4) * uDim;
}`;
const HALL_VS = `#version 300 es
layout(location=0) in vec2 aQ; uniform mat3 uView; uniform vec4 uRect; out vec2 vP; void main(){ vP = uRect.xy + (aQ * .5 + .5) * uRect.zw; gl_Position = vec4((uView * vec3(vP, 1.)).xy, 0., 1.); }`;

export function lightHall(e, tex) {
  const gl = e.gl, { light } = e;
  if (e.hallTex) gl.deleteTexture(e.hallTex); e.hallTex = tex;
  e.hallProg ||= { asked: compileStart(gl, HALL_VS, HALL_FS) };
  e.drawLamps = (view, rect, gd) => {
    const p = e.hallProg, dim = gd.dim * (1 - (1 - gd.bg) * .55);
    // until its program is built the lamps are drawn plain, without the tiles, and the stage waits for nothing
    if (p.asked) { if (!compiled(gl, p.asked)) { e.drawQuad(e.hallTex, rect, view, { alpha: dim, blur: e.blurK || 0 }); return; } Object.assign(p, compileEnd(gl, p.asked)); p.asked = null; }
    const u = p.u;
    gl.useProgram(p.p); gl.uniformMatrix3fv(u.uView, false, view); gl.uniform4f(u.uRect, ...rect); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.hallTex); gl.uniform1i(u.uL, 0);
    gl.uniform2f(u.uWH, e.W, e.H); gl.uniform1f(u.uDim, dim); gl.uniform1f(u.uUp, gd.lamp); gl.uniform1f(u.uDay, light ? 1 : 0); gl.uniform1f(u.uSoft, e.blurK || 0);
    gl.uniform3f(u.uC, ...(e.lampTo || [.12, .50, 1])); gl.uniform3f(u.uAt, ...(e.lampAt || [0, 2.9, 9]));
    gl.bindVertexArray(e.quadVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.bindVertexArray(null);
  };
}
