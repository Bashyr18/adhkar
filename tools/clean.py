"""Safe local build/dist cleanup for Adhkar. Keeps keystore/, play-assets/, and the latest N dist/v* releases.

Usage:
    python -I tools/clean.py --dry-run
    python -I tools/clean.py --keep-releases 2
    python -I tools/clean.py --include-promo
"""
import argparse
import os
import re
import shutil

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def dir_size(path):
    total = 0
    for base, _, files in os.walk(path):
        for f in files:
            try:
                total += os.path.getsize(os.path.join(base, f))
            except OSError:
                pass
    return total


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true')
    ap.add_argument('--keep-releases', type=int, default=2)
    ap.add_argument('--include-promo', action='store_true')
    args = ap.parse_args()

    targets = []
    build_dir = os.path.join(ROOT, 'build')
    if os.path.isdir(build_dir):
        for name in sorted(os.listdir(build_dir)):
            full = os.path.join(build_dir, name)
            if not os.path.isdir(full):
                continue
            if name.startswith('film') and not args.include_promo:
                continue
            targets.append(full)

    dist_dir = os.path.join(ROOT, 'dist')
    if os.path.isdir(dist_dir):
        rels = []
        for name in os.listdir(dist_dir):
            full = os.path.join(dist_dir, name)
            if os.path.isdir(full) and re.match(r'^v\d+\.\d+', name):
                rels.append((os.path.getmtime(full), full))
        rels.sort(reverse=True)
        for _, full in rels[args.keep_releases:]:
            targets.append(full)

    reclaimed = 0
    for path in targets:
        sz = dir_size(path)
        reclaimed += sz
        rel = os.path.relpath(path, ROOT).replace('\\', '/')
        mb = sz / (1024 * 1024)
        if args.dry_run:
            print(f'[dry-run] would remove {rel} ({mb:.1f} MB)')
        else:
            shutil.rmtree(path, ignore_errors=True)
            print(f'removed {rel} ({mb:.1f} MB)')

    verb = 'reclaimable' if args.dry_run else 'reclaimed'
    print(f'Total {verb}: {reclaimed / (1024 * 1024):.1f} MB ({len(targets)} directories)')


if __name__ == '__main__':
    main()
