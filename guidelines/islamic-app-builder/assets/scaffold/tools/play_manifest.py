"""Write the same-package Play manifest without the direct updater permission."""
from pathlib import Path
import sys
from xml.dom import minidom

ANDROID = "http://schemas.android.com/apk/res/android"
PERMISSION = "android.permission.REQUEST_INSTALL_PACKAGES"

source, destination = map(Path, sys.argv[1:])
with minidom.parse(str(source)) as manifest:
    for node in list(manifest.documentElement.childNodes):
        if node.nodeType != node.ELEMENT_NODE:
            continue
        is_permission = node.tagName == "uses-permission" or node.tagName.startswith("uses-permission-sdk-")
        if is_permission and node.getAttributeNS(ANDROID, "name") == PERMISSION:
            node.parentNode.removeChild(node)
    destination.write_bytes(manifest.toxml(encoding="utf-8"))
