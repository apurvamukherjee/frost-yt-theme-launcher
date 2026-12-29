/* GLSL for the visualizer. HEAD goes in front of every fragment shader that doesn't start with its own #version. */

export const HEAD = `#version 300 es
precision highp float;
in vec2 uv; layout(location=0) out vec4 o;
uniform float uAspect, uTime, uPhase, uKick, uBass, uMid, uHigh, uEnergy, uAmount;
uniform vec4 uKicks[6];              // age in seconds, strength, x, y
uniform vec3 uPal[6];
uniform sampler2D uCover, uSoft, uMelt;
vec2 coverUv(vec2 p){ return uAspect > 1. ? vec2(p.x, (p.y - .5) / uAspect + .5) : vec2((p.x - .5) * uAspect + .5, p.y); }
float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.-15.)+10.);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for(int i=0;i<4;i++){ s += a*noise(p); p = mat2(1.6,1.2,-1.2,1.6)*p + 7.3; a *= .5; } return s; }
vec2 curl(vec2 p){ float e = .02; return vec2(noise(p+vec2(0,e)) - noise(p-vec2(0,e)), noise(p-vec2(e,0)) - noise(p+vec2(e,0))) / (2.*e); }
float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
vec3 vivid(vec3 c, float s){ return max(vec3(0), mix(vec3(lum(c)), c, s)); }
`;

export const QUAD = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv = p*.5+.5; gl_Position = vec4(p,0,1); }`;

/** Cover cross-fade, blur, and the final grade (soft highlights, vignette, dither against banding). */
export const STAGE = {
  mix: `uniform sampler2D uA, uB; uniform float uT; void main(){ o = vec4(mix(texture(uA, uv).rgb, texture(uB, uv).rgb, uT), 1); }`,
  blur: `uniform sampler2D uTex; uniform vec2 uDir; void main(){ vec3 s = vec3(0); float w = 0.; for(float i=-12.;i<=12.;i++){ float k = exp(-i*i/50.); s += k*texture(uTex, uv + uDir*i).rgb; w += k; } o = vec4(s/w, 1); }`,
  grade: `uniform sampler2D uA, uB; uniform float uT; uniform vec2 uPx;
void main(){
  vec3 c = mix(texture(uA, uv).rgb, texture(uB, uv).rgb, uT);
  vec2 d = (uv - .5) * vec2(min(uAspect, 1.6), 1.);
  c = vivid(c, 1.1); c = mix(c, c * c * (3. - 2. * min(c, 1.)), .28); c *= 1. - .26 * smoothstep(.3, 1.2, length(d));
  c = mix(c, 1. - (1. - .72) * exp(-(c - .72) / (1. - .72)), step(.72, c));
  float n = hash(uv * uPx + fract(uTime) * 91.) + hash(uv * uPx + fract(uTime) * 53. + 17.) - 1.;
  o = vec4(c + n * (1.6 / 255. + .012 * sqrt(max(lum(c), 0.))), 1);
}`,
};

const FLUID = 'uniform sampler2D uVel, uPrs, uTmp, uDye; uniform vec2 uPx; uniform float uDt;';

/** A fluid simulation (velocity, pressure, dye) whose dye is the cover. */
export const INK = {
  advect: `${FLUID}
uniform vec4 uPointer;
void main(){
  vec2 v = texture(uVel, uv).xy;
  v = texture(uVel, uv - uDt * v / vec2(uAspect, 1)).xy * exp(-uDt * mix(1.1, .55, uEnergy));
  vec2 p = uv * vec2(uAspect, 1);
  v += uDt * (.05 + .62 * uEnergy + .22 * uMid) * curl(p * 1.9 + vec2(0, uPhase * .35));
  v += uDt * .15 * uEnergy * curl(p * 4.6 - uPhase * .5);
  vec2 d = p - uPointer.xy * vec2(uAspect, 1);
  v += uPointer.zw * exp(-dot(d, d) / .006);
  o = vec4(clamp(v, -3., 3.), 0, 1);
}`,
  jet: `${FLUID} uniform vec4 uJet; uniform float uWide;
