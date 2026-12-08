/* Night Lotus — the original blue_lotus.html scene, packaged as a module.
   Kept: bloom, petals, pads, stamens, fireflies, reflection, tap ripples, drag to turn, double tap to bloom again.
   Changed: transparent sky/water so the garden shows through; placeable on screen. */
window.createBlueLotus = function (gl, low) {
const TAU = Math.PI * 2;
let seed = 7;
const rnd = (a = 0, b = 1) => a + (b - a) * ((seed = (seed * 16807) % 2147483647) / 2147483647);

/* ---------- geometry: built once, animated entirely on the GPU ---------- */
// vertex = u, v, layer, azimuth | random, type, x, z
const MESH = [], DOTS = [], FLIES = [];
function grid(nu, nv, f) {
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++)
    for (const [a, b] of [[0,0],[1,0],[0,1],[0,1],[1,0],[1,1]])
      MESH.push(...f((i + a) / nu, (j + b) / nv * 2 - 1));
}
// lily pads
const PADS = [[-1.55,.5,.85],[1.6,.15,.75],[1.75,1.9,.55],[-.95,-1.55,.7],[1.25,-1.5,.55],[-2.4,-.9,.5]];
const padCount0 = MESH.length;
for (const [x, z, r] of PADS) { const rot = rnd(0, TAU); grid(6, 36, (u, v) => [u, v, r, rot, rnd(), 1, x, z]); }
const padVerts = (MESH.length - padCount0) / 8;
// four rings of petals
[13, 11, 9, 7].forEach((n, layer) => {
  for (let i = 0; i < n; i++) {
    const az = i / n * TAU + layer * .31 + rnd(-.07, .07), r = rnd();
    grid(low ? 16 : 22, low ? 10 : 12, (u, v) => [u, v, layer, az, r, 0, 0, 0]);
  }
});
for (let i = 0; i < 90; i++) {                     // stamens
  const az = rnd(0, TAU), reach = rnd(), r = rnd();
  for (let k = 1; k <= 9; k++) DOTS.push(k / 9, reach, k === 9 ? 1 : 0, az, r, 2, 0, 0);
}
for (let i = 0; i < (low ? 28 : 55); i++) FLIES.push(rnd(), rnd(), rnd(), rnd(0, TAU), rnd(), 3, 0, 0);

/* ---------- shaders ---------- */
const HEAD = `precision mediump float;
uniform float uT, uBloom, uMirror, uF, uAsp, uPx;
uniform vec3 uEye, uRt, uUp, uFw;
uniform vec2 uOff;`;

const VS = HEAD + `
attribute vec4 aA, aB;
varying vec2 vUV; varying vec3 vN, vP; varying float vLayer, vType, vRnd;
void main(){
  float u = aA.x, v = aA.y, type = aB.y, rn = aB.x;
  vec3 p, n = vec3(0.,1.,0.); float size = 1.;
  vUV = vec2(u, v); vLayer = aA.z; vType = type; vRnd = rn;
  if (type < .5) {                       // petal
    float L = aA.z, az = aA.w;
    float open = smoothstep(0., 1., clamp(uBloom*1.9 - L*.27, 0., 1.));
    float e0 = mix(1.22 + L*.05, .08 + L*.27, open) + .025*sin(uT*1.1 + L + rn*6.);
    float c  = mix(.50, .62 - L*.07, open) + (rn-.5)*.2;
    float len = 1.75 - L*.30, wid = .33 - L*.043;
    float ph = e0 + c*u;
    float r = len*(sin(ph)-sin(e0))/c, y = len*(cos(e0)-cos(ph))/c;
    float w = wid * pow(max(sin(3.14159*pow(u,.78)),0.), .85) + .012*(1.-u);
    vec3 d = vec3(cos(az),0.,sin(az)), s = vec3(-sin(az),0.,cos(az));
    vec3 nn = -sin(ph)*d + vec3(0.,cos(ph),0.);
    p = d*(.27 - L*.012 + r) + vec3(0., .16 + L*.045 + y, 0.) + s*(v*w) + nn*(w*(.55*v*v - .12*exp(-v*v*30.)));
    n = normalize(nn - s*v*1.1);
  } else if (type < 1.5) {               // pad
    float ang = aA.w + (v*.5+.5)*5.9;
    float R = aA.z * u * (1. + .035*sin(v*23.)*u);
    p = vec3(aB.z + cos(ang)*R, .012 + .012*sin(uT*1.3 + aB.z*3. + u*3.)*u + .03*u*u*u, aB.w + sin(ang)*R);
  } else if (type < 2.5) {               // stamen dot
    float open = smoothstep(.35, 1., uBloom);
    float spread = mix(.08, .22 + .28*aA.y, open);
    float a = aA.w + .06*sin(uT*1.7 + rn*20.);
    float rr = .05 + spread*u*(.5+.5*u);
    p = vec3(cos(a)*rr, .30 + (.62 + .34*aA.y)*u*(1.-.2*u), sin(a)*rr);
    size = aA.z > .5 ? .055 : .024;
  } else {                               // firefly
    float t = uT*(.12 + rn*.2);
    p = vec3((u-.5)*6. + sin(t*2. + aA.w)*.5, .15 + fract(v + t*.18)*3.2, (aA.z-.5)*5. + cos(t*1.6 + aA.w)*.5);
    size = .05 + .06*rn;
    vRnd = (.4 + .6*pow(.5+.5*sin(uT*2.2 + aA.w*5.), 2.)) * sin(3.14159*fract(v + t*.18));
  }
  vP = p; vN = n;
  if (uMirror > .5) { p.y = -p.y; p.x += .035*sin(p.y*13. + uT*2.1)*min(1., -p.y*2.); }
  vec3 q = p - uEye;
  float x = dot(q,uRt), y = dot(q,uUp), z = dot(q,uFw);
  gl_Position = vec4(x*uF/uAsp + uOff.x*z, y*uF + uOff.y*z, z*1.0100 - .2010, z);
  gl_PointSize = size * uPx * uF / z;
}`;

