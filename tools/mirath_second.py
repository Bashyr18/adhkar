"""A second reckoning of the estate, written apart from web/js/mirath.js and in another way, to hold it to account.
python -I tools/mirath_second.py: node lists families and its shares; each is reckoned here from the rules alone and compared.
The rules, one after another: an-Nisāʾ 4:11, 4:12, 4:176; al-Bukhārī 6732 and 6736; radd to all but the spouse; ʿawl."""
import itertools, json, os, random, subprocess, sys
from fractions import Fraction as Q

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
K = ['husband', 'wife', 'son', 'daughter', 'sonSon', 'sonDaughter', 'father', 'mother', 'grandfather', 'gmFather', 'gmMother',
     'fullBrother', 'fullSister', 'patBrother', 'patSister', 'matBrother', 'matSister',
     'fullNephew', 'patNephew', 'fullUncle', 'patUncle', 'fullCousin', 'patCousin']
FAR = K[17:]


def reckon(h, sex, zayd, share, spouse_back, gm=0, radd=1, malik=0):
    n = lambda k: h.get(k, 0)
    boys, girls = n('son'), n('daughter')
    male_line = boys or n('sonSon')
    child = male_line or girls or n('sonDaughter')
    gf = n('grandfather') and not n('father')
    fixed, rest_to = {}, None            # fixed shares; then who divides the rest, as (key, weight a head)
    sp = 'husband' if sex == 'f' and n('husband') else 'wife' if sex == 'm' and n('wife') else None
    if sp: fixed[sp] = {'husband': (Q(1, 4), Q(1, 2)), 'wife': (Q(1, 8), Q(1, 4))}[sp][0 if child else 1]
    sibs = sum(n(k) for k in K[11:17])
    # the mother, or the grandmothers in her place
    if n('mother'):
        if child or sibs > 1: fixed['mother'] = Q(1, 6)
        elif n('father') and sp: fixed['mother'] = (1 - fixed[sp]) / 3
        else: fixed['mother'] = Q(1, 3)
    else:
        g = [k for k in ('gmFather', 'gmMother') if n(k) and not (k == 'gmFather' and n('father') and not gm)]
        for k in g: fixed[k] = Q(1, 6) / len(g)
    # daughters, and the sons' daughters with them
    if girls and not boys: fixed['daughter'] = Q(2, 3) if girls > 1 else Q(1, 2)
    if n('sonDaughter') and not boys and not n('sonSon'):
        if girls == 0: fixed['sonDaughter'] = Q(2, 3) if n('sonDaughter') > 1 else Q(1, 2)
        elif girls == 1: fixed['sonDaughter'] = Q(1, 6)
    # the mother's children, when there is neither child nor father nor grandfather
    mats = n('matBrother') + n('matSister')
    if mats and not child and not n('father') and not n('grandfather'):
        for k in ('matBrother', 'matSister'):
            if n(k): fixed[k] = (Q(1, 3) if mats > 1 else Q(1, 6)) * n(k) / mats
    fb, fs, pb, ps = (n(k) for k in K[11:15])
    brothers_stand = not male_line and not n('father') and not (gf and not zayd)
    with_gf = gf and zayd and not male_line and fb + fs + pb + ps
    up = 'father' if n('father') else 'grandfather' if gf else None
    if boys: rest_to = [('son', 2), ('daughter', 1)]
    elif n('sonSon'): rest_to = [('sonSon', 2), ('sonDaughter', 1)]
    if up and not with_gf:
        if male_line: fixed[up] = Q(1, 6)
        elif child: fixed[up] = Q(1, 6); rest_to = [(up, 1)]
        else: rest_to = [(up, 1)]
    if with_gf and zayd == 2: return as_in_egypt(h, fixed, sp, child, spouse_back, radd)
    if with_gf: return with_grandfather(h, fixed, sp, child, mats, spouse_back, radd, malik)
    if not rest_to and brothers_stand:
        if fb: rest_to = [('fullBrother', 2), ('fullSister', 1)]
        elif fs and child: rest_to = [('fullSister', 1)]
        else:
            if fs: fixed['fullSister'] = Q(2, 3) if fs > 1 else Q(1, 2)
            if pb: rest_to = [('patBrother', 2), ('patSister', 1)]
            elif ps and child: rest_to = [('patSister', 1)]
            elif ps and fs == 0: fixed['patSister'] = Q(2, 3) if ps > 1 else Q(1, 2)
            elif ps and fs == 1: fixed['patSister'] = Q(1, 6)
    if not rest_to:
        for k in FAR:
            if n(k): rest_to = [(k, 1)]; break
    total = sum(fixed.values(), Q(0))
    if total > 1: return {k: v / total for k, v in fixed.items()}
    out = dict(fixed)
    left = 1 - total
    if left == 0 and share and rest_to and rest_to[0][0] == 'fullBrother' and mats > 1 and sp == 'husband' and \
            (n('mother') or n('gmFather') or n('gmMother')):
        all_ = mats + fb + fs
        for k in ('matBrother', 'matSister', 'fullBrother', 'fullSister'):
            if n(k): out[k] = Q(n(k), 3 * all_)
        return out
    if left and rest_to:
        w = sum(n(k) * x for k, x in rest_to)
        for k, x in rest_to:
            if n(k): out[k] = out.get(k, 0) + left * n(k) * x / w
        return out
    return back(out, left, sp, spouse_back, radd)


