/* GLSL for the ice on the home page. The visualizer's HEAD goes in front of each, with its noise and hash. */

/**
 * The sheet of ice, grown once per size. Clear glaze sets in facets, each tilted its own way, with fine seams between them;
 * white rime creeps in from the frame in feathers. r: seams and feathers, b: how much rime, g and a: the facet's tilt.
 */
export const GROW = `
mat2 turn(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec4 facet(vec2 p){
  vec2 i = floor(p), f = fract(p), id = vec2(0); float a = 9., b = 9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g = vec2(x, y), c = i + g, r = g + vec2(hash(c), hash(c + 17.3)) - f; float d = dot(r, r);
    if(d < a){ b = a; a = d; id = c; } else if(d < b) b = d;
  }
  return vec4(hash(id + 3.1) * 2. - 1., hash(id + 8.7) * 2. - 1., sqrt(b) - sqrt(a), 1);
}
float feather(vec2 p){
  vec2 i = floor(p), f = fract(p), at = vec2(0), id = vec2(0); float near = 9.;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){
    vec2 g = vec2(x, y), c = i + g, r = g + vec2(hash(c), hash(c + 17.3)) - f; float d = dot(r, r);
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
}`;

/** Warmth left by the pointer: it spreads, and the ice takes it back. */
export const WARM = `
uniform sampler2D uHeat; uniform vec2 uPx; uniform vec4 uPath; uniform float uDt, uWarm;
void main(){
  float h = texture(uHeat, uv).r;
  float n = .25 * (texture(uHeat, uv + vec2(uPx.x, 0)).r + texture(uHeat, uv - vec2(uPx.x, 0)).r + texture(uHeat, uv + vec2(0, uPx.y)).r + texture(uHeat, uv - vec2(0, uPx.y)).r);
  h = max(0., mix(h, n, .3) * exp(-uDt * .24) - uDt * .025);
  vec2 k = vec2(uAspect, 1.), a = uPath.xy * k, b = uPath.zw * k, p = uv * k, ab = b - a;
  float d = length(p - a - ab * clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-6), 0., 1.));
  o = vec4(min(1.15, h + uWarm * exp(-d * d / .0032) * uDt * 7.), 0, 0, 1);
}`;

/** A picture, filling the pane. */
export const FIT = `
uniform sampler2D uTex; uniform float uShape;
void main(){ vec2 p = uv - .5; p *= uAspect > uShape ? vec2(1., uShape / uAspect) : vec2(uAspect / uShape, 1.); o = vec4(texture(uTex, p + .5).rgb, 1); }`;

/** The window: what's behind it, the ice on it, and where the ice has melted. */
export const WINDOW = `
uniform sampler2D uScene, uBlurred, uFrost, uHeat, uWas, uIs;
uniform vec2 uPx, uHeatPx; uniform vec3 uGlow; uniform float uIce, uLight, uTurn, uScroll;
// A minute turning: the old digits freeze over in patches and the new ones melt out in others. What's in both stays.
float digits(vec2 p, float late){
  vec2 q = vec2(p.x, p.y - uScroll);
  if(q.y < 0. || q.y > 1.) return 0.;
  float was = smoothstep(.36, .64, texture(uWas, q).a), is = smoothstep(.36, .64, texture(uIs, q).a);
  return max(min(was, is), max(was * (1. - smoothstep(late * .6, late * .6 + .2, uTurn)), is * smoothstep(.2 + late * .6, .4 + late * .6, uTurn)));
}
void main(){
  vec2 px = 1. / uPx; vec4 f = texture(uFrost, uv); vec2 tilt = f.ga; float rime = f.b;
  float late = clamp(fbm(uv * uPx / 46.) * 1.3 - .15, 0., 1.);
  float dg = digits(uv, late);
  vec2 rim = vec2(digits(uv + vec2(px.x * 1.6, 0), late) - digits(uv - vec2(px.x * 1.6, 0), late), digits(uv + vec2(0, px.y * 1.6), late) - digits(uv - vec2(0, px.y * 1.6), late));
  float heat = texture(uHeat, uv).r;
  vec2 wet = vec2(texture(uHeat, uv + vec2(uHeatPx.x, 0)).r - texture(uHeat, uv - vec2(uHeatPx.x, 0)).r, texture(uHeat, uv + vec2(0, uHeatPx.y)).r - texture(uHeat, uv - vec2(0, uHeatPx.y)).r);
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
  vec3 c = mix(sharp, mix(dim, pale, uLight), left);
  // Digits have to read on any wallpaper, so the light through them never comes only from the picture.
  vec3 lit = mix(max(sharp * 1.3, vec3(lum(sharp) * .5 + .34)), uGlow, .3) + .13, deep = mix(sharp * .36, uGlow * .42, .3);
  c = mix(c, mix(lit, deep, uLight), dg * .95);
  float facing = dot(rim, vec2(.7, -.7));
  c += max(facing, 0.) * .34 - max(-facing, 0.) * .24;
  c += (hash(uv * uPx) - .5) * (2. / 255.);
  o = vec4(c, 1);
}`;