const FS = HEAD + `
varying vec2 vUV; varying vec3 vN, vP; varying float vLayer, vType, vRnd;
void main(){
  float u = vUV.x, v = vUV.y, alpha = 1.;
  vec3 col;
  if (vType < .5) {
    vec3 n = normalize(vN), view = normalize(uEye - vP);
    if (dot(n, view) < 0.) n = -n;
    vec3 deep = vec3(.14,.12,.55), blue = vec3(.30,.42,.98), lilac = vec3(.74,.60,1.), cream = vec3(1.,.93,.72);
    col = mix(cream, blue, smoothstep(.04, .45, u));
    col = mix(col, mix(deep, lilac, vLayer/3.), smoothstep(.45, .95, u));
    float vein = pow(abs(sin(v*17. + sin(u*5. + vRnd*9.)*.7)), 10.);
    col += vein * .16 * (1.-u) + vein*.05;
    float diff = max(dot(n, normalize(vec3(-.35,.85,.4))), 0.);
    col *= .36 + .68*diff;
    col *= .62 + .38*smoothstep(0., .4, u);
    col += vec3(.55,.68,1.) * pow(1. - max(dot(n,view),0.), 3.) * .45;       // rim light
    col += vec3(.60,.75,1.) * smoothstep(.80, 1., abs(v)) * .30;             // bright edge
    col += vec3(1.,.72,.25) * (1.-smoothstep(0., .55, u)) * .28 * uBloom;    // warm heart
  } else if (vType < 1.5) {
    float vein = pow(abs(sin(v*28.)), 24.);
    col = mix(vec3(.015,.11,.10), vec3(.05,.27,.18), u) + vein*vec3(.04,.11,.07)*(1.-u*.5);
    col += vec3(.10,.24,.30) * smoothstep(.88, 1., u);
    col += vec3(.20,.15,.30) * exp(-dot(vP.xz,vP.xz)*.35) * .35;
  } else {
    vec2 d = gl_PointCoord - .5; float r = length(d)*2.;
    if (vType < 2.5) {
      if (r > 1.) discard;
      col = mix(vec3(1.,.55,.08), vec3(1.,.95,.55), u) * (1.15 - .4*r);
    } else {
      alpha = exp(-r*r*4.) * vRnd;
      col = vec3(1.,.83,.42);
    }
  }
  if (uMirror > .5) { col *= vec3(.45,.55,.85); alpha *= .45 * exp(vP.y * -.45); }
  gl_FragColor = vec4(col, alpha);
}`;

const BGV = `attribute vec2 p; varying vec2 s; void main(){ s = p; gl_Position = vec4(p,0.,1.); }`;
const BGF = HEAD + `
varying vec2 s; uniform vec3 uRip[4];
void main(){
  vec2 q = s - uOff;
  vec3 d = normalize(uFw*uF + uRt*q.x*uAsp + uUp*q.y);
  if (d.y > -.02) discard;
  vec2 w = (uEye + d * (-uEye.y / d.y)).xz;
  float dist = length(w);
  float wave = sin(dist*9. - uT*1.8) * exp(-dist*.9);
  wave += .35*sin(w.x*3.1 + uT*.7) * sin(w.y*4.3 - uT*.9) * exp(-dist*.7);
  float tap = 0.;
  for (int i = 0; i < 4; i++) {
    float age = uT - uRip[i].z;
    if (age > 0. && age < 4.) {
      float k = length(w - uRip[i].xy) - age*1.1;
      tap += sin(k*18.) * exp(-k*k*9.) * (1. - age*.25);
    }
  }
  vec3 col = vec3(.20,.28,.62) * pow(max(wave,0.), 2.) * .8;
  col += vec3(.55,.62,1.) * max(tap,0.) * .75;
  col += vec3(.13,.09,.28) * exp(-dist*dist*.28) * uBloom;
  col *= smoothstep(.02, .2, -d.y);
  gl_FragColor = vec4(col, min(.9, max(col.r, max(col.g, col.b))));
}`;

