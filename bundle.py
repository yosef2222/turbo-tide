"""Bundle the offline game. The HTML has no runtime network dependencies."""
from pathlib import Path
from base64 import b64encode

root = Path(__file__).resolve().parent
web = root / 'web'
html = (web / 'index.html').read_text()
scripts = ['scenery', 'menu', 'race', 'game']
source = '\n'.join((web / (name + '.js')).read_text() for name in scripts)
assets = [(name.upper(), web / 'art' / (name + '.png'))
          for name in ('hero', 'landscape', 'riders', 'traffic')]
for key, path in assets + [('ENGINE', root / 'game.wasm')]:
    html = html.replace('@' + key + '@', b64encode(path.read_bytes()).decode())
(root / 'TurboTide.html').write_text(html.replace('@SOURCE@', source))
