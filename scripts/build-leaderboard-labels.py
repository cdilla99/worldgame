"""Build isolated, outlined Sora labels; no browser font or shared CSS dependency."""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

root = Path(__file__).resolve().parents[1]
font = instantiateVariableFont(TTFont(root / 'assets/fonts/sora-latin-wght.woff2'), {'wght': 650})
glyphs = font.getGlyphSet()
cmap = font.getBestCmap()
scale = 22 / font['head'].unitsPerEm
destination = root / 'assets/leaderboard'
destination.mkdir(parents=True, exist_ok=True)
for word, colour in [('globe.', '#d7ff64'), ('shape.', '#b8aeff')]:
    width = sum(glyphs[cmap[ord(char)]].width * scale for char in word)
    left = (96 - width) / 2
    cursor = left
    paths = []
    for char in word:
        glyph = glyphs[cmap[ord(char)]]
        pen = SVGPathPen(glyphs)
        glyph.draw(TransformPen(pen, (scale, 0, 0, -scale, cursor, 27)))
        paths.append(pen.getCommands())
        cursor += glyph.width * scale
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" width="96" height="40" viewBox="0 0 96 40">\n'
           f'<rect x="{left-5:.3f}" y="5" width="{width+10:.3f}" height="29" rx="1" '
           f'transform="rotate(-2 48 20)" fill="{colour}"/>\n'
           f'<path fill="#17271f" d="{" ".join(paths)}"/>\n</svg>\n')
    (destination / f'{word[:-1]}.svg').write_text(svg, encoding='utf-8')
    print(f'{word}: outlined label built')
