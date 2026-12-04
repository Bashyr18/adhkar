"""The pages of Sūrat al-Kahf as the reader shows them: the owner's own screenshots of the Madani muṣḥaf pages 293-304
(supplied on 2026-12-04), kept exactly as they are. Only the other app's bars above and below are cut away; nothing on
the page is touched. Each is saved as web/img/kahf/p<page>.webp.

    python tools/import_kahf_pages.py <screenshot of page 293> ... <screenshot of page 304>

The twelve screenshots are given in page order. Every one must be 975 x 2000 with the page in the same place, which the
check below confirms before anything is written."""
import os
import sys

from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'web', 'img', 'kahf')
TOP, BOTTOM = 150, 1860  # the page: from above its juzʾ heading to below its page number
PAPER = (244, 239, 222)  # the page's paper; after compression it is #f3efdf, which the reader matches around it

files = sys.argv[1:]
assert len(files) == 12, 'give the twelve screenshots, pages 293 to 304 in order'
ims = [Image.open(f).convert('RGB') for f in files]
for p, im in zip(range(293, 305), ims):
    assert im.size == (975, 2000), (p, im.size)
    px = im.load()
    assert px[487, TOP] == PAPER and px[487, BOTTOM] == PAPER, (p, 'the page is not where it should be')
os.makedirs(OUT, exist_ok=True)
total = 0
for p, im in zip(range(293, 305), ims):
    f = os.path.join(OUT, 'p%d.webp' % p)
    im.crop((0, TOP, 975, BOTTOM)).save(f, 'WEBP', quality=90, method=6)
    total += os.path.getsize(f)
print('al-Kahf pages: 12 images, %d KB' % (total // 1024))
