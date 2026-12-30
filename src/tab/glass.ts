/* GLSL for the window on the home page. The visualizer's HEAD goes in front of each, with its noise and hash. */

import type { GlassId } from '../shared/home.ts';

const CELLS = `
mat2 turn(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec2 seedOf(vec2 c){ return vec2(hash(c), hash(c + 17.3)); }
// The cell p falls in: its middle, how far p is from the nearest edge, and a number of its own.
vec4 cell(vec2 p){
  vec2 i = floor(p), f = fract(p), at = vec2(0), id = vec2(0); float near = 9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g = vec2(x, y), r = g + seedOf(i + g) - f; float d = dot(r, r);
    if(d < near){ near = d; at = r; id = g; }
  }
  float edge = 9.;
  for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){
    vec2 g = id + vec2(x, y), r = g + seedOf(i + g) - f, away = r - at;
    if(dot(away, away) > 1e-5) edge = min(edge, dot(.5 * (at + r), normalize(away)));
  }
  return vec4(p + at, edge, hash(i + id + 3.1));
}`;

/** What each kind of glass is grown from, once per size. What the four numbers mean is up to its own LOOK. */
export const GROW: Readonly<Record<GlassId, string>> = {
  /**
   * Clear glaze sets in facets, each tilted its own way, with fine seams between them; white rime creeps in from the frame in
   * feathers. r: seams and feathers, b: how much rime, g and a: the facet's tilt.
   */
  ice: `${CELLS}
vec4 facet(vec2 p){
  vec2 i = floor(p), f = fract(p), id = vec2(0); float a = 9., b = 9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g = vec2(x, y), c = i + g, r = g + seedOf(c) - f; float d = dot(r, r);
    if(d < a){ b = a; a = d; id = c; } else if(d < b) b = d;
  }
  return vec4(hash(id + 3.1) * 2. - 1., hash(id + 8.7) * 2. - 1., sqrt(b) - sqrt(a), 1);
}
float feather(vec2 p){
  vec2 i = floor(p), f = fract(p), at = vec2(0), id = vec2(0); float near = 9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g = vec2(x, y), c = i + g, r = g + seedOf(c) - f; float d = dot(r, r);
    if(d < near){ near = d; at = r; id = c; }
  }
  vec2 l = turn(hash(id + 3.1) * 6.2832) * at; float side = abs(l.y);
  float barb = abs(fract((l.x - side * .8) * 9. + noise(l * 7.) * .3) - .5) * 2.;
  return max(exp(-side * 22.), smoothstep(.6, 0., barb) * exp(-side * 2.4) * .8);
}
void main(){
  vec2 p = uv * vec2(uAspect, 1.);
  vec2 w = p + .06 * vec2(noise(p * 4.), noise(p * 4. + 9.)) + .010 * vec2(noise(p * 26.), noise(p * 26. + 5.));
  vec4 big = facet(w * 3.1), small = facet(w * 8.3 + 3.7);
  float seam = smoothstep(.045, 0., big.z) * .75 + smoothstep(.06, 0., small.z) * .3;
  float edge = min(min(uv.x, 1. - uv.x) * uAspect, min(uv.y, 1. - uv.y));
  float rime = smoothstep(.30, -.04, edge + .42 * (fbm(p * 2.7) - .47));
  float plume = feather(w * 4.) * .6 + feather(w * 10. + 4.7) * .5 + .5 * fbm(p * 34.);
  vec2 tilt = big.xy * .7 + small.xy * .3;
  o = vec4(seam * (1. - rime * .7) * .55 + rime * plume * 1.1, tilt.x, rime, tilt.y);
}`,
  /** r: the grain of the mist, g: where it lies thick. */
  rain: `void main(){ vec2 p = uv * vec2(uAspect, 1.); o = vec4(noise(p * 210.) * .6 + noise(p * 420.) * .4, fbm(p * 2.2 + 4.), 0, 1); }`,
  /** r: the grain, which is thousands of beads too small to see one by one; g: where the breath lies thick. */
  mist: `${CELLS} void main(){ vec2 p = uv * vec2(uAspect, 1.); vec4 bead = cell(p * 128.); o = vec4(smoothstep(.02, .34, bead.z) * (.35 + .65 * bead.w), fbm(p * 1.9 + 2.), noise(p * 5.), 1); }`,
  /** r and g: the middle of the pane, b: how far its lead is, a: the pane's own number. */
  stained: `${CELLS} void main(){
  vec2 p = uv * vec2(uAspect, 1.), w = p * 6.4; w.x += .35 * sin(w.y * .9 + .7);
  vec4 c = cell(w); vec2 mid = c.xy; mid.x -= .35 * sin(mid.y * .9 + .7);
  o = vec4(mid / 6.4 / vec2(uAspect, 1.), c.z, c.w);
}`,
  /** r: how high the gold stands, b: how near it is, g and a: the shard's tilt. */
  kintsugi: `${CELLS} void main(){
  vec2 p = uv * vec2(uAspect, 1.);
  vec2 w = p + .13 * vec2(fbm(p * 2.6), fbm(p * 2.6 + 9.)) + .012 * vec2(noise(p * 30.), noise(p * 30. + 5.));
  vec4 big = cell(w * 2.15 + 1.3), small = cell(w * 5.2 + 3.7);
  float wide = .011 + .030 * noise(p * 5.) * noise(p * 13. + 3.);
  float thin = step(.52, big.w) * smoothstep(.0, .3, big.z) * (.006 + .013 * noise(p * 17.));
  float a = 1. - big.z / wide, b = thin > .001 ? 1. - small.z / (thin * 2.4) : -9.;
  float up = clamp(max(a, b), 0., 1.);
  o = vec4(sqrt(up * (2. - up)), hash(vec2(big.w, 1.)) * 2. - 1., smoothstep(.16, 0., min(big.z, small.z * step(.52, big.w) + 9. * step(big.w, .52))), hash(vec2(big.w, 7.)) * 2. - 1.);
}`,
};

