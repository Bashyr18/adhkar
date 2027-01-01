"""Stage Play-only sources without touching the independent APK variants."""
from pathlib import Path
import subprocess, sys, shutil
root = Path(__file__).resolve().parents[1]
def copy(src, dst):
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(root/src, dst)
for watch in [False, True]:
    base = root/('wear' if watch else 'android')
    out = root/'companion'/('watch' if watch else 'phone')/'build/staged'
    if out.exists(): shutil.rmtree(out)
    shutil.copytree(base/'src',out/'java')
    shutil.copytree(base/'res',out/'res')
    manifest=(base/'AndroidManifest.xml').read_text(encoding='utf8')
    package='com.adhkar.app'+('.wear' if watch else '')
    manifest=manifest.replace('package="'+package+'"','')
    if watch:
        subprocess.run(['node','tools/watch-cities.js',str(out/'assets/cities.txt')],cwd=root,check=True)
        for name in ['PrayerCalc.java','MoonCalc.java']:
            copy('android/src/com/adhkar/app/'+name,out/'java/com/adhkar/app'/name)
        copy('web/img/today/moon.webp',out/'res/drawable-nodpi/moon.webp')
        for src in [*(root/'android/res').glob('*/ic_launcher*'), *(root/'android/res/font'/f for f in ('amiri_bold.ttf','quicksand_bold.ttf'))]:
            copy(src,out/'res'/src.parent.name/src.name)
    else:
        manifest='\n'.join(l for l in manifest.splitlines() if 'REQUEST_INSTALL_PACKAGES' not in l and 'REQUEST_IGNORE_BATTERY' not in l and 'UpdateStatusReceiver' not in l)
        manifest=manifest.replace('com.adhkar.app.share','com.b3labs.adhkar.share')
        # Updater asks the Play Store whether a newer version is ready, so the phone must let the app see it
        assert manifest.count('</queries>') == 1
        manifest=manifest.replace('</queries>','<package android:name="com.android.vending" /></queries>')
        src=out/'java/com/adhkar/app'
        (src/'UpdateStatusReceiver.java').unlink()
        copy('android/play/com/adhkar/app/Updater.java',src/'Updater.java')
        shortcuts=out/'res/xml/shortcuts.xml'
        shortcuts.write_text(shortcuts.read_text(encoding='utf8').replace('targetPackage="com.adhkar.app"','targetPackage="com.b3labs.adhkar"'),encoding='utf8')
        www=out/'assets/www'
        subprocess.run([sys.executable,'tools/bundle.py','web',str(www),(root/'VERSION').read_text().splitlines()[0]],cwd=root,check=True)
        js=www/'app.js'
        js.write_bytes(b'window.ADHKAR_WEAR=true;'+js.read_bytes())
    (out/'java'/package.replace('.','/')/'PairLink.java').unlink()
    services=(out.parents[1]/'services.xml').read_text(encoding='utf8')
    (out/'AndroidManifest.xml').write_text(manifest.replace('</application>',services+'</application>'),encoding='utf8')
