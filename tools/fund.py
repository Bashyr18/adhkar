"""The Mac fund on the guide (docs/guide). Everything lives in docs/guide/fund.json; the page adds it up. This script edits
that file, checks it, and keeps the copy inside docs/guide/index.html (shown if fund.json cannot be read) the same.

    python tools/fund.py add "Name" 50000 NGN              a gift, at today's rate
    python tools/fund.py add "Name" 50000 NGN --rate 1400  a gift, at a rate you give (naira for one dollar)
    python tools/fund.py add Anonymous 25 USD              a gift in dollars
    python tools/fund.py add "Name" 25 USD --ar "الاسم"      the name as the Arabic page shows it
    python tools/fund.py remove                            take the last gift back out
    python tools/fund.py goal 5399                         a new goal; the parts are scaled to it
    python tools/fund.py give "Give by card" https://…     a give button that opens a page
    python tools/fund.py give "Bank transfer" "Bank: …" "Account name: …" "Account number: …"
    python tools/fund.py give --clear                      no give button
    python tools/fund.py check                             check and add up; also after editing fund.json by hand
"""
import argparse, datetime, json, os, re, sys, urllib.request

GUIDE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'docs', 'guide')
FUND, PAGE = os.path.join(GUIDE, 'fund.json'), os.path.join(GUIDE, 'index.html')
RATES = [
    ('open.er-api.com', 'https://open.er-api.com/v6/latest/USD', lambda d: d['rates']['NGN']),
    ('currency-api', 'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json', lambda d: d['usd']['ngn']),
]


def stop(why):
    sys.exit('fund.py: ' + why + '. Nothing was changed.')


def fetch_rate():
    """Naira for one dollar, from two sources that must agree within 3%."""
    got = []
    for name, url, pick in RATES:
        try:
            ask = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            got.append((name, float(pick(json.load(urllib.request.urlopen(ask, timeout=20))))))
            print(f'  {name}: {got[-1][1]:,.2f} naira for a dollar')
        except Exception as e:
            print(f'  {name}: no answer ({e})')
    if len(got) < 2 or abs(got[0][1] - got[1][1]) > 0.03 * got[0][1]:
        stop('two rates that agree were not found; give one with --rate')
    return round(got[0][1], 2)