function program(vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  for (const n of ['uT','uBloom','uMirror','uF','uAsp','uPx','uEye','uRt','uUp','uFw','uOff','uRip']) u[n] = gl.getUniformLocation(p, n);
  return { p, u };
}
const main = program(VS, FS), bg = program(BGV, BGF);
function buffer(a) { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(a), gl.STATIC_DRAW); return b; }
const meshB = buffer(MESH), dotB = buffer(DOTS), flyB = buffer(FLIES), quadB = buffer([-1,-1, 3,-1, -1,3]);
const aA = gl.getAttribLocation(main.p, 'aA'), aB = gl.getAttribLocation(main.p, 'aB'), aP = gl.getAttribLocation(bg.p, 'p');

/* ---------- view and interaction ---------- */
let born = 0, yaw = 0, yawTo = 0, lastTap = -9, ripN = 0, cam = null;
const rip = new Float32Array([0,0,-9, 0,0,-9, 0,0,-9, 0,0,-9]);
const total = MESH.length / 8, petals = total - padVerts, nDots = DOTS.length / 8, nFlies = FLIES.length / 8;
MESH.length = DOTS.length = FLIES.length = 0;

function uniforms(pr, t) {
  gl.useProgram(pr.p);
  const u = pr.u;
  gl.uniform1f(u.uT, t); gl.uniform1f(u.uBloom, Math.max(0, Math.min(1, (t - born) / 8)));
  gl.uniform1f(u.uF, cam.f); gl.uniform1f(u.uAsp, cam.asp); gl.uniform1f(u.uPx, cam.H / 2);
  gl.uniform2f(u.uOff, cam.x, cam.y);
  gl.uniform3fv(u.uEye, cam.eye); gl.uniform3fv(u.uRt, cam.rt); gl.uniform3fv(u.uUp, cam.up); gl.uniform3fv(u.uFw, cam.fw);
}
function draw(buf, mode, first, count) {
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(aA); gl.vertexAttribPointer(aA, 4, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(aB); gl.vertexAttribPointer(aB, 4, gl.FLOAT, false, 32, 16);
  gl.drawArrays(mode, first, count);
}
const clearAttribs = () => { for (let i = 0; i < 8; i++) gl.disableVertexAttribArray(i); };

return {
  /* view: { x, y: centre in clip space, w: on-screen flower width in canvas pixels, W, H: canvas size } */
  render(t, view) {
    yaw += (yawTo - yaw) * .08;
    const a = yaw + .22 * Math.sin(t * .17), pitch = .46, dist = 7;
    const fw = [-Math.sin(a)*Math.cos(pitch), -Math.sin(pitch), -Math.cos(a)*Math.cos(pitch)];
    const rt = [Math.cos(a), 0, -Math.sin(a)];
    const up = [-Math.sin(a)*Math.sin(pitch), Math.cos(pitch), -Math.cos(a)*Math.sin(pitch)];
    const eye = [-fw[0]*dist, .45 - fw[1]*dist, -fw[2]*dist];
    cam = { fw, rt, up, eye, asp: view.W / view.H, f: view.w * 14 / (3.2 * view.H), x: view.x, y: view.y, W: view.W, H: view.H };

    // water ripples: only shade the lower part of the screen
    clearAttribs();
    gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, 0, view.W, Math.min(view.H, Math.round((view.y + 1) / 2 * view.H + view.w * .35)));
    uniforms(bg, t); gl.uniform3fv(bg.u.uRip, rip);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadB); gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);

    clearAttribs(); uniforms(main, t);
    gl.enable(gl.DEPTH_TEST); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(main.u.uMirror, 1); draw(meshB, gl.TRIANGLES, padVerts, petals);   // reflection

    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(main.u.uMirror, 0); gl.disable(gl.BLEND);
    draw(meshB, gl.TRIANGLES, 0, total);
    draw(dotB, gl.POINTS, 0, nDots);

    gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
    draw(flyB, gl.POINTS, 0, nFlies);
    gl.depthMask(true);
  },
  drag(dx) { yawTo += dx * .007; },
  /* nx, ny: tap position in clip space */
  tap(nx, ny, t) {
    if (!cam) return;
    if (t - lastTap < .35) born = t;
    lastTap = t;
    const sx = (nx - cam.x) * cam.asp, sy = ny - cam.y;
    const d = [0,1,2].map(i => cam.fw[i]*cam.f + cam.rt[i]*sx + cam.up[i]*sy);
    if (d[1] < 0) { const k = -cam.eye[1] / d[1]; rip.set([cam.eye[0] + d[0]*k, cam.eye[2] + d[2]*k, t], ripN++ % 4 * 3); }
  },
  dispose() { [meshB, dotB, flyB, quadB].forEach(b => gl.deleteBuffer(b)); gl.deleteProgram(main.p); gl.deleteProgram(bg.p); },
};
};
