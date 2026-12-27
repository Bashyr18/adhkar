"""The app's own faces for the Android shell's native views (the dhikr island over other apps, the widgets).

Android cannot read the web's woff2 files, so this turns them into the TrueType files res/font holds:
  amiri_bold.ttf      Amiri 700, its Arabic subset: the dhikr as the app writes it, with every mark of tashkīl
  quicksand_bold.ttf  Quicksand at 700, its Latin and Latin Extended subsets in one face (ḥ, ā, ʿ and the rest)
  sura_names.ttf      the calligraphy of the 114 sūrahs' names alone, out of the muṣḥaf's own ornament font
The first two are under the SIL Open Font License (see NOTICE.md). Run it again only when web/fonts changes:
  python -I tools/build_android_fonts.py
"""
import io
import os
import sys

from fontTools.merge import Merger
from fontTools.subset import Subsetter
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
    parts = [static('Quicksand-400-700-latin.woff2', 700), static('Quicksand-400-700-latin-ext.woff2', 700)]
    ttf(Merger().merge(parts), 'quicksand_bold.ttf')
    names = TTFont(os.path.join(FONTS, 'mushaf-art.woff2'))
    keep = Subsetter()
    keep.populate(unicodes=[0xE001, *range(0xE100, 0xE173)])
    keep.subset(names)
    ttf(names, 'sura_names.ttf')


if __name__ == '__main__':
    sys.exit(main())
