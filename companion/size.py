"""What Google Play has to work with in a bundle: every entry as it is stored, with its two zip headers. Left out are
BUNDLE-METADATA (the R8 map, for reading crash reports) and META-INF (the signature), so a signed bundle and an
unsigned one measure the same. It is the bundle, not a download: Play sends each phone less than this.
Usage: python -I companion/size.py <bundle.aab> <most bytes allowed>"""
import sys, zipfile
path, most = sys.argv[1], int(sys.argv[2])
with zipfile.ZipFile(path) as z:
    size = sum(i.compress_size + 76 + 2 * len(i.filename.encode()) for i in z.infolist()
               if not i.filename.startswith(('BUNDLE-METADATA/', 'META-INF/')))
print(f'{path}: {size:,} of {most:,} bytes')
if size > most:
    sys.exit('The bundle has grown past its limit.')
