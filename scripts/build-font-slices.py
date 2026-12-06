"""Freesentation, cut into unicode-range slices so a visit downloads only the glyphs it shows.

The sources stay public/fonts/freesentation/Freesentation-*.woff2 (v1.002, OFL). Each weight gets two slices:
core holds the Hangul of the repo's copy and game data plus CJK punctuation, so it is the file a screen normally needs;
rest holds the other Hangul and comes only when a page shows one (a nickname in a board post, say).
Latin and digits come from Albert Sans (public/fonts/albert-sans-latin-wght.woff2), first in --font, one variable file.

Rest's range covers all of Hangul and overlaps core on purpose. CSS Fonts 4 checks the last defined @font-face first,
and core is written last, so its syllables never fetch rest.

Japanese is Noto Sans JP (public/fonts/noto-sans-jp/NotoSansJP-wght.woff2, the variable font from google/fonts, OFL),
instanced at 400, 600 and 700 and cut the same way under the family "YPL Noto JP", third in --font. Its core holds every kana,
the CJK punctuation and the ideographs of the Japanese copy and game data (JA_TEXT); the other ideographs come in rest
chunks of JA_CHUNK (fixed, the core's kanji in them too, so they never change with the copy), so one stray kanji in a nickname
fetches one small file. It never claims Hangul, and Freesentation
never claims kana or ideographs. Punctuation both fonts have (「」『』【】〜, fullwidth ！（）？) goes to Freesentation: it
is earlier in --font and its range is unchanged, so a Korean page stays exactly as it was; Noto fills the rest (、。・).
Its core is preloaded only when the stored language (localStorage "ypl:lang:v1") is ja, by a script inside the markers.

Writes public/fonts/freesentation/slices/<weight>-<core|rest>.<hash>.woff2 (old ones removed), the @font-face block
between the font-slices markers in src/styles/tokens.css, and the preloads between the markers in index.html.
The deploy workflow reruns it before every build, so production never needs a manual run; the committed output only
serves local dev (new syllables still render there, from rest).
Usage: npm run font:slices  (pip install -r scripts/requirements-fonts.txt; pinned for identical bytes)
"""
import glob, hashlib, io, json, os
from fontTools.ttLib import TTFont
from fontTools import subset
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCES = {400: "4Regular", 600: "6SemiBold", 700: "7Bold"}
SOURCE_DIR = os.path.join(ROOT, "scripts/font-sources/freesentation")
OUT_DIR = os.path.join(ROOT, "public/fonts/freesentation/slices")
TOKENS = os.path.join(ROOT, "src/styles/tokens.css")
INDEX = os.path.join(ROOT, "index.html")
PRELOAD = (400, 600, 700)  # body, labels and headlines: the first screen shows all three
HANGUL = range(0xAC00, 0xD7A4)
PUNCTUATION = (range(0x3000, 0x3100), range(0xFF00, 0xFFF0))
JA_SOURCE = os.path.join(ROOT, "scripts/font-sources/noto-sans-jp/NotoSansJP-wght.woff2")
JA_OUT = os.path.join(ROOT, "public/fonts/noto-sans-jp/slices")
JA_PRELOAD = (400, 600)  # body and labels; a 700 title waits for its file like any rest slice
JA_CHUNK = 1000  # ideographs per rest file
# horizontal text only: the alternates behind aalt, jp78/83/90, nlck, fwid, hwid, vert would nearly double each file
JA_FEATURES = ("ccmp", "locl", "liga", "kern")
JA_TEXT = ["src/i18n/ja.json", "src/data/battle-text-ja.json", "src/data/battle-info-ja.json", "src/data/names-ja.json"]
KANA = (range(0x3040, 0x3100), range(0x31F0, 0x3200), range(0xFF65, 0xFFA0))
JA_PUNCTUATION = (range(0x3000, 0x3040), range(0xFF00, 0xFF65), range(0xFFE0, 0xFFF0))  # no halfwidth Hangul (FFA0-FFDC)
IDEOGRAPHS = (range(0x3400, 0x4DC0), range(0x4E00, 0xA000), range(0xF900, 0xFB00), range(0x20000, 0x30000))


