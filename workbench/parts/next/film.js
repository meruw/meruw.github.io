  // ---- film: places seen through a misted lens ----
  // The light is kept as it is, however strong, until the very end: only then is it developed, as on film. That is what lets a
  // white petal or a glint burn out and spill over the dark around it. In order:
  // 1. The flowers are painted slowly, and once they are open never again: each is a mesh of thin petals, seen many times from a slightly different point of the
  //    lens and lit each time from a slightly different point of the sun and of the sky. The mean of all those views has soft
  //    shadows, light that goes through the petals, and a true depth of focus. It is kept on a sheet (`atlas`), one tile each.
  // 2. In every frame the water, then the flowers with their reflections, then the glints are laid on one sheet of light.
  // 3. The lens: long rays along `rays`, and a glow made of many widths, from a halo to a haze over everything.
  // 4. The print: a little out of focus, blacks lifted into mist, whites that burn, grain.
  // A place says what is in it with `scene`; everything there is measured in its own frame, whose height is 1, y pointing down.
  const MESH = 20, SEEN = 1.2e6, PASSES = 48;
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = hypot(...v) || 1; return v.map(x => x / l); };
  const linear = h => [1, 3, 5].map(i => pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2));
  // looking along -d: the rows are right, up, and toward the eye
  const facing = d => { const z = unit(d), x = unit(cross(abs(z[1]) > .98 ? [0, 0, -1] : [0, 1, 0], z)), y = cross(z, x); return [x[0], y[0], z[0], x[1], y[1], z[1], x[2], y[2], z[2]]; };
  // points spread evenly over a disc, however many there are
  const golden = (i, n) => { const r = sqrt((i + .5) / n), a = i * 2.39996; return [r * cos(a), r * sin(a)]; };

  // ---- the flowers, as meshes: y up along the stem, z toward us ----
  const SHUT = 1.36;      // how steep a petal stands in a bud
  const mould = () => {
    const v = [], ix = [];
    const sheet = (nu, nv, at, kind, luck, extra = 0, hinge = [0, 0, 0, 0, 0, 0, 0, 0]) => {      // a surface at(u, s): u across from -1 to 1, s along from 0 to 1
      const o = v.length / MESH, e = 1e-3;      // a fourth number in what `at` returns is how light it is there, for petals that are painted (extra 4 to 7)
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
        const u = i / nu * 2 - 1, s = j / nv, p = at(u, s), s_ = min(max(s, .004), .996), a = at(u + e, s_), b = at(u - e, s_), c = at(u, s_ + e), d = at(u, s_ - e), n = unit(cross(a.map((x, k) => x - b[k]), c.map((x, k) => x - d[k])));
        v.push(p[0], p[1], p[2], u, ...n, s, kind, luck, extra, p[3] || 0, ...hinge); if (i < nu && j < nv) { const q = o + j * (nu + 1) + i; ix.push(q, q + 1, q + nu + 1, q + 1, q + nu + 2, q + nu + 1); }
      }
    };
    // a petal leaves the axis at `az`; `rise` is its angle to the ground at the base and at the tip; `wait`, from 0 to 1, how late it opens
    const petal = ({ az, long_, wide, rise: [r0, r1], cup = .2, sharp = .75, belly = .55, from = .06, curl = 0, ruffle = 0, frill = 0, turn = 0, wait = 0, luck, extra = 0, nu = 8, nv = 14, kind = 0 }) => {
      const n = 32, line = [[from, 0]]; for (let i = 0; i < n; i++) { const t = (i + .5) / n, a = r0 + (r1 - r0) * pow(t, 1.3) - curl * max(0, t - .72) * 3.5; line.push([line[i][0] + cos(a) / n * long_, line[i][1] + sin(a) / n * long_]); }
      const spine = s => { const f = min(n - 1e-6, max(0, s * n)), i = f | 0, e = f - i; return [line[i][0] + (line[i + 1][0] - line[i][0]) * e, line[i][1] + (line[i + 1][1] - line[i][1]) * e, atan2(line[i + 1][1] - line[i][1], line[i + 1][0] - line[i][0])]; };
      const ca = cos(az), sa = sin(az), peak = pow(belly, 1), shape = s => { const t = s < peak ? s / peak * .5 : .5 + (s - peak) / (1 - peak) * .5; return pow(max(0, sin(PI * min(.999, .1 + .9 * t))), sharp); };
      sheet(nu, nv, (u, s) => {
        const [r, y, a] = spine(s), w = wide * shape(s), lift = cup * w * u * u + ruffle * wide * sin(s * 11 + luck * 30 + u * 2) * abs(u) * s + (frill ? frill * wide * sin(u * 5.5 + luck * 40) * s * s * s : 0), x = u * w * cos(turn * u) , rr = r - sin(a) * lift, yy = y + cos(a) * lift + turn * u * w * .3;
        return [rr * ca - x * sa, yy, rr * sa + x * ca];
      }, kind, luck, extra, [-sa, 0, ca, max(.0002, SHUT - r0 - .45 * (r1 - r0)), ...(kind === 1 ? [ca * from * .2, .16, sa * from * .2] : [ca * from, 0, sa * from]), .75 * wait + .25 * (luck * 13 % 1)]);
    };
    // everything made since `mark` is turned so that its stem points along d, made k times as large, and carried to o
    const mark = () => v.length, aim = (from, d, o = [0, 0, 0], k = 1) => { const y = unit(d), x = unit(cross(abs(y[1]) > .98 ? [1, 0, 0] : [0, 1, 0], y)), z = cross(x, y), to = (i, s, p) => { const [a, b, c] = [v[i], v[i + 1], v[i + 2]]; for (let j = 0; j < 3; j++) v[i + j] = (x[j] * a + y[j] * b + z[j] * c) * s + p[j]; }; for (let i = from; i < v.length; i += MESH) { to(i, k, o); to(i + 4, 1, [0, 0, 0]); to(i + 12, 1, [0, 0, 0]); to(i + 16, k, o); } };
    return { v, ix, sheet, petal, mark, aim };
  };
  const { atan2 } = Math;

  const WAVES = `
    // the slope of the water at g: long swells that cross at small angles, and the wind in patches over them
    vec2 slope(vec2 g, float t) {
      vec2 s = vec2(0.); float f = 7., a = .30; vec2 w = vec2(noise(g * 3.1 + t * .11), noise(g * 2.3 + 9. - t * .09)); g += .05 * w;
      for (int i = 0; i < 9; i++) { float n = float(i), an = 1.5708 + .62 * sin(n * 2.4 + 1.); vec2 d = vec2(cos(an), sin(an)); s += d * a * cos(dot(d, g) * f + t * (.55 + .16 * sqrt(f)) * (mod(n, 2.) < .5 ? 1. : -.8) + n * 1.7 + 2.6 * mix(w.x, w.y, fract(n * .618))); f *= 1.42; a *= .86; }
      return s;
    }
    float wind(vec2 g, float t) { return .35 + 1.1 * smoothstep(.25, .8, noise(g * vec2(1.5, 3.4) + vec2(t * .05, -t * .07)) * .65 + .35 * noise(g * vec2(4., 9.) + 5. - t * .08)); }
    // where a point of the frame lies on the water, seen at a slant
    vec2 afloat(vec2 u) { float z = 1. / (u.y * .5 + .62); return vec2((u.x - .75) * z, 2.1 * z); }
    // a touch: rings that go out over the water, each with its own slope
    vec2 touched(vec2 p) { vec2 s = vec2(0.); for (int i = 0; i < 4; i++) if (rings[i].z >= 0.) { vec2 d = (p - rings[i].xy) * vec2(1., 1.7); float e = length(d) + 1e-4, f = e - rings[i].z * .3; s += d / e * sin(f * 95.) * exp(-f * f * 220.) * exp(-rings[i].z * 1.1); } return s; }
  `;

  // what every program of a place knows: T time, asp, lay: where its frame lies on the page (x, y, -, height), hdr: how light is stored
  const HEAD = `precision highp float; uniform float T, asp, hdr; uniform vec4 lay, dawn; uniform vec3 rings[4]; ${TOOLS} ${GLSL}
    vec2 framed(vec2 p) { return (p - lay.xy) / lay.w; } vec2 paged(vec2 u) { return lay.xy + u * lay.w; }
    vec4 onto(vec2 p) { return vec4(p.x / asp * 2. - 1., 1. - p.y * 2., 0., 1.); }
    // when a place begins all of it is there, without its sun. dawn: where the sun lights up, when, and how long its light takes to go one height. This is how long ago it got to u
    float sunlit(vec2 u) { return young < .5 ? 99. : min(passed(paged(u)) - .15, spring.z - dawn.z - (length(u - dawn.xy) + .16 * (noise(u * 6.) - .5)) * dawn.w); }`;
  const PACK = `vec4 pack(float d) { vec4 e = fract(clamp(d, 0., .9999) * vec4(1., 255., 65025., 16581375.)); return e - e.yzww * vec4(1. / 255., 1. / 255., 1. / 255., 0.); } float unpack(vec4 e) { return dot(e, vec4(1., 1. / 255., 1. / 65025., 1. / 16581375.)); }`;

  // one view of a flower. turn: how the world stands before the eye; sunny, airy: the same for this moment's sun and sky
  const PETAL_V = `precision highp float; attribute vec4 a, b, c, d, e; uniform mat3 turn, sunny, airy; uniform vec4 lens; uniform float zoom, low, ajar; varying vec3 N, S_, A_, P_; varying vec4 k; varying vec2 uv; varying float tone_;
    // where a petal is hinged. d: along which line, how much it has to rise to close   e: a point of it, how late it opens
    vec3 about(vec3 v, vec3 t, float f) { return v * cos(f) + cross(t, v) * sin(f) + t * dot(t, v) * (1. - cos(f)); }
    // shut, a petal also bends inward, so that the bud is a drop; the stamens are drawn in at its heart
    void main() { float shut = (1. - smoothstep(0., 1., ajar * 1.6 - .6 * e.w)) * step(.0001, d.w), heart = step(.5, c.x) * step(c.x, 1.5), f = shut * (d.w + (1. - heart) * .5 * (b.w - .5)); vec3 q_ = a.xyz - e.xyz; q_ -= d.xyz * dot(q_, d.xyz) * .6 * shut * step(1.5, c.z);      // the broad petals of a rose are also folded round it
      vec3 p = e.xyz + about(q_, d.xyz, f) * (1. - .55 * heart * shut), o = turn * p; P_ = p; N = about(b.xyz, d.xyz, f); uv = vec2(a.w, b.w); k = vec4(c.xyz, shut); tone_ = c.w; S_ = sunny * p; A_ = airy * p; gl_Position = vec4(o.xy * zoom + vec2(0., low) + lens.xy + lens.zw * o.z, -o.z * .3, 1.); }`;
  const DEPTH_F = `precision highp float; varying vec3 N, S_, A_, P_; varying vec4 k; varying vec2 uv; ${PACK} void main() { gl_FragColor = pack(gl_FragCoord.z); }`;
  const PETAL_F = `precision highp float; uniform sampler2D sunmap, skymap; uniform mat3 turn, sunny, airy; uniform vec3 dye[4], sun, sky; uniform vec2 much; uniform float zoom, seed, hdr; varying vec3 N, S_, A_, P_; varying vec4 k; varying vec2 uv; varying float tone_; ${TOOLS} ${PACK}
    // how much light gets here past the other petals: they are thin, and let some of it through
    float reach(sampler2D m, vec3 q, float thin) { vec2 at = q.xy * zoom * .5 + .5; float d = (.5 - unpack(texture2D(m, at)) ) / .15, deep = d - q.z; return mix(1., thin * exp(-max(deep, 0.) * 1.6), smoothstep(.012, .04, deep)); }
    void main() {
      // petals that are painted, not lit: 4 a petal, whose light is given point by point; 5 a spot of ochre, for a heart; 6 the shade a petal leaves on what is behind it; 7 a stamen, 8 the dark it leaves on the water, 9 its heart, where the petals meet, 10 the mist around it
      // dye: its colour in the deepest fold, in the shade, in the light, and where it is almost burnt
      if (k.z > 3.5) {
        float s = uv.y, u = uv.x, dice_ = hash(gl_FragCoord.xy + seed * 7.3), much_, t = tone_; vec3 c;
        if (k.z > 9.5) { vec2 e = vec2(u, s * 2. - 1.); float r = dot(e, e), a = t * exp(-r * 2.6) * smoothstep(1., .35, r); gl_FragColor = vec4(mix(dye[2], dye[3], .4) * .62 * hdr * a, a); return; }      // 10: the mist of its own light a flower stands in
        else if (k.z > 8.5) { vec2 e = vec2(u, s * 2. - 1.); much_ = .95 * exp(-dot(e, e) * 2.4) * smoothstep(1., .6, length(e)); c = mix(dye[0], dye[1], t); }      // 9: what shows between the roots of the petals
        else if (k.z > 7.5) { vec2 e = vec2(u, s * 2. - 1.); float r = length(e), rag_ = noise(e * 3.1 + k.y * 30.) * .5 + noise(e * 7.3 + k.y * 70.) * .25; much_ = t * smoothstep(1., .35, r + .45 * (rag_ - .4)); much_ = min(much_ * 1.25, 1.); c = vec3(.0055, .0038, .003); }      // 8: the dark a flower leaves on the water under it
        else if (k.z > 6.5) { much_ = smoothstep(1., .4, abs(u)); c = mix(vec3(.3, .14, .05), vec3(1.15, .74, .26), t); }      // 7: a stamen
else if (k.z < 4.5) { float thread = noise(vec2(u * 9. + k.y * 90., s * 2.2 + k.y * 7.)), cloud_ = noise(vec2(u * 2.6 + k.y * 40., s * 3.4 + k.y * 20.)), crease = noise(vec2(u * 4.5 - k.y * 60., s * 6.)); float traced = step(4.1, k.z); t += mix(1., .6, traced) * (.06 * (thread - .5) + .2 * (cloud_ - .5) + .1 * (crease - .5) * s) + traced * s * (.17 * (noise(vec2(u * 7. + k.y * 50., s * 1.3 + k.y * 11.)) - .5) + .11 * (noise(vec2(u * 17. + k.y * 80., s * 1.7 + k.y * 23.)) - .5)); float round_ = mix(5., 9., traced); much_ = smoothstep(1., .88 - .2 * traced * smoothstep(.85, .2, t), pow(pow(abs(u), round_) + pow(max(s * 1.6 - .6, 0.), round_), 1. / round_)) * smoothstep(0., mix(.22, .09, traced), s) * (1. - 2.2 * traced * (k.z - 4.2));
          if (traced > .5) { c = mix(mix(dye[0], dye[1], clamp(t / .3, 0., 1.)), mix(dye[2], dye[3], clamp((t - .64) / .34, 0., 1.)), clamp((t - .3) / .34, 0., 1.)); c *= 1. + 1.9 * smoothstep(.9, 1.4, t); }
          else { c = mix(dye[0], dye[1], smoothstep(-.05, .3, t)); c = mix(c, dye[2], smoothstep(.25, .64, t)); c = mix(c, dye[3], smoothstep(.58, .92, t)); c *= 1. + .6 * smoothstep(.95, 1.35, t); } }
        else { vec2 e = vec2(u, s * 2. - 1.); float r = dot(e, e); much_ = k.z < 5.5 ? mix(.92 * exp(-r * r * 3.), .62 * exp(-r * 2.6), smoothstep(.02, .2, t)) * smoothstep(1., .7, r) : (k.z > 6.1 ? .85 : .5) * smoothstep(1., .4, abs(u)) * smoothstep(1., .5, s) * smoothstep(0., .3, s); c = k.z < 5.5 ? mix(mix(dye[0] * vec3(1.62, 1.36, 1.4), vec3(.74, .48, .3), smoothstep(0., .4, t)), vec3(.98, .7, .3), smoothstep(.4, 1., t)) : dye[0] * .85; }
        if (dice_ > much_) discard; gl_FragColor = vec4(c * hdr, 1.); return;
      }
      vec3 n = normalize(N), eye = vec3(turn[0][2], turn[1][2], turn[2][2]), base = dye[0], tip = dye[1], warm = dye[2]; float side = dot(n, eye) < 0. ? -1. : 1.; n *= side; float s = uv.y, u = uv.x, luck = k.y, thin = .5, through = .62, gloss = .1; vec3 c;
      if (k.x < .5 && hash(gl_FragCoord.xy + seed * 7.3) * (k.z > 1.5 ? 2.4 : 1.) < .5 * smoothstep(.5, 1., abs(u)) * smoothstep(.1, .5, s) + .42 * smoothstep(.55, 1., s)) discard;      // toward its edge and its tip a petal is so thin that what is behind it shows: some of the views go through
      if (k.x < .5) {                          // a petal: darker threads along it, deeper colour where it starts
        float thread = .5 + .5 * noise(vec2(u * 15. + luck * 90., s * 1.6)), fine_ = noise(vec2(u * 46. + luck * 31., s * 3.)); c = mix(base, tip, smoothstep(.02, .72, s + .12 * (thread - .5))); c *= .74 + .22 * thread + .16 * fine_ - .12 * u * u; c = mix(c, base * 1.15, .55 * fract(luck * 7.3) * (1. - .5 * s)); c = mix(c, c * c * 1.1, .35 * (1. - smoothstep(0., .5, s))); c = mix(c, vec3(.035, .085, .04) * (.5 + thread), k.w * .92 * smoothstep(.95, .35, s + .3 * (thread - .5)));      // a bud is still green, but for its tip
        if (k.z > .5) { c = mix(base, tip, smoothstep(.1, .95, s + .2 * (thread - .5))) * (.78 + .3 * thread); c = mix(c, base * .8, .4 * exp(-u * u * 50.) * (1. - s)); c = mix(c, vec3(.94, .85, .92), .55 * smoothstep(.42, 1., abs(u)) * smoothstep(.15, .7, s) + .45 * smoothstep(.7, 1., s)); c = mix(c, vec3(.12, .13, .06), k.w * .7 * smoothstep(.6, .1, s)); through = .7; gloss = .05; }      // a lily of the land: deep at its heart, and almost white along its edges
        if (k.z > 1.5) { float cloud_ = noise(vec2(u * 2.4 + luck * 40., s * 2.6)); c = mix(base, tip, smoothstep(.02, .7, s + .3 * (cloud_ - .5))) * (.97 + .05 * thread); c = mix(c, vec3(1., .96, .95), .5 * smoothstep(.82, 1., s)); c = mix(c, vec3(.12, .15, .06), k.w * .6 * smoothstep(.5, .1, s)); if (k.z > 2.5) c = mix(c, base * vec3(1.02, .96, .94), .62 - .4 * s); through = .8; gloss = .04; }
      } else if (k.x > 2.5) { c = dye[2] * mix(.5, 1., uv.y) * (.7 + .6 * noise(vec2(u * 3. + luck * 9., s * 30.))); through = .16; gloss = .015; thin = .1; if (hash(gl_FragCoord.xy + seed * 3.7) > smoothstep(-1.04, -.42, P_.y)) discard; }      // a stalk, a twig or a small leaf: toward the ground it is lost in the dark
      else if (k.x < 1.5) { c = mix(warm * (k.z > 1.5 ? vec3(1., .8, .62) : vec3(.9, .55, .3)), warm, smoothstep(.0, .8, s)); through = .7; gloss = .0; }      // a stamen
      else {                                    // a leaf that floats: ribs, and a paler rim that turns up
        float an = atan(P_.z, P_.x), r = length(P_.xz) / max(k.z, .001), rib = pow(abs(cos(an * 9. + .4 * sin(r * 5.))), 40.) * smoothstep(.04, .3, r) * smoothstep(1., .75, r), cell_ = noise(P_.xz * 26.) * .5 + noise(P_.xz * 60.) * .5; c = mix(base, tip, .25 + .5 * cell_ * r + .35 * smoothstep(.86, 1., r)); c = mix(c, tip * 1.5, rib * .4); through = .3; gloss = .1; thin = .06;
      }
      float ds = dot(n, sun), da = dot(n, sky), ls = reach(sunmap, S_, thin), la = reach(skymap, A_, thin);
      vec3 deep_ = c * mix(c, vec3(1.), .35);      // what comes through a petal has been coloured twice
      vec3 l = (ds > 0. ? c * ds * (1. - through * .4) : deep_ * -ds * through * 1.5) * ls * much.x * vec3(1.06, 1., .9) + (da > 0. ? c * da : deep_ * -da * through) * la * much.y * dye[3];
      // the rose: so thin and so wet that light wanders inside it. Its folds do not go dark, they go pink
      if (k.x < .5 && k.z > 1.5) { float w_ = .5 + .5 * ds, in_ = (.16 + .84 * ls) * (.14 + .86 * w_); l = mix(c * c * mix(c, vec3(1.), .4) * 1.5, c, smoothstep(.12, .72, in_)) * (.24 + 1.05 * in_) * (1. + .24 * pow(in_, 3.)) * much.x * vec3(1.01, .99, 1.) + c * mix(c, vec3(1.), .4) * la * (.35 + .65 * max(da, 0.)) * much.y * dye[3]; } else if (k.x < 1.5 && k.z > 1.5) l = c * (.5 + .7 * ls + .5 * la) * vec3(1.02, .84, .7);
      vec3 half_ = normalize(sun + eye); l += gloss * pow(max(dot(n, half_), 0.), k.x > 1.5 ? 26. : 18.) * ls * much.x * vec3(1., .98, .92); l += gloss * .5 * pow(1. - max(dot(n, eye), 0.), 4.) * dye[3] * much.y;
      gl_FragColor = vec4(l * hdr, 1.);
    }`;
  // the petals of a place with `ruffled`, and nothing else: all of them are painted. 11: a ruffle of a peony; 12 the same, softer, with finer folds and no burnt edge.
  // Their light is given as it is going to be seen (tone_), and N is their colour: folds that run together at the foot, and an edge torn by the rain
  const RUFFLE_F = `precision highp float; uniform float seed, hdr; varying vec3 N, S_, A_, P_; varying vec4 k; varying vec2 uv; varying float tone_; ${TOOLS}
    void main() {
      float s = uv.y, u = uv.x, dice_ = hash(gl_FragCoord.xy + seed * 7.3), much_, t = tone_;
      float thin_ = fract(k.z), soft2_ = step(11.99, k.z), fold = noise(vec2(u * 5. + k.y * 90., s * 1.3 + k.y * 9.)), fine_ = noise(vec2(u * 13. + k.y * 50., s * 2.4 + k.y * 31.)), rag = noise(vec2(u * 6. + k.y * 70., 3.)) * .6 + noise(vec2(u * 15. + k.y * 40., 9.)) * .4, side_ = noise(vec2(s * 7. + k.y * 60., u > 0. ? 1. : 5.)); vec2 q = P_.xy * 13. + k.y * 40.; q += .9 * vec2(noise(q * .7 + 3.), noise(q * .7 + 17.));
      float crest = 1. - abs(2. * noise(q) - 1.), small_ = 1. - abs(2. * noise(q * 2.1 + 9.) - 1.), out_ = s + .16 * rag, soft_ = min(s * 1.8, 1.) * (1. - .8 * step(.02, thin_)); crest *= crest; small_ *= small_;      // thin cloth, crumpled: every crease is a line of light with a shade beside it, and its very edge is a brighter line
      t *= 1. + soft_ * (.46 * (fold - .5) + mix(.2, .7, soft2_) * (fine_ - .5) + .24 * (crest * crest - .4) + .16 * (small_ - .4) + .03); t += mix(.24, .1, soft2_) * min(t, .8) * smoothstep(.36, .8, t) * smoothstep(.88, .99, out_) * soft_ * smoothstep(.25, .75, noise(vec2(u * 2.6 + k.y * 30., 7.)));
      much_ = smoothstep(1., .86, abs(u) + .3 * side_ * s) * smoothstep(1.08, 1.02, out_) * smoothstep(0., .22, s) * (1. - thin_) * mix(1., .86, soft_ * (1. - crest)); if (dice_ > much_) discard;
      vec3 h = mix(N, vec3(1.), .6 * smoothstep(.8, 1.15, t)); gl_FragColor = vec4((-log(1. - .985 * pow(clamp(h * t, 0., .996), vec3(2.2))) / 1.12 + h * max(t - 1., 0.) * 6.) * hdr, 1.);
    }`;
  const COPY = 'precision highp float; uniform sampler2D from; varying vec2 at; void main() { gl_FragColor = texture2D(from, at); }';

  // a flower as it floats: a picture from the atlas, or the same upside down in the water and broken by it
  // a: corner, luck, 0 or 1 when it is a reflection   b: where, how large, how lit   c: its tile, how far it is carried, how blurred   d: tint, how misty
  // arrive: how a flower gets to its place when the place begins, each place in its own way. u: where it is going to be   w: its luck, whether it is a reflection, its size, its tile   returns how far from there it still is, how turned, and how deep in the dark
  // it may also say how fast the flower goes down (speed, in heights a second: its picture is drawn out along the way, and its petals are swept up), how wide it is as it turns over (slim_), and about its way into the water (falling):
  // whether it is going through the surface, how high in the picture that is, how much of the light that comes in with it still plays on its petals, and how much of it is left to see
  // spin_: how far it has turned where it floats, seen at a slant; grow_: how much larger or smaller it is than at its place; veil_: how blurred it is while it is deep in the dark; lit_: how long ago its light came, where the place knows better than `sunlit`. way_ is whatever the place says about the way of each (from)
  const SPRITE_V = arrive => `attribute vec4 a, b, c, d, way_; varying vec2 v; varying vec4 at_, tint; varying vec3 k; varying float size_, deep_; varying vec2 rush_; varying vec4 fall_; float speed = 0., slim_ = 1., spin_ = 0., grow_ = 1., veil_ = .07, lit_ = -1.; vec4 falling = vec4(0., 0., 0., 1.); ${HEAD} ${WAVES} ${arrive || 'vec4 arrive(vec2 u, vec4 w) { return vec4(0.); }'}
    void main() { vec2 g = afloat(b.xy), s = slope(g, T) * c.z; vec4 far_ = arrive(b.xy, vec4(a.z, a.w, b.z, c.x + c.y * TILES)); float up = a.w > .5 ? -1. : 1., r = .07 * s.x + far_.z * up; deep_ = far_.w; v = a.xy; size_ = b.z; vec2 e = vec2(a.x * slim_, (a.y + LOW) * up) * b.z * grow_; if (spin_ != 0.) { float cs = cos(spin_), sn = sin(spin_); e = vec2(e.x * cs - e.y * sn * 1.35, e.x * sn * .74 + e.y * cs); } e = vec2(e.x * cos(r) - e.y * sin(r), e.x * sin(r) + e.y * cos(r)); vec2 u = b.xy + far_.xy + vec2(s.x * .006, s.y * .007) + vec2(e.x, -e.y); at_ = vec4(c.xy, c.w + veil_ * deep_, max(a.w, 0.)); fall_ = falling; rush_ = vec2(speed / b.z, clamp(speed * .34, -.05, .42)); tint = d; k = vec3(b.w, a.z, lit_ < 0. ? sunlit(b.xy) : lit_); gl_Position = onto(paged(u)); }`;
  const SPRITE_F = torn => `${HEAD} ${WAVES} ${torn || ''} uniform sampler2D atlas; uniform vec2 size; uniform vec3 mist; varying vec2 v; varying vec4 at_, tint; varying vec3 k; varying float size_, deep_; varying vec2 rush_; varying vec4 fall_;
    vec4 tile(vec2 e) { vec2 f = clamp(e * .5 + .5, .004, .996); return texture2D(atlas, (at_.xy + f) / TILES); }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, size.y - gl_FragCoord.y) / size.y, u = framed(p); vec4 t = vec4(0.); vec2 e = v; float r = at_.z, fade = 1., hold = 1.;
${torn ? 'bool through = fall_.x > 0. && u.y < fall_.y; if (through || at_.w > 1.5) { vec4 w = torn(u); float far_ = through ? min((fall_.y - u.y) * 3. + .08, 1.) : 0.; e += vec2(w.x, -w.y) / max(size_, .01) * (through ? mix(.35, .7, far_) : 1.); if (through) { fade = mix(1., w.z, .5) * mix(1., .7, far_); r = max(r, .13 * far_); } else { fade = w.z; hold = w.w; } } else' : ''} if (at_.w > .5) { vec2 s = slope(afloat(u), T) + touched(p); e += vec2(s.x * .5 + .1 * sin(u.y * 260. + s.y * 9.), s.y * .3) * (.2 + v.y + LOW); fade = .26 * smoothstep(1.1, .0, v.y + LOW) * (.55 + .9 * noise(vec2(u.x * 12., u.y * 90. + s.y * 3.))); r = max(r, .05); }
      ${torn ? 'e += .009 * vec2(sin(u.y * 26. + T * 1.4 + k.y * 9.), cos(u.x * 21. - T * 1.1 + k.y * 7.));      // seen through moving water' : ''}
      e.y -= rush_.y * e.x * e.x; e.x *= 1. + rush_.y * .35 * (e.y + .4); float run = rush_.x * .022; ${torn ? 'if (rush_.y > .01) e *= 1. + dot(e, e) * rush_.y * .16 * sin(atan(e.y, e.x) * 6. - T * 11. + k.y * 30.);      // its petals tremble while it goes fast' : ''}
      if (r > .001 || abs(run) > .004) { for (int i = 0; i < 12; i++) { float n = float(i), an = n * 2.39996, q = sqrt((n + .5) / 12.) * r; t += tile(e + q * vec2(cos(an), sin(an)) + vec2(0., run * ((n + .5) / 12. - .5))); } t /= 12.; } else t = tile(e);
      ${torn ? `float wet = max(fall_.z, at_.w > .5 ? 0. : .8); if (wet > .01) {      // light broken by the surface runs over the petals, always, and more after a fall; then a film of air shines along their edges too
        float net = net_(mod(u * vec2(11., 12.5) + vec2(0., .5 * sin(u.x * 7. + T * .3)), 6.2832) - 250.); t.rgb *= mix(1., .58 + 1.7 * net, wet); if (at_.w < .5) t.rgb *= mix(vec3(1.), vec3(.84, .82, .93), smoothstep(.42, 1.08, u.y)) * mix(vec3(.76, .74, .84), vec3(1.12, 1.06, 1.07), smoothstep(-.7, .42, v.y));      // the deeper it is, the more of its warmth the water has taken
        t.rgb += vec3(.55, .68, .66) * hdr * 4. * t.a * (1. - t.a) * fall_.z * fall_.z * (.35 + smoothstep(.45, .8, noise(u * 90. + T * 1.3))) * .28; }
      if (fall_.x > 0.) { float line = (u.y - fall_.y) / .0045; t.rgb += vec3(.8, .95, .9) * hdr * t.a * exp(-line * line) * .55; } t *= fall_.w;      // where the surface cuts it` : ''}
      float glim = .82 + .36 * noise(u * 9. + vec2(T * .33, -T * .27) + k.y * 9.); t.rgb *= tint.rgb * k.x * glim * fade * (mix(DUSK, vec3(1.), grown(k.z, 1.3) * (1. - deep_)) + .35 * fresh(k.z)); t *= ${torn ? 'at_.w > 1.5 ? hold : ' : ''}mix(1., fade * 1.4, min(at_.w, 1.)); t.rgb = mix(t.rgb, mist * t.a * hdr * mix(DUSK.r * .7, 1., grown(k.z, 1.6) * (1. - deep_)), tint.w * smoothstep(.02, .2, max(t.r, t.g) / max(t.a * hdr, .001))); gl_FragColor = t;
    }`;

  // a glint: a small mirror on the water, which shows the sun only while its wave leans the right way
  // a: corner, luck, luck   b: where, how large, how bright   c: colour, how much it depends on its wave   d: the lean it waits for, how fast, how soft
  // rise: for those that only live while a place begins (a light below 0: this is not one of them, only carry it so far, and leave it that much of its own light). Where they are from their place, how much of their light they have, and how large they are; it says so with a light of 0 when they are not there
  const GLINT_V = rise => `attribute vec4 a, b, c, d; varying vec2 v, own_; varying vec4 k; uniform vec3 spot_; ${HEAD} ${WAVES} ${rise || ''}
    void main() {
      vec2 g = afloat(b.xy), p0 = paged(b.xy), s = slope(g, T) + touched(p0) * 1.6; float w = wind(g, T), own = T * d.z + a.z * 40.; s = s * w + .42 * vec2(sin(own * 1.3 + a.w * 50.), cos(own)); vec2 e = s - d.xy; float seen = exp(-dot(e, e) * mix(0., 9., c.w)), beat = mix(.75 + .25 * sin(own * .9), 1., c.w);
      float came = sunlit(b.xy), big_ = d.w > 1.5 && d.w < 2.5 ? pop(came * 1.1) : 1.; float near_ = exp(-dot(p0 - spot_.xy, p0 - spot_.xy) * 34.) * spot_.z; float l = b.w * (seen * beat + near_ * .5 * exp(-dot(e, e) * 2.5)); l *= d.w > 1.5 ? grown(came, .4) * (1. + .9 * fresh(came)) : mix(.08, 1., grown(came, .45)) * (1. + 2.4 * fresh(came)); v = a.xy; own_ = vec2(d.x, a.z); float grow_ = 1.; vec2 wide_ = vec2(1.), u = b.xy + vec2(s.x * .004, s.y * .004); ${rise ? 'vec4 rise_ = rise(b.xy, a.zw, d.xy); if (rise_.z >= 0.) { u = b.xy + rise_.xy; l = b.w * rise_.z; } else { u += rise_.xy; l *= -rise_.z; } grow_ = rise_.w; if (d.w > 4.5) wide_ = vec2(1., .3); else if (d.w > 2.5) { float wob_ = .2 * smoothstep(.004, .011, b.z) * (.6 + .4 * sin(T * 8. + a.z * 40.)); wide_ = vec2(1. + wob_, 1. - wob_); }' : ''} k = vec4(c.rgb * l, d.w); gl_Position = l < ${rise ? '.002' : '.004'} ? vec4(3., 3., 0., 1.) : onto(paged(u) + a.xy * b.z * lay.w * (.75 + .4 * min(seen, 1.)) * big_ * grow_ * wide_);
    }`;
  // disc: 0 a soft point, drawn out along the water, 1 a small round window out of focus, from 3 to 4 a bubble of air: a point of light when it is tiny; larger, it is dark inside, with all its light along the rim and in one crescent, 5 a small ring lying on the surface, 2 the sun itself: a core, needles all round, and a long beam that breaks into colours
  const GLINT_F = `precision highp float; uniform float hdr; varying vec2 v, own_; varying vec4 k; ${TOOLS}
    void main() {
      float r = length(v); if (k.w < 1.5) { vec2 e = vec2(v.x, (v.y + v.x * (fract(own_.y * 31.) - .5) * .5) * (1. + 1.7 * fract(own_.y * 17.))); float l = mix((exp(-dot(e, e) * 5.) * 1.3 + .5 * exp(-abs(e.y) * 16. - abs(e.x) * 2.5)) * smoothstep(1., .8, r), smoothstep(1., .72, r) * (.5 + .5 * r * r), k.w); gl_FragColor = vec4(k.rgb * l * hdr, 0.); return; }
      if (k.w > 4.5) { float a_ = (r - .8) * 11., b_ = (r - .45) * 11.; gl_FragColor = vec4(k.rgb * hdr * (exp(-a_ * a_) + .5 * exp(-b_ * b_)), 0.); return; }
      if (k.w > 2.5) { float z = sqrt(max(1. - r * r, 0.)), rim = smoothstep(.62, .9, r) * smoothstep(1., .9, r), top = .5 + .5 * v.y / max(r, .01); vec2 h = v - vec2(-.3, .42), low_ = v - vec2(.16, -.34); gl_FragColor = vec4(k.rgb * hdr * (rim * (.22 + 1.5 * top * top) + 2.6 * exp(-dot(h, h) * 26.) + .5 * exp(-dot(low_, low_) * 9.) * z + .1 * z * top) * smoothstep(0., 1., k.w - 3.) + k.rgb * hdr * 1.5 * exp(-r * r * 4.) * smoothstep(1., 0., k.w - 3.), 0.); return; }
      float ca = cos(own_.x), sa = sin(own_.x); vec2 q = vec2(v.x * ca + v.y * sa, v.y * ca - v.x * sa); float an = atan(q.y, q.x), edge = smoothstep(1., .6, r), needle = pow(noise(vec2(an * 7. + own_.y * 60., 2.)), 4.) * .8 + pow(noise(vec2(an * 12. + own_.y * 90., 5.)), 6.) * .9;
      vec3 l = k.rgb * (exp(-r * r * 2200.) * 46. + exp(-r * 24.) * 1.5 + needle * exp(-r * 13.) * .62);
      for (int i = 0; i < 6; i++) { float n = float(i) - 2.5, lean = n * .016 + .01 * sin(own_.y * 90. + n * 5.), far = abs(q.x - n * .03), d = abs(q.y - q.x * lean - n * .0045); l += mix(n < 0. ? vec3(1., .78, .5) : vec3(.5, .92, 1.), vec3(1., .97, .9), abs(n) < 1. ? .75 - .5 * far : .12) * exp(-d * 380.) * pow(max(1. - far * (1. + .22 * abs(n)), 0.), 2.4) * (1.1 - .24 * abs(n)); }
      gl_FragColor = vec4(l * edge * max(k.r, max(k.g, k.b)) * hdr, 0.);
    }`;

  // ---- the lens ----
  // what never changes is painted only once, dab upon dab, on a sheet of its own: `paint` in what `scene` returns, with its box (from, to), `back` as its ground, and its dabs
  // a dab: x, y, half its length, half its width, its angle, how much it covers, how soft its edge is, 0 a cloud 1 a leaf 2 a stroke, and its light
  const DAB_V = `attribute vec4 a, b, c; uniform vec4 box_; varying vec2 v; varying vec4 k; varying vec3 light; void main() { float an = b.w, ca = cos(an), sa = sin(an); vec2 e = a.xy * vec2(a.z, a.w), u = b.xy + vec2(e.x * ca - e.y * sa, e.x * sa + e.y * ca), q = (u - box_.xy) / (box_.zw - box_.xy); v = a.xy; k = vec4(fract(b.z), floor(b.z * .1), fract(c.w), floor(c.w)); light = c.rgb; gl_Position = vec4(q.x * 2. - 1., 1. - q.y * 2., 0., 1.); }`;
  const DAB_F = `precision highp float; uniform float hdr; varying vec2 v; varying vec4 k; varying vec3 light; void main() { float r = dot(v, v), m = k.w < .5 ? exp(-r * 3.) * smoothstep(1., .6, r) : k.w < 1.5 ? smoothstep(0., .08 + k.z, (1. - v.x * v.x) * (.9 - .25 * v.x) - abs(v.y)) : smoothstep(0., .08 + k.z, 1. - abs(v.y)) * smoothstep(1., .8, abs(v.x)); float shade = k.w > .5 && k.w < 1.5 ? .84 + .3 * smoothstep(-.4, .5, v.y) : 1.; m *= k.x; gl_FragColor = vec4(light * shade * hdr * m, m); }`;

  // half the size: thirteen looks, so that a glint that moves does not flicker; the first time what is far too bright counts for less
  const DOWN = `precision highp float; uniform sampler2D from; uniform vec2 px; uniform float first, hdr; varying vec2 at; vec3 s_(vec2 o) { return texture2D(from, at + o * px).rgb; } vec4 w_(vec3 a, vec3 b, vec3 c, vec3 d, float w) { vec3 m = (a + b + c + d) * .25; float k = w / (1. + first * max(m.r, max(m.g, m.b)) / hdr * .06); return vec4(m * k, k); }
    void main() { vec3 a = s_(vec2(-2., -2.)), b = s_(vec2(0., -2.)), c = s_(vec2(2., -2.)), d = s_(vec2(-2., 0.)), e = s_(vec2(0.)), f = s_(vec2(2., 0.)), g = s_(vec2(-2., 2.)), h = s_(vec2(0., 2.)), i = s_(vec2(2., 2.)), j = s_(vec2(-1., -1.)), k = s_(vec2(1., -1.)), l = s_(vec2(-1., 1.)), m = s_(vec2(1., 1.)); vec4 t = w_(j, k, l, m, .5) + w_(a, b, d, e, .125) + w_(b, c, e, f, .125) + w_(d, e, g, h, .125) + w_(e, f, h, i, .125); gl_FragColor = vec4(t.rgb / t.a, 1.); }`;
  const UP = `precision highp float; uniform sampler2D from, same; uniform vec2 px; uniform vec3 much, rest; varying vec2 at; vec3 s_(float x, float y) { return texture2D(from, at + vec2(x, y) * px).rgb; }
    void main() { vec3 t = s_(0., 0.) * 4. + (s_(1., 0.) + s_(-1., 0.) + s_(0., 1.) + s_(0., -1.)) * 2. + s_(1., 1.) + s_(-1., 1.) + s_(1., -1.) + s_(-1., -1.); gl_FragColor = vec4(texture2D(same, at).rgb * much + t / 16. * rest, 1.); }`;
  // rays: light smeared along a line, further each time
  const RAY = `precision highp float; uniform sampler2D from; uniform vec2 way; uniform vec3 fall; uniform float over_, hdr; varying vec2 at;
    void main() { vec3 t = vec3(0.), w = vec3(0.); for (int i = -3; i <= 3; i++) { float n = float(i); vec3 k = pow(fall, vec3(abs(n))); vec3 c = texture2D(from, at + way * n).rgb; if (over_ > 0.) { float m = max(c.r, max(c.g, c.b)) / hdr; c *= max(m - over_, 0.) / max(m, 1e-4); } t += c * k; w += k; } gl_FragColor = vec4(t / w, 1.); }`;
  // the print. develop: exposure, how misty, how soft, how much of the rays   shade: the colour of the mist that lifts the black, and how much of it
  const PRINT = grade => `${HEAD} uniform sampler2D full, soft, glow, ray1, ray2; uniform vec4 develop, shade; uniform float open, rich, night; uniform vec2 size; varying vec2 at;
    void main() {
      vec2 p = vec2(at.x * asp, 1. - at.y), u = framed(p); vec3 a = texture2D(full, at).rgb, b = texture2D(soft, at).rgb, g = texture2D(glow, at).rgb, r = texture2D(ray1, at).rgb + texture2D(ray2, at).rgb; vec3 c = (mix(a, b, develop.z) * (1. - develop.y * .5) + g * develop.y + r * develop.w) / hdr;
      ${grade || ''}
      c *= develop.x; float m = max(c.r, max(c.g, c.b)); c += (m - c) * smoothstep(1., 6., m) * .6;      // what is far too bright turns white
      c = 1. - exp(-c * 1.12); c = max(mix(vec3(dot(c, vec3(.3, .55, .15))), c, rich), 0.); c = shade.rgb * shade.a * (1. - c) * (1. - c) + c; c = pow(max(c, 0.), vec3(.4545)); c = mix(c, c * c * (3. - 2. * c), .18);
      float n = hash(gl_FragCoord.xy + fract(T) * 61.) - .5; c += n * .022; gl_FragColor = vec4(c * open, 1.);
    }`;

  function film(gl, program, spec) {
    const [TILES, TILE] = spec.grid || [4, 512];      // how many flowers fit on the sheet, across and down, and how large each is
    const half = gl.getExtension('OES_texture_half_float'), smooth = half && gl.getExtension('OES_texture_half_float_linear'), into = half && (gl.getExtension('EXT_color_buffer_half_float') || gl.getExtension('EXT_color_buffer_float')), num = x => x.toFixed(4);
    const LOW = spec.low == null ? .3 : spec.low, fixed = s => s.replace(/\bLOW\b/g, num(LOW)).replace(/\bTILES\b/g, TILES + '.');
    const make = { petal: [PETAL_V, spec.ruffled ? RUFFLE_F : PETAL_F], depth: [PETAL_V, DEPTH_F], copy: [FULL, COPY], water: [FULL, `${HEAD} ${WAVES} uniform vec2 size; uniform vec3 spot_; varying vec2 at; ${spec.torn || ''} ${spec.water}`], sprite: [fixed(SPRITE_V(spec.arrive)), fixed(SPRITE_F(spec.torn)).replace(/\bDUSK\b/g, `vec3(${(spec.dusk || [.2, .26, .33]).map(num)})`)], glint: [GLINT_V(spec.rise), GLINT_F], down: [FULL, DOWN], up: [FULL, UP], ray: [FULL, RAY], print: [FULL, PRINT(spec.grade)], ...(spec.back ? { dab: [DAB_V, DAB_F], back: [FULL, `${HEAD} varying vec2 at; uniform vec4 box_; ${spec.back}`] } : {}) }, own = {}; for (const k in make) own[k] = program(...make[k]); const all = Object.values(own);
    const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    let kind = half && into && smooth ? half.HALF_FLOAT_OES : gl.UNSIGNED_BYTE, hdr = 1;
    const cloth = (w, h, type = kind, deep = false) => {
      const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, type, null); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); let d = null; if (deep) { d = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d); } return { t, f, d, w, h };
    };
    const drop = c => { gl.deleteTexture(c.t); gl.deleteFramebuffer(c.f); if (c.d) gl.deleteRenderbuffer(c.d); };
    // some machines offer sheets of light and then cannot paint on them: ask, and keep it all in a quarter of the range if so
    if (kind !== gl.UNSIGNED_BYTE) { const t = cloth(4, 4); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) kind = gl.UNSIGNED_BYTE; drop(t); } if (kind === gl.UNSIGNED_BYTE) hdr = .25;

    let blooms = null, atlas = null, bench = null, busy = true, laid = null, floats = null, sparks = null, sheets = null, painted = null, wet = false;
    // numbers go in by how many they are: 9 are a matrix, 12 are four vec3, more than 12 are vec4. So a list of vec4 needs at least four of them
    const vary = (u, all_) => { for (const k in u) { const v = all_[k]; if (v == null) continue; if (typeof v === 'number') gl.uniform1f(u[k], v); else if (v.t) { gl.activeTexture(gl.TEXTURE0 + v.on); gl.bindTexture(gl.TEXTURE_2D, v.t); gl.uniform1i(u[k], v.on); } else if (v.length === 9) gl.uniformMatrix3fv(u[k], false, v); else if (v.length === 12) gl.uniform3fv(u[k], v); else if (v.length > 12) gl.uniform4fv(u[k], v); else gl['uniform' + v.length + 'fv'](u[k], v); } };
    const on = (c, n) => ({ t: c.t, on: n });
    const flat = (q, to, what) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, to.w, to.h); gl.useProgram(q.p); vary(q.u, what); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const at = gl.getAttribLocation(q.p, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disableVertexAttribArray(at); };
    const lots = (q, b, stride, names) => { gl.bindBuffer(gl.ARRAY_BUFFER, b.v); const at = names.map(n => gl.getAttribLocation(q.p, n)); at.forEach((l, i) => { if (l >= 0) { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, stride * 4, i * 16); } }); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.drawElements(gl.TRIANGLES, b.n, gl.UNSIGNED_SHORT, 0); at.forEach(l => { if (l >= 0) gl.disableVertexAttribArray(l); }); };
    const keep = (v, ix) => { const b = { v: gl.createBuffer(), i: gl.createBuffer(), n: ix.length }; gl.bindBuffer(gl.ARRAY_BUFFER, b.v); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW); return b; }, lose = b => { gl.deleteBuffer(b.v); gl.deleteBuffer(b.i); };
    const quads = list => { const v = [], ix = []; list.forEach((f, i) => { for (let j = 0; j < 4; j++) v.push(...f(j % 2 * 2 - 1, j > 1 ? 1 : -1)); const o = i * 4; ix.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }); return keep(v, ix); };

    // where everything is, for a window of this shape
    function plant(L) {
      laid = Object.assign({ rays: [[.45, 1]], glow: [], develop: [1, .5, .5, 1], shade: [0, 0, 0, 0], dawn: [.5, .5, 0, 0], mist: [0, 0, 0] }, spec.scene(L)); busy = wet = true; if (floats) { lose(floats); lose(sparks); }
      const at = i => [i % TILES, i / TILES | 0];
      floats = quads(laid.floats.flatMap(o => { const l = o.luck, [tx, ty] = at(o.tile), t = o.tint || [1, 1, 1], one = up => (u, v) => [u * (o.flip ? -1 : 1), v, l, up, o.x, o.y, o.size, o.lit == null ? 1 : o.lit, tx, ty, o.sway == null ? 1 : o.sway, o.blur || 0, ...t, o.misty || 0, ...(o.from || [0, 0, 0, 0])]; return o.mirrored ? [one(1)] : o.above ? [one(2 + (o.touch || 0))] : o.alone ? [one(-(o.touch || 0))] : [one(1), one(0)]; }));
      sparks = quads(laid.sparks.map(o => (u, v) => [u, v, o.luck, o.luck2, o.x, o.y, o.size, o.lit, ...o.colour, o.wave, o.lean[0], o.lean[1], o.pace, o.disc]));
    }
    // how open the flowers of a tile are: they wait, shut, for the light to get to the largest of them
    const opened = (b, tile, s) => { if (!b.opens || !s.young) return 1; const [x, y] = laid.floats.filter(f => f.tile === tile).sort((f, g) => g.size - f.size).map(f => [f.x, f.y])[0] || [9, 9], [dx, dy, from, slow] = laid.dawn, [lx, ly, , lh] = laid.lay; return grown(min(since({ ...s, nest: null }, lx + x * lh, ly + y * lh), s.spring[2] - from - hypot(x - dx, y - dy) * slow) - .1, b.opens); };
    // the shapes are made one at a time, while the place waits to be shown: all of them at once would hold the page for an instant. True when there are none left
    const shaped = () => { if (!blooms) blooms = spec.blooms().map(b => ({ ...b, mesh: null, n: 0, i: 0, ajar: -1 })); const b = blooms.find(b => !b.mesh); if (b) { const m = typeof b.mould === 'function' ? b.mould() : b.mould; b.mesh = keep(m.v, m.ix); b.mould = null; } return blooms.every(b => b.mesh); };
    // a few more looks at every flower. The first time there are enough of them for a picture; the rest only make it smoother.
    // While one opens the old looks are slowly forgotten, and when it is done the picture settles
    function look(s) {
      while (!shaped());
      if (!atlas) { atlas = cloth(TILES * TILE, TILES * TILE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); }
      if (!bench) bench = [cloth(TILE, TILE, kind, true), cloth(TILE, TILE, gl.UNSIGNED_BYTE, true), cloth(TILE, TILE, gl.UNSIGNED_BYTE, true)];
      const [one, m1, m2] = bench, parts_ = ['a', 'b', 'c', 'd', 'e'], sun = unit(spec.sun); busy = !!s.young;
      blooms.forEach((b, tile) => {
        const ajar = opened(b, tile, s), far = abs(ajar - b.ajar); if (far > .25) b.n = 0; else if (far > 1e-4) b.n = min(b.n, 7); if (far > 1e-4) b.ajar = ajar; const n = b.n ? 2 : b.i ? 6 : s.young ? 8 : 16;
        for (let r = 0; r < n && b.n < PASSES + 8; r++, b.n++, b.i++) {
          const j = (b.i * 29) % PASSES, [lx, ly] = golden((b.i * 19) % PASSES, PASSES), [sx, sy] = golden(j, PASSES), [ax, ay] = golden((b.i * 35) % PASSES, PASSES), wide = spec.soft == null ? .16 : spec.soft, S = unit([sun[0] + sx * wide, sun[1] + sy * wide * .6, sun[2] + sy * wide]), A = unit([ax, sqrt(max(.02, 1 - ax * ax - ay * ay)), ay]), eye = [0, sin(b.above), cos(b.above)];
          const V = facing(eye), Ms = facing(S), Ma = facing(A), zoom = b.zoom || .8, px = [(j / PASSES - .5) * 2.4 / TILE, ((b.i * 31 % PASSES) / PASSES - .5) * 2.4 / TILE], open_ = b.blur || .012, what = { turn: V, sunny: Ms, airy: Ma, zoom, hdr, dye: b.dye, sun: S, sky: A, much: b.much || [5, .8], seed: b.i % PASSES, ajar: b.ajar };
          gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.clearColor(1, 1, 1, 1);
          if (!b.painted) for (const [to, M] of [[m1, Ms], [m2, Ma]]) { gl.bindFramebuffer(gl.FRAMEBUFFER, to.f); gl.viewport(0, 0, TILE, TILE); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(own.depth.p); vary(own.depth.u, { ...what, turn: M, low: 0, lens: [0, 0, 0, 0] }); lots(own.depth, b.mesh, MESH, parts_); }
          gl.bindFramebuffer(gl.FRAMEBUFFER, one.f); gl.viewport(0, 0, TILE, TILE); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.useProgram(own.petal.p); vary(own.petal.u, { ...what, low: -LOW, lens: [px[0] + lx * (b.fuzz || 0), px[1] + ly * (b.fuzz || 0), lx * open_, ly * open_], sunmap: on(m1, 3), skymap: on(m2, 4) }); lots(own.petal, b.mesh, MESH, parts_);
          // the mean of all the looks so far
          gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendColor(0, 0, 0, 1 / (b.n + 1)); gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA); gl.bindFramebuffer(gl.FRAMEBUFFER, atlas.f); gl.viewport(tile % TILES * TILE, (tile / TILES | 0) * TILE, TILE, TILE); gl.useProgram(own.copy.p); vary(own.copy.u, { from: on(one, 0) }); gl.bindBuffer(gl.ARRAY_BUFFER, quad); const at = gl.getAttribLocation(own.copy.p, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); gl.enable(gl.SCISSOR_TEST); gl.scissor(tile % TILES * TILE, (tile / TILES | 0) * TILE, TILE, TILE); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST); gl.disableVertexAttribArray(at); gl.disable(gl.BLEND);
        }
        if (b.n < PASSES + 8) busy = true;
      });
      if (!busy) { bench.forEach(drop); bench = null; }
    }
    function paint() {
      const { box, dabs, set = {} } = laid.paint, tall = 900, w = round(tall * (box[2] - box[0])), h = round(tall * (box[3] - box[1])), LOT = 8000; wet = false;
      if (!painted || painted.w !== w || painted.h !== h) { if (painted) drop(painted); painted = cloth(w, h); }
      flat(own.back, painted, { T: 0, asp: laid.asp, hdr, box_: box, lay: laid.lay, ...laid.set, ...set }); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(own.dab.p); vary(own.dab.u, { box_: box, hdr });
      for (let from = 0; from < dabs.length; from += LOT) {      // so many at a time: a list of triangles can only name 65536 corners
        const n = min(LOT, dabs.length - from), v = new Float32Array(n * 48), ix = new Uint16Array(n * 6), b = { v: gl.createBuffer(), i: gl.createBuffer(), n: ix.length };
        for (let i = 0; i < n; i++) { const [x, y, long_, wide, an, much, soft, kind, r, g, l] = dabs[from + i], o = i * 4; for (let j = 0; j < 4; j++) v.set([j % 2 * 2 - 1, j > 1 ? 1 : -1, long_, wide, x, y, min(.999, much), an, r, g, l, kind + min(.95, soft)], (o + j) * 12); ix.set([o, o + 1, o + 2, o + 1, o + 3, o + 2], i * 6); }
        gl.bindBuffer(gl.ARRAY_BUFFER, b.v); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ix, gl.STATIC_DRAW); lots(own.dab, b, 12, ['a', 'b', 'c']); lose(b);
      }
      gl.disable(gl.BLEND); laid.paint.dabs = [];
    }
    const LEVELS = 7;
    function draw(s) {
      if (!all.every(program.ready)) return; const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, less = min(1, sqrt(SEEN / (W * H))), w = round(W * less), h = round(H * less); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST);      // the lens is soft: with more points than SEEN nobody would see the difference
      if (wet && laid.paint) paint();
      if (busy || s.young) look(s);
      if (!sheets || sheets.w !== w || sheets.h !== h) { if (sheets) [sheets.full, sheets.out, ...sheets.down, ...sheets.up, ...sheets.ray].forEach(drop); const a = i => Math.max(2, Math.ceil(w / 2 ** (i + 1))), b = i => Math.max(2, Math.ceil(h / 2 ** (i + 1))), row = Array.from({ length: LEVELS }, (_, i) => i); sheets = { w, h, full: cloth(w, h), out: cloth(W, H, gl.UNSIGNED_BYTE), down: row.map(i => cloth(a(i), b(i))), up: row.slice(1).map(i => cloth(a(i - 1), b(i - 1))), ray: [0, 1, 2].map(() => cloth(a(0), b(0))) }; }
      const { full, out, down, up, ray } = sheets, what = { T: s.T, asp: s.asp, hdr, lay: laid.lay, rings: s.rings || [0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0, -1], size: [w, h], spot_: s.lamp && s.lamp[0] ? [...s.lamp, 1] : [0, 0, 0], open: s.open == null ? 1 : s.open, spring: s.spring, pace: s.pace, nest: s.nest, young: s.young || 0, dawn: laid.dawn, night: s.night || 0 };
      flat(own.water, full, { ...what, ...laid.set, ...(painted ? { wood_: on(painted, 5), box_: laid.paint.box } : {}) });
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(own.sprite.p); vary(own.sprite.u, { ...what, ...(spec.torn ? laid.set : {}), mist: laid.mist, atlas: on(atlas, 3) }); lots(own.sprite, floats, 20, ['a', 'b', 'c', 'd', 'way_']);
      gl.blendFunc(gl.ONE, gl.ONE); gl.useProgram(own.glint.p); vary(own.glint.u, { ...what, ...(spec.rise ? laid.set : {}) }); lots(own.glint, sparks, 16, ['a', 'b', 'c', 'd']); gl.disable(gl.BLEND);
      down.forEach((d, i) => { const f = i ? down[i - 1] : full; flat(own.down, d, { from: on(f, 0), px: [1 / f.w, 1 / f.h], first: i ? 0 : 1, hdr }); });
      const g = laid.glow, w_ = i => g[i] || [0, 0, 0]; for (let i = LEVELS - 2; i >= 0; i--) { const f = i === LEVELS - 2 ? down[LEVELS - 1] : up[i + 1]; flat(own.up, up[i], { from: on(f, 0), same: on(down[i], 3), px: [1 / f.w, 1 / f.h], much: w_(i), rest: i === LEVELS - 2 ? w_(LEVELS - 1) : [1, 1, 1] }); }
      // two lines of rays, each on its own sheet; the third sheet is only for passing
      const [r1, r2, r3] = ray; if (laid.develop[3]) laid.rays.forEach(([an, fall, over, tone = [1, 1, 1]], k) => { const to = k ? r2 : r1; let from = down[0]; for (let i = 0; i < 4; i++) { const step = 4 ** i * .72, into_ = i % 2 ? to : r3; flat(own.ray, into_, { from: on(from, 0), way: [cos(an) * step / r1.w, -sin(an) * step / r1.h], fall: tone.map(t => pow(fall * t, 4 ** i * .72)), over_: i ? 0 : over, hdr }); from = into_; } });
      flat(own.print, out, { ...what, full: on(full, 0), soft: on(down[0], 3), glow: on(up[0], 4), ray1: on(r1, 5), ray2: on(laid.rays[1] ? r2 : r1, 6), develop: laid.develop, shade: laid.shade, rich: laid.rich || 1 });
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, out.t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, down[1].t);
    }
    return { plant, draw, more: () => ({ lay: laid.lay, turn: [1, 0, 0, 0] }), awake: () => all.every(q => program.ready(q) || q.dead) && shaped() };
  }
  // the page shows the print as it is
  const PRINTED = 'floor_ = 0.; starry = 0.; grain = 0.; dust = 0.; v = 0.; over = vec4(texture2D(flora, vec2(p.x / asp, 1. - p.y)).rgb, 1.); open_ = 0.;';
