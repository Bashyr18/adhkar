"""Copies the islamic-app-builder method into guidelines/, so that every fork carries it, and checks it first: nothing
private in it, no link that leads nowhere, no em dash in the project's own pages.
    python -I tools/pack_guidelines.py <folder of the method>     copy, then check
    python -I tools/pack_guidelines.py                            check what is here"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HERE = os.path.join(ROOT, 'guidelines')
DEST = os.path.join(HERE, 'islamic-app-builder')
AWAY = {'core', 'tools'}   # the packed app and its tools: here they are the app itself and tools/foundry
PRIVATE = [r'[\w.+-]+@(?:gmail|outlook|yahoo|icloud|hotmail)\.', r'[A-Z]:\\(?:Users|Projects)', r'BEGIN [A-Z ]*PRIVATE KEY',
           r'gh[pousr]_\w{20}', r'\b\d{10}\b', r'(?i)\b(?:claude|anthropic|openai|chatgpt)\b(?!/)']


def texts(top):
    for d, dirs, files in os.walk(top):
        dirs[:] = [x for x in dirs if x != '__pycache__' and not (d == top and x in AWAY)]
        for f in files:
            yield os.path.join(d, f)


def faults(top):
    out = []
    for p in texts(top):
        try:
            s = open(p, encoding='utf-8').read()
        except UnicodeDecodeError:
            out.append(f'{p}: not a text file')
            continue
        for i, line in enumerate(s.split('\n'), 1):
            for r in PRIVATE:
                if re.search(r, line):
                    out.append(f'{p}:{i}: {re.search(r, line)[0]!r}')
        if p.endswith('.md'):
            prose = re.sub(r'```.*?```|`[^`\n]*`(?!\])', '', s, flags=re.S)
            for link in re.findall(r'\]\((?!https?:|#|mailto:)([^)\s#]+)', prose):
                if not os.path.exists(os.path.join(os.path.dirname(p), link)):
                    out.append(f'{p}: no such file: {link}')
    return out


bad = []
if len(sys.argv) > 1:
    src = os.path.abspath(sys.argv[1])
    if not os.path.isfile(os.path.join(src, 'SKILL.md')):
        sys.exit('no SKILL.md in ' + src)
    bad = faults(src)
    if not bad:
        shutil.rmtree(DEST, ignore_errors=True)
        shutil.copytree(src, DEST, ignore=lambda d, names: [n for n in names if n == '__pycache__' or n.endswith('.pyc') or (os.path.samefile(d, src) and n in AWAY)])
bad = bad or faults(HERE)
for f in ('README.md', 'PROCESS.md', 'ASSETS.md'):
    if '\u2014' in open(os.path.join(HERE, f), encoding='utf-8').read():
        bad.append(f + ': an em dash')
print('\n'.join(bad) or f'Guidelines checked: {sum(1 for _ in texts(HERE))} files')
sys.exit(bool(bad))