void main(){ vec2 d = uv * vec2(uAspect, 1) - uJet.xy; o = vec4(texture(uVel, uv).xy + uJet.zw * exp(-dot(d, d) / uWide), 0, 1); }`,
  spin: `${FLUID} void main(){ o = vec4(texture(uVel, uv + vec2(uPx.x, 0)).y - texture(uVel, uv - vec2(uPx.x, 0)).y - texture(uVel, uv + vec2(0, uPx.y)).x + texture(uVel, uv - vec2(0, uPx.y)).x, 0, 0, 1); }`,
  swirl: `${FLUID} void main(){
float c = texture(uTmp, uv).x;
vec2 g = vec2(abs(texture(uTmp, uv + vec2(0, uPx.y)).x) - abs(texture(uTmp, uv - vec2(0, uPx.y)).x), abs(texture(uTmp, uv - vec2(uPx.x, 0)).x) - abs(texture(uTmp, uv + vec2(uPx.x, 0)).x));
o = vec4(texture(uVel, uv).xy + uDt * (.4 + 2.2 * uEnergy) * c * g / (length(g) + .02), 0, 1); }`,
  diverge: `${FLUID} void main(){
float l = texture(uVel, uv - vec2(uPx.x, 0)).x, r = texture(uVel, uv + vec2(uPx.x, 0)).x, b = texture(uVel, uv - vec2(0, uPx.y)).y, t = texture(uVel, uv + vec2(0, uPx.y)).y;
vec2 c = texture(uVel, uv).xy;
if (uv.x < uPx.x) l = -c.x; if (uv.x > 1. - uPx.x) r = -c.x; if (uv.y < uPx.y) b = -c.y; if (uv.y > 1. - uPx.y) t = -c.y;
o = vec4(.5 * (r - l + t - b), 0, 0, 1); }`,
  press: `${FLUID} void main(){ o = vec4((texture(uPrs, uv - vec2(uPx.x, 0)).x + texture(uPrs, uv + vec2(uPx.x, 0)).x + texture(uPrs, uv - vec2(0, uPx.y)).x + texture(uPrs, uv + vec2(0, uPx.y)).x - texture(uTmp, uv).x) * .25, 0, 0, 1); }`,
  project: `${FLUID} void main(){ o = vec4(texture(uVel, uv).xy - .5 * vec2(texture(uPrs, uv + vec2(uPx.x, 0)).x - texture(uPrs, uv - vec2(uPx.x, 0)).x, texture(uPrs, uv + vec2(0, uPx.y)).x - texture(uPrs, uv - vec2(0, uPx.y)).x), 0, 1); }`,
  flow: `${FLUID} uniform float uFresh; uniform vec4 uJets[2]; uniform vec3 uInks[2];
void main(){
  vec2 p = uv * vec2(uAspect, 1);
  vec3 c = texture(uDye, uv - uDt * texture(uVel, uv).xy / vec2(uAspect, 1)).rgb;
  vec3 still = vivid(texture(uMelt, coverUv(uv)).rgb, 1.25), sharp = vivid(texture(uCover, coverUv(uv)).rgb, 1.4); still = mix(still, vivid(texture(uSoft, coverUv(uv)).rgb, 1.3), .55);
  float patchy = smoothstep(.42, .68, fbm(p * 2.6 + vec2(uPhase * .22, -uPhase * .17)));
  c = mix(c, mix(still, sharp, smoothstep(.02, .35, uEnergy)), 1. - exp(-uDt * mix(.7, .05 + 1.15 * patchy, smoothstep(.02, .3, uEnergy))));
  for (int i = 0; i < 2; i++) { vec2 d = p - uJets[i].xy; c = mix(c, uInks[i], uJets[i].z * exp(-dot(d, d) / .0045)); }
  o = vec4(mix(c, still, uFresh), 1);
}`,
  show: `${FLUID} void main(){
  vec2 e = uPx * .55; vec3 c = texture(uDye, uv).rgb;
  vec2 g = vec2(lum(texture(uDye, uv + vec2(e.x, 0)).rgb) - lum(texture(uDye, uv - vec2(e.x, 0)).rgb), lum(texture(uDye, uv + vec2(0, e.y)).rgb) - lum(texture(uDye, uv - vec2(0, e.y)).rgb));
  vec3 n = normalize(vec3(-g * 7., 1.));
  float l = dot(n, normalize(vec3(-.45, .6, .75)));
  float gloss = pow(max(0., dot(n, normalize(vec3(-.3, .45, 1.)))), 60.);
  o = vec4(vivid(c, 1.18) * (.34 + .9 * l) + gloss * .05 * smoothstep(0., .3, length(g) * 6.), 1);
}`,
};

/** A wave equation, and the cover seen through its surface. */
export const POOL = {
  step: `uniform sampler2D uWave; uniform vec2 uPx; uniform vec4 uDrop; uniform float uWide;