/** Warmth left by the pointer: it spreads, and the glass takes it back. On wet glass it runs down as well, and so do the digits. */
export const WARM = `
uniform sampler2D uHeat, uIs; uniform vec2 uPx, uCool; uniform vec4 uPath; uniform float uDt, uWarm, uWet, uScroll;
void main(){
  float h = texture(uHeat, uv).r;
  float n = .25 * (texture(uHeat, uv + vec2(uPx.x, 0)).r + texture(uHeat, uv - vec2(uPx.x, 0)).r + texture(uHeat, uv + vec2(0, uPx.y)).r + texture(uHeat, uv - vec2(0, uPx.y)).r);
  h = max(0., mix(h, n, .3 * (1. - uWet * .75)) * exp(-uDt * uCool.x) - uDt * uCool.y);
  if(uWet > 0.){
    float lane = uv.x * uAspect * 58.;
    float open = smoothstep(.70, .86, noise(vec2(lane, floor(uTime * .11 + hash(vec2(floor(lane), 2.)))) + vec2(0, 40.)));
    vec2 q = vec2(uv.x, uv.y - uScroll);
    float fed = q.y > 0. && q.y < 1. ? smoothstep(.4, .7, texture(uIs, q).g) * .62 : 0.;
    float above = texture(uHeat, uv + vec2((noise(vec2(uv.y * 24., lane)) - .5) * uPx.x * 1.6, uDt * (.05 + .10 * hash(vec2(floor(lane), 5.))) + uPx.y * .5)).r;
    h = max(h, uWet * open * max(fed, above * (1. - uDt * .55)));
  }
  vec2 k = vec2(uAspect, 1.), a = uPath.xy * k, b = uPath.zw * k, p = uv * k, ab = b - a;
  float d = length(p - a - ab * clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0., 1.));
  o = vec4(min(1.15, h + uWarm * exp(-d * d / mix(.0032, .0011, uWet)) * uDt * mix(7., 16., uWet)), 0, 0, 1);
}`;

/** A picture filling the pane, taking over from the one before it. */
export const FIT = `
uniform sampler2D uTex, uOld; uniform float uShape, uOldShape, uT;
vec3 fill(sampler2D t, float shape){ vec2 p = uv - .5; p *= uAspect > shape ? vec2(1., shape / uAspect) : vec2(uAspect / shape, 1.); return texture(t, p + .5).rgb; }
void main(){ o = vec4(mix(fill(uOld, uOldShape), fill(uTex, uShape), uT), 1); }`;