def back(out, left, sp, spouse_back, radd):
    if not left: return out
    others = {k: v for k, v in out.items() if k != sp}
    if others and not radd: out['treasury'] = left
    elif others and spouse_back == 2:       # Moroccan Family Code 349: everyone with a fixed share, the spouse too
        t = sum(out.values())
        return {k: v / t for k, v in out.items()}
    elif others:
        keep = 1 - out.get(sp, 0); t = sum(others.values())
        for k in others: out[k] = others[k] * keep / t
    elif out and spouse_back: out[sp] = Q(1)
    else: out['treasury'] = left
    return out


def as_in_egypt(h, fixed, sp, child, spouse_back, radd):
    """Law 77/1943, 22: a brother among those who take the rest; beside sisters alone, the rest is his; a sixth at the least"""
    n = lambda k: h.get(k, 0)
    fb, fs, pb, ps = (n(k) for k in K[11:15])
    out, mates = dict(fixed), []
    if fb: mates = [('fullBrother', 2), ('fullSister', 1)]
    elif fs and child: mates = [('fullSister', 1)]
    else:
        if fs: out['fullSister'] = Q(2, 3) if fs > 1 else Q(1, 2)
        if pb: mates = [('patBrother', 2), ('patSister', 1)]
        elif ps and child: mates = [('patSister', 1)]
        elif ps and fs < 2: out['patSister'] = Q(1, 6) if fs else Q(2, 3) if ps > 1 else Q(1, 2)
    left = 1 - sum(out.values(), Q(0))
    w = sum(n(k) * x for k, x in mates)
    his = max(Q(1, 6), left * 2 / (2 + w))
    out['grandfather'] = his
    left -= his
    for k, x in mates:
        if left > 0 and n(k): out[k] = left * n(k) * x / w
    t = sum(out.values())
    return {k: v / t for k, v in out.items()} if t > 1 else out


def with_grandfather(h, fixed, sp, child, mats, spouse_back, radd, malik):
    """Zayd's way: the best for him of sharing as a brother, a third, or a sixth; the father's children counted against him"""
    n = lambda k: h.get(k, 0)
    fb, fs, pb, ps = (n(k) for k in K[11:15])
    out = dict(fixed)
    t = sum(fixed.values(), Q(0)); left = 1 - t
    if malik and sp == 'husband' and not child and mats > 1 and fb + pb and (n('mother') or n('gmFather') or n('gmMother')):
        out['grandfather'] = left   # Moroccan Family Code 362, 363
        return out
    if sp == 'husband' and n('mother') and not child and fb + pb == 0 and fs + ps == 1 and left == Q(1, 6):
        s = 'fullSister' if fs else 'patSister'
        return {'husband': Q(9, 27), 'mother': Q(6, 27), 'grandfather': Q(8, 27), s: Q(4, 27)}
    if left <= Q(1, 6):
        out['grandfather'] = Q(1, 6); t = sum(out.values())
        return {k: v / t for k, v in out.items()} if t > 1 else out
    heads = 2 * (fb + pb) + fs + ps
    best = max([left * 2 / (2 + heads)] + ([left / 3, Q(1, 6)] if fixed else [Q(1, 3)]))
    out['grandfather'] = best; left -= best
    def part(pairs, amount):
        w = sum(n(k) * x for k, x in pairs)
        for k, x in pairs:
            if n(k): out[k] = amount * n(k) * x / w
    if fb: part([('fullBrother', 2), ('fullSister', 1)], left)
    elif fs:
        cap = Q(2, 3) if fs > 1 else Q(1, 2)
        take = min(left, cap) if pb + ps else left
        out['fullSister'] = take
        if left > take: part([('patBrother', 2), ('patSister', 1)], left - take)
    else: part([('patBrother', 2), ('patSister', 1)], left)
    return out