void main(){
  vec2 c = texture(uWave, uv).xy;
  float l = texture(uWave, uv - vec2(uPx.x,0)).x, r = texture(uWave, uv + vec2(uPx.x,0)).x, b = texture(uWave, uv - vec2(0,uPx.y)).x, t = texture(uWave, uv + vec2(0,uPx.y)).x;
  float d1 = texture(uWave, uv + uPx).x + texture(uWave, uv - uPx).x + texture(uWave, uv + vec2(uPx.x, -uPx.y)).x + texture(uWave, uv + vec2(-uPx.x, uPx.y)).x;
  float h = c.x + (c.x - c.y) * .9945 + .36 * (.6667 * (l + r + b + t) + .16667 * d1 - 3.3333 * c.x);
  vec2 e = min(uv, 1. - uv) * vec2(uAspect, 1);
  h *= mix(.94, .9994, smoothstep(0., .09, min(e.x, e.y)));
  vec2 d = (uv - uDrop.xy) * vec2(uAspect, 1); float q = dot(d, d) / (uWide * uWide);
  h += uDrop.z * (1. - q) * exp(-q);
  o = vec4(h, c.x, 0, 1);
}`,
  show: `uniform sampler2D uWave; uniform vec2 uPx;
float cubic(vec2 p){ vec2 s = 1. / uPx, q = p * s - .5, f = fract(q); q -= f;
  vec2 w0 = (1.-f)*(1.-f)*(1.-f)/6., w1 = (4. - 6.*f*f + 3.*f*f*f)/6., w3 = f*f*f/6., w2 = 1. - w0 - w1 - w3, a = w0 + w1, b = w2 + w3, x = q - .5 + w1/a, y = q + 1.5 + w3/b;
  return a.y*(a.x*texture(uWave, vec2(x.x,x.y)*uPx).x + b.x*texture(uWave, vec2(y.x,x.y)*uPx).x) + b.y*(a.x*texture(uWave, vec2(x.x,y.y)*uPx).x + b.x*texture(uWave, vec2(y.x,y.y)*uPx).x); }
float swell(vec2 p){ float t = uTime * .32 + uPhase * .5; return (.010 + .010 * uEnergy) * (sin(dot(p, vec2(5.1, 2.3)) + t * 2.1) + sin(dot(p, vec2(-3.2, 5.7)) + t * 1.7) + .7 * sin(dot(p, vec2(8.3, -6.1)) - t * 2.9)); }
float H(vec2 p){ return cubic(p + uPx * .5) + swell(p * vec2(uAspect, 1)); }
void main(){
  vec2 e = uPx * 1.1; float h = H(uv), l = H(uv - vec2(e.x,0)), r = H(uv + vec2(e.x,0)), b = H(uv - vec2(0,e.y)), t = H(uv + vec2(0,e.y));
  vec2 g = vec2(r - l, t - b) / (2. * e.y); float bend = (l + r + b + t - 4. * h) / e.y;
  vec2 off = -g * .068 / vec2(uAspect, 1), split = off * .045;
  vec2 p = uv + off + (uv - .5) * -.03 * uBass;
  vec3 c = vec3(texture(uCover, coverUv(p + split)).r, texture(uCover, coverUv(p)).g, texture(uCover, coverUv(p - split)).b);
  c = mix(c, texture(uSoft, coverUv(p)).rgb, .35);
  c = vivid(c, 1.2) * .92;
  vec3 n = normalize(vec3(-g * 1.5, 1.));
  float light = clamp(-bend * .55, -.3, .75);
  c *= 1. + light;
  float s = pow(max(0., dot(n, normalize(vec3(-.36, .52, .9)))), 110.), rim = pow(1. - n.z, 1.4);
  c += (vec3(.9, .96, 1.) * s * .5 + texture(uMelt, coverUv(uv + g * .3)).rgb * rim * .55) * smoothstep(.0, .25, length(g));
  o = vec4(c, 1);
}`,
};

/** Spring-held particles, one per cell of the cover. */
export const DUST = {
  move: `uniform sampler2D uPos, uVel; uniform float uDt, uFresh; uniform vec4 uPointer;