/** How each glass shows what's behind it. `dg` is where a digit is, `heat` and `wet` where the pointer has been, and which way that slopes. */
const LOOK: Readonly<Record<GlassId, string>> = {
  ice: `
vec3 glass(vec2 px, vec4 f, float dg, vec2 rim, float heat, vec2 wet){
  vec2 tilt = f.ga; float rime = f.b;
  float melt = smoothstep(.22, .58, heat - (f.r - .2) * .22 - tilt.x * .05);
  float ice = clamp(uIce * 1.35, 0., 1.) * (1. - melt), left = ice * (1. - dg);
  vec2 slope = vec2(texture(uFrost, uv + vec2(px.x * 1.5, 0)).r - f.r, texture(uFrost, uv + vec2(0, px.y * 1.5)).r - f.r);
  vec3 sharp = texture(uScene, uv - rim * .010 - wet * .06 * ice).rgb;
  vec3 bent = texture(uScene, uv + tilt * .05 + slope * .04).rgb, haze = texture(uBlurred, uv + tilt * .035).rgb;
  vec3 body = mix(bent, haze, clamp(.40 + .35 * uIce + rime * .5, 0., 1.));
  float lean = dot(tilt, vec2(-.55, .7));
  float glint = pow(max(0., dot(normalize(vec3(-slope * 6., 1.)), normalize(vec3(-.5, .65, .6)))), 10.);
  vec3 cold = vec3(.66, .79, .95);
  vec3 dim = body * (.54 + .15 * lean) + cold * (f.r * .30 + rime * .07 + glint * .05 + .012 + .016 * lean);
  vec3 pale = mix(body, vec3(.94, .965, .99), .52 + .28 * rime) + lean * .05 + f.r * .14 + glint * .04 - .02;
  return mix(sharp, mix(dim, pale, uLight), left);
}`,

  rain: `
// Drops sliding down one set of lanes. xy: how the drop bends light, z: how clear its trail is, w: how much of a drop is here.
vec4 slide(vec2 p, float lanes, float seed, float many){
  float t = uTime + seed * 40.; vec2 g = vec2(p.x * lanes, p.y * lanes * .26);
  float lane = floor(g.x), r = hash(vec2(lane, seed)); g.y += t * (.035 + .05 * r) + r * 17.;
  vec2 id = vec2(lane, floor(g.y)); float q = hash(id + seed * 3.1), s = hash(id + 7.7);
  if(q > many) return vec4(0);
  float side = (hash(id + 1.9) - .5) * .5 + .11 * sin(p.y * 17. + q * 40.) + .04 * sin(p.y * 43. + s * 9.);
  // It clings, then lets go.
  float a = fract(t * (.05 + .07 * s) + s), rest = .34 * (smoothstep(0., .82, a) - smoothstep(.82, 1., a));
  vec2 f = vec2(fract(g.x) - .5 - side, fract(g.y)); float y = (f.y - .3 - rest) * 3.85, rad = .13 + .13 * s;
  vec2 d = vec2(f.x, y * (y > 0. ? .62 : 1.12)) / rad; float l = length(d), body = smoothstep(1., .86, l);
  float up = smoothstep(0., .2, y) * smoothstep(2.5, .3, y);
  float trail = smoothstep(rad * .85, rad * .5, abs(f.x)) * up;
  vec2 b = vec2(f.x, (fract(p.y * lanes * 1.7 + s) - .5) * .59); float br = rad * .42 * up * (.4 + .6 * hash(id + floor(p.y * lanes * 1.7 + s)));
  float bl = length(b) / max(br, 1e-3), bead = smoothstep(1., .8, bl);
  return vec4(d * body + b / max(br, 1e-3) * bead * (1. - body), trail, max(body, bead));
}
// Drops that stay put, dry up and come back.
vec4 still(vec2 p, float size, float many){
  vec2 g = p * size, id = floor(g), f = fract(g) - .5; float q = hash(id + 11.), s = hash(id + 5.);
  if(q > many) return vec4(0);
  float life = fract(uTime * (.015 + .03 * s) + q * 31.), rad = (.10 + .20 * s) * smoothstep(0., .06, life) * smoothstep(1., .35, life);
  vec2 d = (f - (vec2(hash(id + 2.), hash(id + 8.)) - .5) * .45) / max(rad, 1e-3); float body = smoothstep(1., .8, length(d));
  return vec4(d * body, 0, body);
}
vec3 glass(vec2 px, vec4 f, float dg, vec2 rim, float heat, vec2 wet){
  vec2 p = uv * vec2(uAspect, 1.); float many = .25 + .75 * uIce;
  vec4 a = slide(p, 9., 1., many * .85), b = slide(p + 3.3, 17., 2., many * .8), c = still(p, 26., many * .75), e = still(p + 7., 47., many * .6);
  vec4 d = a; d = d.w > .5 ? d : b.w > d.w ? vec4(b.xy, d.z, b.w) : d; d = d.w > .5 ? d : c.w > d.w ? vec4(c.xy, d.z, c.w) : d; d = d.w > .5 ? d : e.w > d.w ? vec4(e.xy, d.z, e.w) : d;
  float wiped = max(dg, smoothstep(.12, .45, heat + (f.r - .5) * .16)), clear = max(max(a.z, b.z), wiped);
  float drop = d.w * (1. - dg) * step(.001, uIce), l = length(d.xy);
  vec3 sharp = texture(uScene, uv - rim * .010).rgb, haze = texture(uBlurred, uv).rgb;
  vec3 veil = mix(haze * .74 + vec3(.045, .058, .075) * (.6 + f.g + f.r * .35), mix(haze, vec3(.90, .93, .96), .58) + (f.r - .5) * .03, uLight);
  vec3 seen = mix(sharp, veil, clamp(uIce * 1.3, 0., 1.) * (1. - clear));
  // A drop is a lens: it shows the whole window, small and upside down.
  vec3 inside = mix(texture(uScene, uv - d.xy * vec2(.16 / uAspect, .16)).rgb, texture(uBlurred, .5 - d.xy * .42).rgb, .45) * (1.12 - .55 * smoothstep(.45, 1., l));
  float shine = smoothstep(.42, .12, length(d.xy - vec2(-.38, .46))) * .75 + smoothstep(.75, 1., l) * max(0., dot(d.xy, vec2(.5, -.7))) * .35;
  return mix(seen, inside + shine * vec3(.9, .96, 1.), drop);
}`,

  mist: `
vec3 glass(vec2 px, vec4 f, float dg, vec2 rim, float heat, vec2 wet){
  float bare = max(dg, smoothstep(.13, .42, heat + (f.r - .5) * .12));
  float thick = clamp(uIce * (1.05 + .5 * (f.g - .5)) * 1.25, 0., 1.), left = thick * (1. - bare);
  vec3 sharp = texture(uScene, uv - rim * .010 - wet * .035).rgb, haze = texture(uBlurred, uv + (f.r - .5) * .006).rgb;
  float drift = .5 + .5 * noise(uv * vec2(uAspect, 1.) * 2.4 + vec2(uTime * .02, -uTime * .035));
  vec3 cold = mix(vec3(lum(haze)), vec3(.62, .72, .84), .55);
  vec3 dim = haze * .56 + cold * (.17 + .13 * drift) + (f.r - .45) * .055, pale = mix(haze, vec3(.93, .95, .97), .68) + (f.r - .45) * .05;
  vec3 c = mix(sharp * mix(.96, 1.04, uLight), mix(dim, pale, uLight), left);
  // Water gathers along the edge of anything wiped, and catches the light.
  float bank = smoothstep(.10, .20, heat) * smoothstep(.46, .28, heat) * (1. - dg) * uIce;
  return c + bank * (.10 * dot(normalize(wet + 1e-5), vec2(.6, -.8)) + .035) * mix(vec3(.85, .93, 1.), vec3(.5), uLight);
}`,

  stained: `
vec3 around(vec3 c, float a){ vec3 k = vec3(.57735); return c * cos(a) + cross(k, c) * sin(a) + k * dot(k, c) * (1. - cos(a)); }
vec3 glass(vec2 px, vec4 f, float dg, vec2 rim, float heat, vec2 wet){
  vec2 p = uv * vec2(uAspect, 1.), at = f.rg; float wide = .014 + .044 * uIce;
  vec2 ripple = vec2(noise(p * 15. + f.a * 40.) - .5, noise(p * 15. + 9. + f.a * 40.) - .5);
  vec3 sharp = texture(uScene, uv - rim * .010).rgb;
  // Every pane is its own melt: the cover's colour there, turned a little way round the wheel. A grey cover borrows the theme's.
  vec3 dye = texture(uBlurred, at).rgb; float grey = 1. - smoothstep(.04, .22, max(dye.r, max(dye.g, dye.b)) - min(dye.r, min(dye.g, dye.b)));
  dye = vivid(around(mix(dye, uGlow * (.4 + lum(dye)), grey * .7), (f.a - .5) * 2.1), 1.9);
  dye = max(dye, 0.) / max(max(dye.r, max(dye.g, dye.b)), .12) * (.34 + .42 * hash(vec2(f.a, 4.)));
  vec3 seen = texture(uBlurred, uv + ripple * .05).rgb;
  float lamp = smoothstep(.02, .55, texture(uHeat, at).r), wave = .5 + .5 * sin(dot(at, vec2(5.2, 3.4)) - uTime * .42 + f.a * 2.4);
  vec3 lit = mix(seen, dye, .30 + .62 * uIce) * (.80 + .36 * wave) * (.80 + .5 * noise(p * 15. + f.a * 40.));
  lit += dye * lamp * 1.15 + uGlow * lamp * .10;
  // Light pools toward the top of each pane, as it does in thick old glass.
  lit *= .86 + .5 * clamp(dot(uv - at, vec2(-1.2, 3.2)) + .3, 0., 1.);
  vec3 c = mix(lit, mix(lit, vec3(1), .42) + .06, uLight);
  float e = f.b, h = smoothstep(wide * 1.25, wide * .8, e);
  vec2 n = vec2(texture(uFrost, uv + vec2(px.x * 1.5, 0)).b - texture(uFrost, uv - vec2(px.x * 1.5, 0)).b, texture(uFrost, uv + vec2(0, px.y * 1.5)).b - texture(uFrost, uv - vec2(0, px.y * 1.5)).b);
  float bevel = dot(normalize(n + 1e-6), vec2(-.5, .85)) * smoothstep(0., wide * .55, e);
  vec3 lead = vec3(.070, .074, .084) + .10 * max(bevel, 0.) + .035 * noise(p * 60.) + .22 * pow(max(bevel, 0.), 6.);
  c *= 1. - .55 * smoothstep(wide * 3.2, wide, e);
  // The digits are set in lead as well. On a light page they're as dark as the lead, so there they stand in bright glass.
  float near = smoothstep(.20, .36, soft(uv)) * (1. - dg), halo = smoothstep(.02, .30, soft(uv)) * uLight;
  c = mix(mix(c, vec3(.97), halo * .75), lead, max(h * step(.001, uIce) * (1. - halo), near * (1. - uLight)));
  return mix(c, sharp, dg);
}`,

  kintsugi: `
vec3 glass(vec2 px, vec4 f, float dg, vec2 rim, float heat, vec2 wet){
  vec2 p = uv * vec2(uAspect, 1.), tilt = f.ga; float k = clamp(uIce * 1.4, 0., 1.);
  vec3 sharp = texture(uScene, uv - rim * .010).rgb;
  vec3 body = mix(texture(uScene, uv + tilt * .030 * k).rgb, texture(uBlurred, uv + tilt * .03 * k).rgb, .35 * k);
  float lean = dot(tilt, vec2(-.55, .7)), sheen = exp(-dot(p - uAim * vec2(uAspect, 1.), p - uAim * vec2(uAspect, 1.)) * 1.6);
  vec3 shard = mix(body * (.60 + .13 * lean) + .05 * sheen * (1. + lean), mix(body, vec3(.965, .96, .95), .58) + .03 * lean, uLight);
  vec3 c = mix(sharp, shard * (1. - mix(.42, .13, uLight) * f.b * (1. - f.r)), k);
  float s = 1.5; vec2 n = vec2(texture(uFrost, uv + vec2(px.x * s, 0)).r - texture(uFrost, uv - vec2(px.x * s, 0)).r, texture(uFrost, uv + vec2(0, px.y * s)).r - texture(uFrost, uv - vec2(0, px.y * s)).r);
  n += .16 * vec2(noise(p * 70.) - .5, noise(p * 70. + 5.) - .5);
  vec3 nn = normalize(vec3(-n * 1.5, .62)), l = normalize(vec3((uAim - uv) * vec2(uAspect, 1.), .42));
  float dif = max(0., dot(nn, l)), spec = pow(max(0., reflect(-l, nn).z), 9.);
  vec3 gold = mix(vec3(.24, .125, .030), vec3(.93, .66, .24), smoothstep(.05, .95, dif * .75 + .28 * nn.y + .2)) + vec3(1., .86, .55) * spec * (.55 + .6 * sheen);
  gold *= .85 + .3 * noise(p * 130.);
  float speck = step(.988, hash(floor(uv * uPx / 2.))) * pow(.5 + .5 * sin(uTime * 1.7 + 40. * hash(floor(uv * uPx / 2.) + 3.)), 6.);
  gold += vec3(1., .9, .65) * speck * 1.1;
  gold += vec3(1.1, .42, .08) * smoothstep(.1, .9, heat) * (.55 + .2 * sin(uTime * 3. + p.x * 20.));
  float on = smoothstep(.12, .5, f.r) * step(.001, uIce) * smoothstep(0., .35, uIce + f.r * .3);
  c += vec3(.9, .45, .1) * smoothstep(.1, .8, heat) * f.b * .35;
  return mix(mix(c, gold, on), sharp, dg);
}`,
};