def waiting(h, sex, o, un):
    """An unborn child or a missing heir: the least of every outcome for each head, and the rest held"""
    pair = {'child': ('son', 'daughter'), 'grand': ('sonSon', 'sonDaughter'), 'sib': ('fullBrother', 'fullSister')}.get(un.get('womb'))
    born = [(0, 0), (1, 0), (0, 1), (2, 0), (1, 1), (0, 2)] if pair else [(0, 0)]
    gone = [[(k, i) for i in range(n + 1)] for k, n in un.get('lost', {}).items()]
    here = {k: v - un.get('lost', {}).get(k, 0) for k, v in h.items()}
    least = {k: None for k, v in here.items() if v > 0}
    for b in born:
        for g in itertools.product(*gone):
            c = dict(h)
            for k, i in g: c[k] -= i
            if pair:
                for k, i in zip(pair, b): c[k] = c.get(k, 0) + i
            r = reckon({k: v for k, v in c.items() if v}, sex, *o)
            for k in least:
                e = r.get(k, Q(0)) / c[k]
                least[k] = e if least[k] is None else min(least[k], e)
    out = {k: v * here[k] for k, v in least.items() if v}
    out['held'] = 1 - sum(out.values(), Q(0))
    return out


NODE = r"""
const M=require(process.argv[1]);let s='';process.stdin.on('data',d=>s+=d).on('end',()=>{const o=[];for(const [h,sex,z,m,b,g,ra,mk,un] of JSON.parse(s)){
const op={grandfather:['father','zayd','egypt'][z],mushtarakah:m?'share':'none',raddSpouse:[false,true,'all'][b],gmWithFather:!!g,radd:!!ra,malikiyyah:!!mk};const r=un?M.hold(h,sex,op,un):M.solve(h,sex,op);const x={};r.groups.forEach(g=>x[g.key]=M.str(g.share));if(r.treasury)x.treasury=M.str(r.treasury);if(r.held)x.held=M.str(r.held);o.push(x)}
process.stdout.write(JSON.stringify(o))})"""


def opts():
    o = [random.randint(0, 1) for _ in range(6)]
    o[0], o[2] = random.randint(0, 2), random.randint(0, 2)
    return o


def main():
    random.seed(1448)
    cases = []
    near = ['son', 'daughter', 'sonSon', 'sonDaughter', 'father', 'mother', 'grandfather', 'gmFather', 'gmMother']
    sib = ['fullBrother', 'fullSister', 'patBrother', 'patSister', 'matBrother', 'matSister']
    # every family of these relatives, one or more of each, with and without a spouse
    for bits in range(1 << 15):
        h = {k: (1 if random.random() < .55 else 2 if random.random() < .7 else 3) for i, k in enumerate(near + sib) if bits >> i & 1}
        for k in ('father', 'mother', 'grandfather', 'gmFather', 'gmMother'):
            if k in h: h[k] = 1
        for sex in 'mf':
            g = dict(h)
            if random.random() < .6: g['wife' if sex == 'm' else 'husband'] = random.randint(1, 4) if sex == 'm' else 1
            cases.append([g, sex] + opts())
    for _ in range(30000):   # the small families, where every rule is at its edge, and the far relatives
        h = {k: random.randint(1, 3) for k in random.sample(K, random.randint(1, 5))}
        for k in ('husband', 'father', 'mother', 'grandfather', 'gmFather', 'gmMother'):
            if k in h: h[k] = 1
        cases.append([h, random.choice('mf')] + opts())
    for _ in range(6000):    # a child expected, an heir missing, or both
        h = {k: random.randint(1, 2) for k in random.sample(K[2:17], random.randint(1, 4))}
        sex = random.choice('mf')
        if random.random() < .6: h['wife' if sex == 'm' else 'husband'] = 1
        for k in ('father', 'mother', 'grandfather', 'gmFather', 'gmMother'):
            if k in h: h[k] = 1
        un = {}
        if random.random() < .6: un['womb'] = random.choice(['child', 'grand', 'sib'])
        if not un or random.random() < .4:
            k = random.choice(list(h)); un['lost'] = {k: random.randint(1, h[k])}
        cases.append([h, sex] + opts() + [un])
    r = subprocess.run(['node', '-e', NODE, os.path.join(ROOT, 'web', 'js', 'mirath.js')], input=json.dumps(cases), capture_output=True, text=True)
    if r.returncode: sys.exit(r.stderr)
    bad = 0
    for c, x in zip(cases, json.loads(r.stdout)):
        h = {k: v for k, v in c[0].items() if not (k == 'husband' and c[1] == 'm') and not (k == 'wife' and c[1] == 'f')}
        a = {k: v for k, v in (waiting(h, c[1], c[2:8], c[8]) if len(c) > 8 else reckon(h, *c[1:])).items() if v}
        if not a: a = {'treasury': Q(1)}
        b = {k: Q(v) for k, v in x.items() if Q(v)}
        if a != b or sum(a.values()) != 1:
            bad += 1
            if bad <= 12: print('DIFFER', c, '\n  here  ', {k: str(v) for k, v in a.items()}, '\n  engine', {k: str(v) for k, v in b.items()})
    print('two reckonings of %d families: %s' % (len(cases), 'the same in all' if not bad else '%d differ' % bad))
    sys.exit(1 if bad else 0)


if __name__ == '__main__': main()