layout(location=1) out vec4 o1;
void main(){
  ivec2 id = ivec2(gl_FragCoord.xy); vec4 P = texelFetch(uPos, id, 0), V = texelFetch(uVel, id, 0);
  float r = hash(vec2(id)), r2 = hash(vec2(id) + 71.);
  vec3 c = texture(uCover, coverUv(uv)).rgb; float L = lum(c);
  vec3 home = vec3((uv - .5) * vec2(uAspect, 1), (L - .45) * .22);
  if (uFresh > .5) { o = vec4(home, 1); o1 = vec4(0); return; }
  vec3 p = P.xyz, v = V.xyz, f = vec3(0);
  float loose = smoothstep(.03, .6, uEnergy) * (.35 + .9 * r);
  float k = mix(36., 17., loose); f += (home - p) * k - v * 1.7 * sqrt(k) * mix(1., .62, loose);
  vec2 q = p.xy * 2.1 + vec2(r2 * .18, uPhase * .28);
  f.xy += curl(q) * loose * (.30 + .42 * uMid); f.xy += curl(q * 2.7 + 9.) * loose * .15;
  f.z += (noise(p.xy * 3. + uPhase * .5) - .5) * loose * 1.9;
  for (int i = 0; i < 6; i++) { vec4 K = uKicks[i]; if (K.x > 1.4) continue;
    vec2 d = p.xy - (K.zw - .5) * vec2(uAspect, 1); float R = length(d) + 1e-3, s = exp(-pow((R - K.x * 1.15) / .11, 2.)) * K.y * exp(-K.x * 1.5);
    f.xy += d / R * s * 8.5 * (.45 + .8 * r); f.z += s * 11. * (.2 + r2); }
  vec2 m = p.xy - (uPointer.xy - .5) * vec2(uAspect, 1); f.xy += uPointer.zw * 9. * exp(-dot(m, m) / .012);
  v += f * uDt; p += v * uDt;
  o = vec4(p, 1); o1 = vec4(v, 0);
}`,
  dots: `#version 300 es
precision highp float; in vec3 col; in float a; in float px; out vec4 o;
void main(){ vec2 d = gl_PointCoord - .5; float r = length(d) * 2.; float e = 2.2 / px; o = vec4(col, a * (1. - smoothstep(1. - e, 1., r))); }`,
  dotsVertex: `#version 300 es
