"""Download counts for the guide: docs/guide/stats.json, kept by a daily GitHub Action (.github/workflows/stats.yml).

Where the numbers come from: GitHub's own count of each release file's downloads (the public releases API). Nothing
about who downloaded is known or kept: no analytics, no cookies, no third-party calls from the guide's visitors.

What it keeps:
- a ledger of every release file ever seen, by its GitHub id. Replacing a file in a release (an upload with --clobber)
  gives it a new id and starts its count again at zero; the old file's count stays in the ledger, so totals never fall.
- one snapshot a day (date, total, Android, Windows), for the trend and the week-on-week change.
- per version, Android and Windows, for how quickly people move to a new release.

These are downloads, not installs or people: an update is a download, and some downloads are by machines.

Run: GITHUB_TOKEN=... python tools/download_stats.py   (the token only raises the API's rate limit; it is optional)
"""
import datetime
import gzip
import io
import json
import os
import re
import sys
import time
import urllib.request

REPO = os.environ.get('STATS_REPO', 'Bashyr18/adhkar')
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'docs', 'guide', 'stats.json')
KEEP_DAYS = 400


def platform(name):
    n = name.lower()
    if n.endswith('.apk') or n.endswith('.aab'):
        return 'android'
    if n.endswith('.exe'):
        return 'windows'
    return 'other'  # all GitHub release assets (matching GitHub's total downloads badge)


def releases():
    out, page = [], 1
    while True:
        url = 'https://api.github.com/repos/%s/releases?per_page=50&page=%d' % (REPO, page)
        got = None
        for attempt in range(3):
            req = urllib.request.Request(
                url,
                headers={
                    'Accept': 'application/vnd.github+json',
                    'Accept-Encoding': 'gzip',
                    'User-Agent': 'adhkar-stats',
                },
            )
            tok = os.environ.get('GITHUB_TOKEN')
            if tok:
                req.add_header('Authorization', 'Bearer ' + tok)
            try:
                with urllib.request.urlopen(req, timeout=30) as r:
                    raw = r.read()
                    if r.headers.get('Content-Encoding') == 'gzip':
                        raw = gzip.decompress(raw)
                    got = json.loads(raw.decode('utf-8'))
                break
            except Exception:
                if attempt == 2:
                    raise
                time.sleep(2 * (attempt + 1))
        out += got
        if len(got) < 50:
            return out
        page += 1


def version(tag):
    m = re.match(r'v?(\d+(?:\.\d+)*)', tag or '')
    return m.group(1) if m else (tag or '?')


def main():
    old = {}
    if os.path.exists(OUT):
        with io.open(OUT, encoding='utf-8') as f:
            old = json.load(f)
    ledger = old.get('ledger', {})
    for rel in releases():
        if rel.get('draft'):
            continue
        for a in rel.get('assets', []):
            p = platform(a['name'])
            key = str(a['id'])
            prev = ledger.get(key, {}).get('count', 0)
            ledger[key] = {'v': version(rel.get('tag_name')), 'name': a['name'], 'p': p,
                           'count': max(prev, int(a.get('download_count', 0)))}
    totals = {'android': 0, 'windows': 0, 'other': 0}
    versions = {}
    for e in ledger.values():
        p = e.get('p', 'other')
        if p not in totals:
            p = 'other'
        totals[p] += e['count']
        if p in ('android', 'windows'):
            v = versions.setdefault(e['v'], {'android': 0, 'windows': 0})
            v[p] += e['count']
    app_total = totals['android'] + totals['windows']
    total = app_total + totals['other']
    today = datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%d')
    days = [d for d in old.get('days', []) if d[0] != today]
    days.append([today, app_total, totals['android'], totals['windows']])
    days = sorted(days)[-KEEP_DAYS:]
    order = sorted(versions, key=lambda s: [int(x) if x.isdigit() else 0 for x in s.split('.')], reverse=True)
    data = {
        'note': 'Downloads of all GitHub release assets, counted by GitHub. Not installs or people. Kept by tools/download_stats.py.',
        'updated': datetime.datetime.now(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%MZ'),
        'since': days[0][0],
        'total': total,
        'appTotal': app_total,
        'android': totals['android'],
        'windows': totals['windows'],
        'latest': order[0] if order else None,
        'versions': [[v, versions[v]['android'], versions[v]['windows']] for v in order],
        'days': days,
        'ledger': ledger,
    }
    with io.open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
        f.write('\n')
    print('downloads: %d total (Android %d, Windows %d, other assets %d) across %d versions; %d days kept' %
          (total, totals['android'], totals['windows'], totals['other'], len(order), len(days)))


if __name__ == '__main__':
    sys.exit(main())
