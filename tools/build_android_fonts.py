"""The app's own faces for the Android shell's native views (the dhikr island over other apps, the widgets).

Android cannot read the web's woff2 files, so this turns them into the TrueType files res/font holds:
  amiri_bold.ttf      Amiri 700, its Arabic subset: the dhikr as the app writes it, with every mark of tashkīl
  amiri_quran.ttf     Amiri Quran: the āyāt, its pause marks set beside their words (see pauses)
  quicksand_bold.ttf  Quicksand at 700, its Latin and Latin Extended subsets in one face (ḥ, ā, ʿ and the rest), and
                      Rubik's Arabic at 700 for the words of the app itself
  sura_names.ttf      the calligraphy of the 114 sūrahs' names alone, out of the muṣḥaf's own ornament font
It also writes web/fonts/AmiriQuran-400-pauses.woff2: the pause marks after a word, with the space they stand on, so that
a web page draws them in the āyah's own face and not in whatever the device has.
The first two are under the SIL Open Font License (see NOTICE.md). Run it again only when web/fonts changes:
  python -I tools/build_android_fonts.py
"""
import io
import os
import sys

from fontTools.merge import Merger
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.subset import Options, Subsetter
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FONTS = os.path.join(ROOT, 'web', 'fonts')
OUT = os.path.join(ROOT, 'android', 'res', 'font')


def ttf(font, name):
    font.flavor = None
    path = os.path.join(OUT, name)
    font.save(path)
    print(f'{name}: {os.path.getsize(path) // 1024} KB')


def pauses(font, after=45):
    """The pause marks (U+06D6 to U+06DC) as signs of their own, beside the word and level with the top of its letters.
    The face draws them to float over a letter; it has no place for them after a word, and Android then sets them a
    whole line too high. The shapes are the face's own, made a little smaller and lowered; the text is untouched."""
    glyphs, cmap, kinds = font['glyf'], font.getBestCmap(), font['GDEF'].table.GlyphClassDef.classDefs
    size, foot, side = 0.8, 590, 45
    for code in range(0x06D6, 0x06DD):
        name = cmap[code]
        old = glyphs[name]
        pen = TTGlyphPen(None)
        shape = TransformPen(pen, (size, 0, 0, size, side - old.xMin * size, foot - old.yMin * size))
        font.getGlyphSet()[name].draw(shape)
        glyphs[name] = pen.glyph()
        glyphs[name].recalcBounds(glyphs)
        font['hmtx'][name] = (glyphs[name].xMax + after, side)
        kinds[name] = 1
    return font


def static(name, weight):
    """one woff2 subset as a static TrueType font at the given weight"""
    font = TTFont(os.path.join(FONTS, name))
    if 'fvar' in font:
        font = instancer.instantiateVariableFont(font, {'wght': weight})
    font.flavor = None
    buf = io.BytesIO()
    font.save(buf)
    buf.seek(0)
    return buf


def main():
    os.makedirs(OUT, exist_ok=True)
    ttf(TTFont(os.path.join(FONTS, 'Amiri-700-arabic.woff2')), 'amiri_bold.ttf')
    ttf(pauses(TTFont(os.path.join(FONTS, 'AmiriQuran-400-arabic.woff2'))), 'amiri_quran.ttf')
    parts = [static('Quicksand-400-700-latin.woff2', 700), static('Quicksand-400-700-latin-ext.woff2', 700),
             static('RubikArabic-400-700.woff2', 700)]
    face, own = Merger().merge(parts), Merger().merge(parts[:2])
    # the height of a line stays Quicksand's: Android takes it from these
    for table, keys in (('head', ('yMin', 'yMax')), ('OS/2', ('usWinAscent', 'usWinDescent')), ('hhea', ('ascent', 'descent'))):
        for k in keys:
            setattr(face[table], k, getattr(own[table], k))
    face.recalcBBoxes = False
    ttf(face, 'quicksand_bold.ttf')
    web = pauses(TTFont(os.path.join(FONTS, 'AmiriQuran-400-arabic.woff2')), -70)
    few = Options()
    few.layout_features = []
    few = Subsetter(few)
    few.populate(unicodes=[0x20, 0xA0, *range(0x06D6, 0x06DD)])
    few.subset(web)
    web.flavor = 'woff2'
    web.save(os.path.join(FONTS, 'AmiriQuran-400-pauses.woff2'))
    names = TTFont(os.path.join(FONTS, 'mushaf-art.woff2'))
    keep = Subsetter()
    keep.populate(unicodes=[0xE001, *range(0xE100, 0xE173)])
    keep.subset(names)
    ttf(names, 'sura_names.ttf')


if __name__ == '__main__':
    sys.exit(main())