precision highp float; uniform sampler2D uPos, uVel, uCover; uniform float uAspect, uCols, uRows, uPxH, uHigh, uTime; uniform vec2 uTilt; out vec3 col; out float a; out float px;
void main(){
  ivec2 id = ivec2(gl_VertexID % int(uCols), gl_VertexID / int(uCols)); vec3 p = texelFetch(uPos, id, 0).xyz, v = texelFetch(uVel, id, 0).xyz;
  vec2 h = (vec2(id) + .5) / vec2(uCols, uRows); vec2 t = uAspect > 1. ? vec2(h.x, (h.y - .5) / uAspect + .5) : vec2((h.x - .5) * uAspect + .5, h.y);
  vec3 c = texture(uCover, t).rgb; float L = dot(c, vec3(.2126,.7152,.0722)); c = max(vec3(0), mix(vec3(L), c, 1.28));
  float s = 1. / (1. - clamp(p.z, -1.2, .7) * .75); vec2 q = (p.xy + p.z * uTilt) * mix(1., s, .85) * 1.03;
  float speed = length(v); px = clamp(uPxH / uRows * mix(1.34, 1.62, L) * s, 1.5, 26.);
  float spark = step(.985, fract(sin(float(gl_VertexID) * 12.9898) * 43758.5)) * uHigh;
  col = c * (.92 + .22 * min(1., speed) + spark * .45) * mix(.75, 1.12, clamp(.5 + p.z, 0., 1.)); a = 1.;
  gl_PointSize = px * (1. + spark * .35); gl_Position = vec4(q * 2. / vec2(uAspect, 1), 0, 1);
}`,
  back: `void main(){ o = vec4(vivid(texture(uMelt, coverUv(uv)).rgb, 1.2) * .2, 1); }`,
};

/** Lit folds of cloth. */
export const SILK = {
  show: `vec2 fold(vec2 p){ float t = uPhase * .34 + uTime * .035, amp = .46 + .12 * uBass;
  for (float i = 1.; i < 6.; i++) p += amp / i * sin(i * 1.18 * p.yx + vec2(t * (.9 + .12 * i), -t * (.7 + .15 * i)) + i * 1.9);
  return p; }
float H(vec2 p, out vec2 q){
  q = fold(p); float h = .5 * sin(q.x * 1.5 + q.y * .8) + .3 * sin(q.y * 2.3 - q.x * .7 + uPhase * .3) + .06 * (.4 + uMid) * sin(q.x * 6. + q.y * 4.);
  for (int i = 0; i < 6; i++) { vec4 K = uKicks[i]; if (K.x > 2.6) continue; float d = dot(p, normalize(vec2(.86, .5))) + 2.1 - K.x * 2.6; h += K.y * .62 * exp(-d * d * 9.) * exp(-K.x * .75); }
  return h; }
vec3 ramp(float x){ x = clamp(x, 0., .999) * 5.; int i = int(x); return mix(uPal[i], uPal[i + 1], smoothstep(0., 1., fract(x))); }
void main(){
  vec2 p = (uv - .5) * vec2(uAspect, 1) * 2.1; p = mat2(.89, .45, -.45, .89) * p; p.x *= .62;
  vec2 q, z; float e = .006, h = H(p, q); vec2 g = vec2(H(p + vec2(e, 0), z) - h, H(p + vec2(0, e), z) - h) / e;
  vec3 n = normalize(vec3(-g * .62, 1.)), l = normalize(vec3(-.5, .62, .62)), hv = normalize(l + vec3(0, 0, 1));
  vec3 dye = ramp(.5 + .5 * sin(q.x * .62 + q.y * .45 + h * .7));
  dye = mix(dye, texture(uMelt, coverUv(clamp(uv + g * .015, 0., 1.))).rgb, .38); dye = vivid(dye, 1.4);
  float d = dot(n, l) * .5 + .5, shade = mix(.22, 1.22, d * d) * mix(.55, 1.05, smoothstep(-.9, .7, h));
  vec3 T = normalize(vec3(1., 0., g.x * .62)); float th = dot(T, hv), sheen = pow(max(0., 1. - th * th), 9.) * pow(max(0., dot(n, hv)), 7.);
  float thread = .5 + .5 * sin((p.y * 1.6 + h * .25) * 300.); float weave = mix(1., .93 + .14 * thread, .55);
  vec3 c = dye * shade * weave + mix(vec3(1), dye * 1.6, .7) * sheen * (.22 + .2 * uHigh * thread);
  c += dye * pow(1. - n.z, 2.) * .16;
  o = vec4(c, 1);
}`,
};

/** The cover refracted through vertical glass ribs. */
export const REEDED = {
  show: `uniform sampler2D uBands;
