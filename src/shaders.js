// sizes shared with the rest of the game, in wall units
export const PITCH_X = 1, PITCH_Y = 1.2;
export const R_IN = 0.35, R_OUT = 0.388, R_BEZEL = 0.442, GAP = 0.1;

const SIZES = `
const float R_IN = ${R_IN}, R_OUT = ${R_OUT}, R_BEZEL = ${R_BEZEL}, GAP = ${GAP};
const float R_BACK = .292;
`;

const DOORS = `
uniform vec4 doors;   // up, right, down, left before turning
const vec2 SIDE[4] = vec2[4](vec2(0, -1), vec2(1, 0), vec2(0, 1), vec2(-1, 0));

// how far inside a doorway a point of the ring is, >0 is open
float door(vec2 q) {
  float g = -1.;
  for (int k = 0; k < 4; k++) {
    if (doors[k] < .5) continue;
    vec2 s = SIDE[k];
    if (dot(q, s) > 0.) g = max(g, GAP - abs(dot(q, vec2(-s.y, s.x))));
  }
  return g;
}
`;

// enamel wall, lit by the street at night and by whichever windows are on
export const WALL = `
uniform sampler2D paint;
uniform vec2 centre;
uniform float lit[9];
void main() {
  vec4 c = texture(paint, uv);
  vec2 w = p + centre;
  // street lamp somewhere up on the left
  vec3 light = ambient() * (.62 + .34 * smoothstep(2.8, -2.4, w.y - .2 * w.x) + mix(.75, .3, day) * exp(-dot(w - vec2(-.5, -2.3), w - vec2(-.5, -2.3)) * .32));
  for (int i = 0; i < 9; i++) {
    vec2 q = w - vec2(float(i % 3) - 1., (float(i / 3) - 1.) * 1.2);
    float d = max(length(q) - .4, 0.);
    light += WARM * lit[i] * (.55 * exp(-d * 9.) + .16 * exp(-d * 2.6));
  }
  o = vec4(c.rgb * light, 1.);
}`;