/** The window: what's behind it, the glass, and the time in the glass, either melted through it or standing on it as liquid metal. */
export const windowOf = (glass: GlassId): string => `
uniform sampler2D uScene, uBlurred, uFrost, uHeat, uWas, uIs;
uniform vec2 uPx, uHeatPx, uAim; uniform vec4 uBox; uniform vec3 uGlow; uniform float uIce, uLight, uTurn, uScroll, uMetal, uBulge;
bool off(vec2 q){ return q.y < 0. || q.y > 1.; }
// A minute turning: the old digits freeze over in patches and the new ones melt out in others. What's in both stays.
float digits(vec2 p, float late){
  vec2 q = vec2(p.x, p.y - uScroll);
  if(off(q)) return 0.;
  float was = smoothstep(.36, .64, texture(uWas, q).g), is = smoothstep(.36, .64, texture(uIs, q).g);
  return max(min(was, is), max(was * (1. - smoothstep(late * .6, late * .6 + .2, uTurn)), is * smoothstep(.2 + late * .6, .4 + late * .6, uTurn)));
}
float soft(vec2 p){ vec2 q = vec2(p.x, p.y - uScroll); return off(q) ? 0. : mix(texture(uWas, q).r, texture(uIs, q).r, smoothstep(.2, .8, uTurn)) * (1. - uMetal); }

// The metal: how deep it is here. While a minute turns the two times are one pool that hasn't decided yet.
float pool(vec2 p){
  vec2 k = vec2(uAspect, 1.), w = p * k; float stir = sin(uTurn * 3.1416);
  p += (vec2(noise(w * 7. + uTime * .5), noise(w * 7. + 9. - uTime * .5)) - .5) * (.0035 + .030 * stir) / k;
  vec2 q = vec2(p.x, p.y - uScroll);
  if(off(q)) return 0.;
  float t = smoothstep(.1, .9, uTurn), d = mix(texture(uWas, q).r, texture(uIs, q).r, t);
  d += .13 * stir * smoothstep(.12, .4, d);
  return d + .22 * smoothstep(.15, .9, texture(uHeat, p).r) * smoothstep(.2, .5, d);
}
vec3 room(vec3 r){
  vec3 c = texture(uBlurred, .5 + r.xy * vec2(.40, .46)).rgb;
  c = mix(c, vec3(lum(c)), .25) * 1.25 + uGlow * .05;
  float roof = smoothstep(-.05, .85, r.y + .10 * sin(r.x * 2.6 + uTime * .35));
  c = mix(c * .42, vec3(.90, .945, 1.), roof * .82);
  c *= 1. - .80 * smoothstep(.17, .0, abs(r.y + .10 + .07 * sin(r.x * 3.4 - uTime * .28)));
  c += vec3(1., .97, .92) * smoothstep(.13, .03, abs(r.x + .62 + .05 * sin(uTime * .4))) * smoothstep(-.5, .1, r.y) * .9;
  return c + vec3(.85, .93, 1.) * smoothstep(.09, .02, abs(r.x - .72)) * .5;
}
vec3 metal(vec3 c, vec2 px){
  // Most of the window has no metal on it, and this is the costliest thing in it.
  vec2 q = vec2(uv.x, uv.y - uScroll); if(any(lessThan(q, uBox.xy)) || any(greaterThan(q, uBox.zw))) return c;
  float d = pool(uv), on = smoothstep(.47, .53, d);
  float shade = smoothstep(.12, .62, pool(uv + vec2(-.0045 / uAspect, .011)));
  c *= 1. - .5 * shade * (1. - on);
  if(on <= 0.) return c;
  vec2 s = px * 1.6, g = vec2(pool(uv + vec2(s.x, 0)) - pool(uv - vec2(s.x, 0)), pool(uv + vec2(0, s.y)) - pool(uv - vec2(0, s.y))) / 3.2 * uBulge;
  // Steep at the edge and flat in the middle, like a bead of something heavy.
  vec3 n = normalize(vec3(-g * (1.9 - 1.1 * smoothstep(.5, .95, d)), 1.));
  n.xy += .05 * vec2(noise(uv * vec2(uAspect, 1.) * 26. + uTime * .7) - .5, noise(uv * vec2(uAspect, 1.) * 26. + 7. - uTime * .6) - .5); n = normalize(n);
  vec3 m = room(reflect(vec3(0, 0, -1), n)); float graze = pow(1. - n.z, 2.5);
  m = mix(m, vec3(.97, .985, 1.), graze * .45) * (.93 + .07 * n.y); m += pow(max(0., dot(n, normalize(vec3(-.42, .62, .66)))), 60.) * 1.1;
  return mix(c, m, on);
}
${LOOK[glass]}
void main(){
  vec2 px = 1. / uPx; vec4 f = texture(uFrost, uv);
  float late = clamp(fbm(uv * uPx / 46.) * 1.3 - .15, 0., 1.), cut = 1. - uMetal;
  float dg = cut * digits(uv, late);
  vec2 rim = cut * vec2(digits(uv + vec2(px.x * 1.6, 0), late) - digits(uv - vec2(px.x * 1.6, 0), late), digits(uv + vec2(0, px.y * 1.6), late) - digits(uv - vec2(0, px.y * 1.6), late));
  float heat = texture(uHeat, uv).r;
  vec2 wet = vec2(texture(uHeat, uv + vec2(uHeatPx.x, 0)).r - texture(uHeat, uv - vec2(uHeatPx.x, 0)).r, texture(uHeat, uv + vec2(0, uHeatPx.y)).r - texture(uHeat, uv - vec2(0, uHeatPx.y)).r);
  vec3 c = glass(px, f, dg, rim, heat, wet);
  if(uMetal > .5) c = metal(c, px);
  else {
    // Digits have to read on any wallpaper, so the light through them never comes only from the picture.
    vec3 sharp = texture(uScene, uv - rim * .010).rgb;
    vec3 lit = mix(max(sharp * 1.3, vec3(lum(sharp) * .5 + .34)), uGlow, .3) + .13, deep = mix(sharp * .36, uGlow * .42, .3);
    c = mix(c, mix(lit, deep, uLight), dg * .95);
    float facing = dot(rim, vec2(.7, -.7));
    c += max(facing, 0.) * .34 - max(-facing, 0.) * .24;
  }
  c += (hash(uv * uPx) - .5) * (2. / 255.);
  o = vec4(c, 1);
}`;
