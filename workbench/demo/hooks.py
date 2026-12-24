# the page with its insides open, for the tests
s=open('ident/magic.js',encoding='utf-8',newline='').read(); k='  window.MERUW.awake = true;'; assert s.count(k)==1
open('ident/magic-test-hooks.js','w',encoding='utf-8',newline='').write(s.replace(k,'  window.MERUW.spots = () => spots; window.MERUW.holds = holds; window.MERUW.bloomR = () => bloom ? bloom.r : -1;\n'+k))