// one drum: wallpaper at the back, slatted inside, ring with doors in it
export const ROOM = SIZES + DOORS + `
uniform sampler2D paper;
uniform vec2 cell;
uniform float turn, bright, bulb, cold;
uniform vec4 beam;    // light waiting in the tube on each side
uniform vec2 shift;   // parallax

float beams(vec2 at, out float haze) {
  float sum = 0.;
  for (int k = 0; k < 4; k++) {
    if (beam[k] < .004) continue;
    vec2 s = SIDE[k], src = s * 1.02;
    vec2 d = normalize(src - at);
    float b = dot(at, d), rim = (R_IN + R_OUT) * .5;
    float t = -b + sqrt(max(b * b - dot(at, at) + rim * rim, 0.));
    vec2 hit = at + d * t;
    float blur = .008 + .05 * t;
    float open = smoothstep(-blur, blur, door(rot(-turn) * hit)) * step(0., dot(hit, s));
    float across = abs(dot(at + d * ((R_OUT - dot(at, s)) / dot(d, s)), vec2(-s.y, s.x)));
    open *= smoothstep(GAP + blur, GAP - blur, across);
    sum += beam[k] * open * (1.05 - .5 * t);
  }
  haze = sum;
  return sum;
}

void main() {
  float r = length(p);
  if (r > R_OUT + .012) discard;
  vec2 q = rot(-turn) * p;
  float haze, sun = beams(p, haze);

  // back wall
  vec2 b = (p - shift) / R_BACK;
  vec3 c = texture(paper, (cell + .5 + .5 * b * .98) / 3.).rgb;
  float inside = R_BACK - length(p - shift * .9);
  float ao = smoothstep(0., .07, inside);
  vec3 lamp = WARM * bulb * (1.9 / (1. + pow(r / .105, 2.)) + .36);
  vec3 fill = vec3(1., .80, .58) * bright * (.44 + .2 * smoothstep(.3, -.3, p.y));
  vec3 light = ambient() * .34 + lamp + fill + vec3(1., .78, .47) * sun * 1.15;
  vec3 col = c * light * mix(.45, 1., ao);

  // slats round the inside
  float band = smoothstep(px, -px, inside);
  float a = atan(q.y, q.x) / 6.2832 * 40.;
  float slat = fract(a);
  float grain = noise(vec2(floor(a) * 7.3, r * 160.)) * .18 + hash(vec2(floor(a), 3.)) * .2;
  vec3 wood = vec3(.52, .335, .19) * (.78 + grain) * mix(.45, 1., smoothstep(0., .1, slat) * smoothstep(1., .9, slat));
  float deep = clamp((r - R_BACK) / (R_IN - R_BACK), 0., 1.);
  float facing = .55 + .45 * dot(p / r, vec2(0., 1.));
  vec3 side = wood * (ambient() * (.3 + .3 * deep) + lamp * 1.25 + fill * (.6 + .9 * facing) + WARM * sun * 1.3);
  side *= .55 + .45 * smoothstep(0., .35, deep);
  float g = door(q);
  float hole = smoothstep(-px, px, g - .004) * smoothstep(R_BACK + .004, R_BACK + .012, r);
  float tube = 0.;
  for (int k = 0; k < 4; k++) if (dot(p, SIDE[k]) > .7 * r) tube = beam[k];
  float lined = smoothstep(GAP + .01, GAP - .01, min(abs(p.x), abs(p.y)));
  vec3 beyond = mix(vec3(.02, .022, .03), WARM * 1.15 * tube + vec3(.022), lined);
  beyond += WARM * .42 * max(bulb, bright) * (1. - tube) * smoothstep(R_BACK - .02, R_IN, r);
  beyond = mix(beyond, vec3(.50, .66, .84) * ambient() * 1.15, cold * .9);
  side = mix(side, beyond, hole);
  col = mix(col, side, band);

  // every doorway has a glass flap, like a cat door
  float flap = cover(abs(r - R_IN - .004) - .0042) * smoothstep(-px, px, g);
  col = mix(col, vec3(.62, .74, .84) * (ambient() * .8 + fill + lamp) + WARM * (tube + sun) * .5, flap * .75);

  // front edge of the drum
  float rim = cover(abs(r - (R_IN + R_OUT) * .5) - (R_OUT - R_IN) * .5);
  float edge = (r - R_IN) / (R_OUT - R_IN);
  vec3 metal = vec3(.60, .40, .22) * (.75 + .3 * noise(q * 46.));
  metal *= ambient() * (.7 - .35 * p.y / r) + (lamp * 2.2 + fill * 1.3 + WARM * sun) * smoothstep(1., .0, edge) + .05 * WARM * bulb;
  metal *= .5 + .5 * smoothstep(0., .16, edge) * smoothstep(1., .7, edge);
  col = mix(col, metal, rim * (1. - smoothstep(-px, px, g)));

  // the bulb sits on the axle so it stays put when the drum turns
  float base = cover(r - .034);
  col = mix(col, vec3(.42, .29, .13) * (light + .08), base);
  float glass = cover(r - .026);
  vec3 dead = vec3(.30, .33, .36) * (ambient() + WARM * bright * .5) + smoothstep(.012, .0, length(p + vec2(.008, .009))) * .25;
  col = mix(col, mix(dead, vec3(5., 4.2, 2.8), clamp(bulb * 1.4, 0., 1.)), glass);
  col += vec3(1., .82, .55) * bulb * 1.3 * exp(-r * r * 420.);

  col = mix(col, col * vec3(.72, .9, 1.12) + vec3(.012, .02, .03), cold);
  o = vec4(film(col), 1.) * cover(r - R_OUT - .01);
}`;

// what sits between you and the room: haze in the light, frost, reflections
export const GLASS = SIZES + DOORS + `
uniform sampler2D frost;
uniform float cold, seed, bright, bulb, turn;
uniform vec2 shift;
void main() {
  float r = length(p);
  if (r > R_OUT) discard;
  vec2 u = rot(seed * 1.7) * p / R_OUT;
  vec4 f = texture(frost, u * .5 + .5);
  float grown = smoothstep(f.r - .12, f.r + .03, cold * 1.12);
  float ice = grown * (.35 + .65 * f.g) * smoothstep(0., .1, cold);
  // air moves through the doorways, so no ice there
  ice *= 1. - .85 * smoothstep(-.02, .015, door(rot(-turn) * p)) * smoothstep(R_BACK - .05, R_BACK + .02, r);
  ice = max(ice, .3 * smoothstep(R_OUT - .075, R_OUT + .01, r + .03 * noise(p * 30.)));
  float grey = dot(ambient(), vec3(.3, .5, .2));
  vec3 light = mix(ambient(), vec3(grey), .45) * 1.35 + WARM * (bright * .3 + bulb * .4);
  vec3 col = vec3(.84, .93, 1.) * light * ice * .88;
  float a = ice * .74;
  // street light sliding over the glass
  float sheen = smoothstep(.10, .0, abs(dot(p + shift * 2., vec2(.8, .6)) + .17)) * .5 + smoothstep(.02, .0, abs(dot(p + shift * 2., vec2(.8, .6)) + .07)) * .35;
  sheen *= smoothstep(R_OUT, .12, r) * smoothstep(-.1, .25, -p.y + .1);
  col += vec3(.55, .68, .9) * sheen * mix(.075, .16, day);
  col += vec3(.6, .7, .85) * smoothstep(R_OUT - .03, R_OUT, r) * .05;
  o = vec4(col, a) * cover(r - R_OUT);
}`;

