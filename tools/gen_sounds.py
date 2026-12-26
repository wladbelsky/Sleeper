"""Regenerate js/data/sounds.js from sounds/*.mp3 (run it after any of them changes): a page opened from the disk may not
fetch them, so there js/sound.js loads this script instead. Over http the mp3 themselves are read."""
import base64, glob, json, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
data = {}
for p in sorted(glob.glob(os.path.join(root, 'sounds', '*.mp3'))):
    with open(p, 'rb') as f:
        data[os.path.splitext(os.path.basename(p))[0]] = base64.b64encode(f.read()).decode()
with open(os.path.join(root, 'js', 'data', 'sounds.js'), 'w', encoding='utf-8', newline='\n') as f:
    f.write("'use strict';\n/* Generated from sounds/*.mp3 by tools/gen_sounds.py: do not edit by hand */\n")
    f.write('const DATA_SOUNDS = ' + json.dumps(data, separators=(',', ':')) + ';\n')
print('ok', len(data))
