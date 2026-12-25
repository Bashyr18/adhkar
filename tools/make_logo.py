"""Every picture of the Adhkār mark, made from the one master artwork (tools/src/logo.png: the gold rosette of two
interlaced squares, on transparency). Run after changing the master:
    python -I tools/make_logo.py

Where the mark is large enough to read, it is the artwork itself:
  web/img/logo.webp                      the app's own mark (onboarding, finish, update, about) and the desktop rail
  web/icon.svg                           the favicon: the midnight tile with the mark
  docs/guide/logo.webp                   the guide's masthead and favicon
  android/res/drawable-nodpi/ic_launcher_fg.webp  the launcher's adaptive foreground and the splash
  windows/icon.png                       the Windows tile (build_windows.py turns it into adhkar.ico)
  ios/Adhkar/Assets.xcassets/AppIcon.appiconset/AppIcon.png   the iOS icon, opaque as the App Store asks
Where it must be one colour and tiny (the notification, the themed launcher icon), make_res.py draws its silhouette:
the two interlaced squares and the ring at its heart."""
import base64, io, os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P = lambda *a: os.path.join(ROOT, *a)
MASTER = Image.open(P('tools', 'src', 'logo.png')).convert('RGBA')
MIDNIGHT = (0x0B, 0x0D, 0x16)


def mark(px):
    return MASTER.resize((px, px), Image.LANCZOS)


def tile(S, share, radius, opaque=False):
    """the mark on the midnight tile, lit a little from above, with a soft gold glow beneath it"""
    img = Image.new('RGBA', (S, S), MIDNIGHT + (255,))
    glow = Image.new('L', (S, S), 0)
    ImageDraw.Draw(glow).ellipse([S * 0.18, S * 0.12, S * 0.82, S * 0.76], fill=60)
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.12))
    img = Image.composite(Image.new('RGBA', (S, S), (0x2A, 0x2A, 0x3C, 255)), img, glow)
    m = mark(int(S * share))
    o = (S - m.size[0]) // 2
    img.alpha_composite(m, (o, o))
    if opaque:
        return img.convert('RGB')
    if radius:
        corner = Image.new('L', (S, S), 0)
        ImageDraw.Draw(corner).rounded_rectangle([0, 0, S - 1, S - 1], radius=radius, fill=255)
        img.putalpha(corner)
    return img


def save(img, *path, **kw):
    out = P(*path)
    os.makedirs(os.path.dirname(out), exist_ok=True)
    img.save(out, **kw)
    print(os.path.relpath(out, ROOT).replace('\\', '/'), os.path.getsize(out) // 1024, 'KB')


# the app's mark: up to 168 px on screen, sharp at 2x
save(mark(384), 'web', 'img', 'logo.webp', quality=90, method=6)
save(mark(96), 'docs', 'guide', 'logo.webp', quality=90, method=6)

# the favicon: the tile as a small embedded picture, so every page that already points at icon.svg keeps working
buf = io.BytesIO()
tile(128, 0.84, 30).save(buf, 'PNG', optimize=True)
svg = ('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 64 64">'
       '<image width="64" height="64" href="data:image/png;base64,%s"/></svg>' % base64.b64encode(buf.getvalue()).decode())
open(P('web', 'icon.svg'), 'w', encoding='utf-8').write(svg)
print('web/icon.svg', len(svg) // 1024, 'KB')

# Android: the adaptive foreground (108 dp canvas; the mark inside the 66 dp safe zone), also the splash's picture
fg = Image.new('RGBA', (576, 576), (0, 0, 0, 0))
m = mark(int(576 * 0.54))
fg.alpha_composite(m, ((576 - m.size[0]) // 2,) * 2)
save(fg, 'android', 'res', 'drawable-nodpi', 'ic_launcher_fg.webp', lossless=True, quality=100, method=6, exact=True)

save(tile(512, 0.84, 112), 'windows', 'icon.png', optimize=True)
save(tile(1024, 0.8, 0, opaque=True), 'ios', 'Adhkar', 'Assets.xcassets', 'AppIcon.appiconset', 'AppIcon.png', optimize=True)