// brass ring you turn, cut away where a side is open. the handles come off as the week goes on,
// and the ones without handles go dull while you play
export const BEZEL = SIZES + DOORS + `
uniform float turn, bright, handles, glow, squash, dull, cold, whole;
uniform vec2 through;  // the side the animal is squeezing out of, if it is
vec3 brass(vec3 n, float warm, vec2 v) {
  float up = .5 - .5 * n.y;
  vec3 sky = mix(vec3(.05, .055, .07), ambient() * 1.45, smoothstep(.25, .95, up));
  float band = smoothstep(.1, .0, abs(n.y + .55 + n.x * .25)) * .9;
  vec3 c = vec3(.86, .61, .29) * (sky + ambient() * .16);
  c += vec3(.95, .86, .70) * ambient() * band * .9;
  c += vec3(1., .66, .30) * warm;
  return c * (.86 + .22 * noise(v * vec2(90.)));
}
void main() {
  vec2 p = vec2(p.x / squash, p.y);
  float r = length(p);
  vec2 q = rot(-turn) * p;
  vec2 dir = p / max(r, .001);
  float mid = (R_OUT + R_BEZEL) * .5, half_ = (R_BEZEL - R_OUT) * .5;
  float t = (r - mid) / half_;
  float ringD = abs(r - mid) - half_;

  vec2 h = rot(.7853982) * q;
  float flip = 0.;
  vec2 ah = abs(h);
  vec2 k = ah.x > ah.y ? h * sign(h.x) : vec2(h.y, -h.x) * sign(h.y);
  float handleOn = handles;
  float stem = max(abs(k.y) - .0145, abs(k.x - .463) - .032);
  float ball = length(k - vec2(.502, 0.)) - .028;
  float peg = min(stem, ball);

  float shadow = smoothstep(.035, -.01, min(abs(length(p - vec2(.006, .014)) - mid) - half_, mix(1., length(k - vec2(.502, 0.)) - .025, handleOn)));
  vec4 res = vec4(vec3(0.), shadow * .5);

  vec3 n = vec3(dir * clamp(t, -1., 1.) * .95, 0.);
  n.z = sqrt(max(1. - dot(n.xy, n.xy), 0.));
  float inward = smoothstep(.1, -1., t);
  vec3 c = brass(n, bright * inward * .95, q);
  c *= 1. - .45 * smoothstep(.12, .0, abs(t - .25)) ;
  // screws
  float s = length(k - vec2(mid, 0.));
  c = mix(c, brass(vec3((k - vec2(mid, 0.)) / .013, .4), bright * .2, q) * .8, cover(s - .011) * (1. - handleOn));
  c *= 1. - .6 * (1. - handleOn) * cover(abs(s - .012) - .0022);
  c = mix(c, vec3(dot(c, vec3(.3, .5, .2))) * vec3(.50, .54, .60), dull);
  c += WARM * glow * (.35 + .65 * inward);
  res = mix(res, vec4(c, 1.), cover(ringD));

  float g = door(q);
  float gap = smoothstep(-px, px, g - .002) * cover(ringD) * (1. - whole);
  float v = 1. - clamp(g / GAP, 0., 1.);  // 0 in the middle of the gap, 1 at its sides
  vec3 air = mix(ambient() * .10 + vec3(.012, .016, .024), WARM * (1.15 - .55 * v * v), bright * (1. - .5 * cold));
  air = mix(air, vec3(.50, .66, .84) * ambient() * (1.3 - .35 * v * v), cold * .9);
  air *= 1. - .22 * smoothstep(-.6, 1., t);
  air += (ambient() * .5 + WARM * bright * .25) * smoothstep(.09, .0, abs(t + .62)) * .55;
  float clear = step(.7 * r, dot(p, through));
  res = mix(res, vec4(air, 1.), gap * (1. - clear));
  res.a *= 1. - gap * clear;
  // a bright lip on each side of the gap
  float edge = (g + .003) / .010;
  vec3 lip = vec3(.86, .64, .33) * (ambient() * 1.45 + .05) + vec3(1., .66, .30) * bright * .34 + WARM * glow * .5;
  lip *= (.62 + .38 * sqrt(max(1. - edge * edge, 0.))) * mix(1., .55, smoothstep(.4, 1.3, abs(t)));
  lip = mix(lip, vec3(dot(lip, vec3(.3, .5, .2))) * vec3(.62, .66, .72), dull);
  res = mix(res, vec4(lip, 1.), cover(abs(g + .003) - .010) * cover(abs(r - mid) - half_ - .009) * (1. - whole));

  if (handleOn > .01) {
    vec2 across = ball < stem ? (k - vec2(.502, 0.)) / .028 : vec2(0., k.y / .0145);
    vec2 world = rot(turn) * (rot(-.7853982) * (ah.x > ah.y ? across * sign(h.x) : vec2(-across.y, across.x) * sign(h.y)));
    vec3 m = vec3(world * .97, 0.); m.z = sqrt(max(1. - dot(m.xy, m.xy), 0.));
    vec3 pc = ball < stem ? brass(m, bright * .12, q * 2.) * 1.12 : brass(m, bright * .2, q) * .9;
    pc += WARM * glow * .8;
    res = mix(res, vec4(pc, 1.), cover(peg) * handleOn);
  }
  o = res;
}`;

