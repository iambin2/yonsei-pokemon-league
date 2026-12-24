"""칭호 소인의 포켓몬 새김 (DESIGN.md "Titles and hall of fame"). 포켓몬 그림을 잉크 하나의 판화로 새긴다.

  python scripts/build-title-engravings.py            src/data/title-engravings.json 의 모든 그림
  python scripts/build-title-engravings.py garchomp   새 파트너 하나 (먼저 그 표의 partner에 작은 판의 초점을 적는다)

그림 하나에 세 칸이 세로로 선다: 어두운 바탕의 밝은 잉크(밝은 곳이 잉크), 흰 바탕의 짙은 잉크(어두운 곳이 잉크), 실루엣.
public/brand/engravings/<묶음>.bin 은 큰 판, <묶음>-s.bin 은 굵은 칼로 다시 새긴 작은 판이다. 묶음은 표의 region, scene, partner이고, 한 줄의
JSON(이름과 크기) 뒤에 webp들이 이어 붙는다. 그림마다 요청하면 한 번 방문에 서른 건이 더 든다. 읽는 쪽은 titleMedal.js.
필요한 것: opencv-python, numpy, scikit-image."""
import json, os, sys
import cv2, numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); OUT = os.path.join(ROOT, 'public/brand/engravings'); os.makedirs(OUT, exist_ok=True)
PACKS = json.load(open(os.path.join(ROOT, 'src/data/title-engravings.json'), encoding='utf8')); FOCUS = {s: v for p in PACKS.values() for s, v in p.items()}   # 작은 판의 초점과 크기, 칼 굵기
DARK = dict(blissey=(.05, .2), nihilego=(.13, .2), ursaluna=(.3, .42), lopunny=(.02, .34), panpour=(.02, .24), **{'rayquaza': (.02, .06), 'dialga': (.02, .05), 'zekrom-n': (.01, .02), 'mewtwo': (.02, .3), 'arceus': (.1, .2), 'reshiram': (.03, .3), 'koraidon': (.24, .36), 'kubfu': (.08, .12), 'solgaleo': (.09, .25), 'zacian-crowned': (.02, .3), 'machamp': (.05, .28), 'pikachu': (.1, .1), 'gyarados': (.1, .1), 'magikarp': (.02, .24)}); LIGHT = dict(clefable=(.6, .95), blissey=(.6, .84), nihilego=(.8, .9), azumarill=(.45, .7), panpour=(.45, .79), lopunny=(.62, .67), pikachu=(.92, .92), machamp=(.7, .9), gyarados=(.34, .36))                    # 그림마다 다르게 줄 넓이의 몫
EDGE = {'reshiram': 20, 'arceus': 22, 'zekrom-n': 24, 'pikachu': 26, 'gyarados': 22, 'machamp': 26}   # 흰 몸과 검은 몸은 안쪽 선을 더 살린다
def gyarados(m, k, u, W0, p, SM):                      # 얼굴은 손으로 뜯는다: 뿔, 성난 눈, 이빨, 혀 (좌표는 원본 너비의 60%를 700으로 본 것)
    q = .6 * W0 / 700; P = lambda *v: np.array([[p + x * q, p + y * q] for x, y in v]).round().astype(np.int32); t = lambda w: max(1, round(w * u))
    F = lambda v, c: cv2.fillPoly(m, [P(*v)], c, 8); L = lambda v, w, c, z=False: cv2.polylines(m, [P(*v)], z, c, t(w))
    head = [(100, 400), (120, 300), (180, 225), (245, 212), (325, 245), (430, 262), (470, 310), (440, 372), (372, 408), (355, 440), (368, 490), (325, 520), (285, 560), (235, 592), (185, 742), (75, 735), (90, 575), (52, 490), (55, 440)]
    lip = [(50, 462), (150, 456), (236, 592), (185, 742), (72, 736), (88, 577), (52, 500)]; gape = [(74, 492), (138, 490), (208, 594), (168, 712), (98, 708), (112, 575)]
    F(head, 1); F(lip, k == "d"); L([(56, 456), (152, 450), (240, 590), (190, 742)], 1.0 if k == "d" else .9, int(k == "l")); L([(190, 742), (72, 736), (88, 577), (52, 500), (50, 462)], .9, 1)
    F(gape, int(k == "l")); a = int(k == "d")
    if not SM:
        for v in ([(122, 486), (160, 520), (148, 556)], [(74, 486), (98, 492), (88, 530)], [(150, 716), (176, 712), (158, 668)], [(94, 712), (116, 712), (98, 676)]): F(v, a)
    F([(156, 604), (190, 604), (164, 684), (136, 690), (134, 650)] if not SM else [(156, 610), (184, 612), (162, 678), (138, 682)], a)
    for v in ([(203, 72), (165, 300), (168, 372), (110, 392), (120, 330)], [(428, 226), (270, 268), (160, 345), (112, 398), (180, 404), (300, 330)], [(54, 203), (112, 335), (112, 392), (84, 372)]): L(v, 1.5, 0, True); F(v, 1)
    eye = [(262, 344), (262, 398), (244, 434), (196, 434), (164, 414)]; F(eye, 0); L(eye, .5, 0, True); F([(196, 408), (222, 390), (224, 428), (202, 428)], 1)
    L([(66, 438), (84, 430)], .8, 0); L([(108, 438), (128, 444)], .8, 0); return m
