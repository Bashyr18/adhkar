"""From Android 15 an app may not start a media (or data, camera, call, microphone...) foreground service when the phone
has restarted. This compiles the phone's Java and follows every call that a BOOT_COMPLETED receiver can lead to, the
threads, lambdas and listeners it makes among them: none may reach startForegroundService.
    python -I tools/boot_check.py [folder with android/]     needs a JDK and the Android SDK, as build.sh does"""
import collections, glob, os, re, subprocess, sys, tempfile
import xml.etree.ElementTree as ET

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SDK = os.environ.get('ANDROID_HOME') or os.path.join(os.environ.get('LOCALAPPDATA', ''), 'Android', 'Sdk')
JAR = os.path.join(SDK, 'platforms', 'android-36', 'android.jar')
AAPT = os.path.join(SDK, 'build-tools', '36.0.0', 'aapt2' + ('.exe' if os.name == 'nt' else ''))
NS = '{http://schemas.android.com/apk/res/android}'


def sh(*a):
    r = subprocess.run(a, capture_output=True, text=True, encoding='utf-8', errors='replace')
    if r.returncode:
        sys.exit('boot_check: %s\n%s' % (a[0], (r.stdout + r.stderr)[-3000:]))
    return r.stdout


manifest = os.path.join(ROOT, 'android', 'AndroidManifest.xml')
starts = []
for r in ET.parse(manifest).getroot().iter('receiver'):
    if any(a.get(NS + 'name') in ('android.intent.action.BOOT_COMPLETED', 'android.intent.action.LOCKED_BOOT_COMPLETED')
           for a in r.iter('action')):
        starts.append('com/adhkar/app' + r.get(NS + 'name').replace('.', '/'))
if not starts:
    sys.exit('boot_check: nothing listens for a restart: the reminders would be lost')

with tempfile.TemporaryDirectory() as t:
    sh(AAPT, 'compile', '--dir', os.path.join(ROOT, 'android', 'res'), '-o', os.path.join(t, 'res.zip'))
    sh(AAPT, 'link', '-o', os.path.join(t, 'base.apk'), '-I', JAR, '--manifest', manifest, '--java', os.path.join(t, 'gen'),
       '--min-sdk-version', '26', '--target-sdk-version', '36', '--auto-add-overlay', os.path.join(t, 'res.zip'))
    src = glob.glob(os.path.join(ROOT, 'android', 'src', '**', '*.java'), recursive=True) + \
        glob.glob(os.path.join(t, 'gen', '**', '*.java'), recursive=True)
    sh('javac', '-nowarn', '-Xlint:-options', '-encoding', 'UTF-8', '--release', '8', '-classpath', JAR, '-d', os.path.join(t, 'out'), *src)
    files = [f for f in glob.glob(os.path.join(t, 'out', '**', '*.class'), recursive=True) if not re.search(r'[\\/]R(\$\w+)?\.class$', f)]
    text = sh('javap', '-c', '-p', '-s', *files)

calls, methods, kin, cls, m = collections.defaultdict(set), collections.defaultdict(set), collections.defaultdict(set), '', ''
for line in text.splitlines():
    x = re.match(r'(?:[\w ]+ )?(?:class|interface|enum) ([\w.$]+)(?:<.*>)?(?: extends ([\w.$]+))?(?: implements ([\w.$, <>]+))? \{', line)
    if x:
        cls = x.group(1).replace('.', '/')
        if x.group(2):
            kin[x.group(2).replace('.', '/')].add(cls)
        continue
    x = re.match(r'  [\w<].*?([\w$]+|\{\})\(?.*;$', line) if line.startswith('  ') and not line.startswith('   ') else None
    if x:
        head = re.search(r'([\w.$]+)\(', line)
        m = '<clinit>' if 'static {}' in line else head.group(1).split('.')[-1] if head else ''
        if m and m == cls.split('/')[-1]:
            m = '<init>'
        methods[cls].add(m)
        continue
    x = re.search(r'// (?:Interface)?Method (?:([\w/$]+)\.)?"?([\w$<>]+)"?:', line)
    if x:
        calls[cls, m].add((x.group(1) or cls, x.group(2)))
    x = re.search(r'\bnew\s+#\d+\s+// class ([\w/$]+)', line)
    if x:
        calls[cls, m].add((x.group(1), '*'))

way, todo = {}, []


def go(node, src):
    if node not in way:
        way[node] = src
        todo.append(node)


for s in starts:
    go((s, 'onReceive'), None)
bad = []
while todo:
    c, f = node = todo.pop(0)
    if f in ('startForegroundService', 'startForeground'):
        bad.append(node)
        continue
    if not c.startswith('com/adhkar'):
        continue
    if f == '*':                                    # made here: whatever it listens for may come
        for n in methods[c]:
            go((c, n), node)
    for n in methods[c]:                            # a lambda belongs to the method it is written in
        if n.startswith('lambda$%s$' % f):
            go((c, n), node)
    for k in kin[c]:
        if f in methods[k]:
            go((k, f), node)
    for n in calls[node]:
        go(n, node)
for b in bad:
    path = []
    while b:
        path.append('%s.%s' % (b[0].split('/')[-1], b[1]))
        b = way[b]
    print('FAIL a restart can start a foreground service: ' + ' > '.join(reversed(path)))
if bad:
    sys.exit(1)
assert ('com/adhkar/app/Scheduler', 'runUnsafe') in way, 'a restart must set the reminders again'
assert any(n[1] == 'setExactAndAllowWhileIdle' for n in way), 'a restart must arm the exact alarm'
print('ok a restart sets every reminder again and starts no foreground service (%d methods followed)' % len(way))