// glass tube between two windows. along y when tall, along x when wide
export const TUBE = SIZES + `
uniform vec2 ends;     // half length, half width of the glass
uniform float light, bulge, bulgeAt, chill;
void main() {
  bool tall = ends.x < 0.;
  float L = abs(ends.x), W = ends.y;
  vec2 q = tall ? vec2(p.y, p.x) : p;
  float fat = W * (1. + bulge * exp(-pow((q.x - bulgeAt) / .07, 2.)));
  float v = q.y / fat;
  float glass = cover(abs(q.y) - fat);
  float up = tall ? -v * .3 : -v;
  vec3 amb = ambient();
  vec3 inner = mix(vec3(.022, .028, .04) + amb * .05, WARM * 1.2, light * (1. - .55 * v * v));
  inner = mix(inner, inner * .8 + vec3(.35, .45, .55) * amb, chill * .8);
  vec3 c = inner + amb * (.10 + .75 * smoothstep(.62, 1., abs(v)) * .6);
  c += (amb * .85 + WARM * light * .5) * smoothstep(.13, .0, abs(up - .52)) * .55;
  float M = L - R_BEZEL + R_OUT + .03; // where the ring starts to cover it
  float collar = smoothstep(M - .034, M - .030, abs(q.x));
  float cv = clamp(q.y / (W + .014), -1., 1.);
  float cup = tall ? -cv * .4 + .3 : -cv;
  vec3 br = vec3(.86, .61, .29) * (amb * (.35 + .9 * smoothstep(-.2, .9, cup)) + WARM * light * .25) + vec3(.9, .85, .7) * amb * smoothstep(.12, .0, abs(cup - .55)) * .8;
  float cm = cover(abs(q.y) - W - .014) * collar;
  vec4 res = vec4(0., 0., 0., smoothstep(.05, -.02, abs(q.y - (tall ? 0. : .012)) - W) * .45);
  res = mix(res, vec4(c, 1.), glass);
  res = mix(res, vec4(br, 1.), cm);
  o = res * step(abs(q.x), L);
}`;

