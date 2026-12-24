  // a second painted sheet, for the places made of flowers: red combed out, green curds, blue drops, alpha smoke
  const SMOKE = `precision highp float; varying vec2 at; ${TOOLS}
      const vec2 P = vec2(8., 4.);
      float soft(vec2 p, vec2 per) { vec2 i = floor(p), f = p - i; f = f * f * f * (f * (f * 6. - 15.) + 10.); return mix(mix(hash(mod(i, per)), hash(mod(i + vec2(1., 0.), per)), f.x), mix(hash(mod(i + vec2(0., 1.), per)), hash(mod(i + 1., per)), f.x), f.y); }
      float curd(vec2 p, float f, float no) { vec2 per = P * f, g = p * f + no, i = floor(g); float m = 9.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 n = vec2(float(x), float(y)), c = mod(i + n, per), o = g - i - n - .5 - .8 * (vec2(hash(c + no), hash(c + no + 71.)) - .5); m = min(m, dot(o, o)); } return 1. - min(m, 1.); }
      float combed(vec2 p, float f, float no) { return soft(vec2(p.x * f, p.y * f * .25) + no, vec2(P.x * f, P.y * f * .25)); }
      void main() {
        vec2 p = at * P, w = p + .16 * vec2(soft(p * 2. + 3., P * 2.) - .5, soft(p * 2. + 17., P * 2.) - .5) + .07 * vec2(soft(p * 5. + 5., P * 5.) - .5, soft(p * 5. + 41., P * 5.) - .5);
        float strands = .34 * combed(w, 8., 1.) + .28 * combed(w, 16., 5.) + .22 * combed(w, 36., 9.) + .16 * combed(w, 72., 2.), smoke = .36 * soft(w * 2. + 2., P * 2.) + .27 * soft(w * 4. + 7., P * 4.) + .18 * soft(w * 9. + 4., P * 9.) + .11 * soft(w * 19. + 8., P * 19.) + .08 * soft(w * 40. + 1., P * 40.);
        float curds = .5 * curd(w, 3., 0.) + .29 * curd(w, 7., 3.) + .14 * curd(w, 15., 7.) + .07 * curd(p, 31., 1.), shoal = smoothstep(.45, .68, .6 * soft(p * 2. + 9., P * 2.) + .4 * soft(p * 6. + 1., P * 6.)); vec2 g = p * 34., i = floor(g); float drop_ = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 n = vec2(float(x), float(y)), c = mod(i + n, P * 34.); float h = hash(c + 5.), z = hash(c + 17.); if (h < .04 + .5 * shoal) drop_ = max(drop_, smoothstep(1., .3, length(g - i - n - .5 - .8 * (vec2(hash(c + 3.), hash(c + 71.)) - .5)) / mix(.09, .32, z * z * z)) * (.4 + .6 * z)); }
        gl_FragColor = vec4(clamp((strands - .5) * 1.9 + .5, 0., 1.), curds, drop_, clamp((smoke - .5) * 1.8 + .5, 0., 1.));
      }`;