def corpus():
    """Characters of the copy and the game data."""
    paths = [p for p in glob.glob(os.path.join(ROOT, "src/**/*.*"), recursive=True)
             if p.endswith((".js", ".jsx", ".mjs", ".json", ".css"))] + [INDEX]
    return {ord(c) for p in paths for c in open(p, encoding="utf-8", errors="ignore").read()}


def build(source, unicodes, features=("*",)):
    font = TTFont(source, recalcTimestamp=False)  # same input, same bytes, same hashed name
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = list(features)
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=unicodes)
    subsetter.subset(font)
    out = io.BytesIO()
    font.save(out)
    return out.getvalue()


def runs(cps, universe):
    """Ranges over the font's own codepoints: a gap the font has no glyph for does not break a run."""
    order = {c: i for i, c in enumerate(sorted(universe))}
    out = []
    for c in sorted(cps):
        if out and order[c] == order[out[-1][1]] + 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return out


def fmt(ranges):
    return ", ".join(f"U+{a:X}" if a == b else f"U+{a:X}-{b:X}" for a, b in ranges)


def splice(path, start, end, block):
    text = open(path, encoding="utf-8").read()
    assert start in text and end in text, f"{path} is missing the {start} markers"
    text = text[:text.index(start) + len(start)] + block + text[text.index(end):]
    open(path, "w", encoding="utf-8", newline="").write(text)


def within(c, ranges):
    return any(c in r for r in ranges)


def ja_corpus():
    """Characters of the Japanese copy and game data; a file not made yet is skipped and named."""
    text = ""
    for rel in JA_TEXT:
        path = os.path.join(ROOT, rel)
        if os.path.exists(path):
            text += open(path, encoding="utf-8").read()
        else:
            print(f"ja core: {rel} not found, skipped")
    champions = json.load(open(os.path.join(ROOT, "src/data/champions-data.json"), encoding="utf-8"))
    names = champions.get("speciesNames", {}).get("japaneseById")
    if names:
        text += "".join(names.values())
    else:
        print("ja core: champions-data.json speciesNames.japaneseById not found, skipped")
    return {ord(c) for c in text}


def ja_faces():
    """Noto Sans JP's slices: its @font-face rules and the core files to preload."""
    used = {c for c in ja_corpus() if within(c, IDEOGRAPHS) or within(c, KANA)}
    os.makedirs(JA_OUT, exist_ok=True)
    for old in glob.glob(os.path.join(JA_OUT, "*.woff2")):
        os.remove(old)
    variable = TTFont(JA_SOURCE, recalcTimestamp=False)
    cmap = variable.getBestCmap()
    missing = sorted(c for c in used if c not in cmap)
    print(f"ja core missing: {len(missing)}" + (" " + "".join(map(chr, missing)) if missing else ""))
    core = sorted(c for c in cmap if within(c, KANA) or within(c, JA_PUNCTUATION) or c in used)
    # rest is every ideograph of the font in fixed chunks, the core's kanji included, so the rest files are the same bytes whatever
    # the copy says and a change of copy rewrites only the core (a run in which rest followed core rewrote some 15 MB each time);
    # core comes last so it is checked first, as with Freesentation, and its kanji never fetch rest. Hangul breaks every run.
    rest = sorted(c for c in cmap if within(c, IDEOGRAPHS))
    slices = [(f"rest{i // JA_CHUNK + 1}", rest[i:i + JA_CHUNK]) for i in range(0, len(rest), JA_CHUNK)] + [("core", core)]
    hangul = (HANGUL, range(0x1100, 0x1200), range(0x3130, 0x3190), range(0xA960, 0xA980), range(0xD7B0, 0xD800), range(0xFFA0, 0xFFDD))
    breaks = set().union(*hangul)
    ranges = {tag: runs(cps, set(cmap) | breaks) for tag, cps in slices}
    assert not any(within(c, hangul) for rs in ranges.values() for a, b in rs for c in range(a, b + 1)), "a Japanese slice claims Hangul"
    variable.flavor = None
    ttf = io.BytesIO()
    variable.save(ttf)  # unpack the woff2 once: instancing from it directly is several times slower
    rules, preloads = [], []
    for weight in SOURCES:
        static = io.BytesIO()
        instancer.instantiateVariableFont(TTFont(io.BytesIO(ttf.getvalue()), recalcTimestamp=False), {"wght": weight}).save(static)
        for tag, cps in slices:
            data = build(io.BytesIO(static.getvalue()), cps, JA_FEATURES)
            name = f"{weight}-{tag}.{hashlib.sha256(data).hexdigest()[:8]}.woff2"
            with open(os.path.join(JA_OUT, name), "wb") as f:
                f.write(data)
            print(f"noto-sans-jp/{name}: {len(cps)} codepoints, {len(data):,} bytes")
            rules.append(face(weight, name, fmt(ranges[tag]), "YPL Noto JP", "noto-sans-jp"))
            if tag == "core" and weight in JA_PRELOAD:
                preloads.append(f"/fonts/noto-sans-jp/slices/{name}")
    return rules, preloads