// chain running round two neighbouring windows
export const CHAIN = SIZES + `
uniform float along;   // half the distance between the two
uniform float slide;   // how far the chain has moved
uniform float tall;
uniform float way;     // which end gets pulled, 1 or -1
uniform float show;
uniform vec3 warm;
void main() {
  vec2 q = tall > .5 ? vec2(p.y, -p.x) : p;
  float R = R_BEZEL + .019, c = 3.1415927 * R;
  float d, s;
  if (q.x > along) { vec2 v = q - vec2(along, 0.); d = length(v) - R; s = 2. * along + R * (atan(v.y, v.x) + 1.5707963); }
  else if (q.x < -along) { vec2 v = q + vec2(along, 0.); d = length(v) - R; s = 4. * along + c + R * atan(-v.x, v.y) ; }
  else if (q.y < 0.) { d = -q.y - R; s = q.x + along; }
  else { d = q.y - R; s = 2. * along + c + along - q.x; }
  float total = 4. * along + 2. * c;
  float n = floor(total / .046 / 2.) * 2.;
  float u = (s - slide) / total * n;
  float f = fract(u) - .5;
  float odd = mod(floor(u), 2.);
  float link = length(vec2(max(abs(f) - .28, 0.) * .046 * 1.15, d)) - mix(.0135, .0095, odd);
  float pin = length(vec2((.5 - abs(f)) * .046, d)) - .0055;
  vec3 amb = ambient();
  vec3 c1 = mix(vec3(.62, .60, .58), vec3(.36, .34, .33), odd) * (amb * (1.15 - 40. * d * (q.x > along || q.x < -along ? .3 : .5)) + warm);
  c1 = mix(c1, vec3(.16, .13, .11) * (amb + warm), cover(pin));
  float sh = smoothstep(.02, -.005, link);
  vec4 res = vec4(0., 0., 0., sh * .4);
  res = mix(res, vec4(c1, 1.), cover(link));
  // an arrow on both runs, pointing at the window that gets pulled
  vec2 t = vec2(q.x * way, abs(q.y) - R);
  float arrow = max(-t.x - .052, dot(vec2(t.x - .058, abs(t.y)), vec2(.5, .866)));
  res = mix(res, vec4(vec3(.05, .035, .02), 1.), cover(arrow - .011) * show);
  o = mix(res, vec4(vec3(.98, .74, .36) * (amb * 1.5 + .12 + warm), 1.), cover(arrow) * show);
}`;

// plain picture, shaded by the light it stands in
export const SPRITE = `
uniform sampler2D paint;
uniform vec3 light;
uniform vec4 clipA;    // two circles and a tube the picture may show in
uniform vec4 clipB;
uniform vec4 clipT;
uniform float clipped, alpha;
uniform vec4 at;       // same as place, for clipping
uniform float turned;
void main() {
  vec4 c = texture(paint, uv);
  float a = alpha;
  if (clipped > .5) {
    vec2 w = at.xy + rot(turned) * p;
    float d = min(length(w - clipA.xy) - clipA.z, length(w - clipB.xy) - clipB.z);
    vec2 t = abs(w - clipT.xy) - clipT.zw;
    d = min(d, max(t.x, t.y));
    a *= cover(d);
  }
  o = vec4(c.rgb * light, c.a) * a;
}`;

// snow and darkness in front of everything
export const FRONT = `
uniform vec2 view;     // size of the screen in wall units
uniform float snow, dim, pixels;
float flakes(vec2 v, float size, float speed, float n) {
  v.y -= time * speed; v.x += sin(time * .35 + n * 3. + v.y * .8) * .12;
  vec2 g = v / size, i = floor(g), f = fract(g);
  float h = hash(i + n * 17.3);
  vec2 c = vec2(.2 + .6 * hash(i + 3.1 + n), .2 + .6 * hash(i + 7.7 + n));
  float r = .035 + .09 * h * h;
  return step(.6, h) * smoothstep(r, r * .2, length(f - c)) * (.2 + .8 * h);
}
void main() {
  vec2 s = p / view.y;
  float f = 0.;
  if (snow > .01) {
    f += flakes(s, .055, .035, 1.) * .35;
    f += flakes(s + 4., .10, .06, 2.) * .5;
    f += flakes(s + 9., .19, .11, 3.) * .55;
  }
  vec3 c = mix(vec3(.62, .74, .95) * .75, vec3(1.), day) * f * snow;
  float a = f * snow * .75;
  float vig = smoothstep(.35, .95, length(p / view * vec2(1.05, 1.1)) * 1.25);
  float dark = clamp(vig * mix(.42, .22, day) + dim, 0., 1.);
  c *= 1. - dim; a = a + dark * (1. - a);
  float g = (hash(gl_FragCoord.xy + fract(time) * 61.) - .5) * .035;
  o = vec4(max(c + g * .5, 0.), a);
}`;
