"""One-off fetch of the King Fahd Complex's digital muṣḥaf (Hafs, 1441, vector; qurancomplex.gov.sa/mushaf-printing, which
allows its free use in computer programs): only the pages on which a sūrah or a juzʾ opens, taken out of its one large
file. tools/build_mushaf_titles.py makes the titles, the headings, the bismillāh and the two opening pages from them."""
import concurrent.futures as cf, io, json, os, sys, urllib.request, zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'build', 'mushaf', 'ai')
URL = 'https://qurancomplex.gov.sa/files/downloads/1441-mushaf-hafs-ai.zip'
UA = {'User-Agent': 'Mozilla/5.0'}


class Remote(io.RawIOBase):
    def __init__(self):
        r = urllib.request.urlopen(urllib.request.Request(URL, headers=dict(UA, Range='bytes=0-0')), timeout=60)
        self.n, self.p = int(r.headers['Content-Range'].split('/')[1]), 0

    def seekable(self):
        return True

    def readable(self):
        return True

    def tell(self):
        return self.p

    def seek(self, o, w=0):
        self.p = o if w == 0 else self.p + o if w == 1 else self.n + o
        return self.p

    def readinto(self, b):
        if self.p >= self.n:
            return 0
        end = min(self.n, self.p + len(b)) - 1
        d = urllib.request.urlopen(urllib.request.Request(URL, headers=dict(UA, Range='bytes=%d-%d' % (self.p, end))), timeout=180).read()
        b[:len(d)] = d
        self.p += len(d)
        return len(d)


def take(pages):
    z = zipfile.ZipFile(io.BufferedReader(Remote(), 1 << 20))
    names = {int(os.path.basename(n)[:3]): n for n in z.namelist() if os.path.basename(n)[:3].isdigit()}
    for p in pages:
        f = os.path.join(OUT, '%03d.ai' % p)
        if not os.path.exists(f):
            b = z.read(names[p])          # the archive's own check sum is verified as it is read
            open(f, 'wb').write(b)
    return len(pages)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    from quran_data import load
    q = load()
    # and a page that lies wholly in each sūrah, for its name at the head of the page
    whole = {256, 268, 313, 386, 405, 435, 468, 490, 503, 516, 524, 529, 532, 535, 538, 546, 552, 555, 565, 567, 569, 571,
             576, 579, 581}
    want = whole | {x[5] for x in q['s']} | {x[2] for x in q['j']} | {1, 2, 3} | set(range(582, 605))
    want = sorted(p for p in want if not os.path.exists(os.path.join(OUT, '%03d.ai' % p)))
    with cf.ThreadPoolExecutor(4) as ex:
        print(sum(ex.map(take, [want[i::4] for i in range(4)])), 'pages')
