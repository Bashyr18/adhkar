"""web/js/quran-cuts.js: where each verse begins in the reciters who are kept as whole sūrahs (mp3quran.net).

    python tools/build_cuts.py build/cuts

Asks mp3quran.net for its own verse timings and for the first bytes of each sūrah (both kept in the folder given), and
writes them only when every sūrah has exactly the verses of the muṣḥaf, in order, and the recording has one steady
bitrate, so that a place in time is a place in the file. Each reciter: per sūrah [first byte of sound, kbit/s, size of the file], and
the beginnings, in fortieths of a second from the one before, two letters each (base 90)."""
import http.client, json, os, subprocess, sys, threading, time
from concurrent.futures import ThreadPoolExecutor

READS = {  # the code in RECITERS (web/js/v-friday.js): mp3quran's number for the recitation, its folder
    'sfi': (258, 'abdulrasheed-sufi/r3'), 'ay2': (320, 'muhammad-ayyub/r2'), 'krd': (221, 'raad-kurdi/r1'),
    'bll': (217, 'bandar-baleela/r1'), 'jll': (20, 'khalid-jalil/r1'), 'abk': (12, 'idrees-abkar/r1'),
    'lhd': (107, 'muhammad-luhaidan/r1'), 'bna': (121, 'mahmoud-banna/r1'),
    'mst': (125, 'mustafa-ismail/r1'), 'nan': (9, 'ahmad-naina/r1'), 'khy': (61, 'abdullah-khayyat/r1'),
    'rsh': (198, 'muhammad-shareef/r1'), 'syg': (17, 'tawfeeq-sayegh/r1'),
}
# ninety letters, and a few more for the first of the two: a verse recited very slowly is longer than ninety nineties
ABC = ''.join(chr(c) for c in [*range(35, 127), *range(161, 173), *range(174, 182)] if chr(c) not in "\\'")
STEP = 25  # a fortieth of a second
BR2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
BR = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
box = sys.argv[1]
os.makedirs(box, exist_ok=True)
verses = json.loads(subprocess.check_output(['node', '-e', 'window={};eval(require("fs").readFileSync("web/js/quran-index.js","utf8"));'
                                             'console.log(JSON.stringify(window.QURAN.s.map(x=>x[3])))']))
assert len(verses) == 114 and sum(verses) == 6236
local = threading.local()


def ask(host, path, rng=None):
    for n in range(5):
        try:
            c = getattr(local, host[:3], None) or http.client.HTTPSConnection(host, timeout=20)
            setattr(local, host[:3], c)
            c.request('GET', path, headers={'User-Agent': 'Mozilla/5.0', **({'Range': 'bytes=%d-%d' % rng} if rng else {})})
            r = c.getresponse()
            return r, r.read()
        except Exception:
            setattr(local, host[:3], None)
            time.sleep(0.4 * n)
    raise SystemExit('no answer: ' + path)


def tag_end(b):
    return 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | b[9] & 127) if b[:3] == b'ID3' else 0


def frames(b):
    i, out = 0, []
    while i + 4 < len(b):
        # MPEG 1, or MPEG 2 at half the sampling rate: layer III in either
        two = b[i + 1] & 0xFE == 0xF2
        if b[i] != 255 or not (two or b[i + 1] & 0xFE == 0xFA):
            i += 1
            continue
        br = (BR2 if two else BR)[b[i + 2] >> 4] if b[i + 2] >> 4 < 15 else 0
        sr = [44100, 48000, 32000, 0][b[i + 2] >> 2 & 3] // (2 if two else 1)
        if not br or not sr:
            i += 1
            continue
        out.append((i, br))
        i += (72000 if two else 144000) * br // sr + (b[i + 2] >> 1 & 1)
    return out


def sura(job):
    code, s = job
    n, folder = READS[code]
    f = '%s/%s-%d.json' % (box, code, s)
    if not os.path.exists(f):
        r, b = ask('www.mp3quran.net', '/api/v3/ayat_timing?surah=%d&read=%d' % (s, n))
        t = [[x['ayah'], x['start_time'], x['end_time']] for x in json.loads(b)]
        path = '/audio/%s/%03d.mp3' % (folder, s)
        r, b = ask('cdn.mp3quran.net', path, (0, 16383))
        size, at = int(r.getheader('Content-Range').split('/')[1]), tag_end(b)
        if at:
            r, b = ask('cdn.mp3quran.net', path, (at, at + 16383))
        fr = frames(b)
        rates = {x[1] for x in fr[1:]}
        assert len(rates) == 1 and b'Xing' not in b[:4000] and b'VBRI' not in b[:4000], (code, s, 'not one steady bitrate', rates)
        json.dump({'t': t, 'base': at + fr[0][0], 'br': rates.pop(), 'size': size}, open(f, 'w'))
    return code, s, json.load(open(f))


def main():
    out = {c: {'d': READS[c][1], 'h': [], 'c': []} for c in READS}
    with ThreadPoolExecutor(16) as p:
        for code, s, x in p.map(sura, [(c, s) for c in READS for s in range(1, 115)]):
            t = [v for v in x['t'] if v[0] > 0]
            before = [v for v in x['t'] if v[0] == 0]
            assert [v[0] for v in t] == list(range(1, verses[s - 1] + 1)), (code, s, 'not the verses of the muṣḥaf')
            end = (x['size'] - x['base']) * 8 / x['br']
            assert t[-1][2] < end + 1500, (code, s, 'longer than its recording')
            at = [max(0, (before[-1][2] + t[0][1]) / 2 if before else t[0][1] - 120)]
            at += [(t[i][2] + t[i + 1][1]) / 2 for i in range(len(t) - 1)]
            at.append(min(end, t[-1][2] + 400))
            q = [round(v / STEP) for v in at]
            steps = [q[0]] + [q[i + 1] - q[i] for i in range(len(q) - 1)]
            assert min(steps[1:]) > 0 and max(steps) < 102 * 90, (code, s, min(steps[1:]), max(steps))
            out[code]['h'].append([x['base'], x['br'], x['size']])
            out[code]['c'].append(''.join(ABC[v // 90] + ABC[v % 90] for v in steps))
    js = '/* where each verse begins in the reciters kept as whole sūrahs: written by tools/build_cuts.py from mp3quran.net */\n'
    js += 'window.QURAN_CUTS = ' + json.dumps(out, separators=(',', ':')).replace('</', '<\\/') + ';\n'
    open('web/js/quran-cuts.js', 'w', encoding='utf8', newline='\n').write(js)
    print('web/js/quran-cuts.js', len(js), 'bytes,', len(READS), 'reciters')


main()