vec3 scene(vec2 p){
  vec2 q = p * vec2(uAspect, 1), w = vec2(fbm(q * 1.4 + uPhase * .16), fbm(q * 1.4 + 5.2 - uPhase * .13)) - .47;
  vec2 z = (p - .5) * (.9 - .1 * uKick) + .5 + w * (.22 + .3 * uEnergy);
  return mix(texture(uSoft, coverUv(z)).rgb, texture(uMelt, coverUv(z)).rgb, .3); }
void main(){
  float n = floor(17. * uAspect + .5), x = uv.x * n, id = floor(x), f = fract(x) * 2. - 1., mid = (id + .5) / n;
  float b = texture(uBands, vec2(abs(mid - .5) * 1.86, .5)).r * uAmount * mix(.3, 1.15, uEnergy);
  float lens = sqrt(max(0., 1. - f * f * .96)), slope = f / max(.22, lens);
  float rough = (hash(gl_FragCoord.xy) - .5) * .012;
  vec2 p = vec2(mid + f * .5 / n, uv.y);
  p.x += -slope * (.030 + .062 * b) / max(1., uAspect * .6) + rough;
  p.y += rough + (b - .05) * .14 * sin(uv.y * 5. + id * .7 + uPhase * 1.2) + .012 * sin(id * 2.4 + uTime * .2);
  vec3 c = vivid(scene(p), 1.32);
  float edge = smoothstep(.72, 1., abs(f));
  c *= mix(1.05, .66, edge * edge) * (.8 + .26 * lens);
  c += mix(vec3(.8), c * 1.7, .6) * (.05 + .16 * b) * exp(-pow((f + .55) * 6.5, 2.)) * (.45 + .55 * smoothstep(-.1, 1.1, uv.y));
  c += c * .22 * b * lens;
  o = vec4(c, 1);
}`,
};

/** Blended colour fields, mixed in Oklab so the blends stay clean. */
export const DRIFT = {
  show: `vec3 enc(vec3 c){ c = pow(c, vec3(2.2)); vec3 l = mat3(.4122,.2119,.0883,.5363,.6807,.2817,.0514,.1074,.6300) * c; l = pow(max(l, 0.), vec3(1./3.)); return mat3(.2105,1.9780,.0259,.7936,-2.4286,.7828,-.0041,.4506,-.8087) * l; }
vec3 dec(vec3 c){ vec3 l = mat3(1,1,1,.3963,-.1056,-.0894,.2158,-.0639,-1.2915) * c; l = l*l*l; return pow(max(mat3(4.0767,-1.2685,-.0042,-3.3077,2.6098,-.7034,.2310,-.3413,1.7076) * l, 0.), vec3(1./2.2)); }
void main(){
  vec2 A = vec2(uAspect, 1), p = (uv - .5) * A; float t = uPhase * .22 + uTime * .03;
  p += (.10 + .13 * uMid) * vec2(sin(p.y * 3.1 + t * 3.) + .5 * sin(p.y * 6.3 - t * 2.), cos(p.x * 2.7 - t * 2.4) + .5 * cos(p.x * 5.1 + t * 3.1));
  float r = length(p); p *= 1. - .11 * uKick * exp(-r * r * 1.6);
  vec3 s = enc(texture(uMelt, coverUv(uv)).rgb) * .06; float w = .06;
  for (int i = 0; i < 6; i++) { float k = float(i), a = k * 2.4 + t * (.8 + .17 * k);
    vec2 c = vec2(cos(a) * (.30 + .09 * sin(t * 1.3 + k)) * A.x, sin(a * 1.13 + k) * .40) * (1. + .16 * uBass);
    float R = (.30 + .05 * sin(t * 2. + k * 1.7)) * (i == 0 ? 1.25 : 1.) * (1. + .22 * uBass * (mod(k, 2.) < .5 ? 1. : -.4));
    float g = exp(-dot(p - c, p - c) / (R * R)) + 1e-4; g = pow(g, 1.5) * mix(1., .8, k / 5.); s += enc(uPal[i]) * g; w += g; }
  vec3 L = s / w; L.yz *= 1.42; L.x *= 1.04;
  o = vec4(dec(L) * .94, 1);
}`,
};