def engrave(s, SM):
    U = FOCUS[s][2] / (FOCUS[s][5:] or [1.65])[0] if SM else 70   # 도장 안에서 그림의 긴 변이 차지하는 단위
    im = cv2.imread(os.path.join(ROOT, f"public/sprites/pokemon/{s.removesuffix('-n')}.webp"), cv2.IMREAD_UNCHANGED)
    a = im[..., 3]; ys, xs = np.where(a > 40); im = im[ys.min():ys.max()+1, xs.min():xs.max()+1]
    f = 1120 / max(im.shape[:2]); im = cv2.resize(im, None, fx=f, fy=f, interpolation=cv2.INTER_CUBIC); p = 60
    im = cv2.copyMakeBorder(im, p, p, p, p, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0)); u = 1120 / U
    A = (im[..., 3] > 128).astype(np.uint8); bgr = im[..., :3].copy(); bgr[A == 0] = 128
    sm = cv2.bilateralFilter(bgr, 0, 28, 9); sm = cv2.bilateralFilter(sm, 0, 28, 9)
    lab = cv2.cvtColor(sm, cv2.COLOR_BGR2LAB).astype(np.float32); LWT = .62
    # 몸의 색 영역: 빛이 아니라 색으로 가른다
    X = lab * np.array([LWT, 1.5, 1.5], np.float32); pts = X[A > 0]; cv2.setRNGSeed(3); K = 6
    _, _, cen = cv2.kmeans(pts[::23], K, None, (3, 60, .1), 4, cv2.KMEANS_PP_CENTERS)
    lbl = np.argmin(((X[:, :, None] - cen[None, None]) ** 2).sum(-1), -1).astype(np.uint8)
    # 색이 갈리는 곳의 선: 세 채널의 기울기
    g = 0
    for c, w in ((0, 1), (1, 1.5), (2, 1.5)):
        x = cv2.GaussianBlur(lab[..., c], (0, 0), 3); g = np.maximum(g, w * np.hypot(cv2.Sobel(x, 5, 1, 0), cv2.Sobel(x, 5, 0, 1)))
    e = (g > EDGE.get(s, 40)).astype(np.uint8); e = cv2.ximgproc.thinning(e * 255) if hasattr(cv2, "ximgproc") else e * 255
    if not hasattr(cv2, "ximgproc"):
        from skimage.morphology import skeletonize
        e = skeletonize(e > 0).astype(np.uint8) * 255
    n, lb, st, _ = cv2.connectedComponentsWithStats((e > 0).astype(np.uint8), connectivity=8); e = np.isin(lb, [i for i in range(1, n) if st[i, 4] > 70]).astype(np.uint8)
    el = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * int(r) + 1,) * 2)
    E = cv2.dilate(e, el(.55 * u)); inner = cv2.erode(A, el(1.35 * u)); rim = A - inner; H, W = A.shape
    yy = np.arange(H)[:, None] + np.arange(W)[None] * .0; hatch = ((yy % (3 * u)) < 1.35 * u).astype(np.uint8)
    clean = lambda m, r=.75: cv2.morphologyEx(cv2.morphologyEx(m, cv2.MORPH_OPEN, el(r * u)), cv2.MORPH_CLOSE, el(r * u))
    order = np.argsort(cen[:, 0]); area = np.array([((lbl == k) & (A > 0)).sum() for k in range(K)]) / A.sum(); Lc = cen[:, 0] / LWT
    def split(ks, blank, mid):                      # 한쪽 끝에서부터 넓이로 비움과 줄을 정한다
        t = 0; o = {}
        for k in ks:
            c = t + area[k] / 2; o[k] = 0 if c < blank else 1 if c < mid else 2; t += area[k]
        return o
    def tone(o):
        z = [clean(np.isin(lbl, [k for k in o if o[k] == j]).astype(np.uint8) & A) for j in (0, 1)]
        return z[0], (z[1] & (1 - z[0]))
    z0, z1 = tone(split(list(order), *DARK.get(s, (.2, .42)))); bd = lambda m: cv2.morphologyEx(m, cv2.MORPH_GRADIENT, el(.5 * u))
    d = np.where(z0 > 0, 0, np.where(z1 > 0, hatch, 1)); d = np.where((E > 0) & (z0 > 0) & (cv2.erode(z0, el(1.4 * u)) > 0), 1, d & (1 - E)) & (1 - (bd(z1) & (1 - z0))); d = np.where(rim > 0, 1, d) * A
    z0, z1 = tone(split(list(order[::-1]), *LIGHT.get(s, (.5, .72))))
    l = np.where(z0 > 0, 0, np.where(z1 > 0, hatch, 1)); solid = ((z0 == 0) & (z1 == 0)).astype(np.uint8)
    l = np.where((E > 0) & (cv2.erode(solid, el(1.5 * u)) > 0), 0, np.where(E > 0, 1, l)); l = np.where(rim > 0, 1, l) * A
    l = l.astype(np.uint8); d = d.astype(np.uint8)
    def tidy(m):                                    # 티끌과 바늘구멍을 지운다
        for v in (1, 0):
            n, lb, st, _ = cv2.connectedComponentsWithStats((m == v).astype(np.uint8), connectivity=4 if v == 0 else 8)
            m = np.where(np.isin(lb, [i for i in range(1, n) if st[i, 4] < (3.2 if v else 2.2) * u * u]), 1 - v, m).astype(np.uint8)
        return m
    d, l = tidy(d) * A, tidy(l) * A
    if s == 'gyarados': d, l = (gyarados(m.copy(), k, u, W - 2 * p, p, SM) for m, k in ((d, 'd'), (l, 'l')))
    size = 256 if SM else 480; f = size / 1120; tiles = [cv2.GaussianBlur((m * 255).astype(np.uint8), (0, 0), 1.6) for m in (d, l)] + [A * 255]
    tiles = [cv2.resize(t, (round(W * f), round(H * f)), interpolation=cv2.INTER_AREA) for t in tiles]
    print(s, 'small' if SM else 'large', tiles[0].shape); return cv2.imencode('.webp', np.vstack(tiles), [cv2.IMWRITE_WEBP_QUALITY, 50])[1].tobytes()
def pack(name, cut, made):                          # 새로 새긴 것만 바꾸고 나머지는 있던 대로 둔다
    path = os.path.join(OUT, f'{name}{cut}.bin'); had = {}
    if os.path.exists(path):
        head, body = open(path, 'rb').read().split(b'\n', 1); at = 0
        for s, n in json.loads(head).items(): had[s] = body[at:at + n]; at += n
    had = {s: made.get(s) or had[s] for s in PACKS[name] if s in made or s in had}
    open(path, 'wb').write(json.dumps({s: len(b) for s, b in had.items()}, separators=(',', ':')).encode() + b'\n' + b''.join(had.values()))

if __name__ == '__main__':
    names = sys.argv[1:] or list(FOCUS)
    for cut in ('', '-s'):
        made = {s: engrave(s, cut == '-s') for s in names}
        for name in PACKS:
            if made.keys() & PACKS[name].keys(): pack(name, cut, made)