def num(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and x > 0


def check(f):
    """Raises on anything the page could not show truthfully."""
    if f.get('currency') != 'USD' or not num(f.get('goal')):
        stop('the goal must be a sum in USD')
    datetime.date.fromisoformat(f['updated'])
    if not f['parts'] or not all(p.get('id') and p.get('name') and num(p.get('usd')) for p in f['parts']):
        stop('every part needs an id, a name and a value')
    if round(sum(p['usd'] for p in f['parts']), 2) != round(f['goal'], 2):
        stop('the parts do not add up to the goal')
    for g in f['gifts']:
        if not str(g.get('name', '')).strip() or not num(g.get('usd')):
            stop('every gift needs a name and a value in dollars')
        datetime.date.fromisoformat(g['date'])
        if g.get('ngn') is not None and abs(g['ngn'] / g['rate'] - g['usd']) > 0.01:
            stop(f"{g['name']}: {g['ngn']} naira at {g['rate']} is not {g['usd']} dollars")
    for w in f['give']:
        if not w.get('label') or bool(w.get('url')) == bool(w.get('lines')):
            stop('every way to give needs a label, and either a url or lines')
        if w.get('url') and not w['url'].startswith('https://'):
            stop('a give link must begin with https://')


def total(f):
    return round(sum(g['usd'] for g in f['gifts']), 2)


def text(f):
    """The file, formatted to match Prettier's JSON style."""
    def item(o):
        line = '{ ' + ', '.join(f'{json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}' for k, v in o.items()) + ' }'
        if len(line) <= 110:
            return '    ' + line
        parts = []
        for k, v in o.items():
            if isinstance(v, list):
                body = ',\n'.join('        ' + json.dumps(x, ensure_ascii=False) for x in v)
                parts.append(f'      {json.dumps(k)}: [\n{body}\n      ]')
            else:
                parts.append(f'      {json.dumps(k)}: {json.dumps(v, ensure_ascii=False)}')
        return '    {\n' + ',\n'.join(parts) + '\n    }'
    out = []
    for k, v in f.items():
        if isinstance(v, list) and v:
            v = '[\n' + ',\n'.join(map(item, v)) + '\n  ]'
        else:
            v = json.dumps(v, ensure_ascii=False)
        out.append(f'  {json.dumps(k)}: {v}')
    return '{\n' + ',\n'.join(out) + '\n}\n'


def save(f):
    check(f)
    page = open(PAGE, encoding='utf-8').read()
    have, goal = total(f), f['goal']
    esc = lambda s: str(s).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
    data = json.dumps(f, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
    pad = '\n' + ' ' * 14
    gifts = ''.join(f"{pad}<li><b>{esc(g['name'])}</b><span>${g['usd']:,.2f}</span></li>" for g in f['gifts']) + pad
    for name, new in [
        ('data', f'<!-- prettier-ignore -->\n    <script type="application/json" id="fund-data">{data}</script>\n    '),
        ('have', f'${have:,.2f}'),
        ('goal', f'${goal:,.0f}' if goal == int(goal) else f'${goal:,.2f}'),
        ('pct', f'{min(100, have / goal * 100):.1f}%'),
        ('gifts', gifts),
    ]:
        mark = re.compile(rf'(<!--fund:{name}-->).*?(<!--/fund-->)', re.S)
        page, n = mark.subn(lambda m: m[1] + new + m[2], page)
        if not n:
            stop(f'index.html has no fund:{name} mark')
    with open(FUND, 'w', encoding='utf-8', newline='\n') as o:
        o.write(text(f))
    with open(PAGE, 'w', encoding='utf-8', newline='\n') as o:
        o.write(page)
    print(f"{len(f['gifts'])} gifts, ${have:,.2f} of ${goal:,.2f} ({have / goal * 100:.1f}%), ${max(0, goal - have):,.2f} to go")
    left = have
    for p in f['parts']:
        lit = max(0, min(p['usd'], left))
        left -= lit
        print(f"  {p['name']:<10} ${lit:,.2f} of ${p['usd']:,.2f}")


def main():
    sys.stdout.reconfigure(encoding='utf-8')
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = a.add_subparsers(dest='do', required=True)
    p = s.add_parser('add')
    p.add_argument('name')
    p.add_argument('amount', type=float)
    p.add_argument('currency', type=str.upper, choices=['NGN', 'USD'])
    p.add_argument('--rate', type=float, help='naira for one dollar')
    p.add_argument('--ar', help='the name in Arabic')
    p.add_argument('--date', default=datetime.date.today().isoformat())
    s.add_parser('remove')
    s.add_parser('goal').add_argument('usd', type=float)
    p = s.add_parser('give')
    p.add_argument('label', nargs='?')
    p.add_argument('to', nargs='*')
    p.add_argument('--clear', action='store_true')
    s.add_parser('check')
    a = a.parse_args()
    f = json.load(open(FUND, encoding='utf-8'))
    if a.do == 'add':
        if a.amount <= 0:
            stop('the amount must be more than nothing')
        whole = int(a.amount) if a.amount == int(a.amount) else a.amount
        g = {'name': a.name.strip(), 'ngn': None, 'usd': round(a.amount, 2), 'rate': None, 'date': a.date}
        if a.currency == 'NGN':
            rate = a.rate or fetch_rate()
            g.update(ngn=whole, usd=round(a.amount / rate, 2), rate=rate)
        if a.ar:
            g['ar'] = a.ar.strip()
        f['gifts'].append(g)
        print(f"Added {g['name']}: ${g['usd']:,.2f}")
    elif a.do == 'remove':
        if not f['gifts']:
            stop('there are no gifts')
        g = f['gifts'].pop()
        print(f"Removed {g['name']}: ${g['usd']:,.2f}")
    elif a.do == 'goal':
        new = round(a.usd, 2)
        for p in f['parts'][:-1]:
            p['usd'] = round(p['usd'] * new / f['goal'])
        f['parts'][-1]['usd'] = round(new - sum(p['usd'] for p in f['parts'][:-1]), 2)
        f['goal'] = int(new) if new == int(new) else new
        f['parts'] = [{**p, 'usd': int(p['usd']) if p['usd'] == int(p['usd']) else p['usd']} for p in f['parts']]
    elif a.do == 'give':
        if a.clear:
            f['give'] = []
        elif not a.label or not a.to:
            stop('a way to give needs a label, and a link or the account lines')
        elif a.to[0].startswith('http'):
            f['give'].append({'label': a.label, 'url': a.to[0]})
        else:
            f['give'].append({'label': a.label, 'lines': a.to})
    if a.do != 'check':
        f['updated'] = datetime.date.today().isoformat()
    save(f)


if __name__ == '__main__':
    main()
