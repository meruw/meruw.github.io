# puts the parts together: parts/base.js + the stages -> demo/ident/wonders.js
# python build.py        the versions that are switched on now
# python build.py next   the same, with the ones being repainted (parts/next) in place of the old ones
import os, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
read = lambda p: open(p, encoding='utf-8').read()
base, tools = read('parts/base.js'), read('parts/tools.js')
k = "  const STAGES = {};\n"; assert base.count(k) == 1; base = base.replace(k, tools + k)
names = ['opal', 'pond', 'smoke', 'cloth', 'dew', 'mirror', 'cape', 'glint', 'drift']; parts = ['parts/%s.js' % n for n in names]
if 'next' in sys.argv: parts = [p for p in parts if not os.path.exists(p.replace('parts/', 'parts/next/'))] + ['parts/next/brush.js'] + ['parts/next/film.js'] + sorted(p.replace('\\', '/') for p in ['parts/next/' + f for f in os.listdir('parts/next')] if not p.endswith(('brush.js', 'film.js')))
assert base.count('/*NEW*/\n') == 1; base = base.replace('/*NEW*/\n', ''.join(map(read, parts)))
# a painted sheet that has to go on in both directions
k = "gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);"; assert base.count(k) == 1; base = base.replace(k, k + " if (spec.tile) gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);")
assert base.isascii(); open('demo/ident/wonders.js', 'w', encoding='utf-8', newline='\n').write(base); print(len(base), *parts)
