# contact sheet: one state across viewports, each picture scaled to one height, labelled
#   python sheet.py <shots dir> <out png> <tag> [WxH,WxH,...]
import sys, os
from PIL import Image, ImageDraw, ImageFont
shots, out, tag = sys.argv[1], sys.argv[2], sys.argv[3]
vps = (sys.argv[4] if len(sys.argv) > 4 else "360x740,390x844,844x390,932x430,768x1024,1024x768,1280x720,1440x900").split(",")
H = 520
font = ImageFont.truetype("C:/Windows/Fonts/malgunbd.ttf", 18)
tiles = []
for vp in vps:
    p = os.path.join(shots, tag, f"{vp}-dark.png")
    if not os.path.exists(p): continue
    im = Image.open(p).convert("RGB")
    w = round(im.width * H / im.height)
    if w > 760: w, h = 760, round(im.height * 760 / im.width)
    else: h = H
    tiles.append((vp, im.resize((w, h), Image.LANCZOS)))
W = sum(t[1].width for t in tiles) + 16 * (len(tiles) + 1)
sheet = Image.new("RGB", (W, H + 56), (12, 18, 34))
d = ImageDraw.Draw(sheet)
x = 16
for vp, im in tiles:
    d.text((x, 10), vp.replace("x", "×"), fill=(230, 236, 248), font=font)
    sheet.paste(im, (x, 44))
    d.rectangle([x - 1, 43, x + im.width, 44 + im.height], outline=(70, 86, 120))
    x += im.width + 16
os.makedirs(os.path.dirname(out), exist_ok=True)
sheet.save(out)
print(out, sheet.size)