def face(weight, name, urange, family="Freesentation", folder="freesentation"):
    return (f'@font-face {{\n  font-family: "{family}";\n  src: url("/fonts/{folder}/slices/{name}") format("woff2");\n'
            f"  font-weight: {weight}; font-style: normal; font-display: swap;\n  unicode-range: {urange};\n}}")


def main():
    used = corpus()
    os.makedirs(OUT_DIR, exist_ok=True)
    for old in glob.glob(os.path.join(OUT_DIR, "*.woff2")):
        os.remove(old)
    rest_rules, core_rules, preloads = [], [], []
    for weight, stem in SOURCES.items():
        source = os.path.join(SOURCE_DIR, f"Freesentation-{stem}.woff2")
        cmap = TTFont(source).getBestCmap()
        hangul = [c for c in cmap if c in HANGUL]
        punctuation = [c for c in cmap if any(c in r for r in PUNCTUATION)]
        core = sorted(set(punctuation) | {c for c in hangul if c in used})
        rest = sorted(c for c in hangul if c not in used)
        for tag, cps, rules, urange in (("rest", rest, rest_rules, fmt([(HANGUL.start, HANGUL.stop - 1)])), ("core", core, core_rules, fmt(runs(core, cmap)))):
            data = build(source, cps)
            name = f"{weight}-{tag}.{hashlib.sha256(data).hexdigest()[:8]}.woff2"
            with open(os.path.join(OUT_DIR, name), "wb") as f:
                f.write(data)
            print(f"{name}: {len(cps)} codepoints, {len(data):,} bytes")
            rules.append(face(weight, name, urange))
            if tag == "core" and weight in PRELOAD:
                preloads.append(f'    <link rel="preload" href="/fonts/freesentation/slices/{name}" as="font" type="font/woff2" crossorigin />\n')
    ja_rules, ja_preloads = ja_faces()
    # core is written last so it is checked first (see the docstring); Japanese is disjoint from both
    splice(TOKENS, "/* font-slices:start (scripts/build-font-slices.py) */\n", "/* font-slices:end */", "\n".join(rest_rules + core_rules + ja_rules) + "\n")
    # Japanese core only for a visitor who chose Japanese: a Korean visit never fetches it
    preloads.append('    <script>try{if(localStorage.getItem("ypl:lang:v1")==="ja")%s.forEach(function(h){var l=document.createElement("link");'
                    'l.rel="preload";l.as="font";l.type="font/woff2";l.crossOrigin="";l.href=h;document.head.appendChild(l)})}catch(e){}</script>\n'
                    % json.dumps(ja_preloads))
    splice(INDEX, "<!-- font-preloads:start -->\n", "    <!-- font-preloads:end -->", "".join(preloads))


if __name__ == "__main__":
    main()
