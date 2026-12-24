import argparse
import glob
import os
import re
import xml.etree.ElementTree as ET
parser = argparse.ArgumentParser(description='Inspect clickable nodes in Android UI dumps.')
parser.add_argument('folder')
parser.add_argument('--package', required=True)
parser.add_argument('--density', type=int, required=True, help='Effective density in dpi')
parser.add_argument('--min-dp', type=int, default=48)
args = parser.parse_args()
if args.density <= 0 or args.min_dp <= 0:
    parser.error('density and minimum target size must be positive')
threshold = args.density * args.min_dp / 160
dumps = sorted(glob.glob(os.path.join(args.folder, '*.xml')))
if not dumps:
    parser.error('the folder contains no XML dumps')
for f in dumps:
    root = ET.parse(f).getroot()
    nodes = list(root.iter('node'))
    web = [n for n in nodes if n.get('package') == args.package]
    click = [n for n in web if n.get('clickable') == 'true']
    unnamed = []
    for n in click:
        name = (n.get('text') or '').strip() or (n.get('content-desc') or '').strip()
        if not name:
            # a clickable container whose children carry text is still read out by TalkBack
            kids = [c for c in n.iter('node') if c is not n and ((c.get('text') or '').strip() or (c.get('content-desc') or '').strip())]
            if not kids: unnamed.append(n.get('class') + ' ' + n.get('bounds'))
    small = []
    for n in click:
        b = re.findall(r'-?\d+', n.get('bounds', ''))
        if len(b) == 4:
            w, h = int(b[2]) - int(b[0]), int(b[3]) - int(b[1])
            if 0 < w < threshold or 0 < h < threshold:
                small.append(((n.get('text') or n.get('content-desc') or '?').strip()[:28], w, h))
    print('%-14s nodes %3d  clickable %3d  unnamed %d  under %ddp %d' % (os.path.basename(f)[:-4], len(web), len(click), len(unnamed), args.min_dp, len(small)))
    for u in unnamed[:6]: print('    UNNAMED', u)
    for s in small[:8]: print('    small', s)
