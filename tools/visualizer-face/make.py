# Makes the five pictures of the woman on the visualizer's big screens
# (public/visualizer/her-*.webp) from one portrait the owner supplied, which
# came out of an image generator and is nobody's likeness.
#
# Run by hand. The site never runs this; it only loads what this writes.
#
#   pip install opencv-python-headless numpy "rembg[cpu]"
#   put the portrait here as src.jpg (832 x 1248), then:
#   python3 -c "from rembg import remove, new_session; from PIL import Image; remove(Image.open('src.jpg'), session=new_session('isnet-general-use'), only_mask=True).save('matte.png')"
#   mkdir -p out && python3 make.py --all
#   cp out/her-*.webp ../../public/visualizer/
#
# The portrait itself is not in the repository: only the head and shoulders
# of it are used, and those are the files this writes. Every position below
# (eyes, lips, where the ink and the metal go) was placed by eye on that one
# picture. A different portrait needs them placed again.
#
# What it does: cuts her out of the room she was in, rounds off the top of
# her head where the picture stops, turns her hair blue, lights her cold from
# one side and pink from the other, and adds ink, metal and light. It makes
# her other states too: eyes shut, a wink, a glance to either side.
import cv2, numpy as np, sys
PAD = 100
src = cv2.imread('src.jpg'); matte = cv2.imread('matte.png', 0)
H0, W0 = src.shape[:2]
P = lambda x, y: (float(x), float(y + PAD))          # source coordinates -> padded
pts = lambda arr: np.array([P(x, y) for x, y in arr], np.float32)

# ---- where things are, placed by eye on a gridded enlargement of the picture
EYES = {
  'L': dict(c=(336, 259), r=11.5, inner=(361, 256), outer=(302, 263),
            upper=[(302,263),(310,254),(322,248),(336,246),(348,249),(357,253),(361,256)],
            lower=[(361,256),(352,265),(340,271),(326,273),(312,269),(302,263)]),
  'R': dict(c=(446, 214), r=11.5, inner=(417, 227), outer=(471, 203),
            upper=[(417,227),(424,214),(436,205),(449,201),(461,200),(471,203)],
            lower=[(471,203),(462,215),(452,223),(440,228),(427,229),(417,227)]),
}
AXIS = np.array([0.924, -0.381])      # along the line of the eyes, towards picture right
DOWN = np.array([0.381, 0.924])       # down the face
LIPS = [(400,371),(410,362),(422,352),(435,346),(441,347),(450,342),(465,341),(476,344),(474,355),(466,370),(455,382),(440,389),(424,388),(410,382),(402,375)]
FACE = [(300,150),(340,118),(400,108),(445,116),(476,140),(480,200),(505,236),(520,270),(508,330),(486,396),(462,432),(432,430),(396,404),(352,366),(316,318),(298,264),(292,200)]

def pad(img, fill_reflect=True):
    return cv2.copyMakeBorder(img, PAD, 0, 0, 0, cv2.BORDER_REFLECT_101 if fill_reflect else cv2.BORDER_CONSTANT, value=0)

def poly_mask(shape, points, blur=0):
    m = np.zeros(shape[:2], np.uint8)
    cv2.fillPoly(m, [np.round(pts(points)).astype(np.int32)], 255, lineType=cv2.LINE_AA)
    if blur: m = cv2.GaussianBlur(m, (0, 0), blur)
    return m.astype(np.float32) / 255

def eye_poly(e): return e['upper'] + e['lower'][1:-1]

# ---- the eyes' other states, made on the photograph before anything else is done to it
def shut(img, which):
    out = img.copy()
    for k in which:
        e = EYES[k]
        hole = (poly_mask(img.shape, eye_poly(e)) > 0.2).astype(np.uint8) * 255
        hole = cv2.dilate(hole, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 13)))
        out = cv2.inpaint(out, hole, 7, cv2.INPAINT_TELEA)
        lid = cv2.GaussianBlur(out, (0, 0), 1.6)
        soft = cv2.GaussianBlur(hole, (0, 0), 2.5)[..., None] / 255.0
        f = lid * soft + out * (1 - soft)
        # Skin grain back on the lid, or it is a smooth patch on a face that is not smooth.
        rng = np.random.default_rng(11)
        f += cv2.GaussianBlur(rng.normal(0, 1, img.shape[:2]).astype(np.float32), (0, 0), 0.7)[..., None] * 9 * soft
        # The lid rounds over the eye: lighter in the middle of it, darker down at the lashes.
        line = np.round(pts(e['lower'])).astype(np.int32)
        lash = np.zeros(img.shape[:2], np.uint8); cv2.polylines(lash, [line], False, 255, 1, cv2.LINE_AA)
        near = cv2.GaussianBlur(lash, (0, 0), 4).astype(np.float32)[..., None] / 255
        f *= 1 - np.clip(near * 3.2, 0, 1) * 0.3 * soft
        cx_, cy_ = P(*e['c'])
        bulge = np.zeros(img.shape[:2], np.float32); cv2.ellipse(bulge, (int(cx_), int(cy_ - 2)), (15, 6), -22, 0, 360, 1.0, -1, cv2.LINE_AA)
        f += cv2.GaussianBlur(bulge, (0, 0), 4)[..., None] * 14 * soft
        # The fold where the lid tucks under the brow bone.
        fold = np.zeros(img.shape[:2], np.uint8)
        cv2.polylines(fold, [np.round(pts(e['upper']) + np.array([-DOWN[0] * 3, -DOWN[1] * 3], np.float32)).astype(np.int32)], False, 255, 1, cv2.LINE_AA)
        f *= 1 - cv2.GaussianBlur(fold, (0, 0), 1.2).astype(np.float32)[..., None] / 255 * 0.34
        # Lashes: the line of them, thicker towards the outer corner, and a few standing out from it.
        layer = np.zeros(img.shape[:2], np.uint8)
        cv2.polylines(layer, [line], False, 255, 2, cv2.LINE_AA)
        ox, oy = P(*e['outer']); ix, iy = P(*e['inner'])
        d = np.array([ox - ix, oy - iy]); d = d / np.linalg.norm(d)
        lower = pts(e['lower'])
        for u in np.linspace(0.12, 0.8, 8):
            # along the line from the outer corner inwards
            q = lower[::-1] if k == 'L' else lower
            n = len(q) - 1; t_ = u * n; a0 = q[int(t_)]; b0 = q[min(n, int(t_) + 1)]; pt = a0 + (b0 - a0) * (t_ - int(t_))
            tip = pt + DOWN * (4.2 - u * 2) + d * (2.2 - u * 2)
            cv2.line(layer, tuple(np.round(pt).astype(int)), tuple(np.round(tip).astype(int)), 255, 1, cv2.LINE_AA)
        a_ = cv2.GaussianBlur(layer, (0, 0), 0.6)[..., None] / 255.0 * 0.88
        f = f * (1 - a_) + np.array([26, 22, 30], np.float32) * a_
        out = np.clip(f, 0, 255).astype(np.uint8)
    return out

def glance(img, dx):
    out = img.copy()
    for e in EYES.values():
        m = poly_mask(img.shape, eye_poly(e))
        m = cv2.erode(m, np.ones((3, 3), np.uint8)); m = cv2.GaussianBlur(m, (0, 0), 1.2)[..., None]
        M = np.float32([[1, 0, AXIS[0] * dx], [0, 1, AXIS[1] * dx]])
        moved = cv2.warpAffine(img, M, (img.shape[1], img.shape[0]), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)
        out = (moved * m + out * (1 - m)).astype(np.uint8)
    return out

# ---- everything that makes her belong in the street
def glow_layer(shape, draw, colour, blur, strength=1.0, core=True):
    layer = np.zeros(shape[:2], np.uint8); draw(layer)
    g = cv2.GaussianBlur(layer, (0, 0), blur).astype(np.float32) / 255
    if core: g = np.maximum(g * 1.6, cv2.GaussianBlur(layer, (0, 0), 0.6).astype(np.float32) / 255)
    return np.clip(g, 0, 1)[..., None] * np.array(colour, np.float32) * strength

def style(img, a, closed=''):
    f = img.astype(np.float32)
    h, w = f.shape[:2]
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV); V = hsv[..., 2].astype(np.float32)
    xs = np.tile(np.arange(w, dtype=np.float32), (h, 1)); ys = np.tile(np.arange(h, dtype=np.float32)[:, None], (1, w))
    # Hair: whatever is dark, hers, and has no red in it. Skin in shadow is dark too, but it is
    # still skin-coloured, and that is what tells them apart. Brows, lashes, nostrils and the
    # line of the mouth are dark and colourless as well, so those are fenced off by hand.
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB).astype(np.float32)
    red = cv2.GaussianBlur(np.clip((lab[..., 1] - 128 - 3.5) / 6, 0, 1), (0, 0), 1.2)
    keep = np.zeros(f.shape[:2], np.float32)
    for poly in ([(292,246),(300,226),(330,218),(358,224),(368,250),(366,268),(340,280),(306,278),(294,264)],
                 [(398,206),(402,184),(440,166),(472,162),(480,178),(478,206),(466,226),(430,238),(410,236)],
                 [(378,318),(392,300),(420,298),(442,308),(444,326),(424,338),(392,340)],
                 LIPS):
        keep = np.maximum(keep, poly_mask(f.shape, poly, 2.5))
    jacket = cv2.GaussianBlur(((xs < 262) & (ys > PAD + 520)).astype(np.float32), (0, 0), 3)
    hair = np.clip((104 - V) / 46, 0, 1) * (1 - red) * a * (1 - keep) * (1 - jacket)
    hair[:PAD + 4] = a[:PAD + 4]          # above the top of the photograph it is all hair
    hair = cv2.GaussianBlur(hair, (0, 0), 0.8)
    # Its strands, pulled up out of the black so there is something for the colour to sit on.
    clahe = cv2.createCLAHE(clipLimit=3.2, tileGridSize=(10, 10))
    L = clahe.apply(hsv[..., 2]).astype(np.float32) / 255
    t = np.clip((L - 0.04) / 0.46, 0, 1) ** 0.95
    deep = np.array([120, 26, 8], np.float32); bright = np.array([255, 128, 30], np.float32); shine = np.array([255, 232, 150], np.float32)
    blue = deep + (bright - deep) * t[..., None] + shine * np.clip((L - 0.4) / 0.3, 0, 1)[..., None] * 0.5
    # The ends are lit, as cut optical fibre is.
    tips = np.clip((ys - PAD - 330) / 240, 0, 1)[..., None]
    blue = blue * (1 - tips * 0.35) + np.array([255, 224, 120], np.float32) * tips * 0.35 * (0.4 + t[..., None])
    # Roots, dark where it grows out.
    roots = np.clip(1 - (ys - 6) / 120, 0, 1)[..., None] * np.clip(1 - np.abs(xs - 370) / 120, 0, 1)[..., None]
    blue = blue * (1 - roots * 0.55)
    f = f * (1 - hair[..., None]) + blue * hair[..., None]
    # Two fibres through the long side: one pink, one white-blue.
    def strands(layer, shift):
        for dx in shift:
            c = np.round(pts([(262 + dx, 150), (236 + dx, 250), (228 + dx, 360), (238 + dx, 470), (250 + dx, 560)])).astype(np.int32)
            cv2.polylines(layer, [c], False, 255, 2, cv2.LINE_AA)
    hairish = np.clip(hair * 1.4, 0, 1)[..., None]
    f += glow_layer(f.shape, lambda l: strands(l, [0, 6]), (150, 60, 255), 2.2, 0.9) * hairish
    f += glow_layer(f.shape, lambda l: strands(l, [30]), (255, 240, 190), 1.8, 0.6) * hairish

    # Skin: cooler and harder, then lit cold from one side and pink from the other.
    skin = a * (1 - hair) * (1 - jacket)
    grey = f.mean(axis=2, keepdims=True)
    f = f * (1 - skin[..., None] * 0.22) + grey * skin[..., None] * 0.22
    f = np.where(skin[..., None] > 0.5, (f - 118) * 1.1 + 118, f)
    lum = np.clip(f.mean(axis=2) / 255, 0, 1)
    left = np.clip((420 - xs) / 190, 0, 1) ** 1.3; right = np.clip((xs - 404) / 170, 0, 1) ** 1.3
    f += (lum * left * skin)[..., None] * np.array([255, 150, 20], np.float32) * 0.36
    f += (lum * right * skin)[..., None] * np.array([190, 20, 255], np.float32) * 0.27
    f -= (left * skin)[..., None] * np.array([0, 10, 46], np.float32)
    f -= (right * skin)[..., None] * np.array([8, 34, 0], np.float32)
    # Rim light where she ends.
    edge = cv2.GaussianBlur(a, (0, 0), 5); rim = np.clip((a - edge) * 4.2, 0, 1) * a
    gx = cv2.Sobel(cv2.GaussianBlur(a, (0, 0), 6), cv2.CV_32F, 1, 0)
    f += (rim * np.clip(gx * 40, 0, 1))[..., None] * np.array([255, 220, 110], np.float32) * 0.9
    f += (rim * np.clip(-gx * 40, 0, 1))[..., None] * np.array([170, 60, 255], np.float32) * 0.9

    # Lips.
    lips = poly_mask(f.shape, LIPS, 1.6)[..., None]
    tint = f * np.array([0.62, 0.3, 1.02], np.float32) + np.array([58, 0, 30], np.float32)
    f = f * (1 - lips * 0.52) + tint * lips * 0.52

    # Ink. Multiplied in, a little soft, so it sits in the skin and not on it.
    ink = np.zeros(f.shape[:2], np.uint8)
    def L_(a_, b_, wd=2): cv2.line(ink, tuple(np.round(P(*a_)).astype(int)), tuple(np.round(P(*b_)).astype(int)), 255, wd, cv2.LINE_AA)
    def tri(c, s, d):   # a small triangle at c, pointing along d
        d = np.array(d) / np.linalg.norm(d); n = np.array([-d[1], d[0]])
        p = [np.array(c) + d * s, np.array(c) - d * s * 0.5 + n * s * 0.8, np.array(c) - d * s * 0.5 - n * s * 0.8]
        cv2.fillPoly(ink, [np.round(pts(p)).astype(np.int32)], 255, lineType=cv2.LINE_AA)
    def dot(c, r): cv2.circle(ink, tuple(np.round(P(*c)).astype(int)), r, 255, -1, cv2.LINE_AA)
    # Down from the lip to the chin, with a diamond on it and a point either side.
    c0 = np.array([447, 395.0])
    L_(c0, c0 + DOWN * 30, 2)
    mid = c0 + DOWN * 17
    cv2.fillPoly(ink, [np.round(pts([mid - DOWN * 7, mid + AXIS * 4, mid + DOWN * 7, mid - AXIS * 4])).astype(np.int32)], 255, lineType=cv2.LINE_AA)
    dot(mid - AXIS * 9, 2); dot(mid + AXIS * 9, 2)
    # A run of points down one cheekbone, three dots under the other eye.
    for i in range(4): tri(np.array([497, 292.0]) + DOWN * i * 13 - AXIS * i * 4, 5.2, -AXIS)
    for i in range(3): dot(np.array([322, 288.0]) + AXIS * i * 8 - DOWN * (1.5 if i == 1 else 0), 2)
    # The throat: a diamond, rays, dots.
    tc = np.array([500, 512.0])
    cv2.polylines(ink, [np.round(pts([tc + (0, -15), tc + (10, 0), tc + (0, 15), tc + (-10, 0)])).astype(np.int32)], True, 255, 2, cv2.LINE_AA)
    cv2.fillPoly(ink, [np.round(pts([tc + (0, -7), tc + (4.5, 0), tc + (0, 7), tc + (-4.5, 0)])).astype(np.int32)], 255, lineType=cv2.LINE_AA)
    for s in (-1, 1):
        L_(tc + (s * 14, 0), tc + (s * 40, -11)); L_(tc + (s * 14, 4), tc + (s * 34, 3)); L_(tc + (s * 12, 9), tc + (s * 28, 16))
        for x, y in ((45, -13), (39, 3), (32, 18)): dot(tc + (s * x, y), 2)
    L_(tc + (0, 18), tc + (0, 34))
    # And up one side of the neck: a column of marks that mean nothing.
    nc = np.array([522, 440.0])
    L_(nc + (-6, 0), nc + (6, 0)); L_(nc, nc + (0, 9)); L_(nc + (-6, 15), nc + (6, 15)); L_(nc + (6, 15), nc + (6, 24)); L_(nc + (6, 24), nc + (-6, 24))
    L_(nc + (-6, 31), nc + (0, 40)); L_(nc + (0, 40), nc + (6, 31))
    k = (cv2.GaussianBlur(ink, (0, 0), 0.75).astype(np.float32) / 255 * a * (1 - np.clip(hair * 2, 0, 1)))[..., None]
    f = f * (1 - k * 0.8) + np.array([70, 24, 14], np.float32) * k * 0.8

    # Light: traces under the skin of one cheek, a line drawn out from each eye, a ring in each iris.
    def traces(l):
        for seg in ([(298, 292), (303, 322), (303, 340), (314, 353), (314, 372)], [(300, 312), (309, 324), (309, 336)], [(303, 340), (296, 349), (298, 368)]):
            cv2.polylines(l, [np.round(pts(seg)).astype(np.int32)], False, 255, 1, cv2.LINE_AA)
        for c in ((314, 374), (309, 338), (298, 370)): cv2.circle(l, tuple(np.round(P(*c)).astype(int)), 2, 255, -1, cv2.LINE_AA)
    f += glow_layer(f.shape, traces, (255, 236, 130), 2.2, 1.0) * skin[..., None]
    def wings(l):
        for e, sgn in ((EYES['L'], -1), (EYES['R'], 1)):
            o = np.array(e['outer'], np.float32)
            cv2.line(l, tuple(np.round(P(*(o - sgn * AXIS * 2 + DOWN * 2))).astype(int)), tuple(np.round(P(*(o + sgn * AXIS * 14 - DOWN * 6))).astype(int)), 255, 1, cv2.LINE_AA)
    f += glow_layer(f.shape, wings, (255, 236, 130), 1.8, 1.0)
    for k, e in EYES.items():
        if k in closed: continue
        opening = poly_mask(f.shape, eye_poly(e), 0.8)[..., None]
        f += glow_layer(f.shape, lambda l: cv2.circle(l, tuple(np.round(P(*e['c'])).astype(int)), 10, 255, 1, cv2.LINE_AA), (255, 240, 140), 0.9, 0.34, core=False) * opening
    # A display hanging in front of one eye.
    def hud(l):
        c = tuple(np.round(P(*EYES['R']['c'])).astype(int))
        cv2.ellipse(l, c, (36, 36), -22, 30, 120, 255, 1, cv2.LINE_AA)
    if 'R' not in closed: f += glow_layer(f.shape, hud, (255, 240, 150), 1.4, 0.3)

    # Metal: a ring through the septum, a stud in one nostril, a bar through one brow, two points
    # across the bridge, a ring in the lip.
    f = np.clip(f, 0, 255).astype(np.uint8)
    def ball(c, r):
        c = tuple(np.round(P(*c)).astype(int))
        cv2.circle(f, c, r + 1, (60, 40, 50), -1, cv2.LINE_AA); cv2.circle(f, c, r, (236, 226, 214), -1, cv2.LINE_AA)
        cv2.circle(f, (c[0] - 1, c[1] - 1), max(1, r // 2), (255, 255, 255), -1, cv2.LINE_AA)
    def ring(c, r, a0, a1):
        c = tuple(np.round(P(*c)).astype(int))
        cv2.ellipse(f, (c[0], c[1] + 1), (r, r), 0, a0, a1, (60, 40, 50), 3, cv2.LINE_AA)
        cv2.ellipse(f, c, (r, r), 0, a0, a1, (236, 226, 214), 2, cv2.LINE_AA)
        cv2.ellipse(f, c, (r, r), 0, a0 + (a1 - a0) * 0.55, a0 + (a1 - a0) * 0.8, (255, 255, 255), 1, cv2.LINE_AA)
    ring((411, 324), 6, 5, 160); ball((405, 325), 2); ball((417, 322), 2)
    ball((437, 319), 2)
    ball((382, 245), 2); ball((397, 239), 2)
    cv2.line(f, tuple(np.round(P(463, 172)).astype(int)), tuple(np.round(P(468, 187)).astype(int)), (236, 226, 214), 2, cv2.LINE_AA)
    ball((462, 170), 2); ball((469, 189), 2)
    ring((417, 386), 5, -30, 200)
    return f

# ---- cut, crop, write
X0, X1, Y0, Y1 = 213, 610, -PAD + 10, 551
OUT_W, OUT_H = 420, 678
img = pad(src)
a = pad(matte, False).astype(np.float32) / 255
# The top of her head is off the top of the photograph. Round it off.
dome = np.zeros(a.shape, np.float32)
row = np.where(matte[3] > 128)[0]                       # how wide her hair is where the photograph stops
half = (row.max() - row.min()) / 2
cv2.ellipse(dome, (int((row.max() + row.min()) / 2), PAD + 118), (int(half / 0.784), 190), 0, 180, 360, 1.0, -1, cv2.LINE_AA)
a[:PAD] = dome[:PAD]
a = cv2.GaussianBlur(a, (0, 0), 1.0)
# What was mirrored up there is partly wall. Where it is, lay in dark hair with a little grain.
top = img[:PAD + 2]
bright = cv2.GaussianBlur((cv2.cvtColor(top, cv2.COLOR_BGR2HSV)[..., 2] > 80).astype(np.float32), (0, 0), 2)[..., None]
rng = np.random.default_rng(7)
grain = cv2.GaussianBlur(rng.normal(0, 1, top.shape[:2]).astype(np.float32), (0, 0), sigmaX=0.7, sigmaY=5)[..., None] * 26
img[:PAD + 2] = np.clip(top * (1 - bright) + (np.array([30, 26, 28], np.float32) + grain) * bright, 0, 255).astype(np.uint8)
variants = {'open': (img, ''), 'shut': (shut(img, 'LR'), 'LR'), 'wink': (shut(img, 'R'), 'R'), 'left': (glance(img, -4.5), ''), 'right': (glance(img, 4.5), '')}
for name, (v, closed) in variants.items():
    s = style(v, a, closed)
    rgba = np.dstack([s, np.clip(a * 255, 0, 255).astype(np.uint8)])[Y0 + PAD:Y1 + PAD, X0:X1]
    rgba = cv2.resize(rgba, (OUT_W, OUT_H), interpolation=cv2.INTER_AREA if rgba.shape[1] > OUT_W else cv2.INTER_CUBIC)
    cv2.imwrite(f'out/her-{name}.png', rgba)
    cv2.imwrite(f'out/her-{name}.webp', rgba, [cv2.IMWRITE_WEBP_QUALITY, 84])
    if name == 'open' or '--all' in sys.argv:
        bg = np.zeros((OUT_H, OUT_W, 3), np.float32); bg[:] = (40, 14, 8)
        al = rgba[..., 3:4].astype(np.float32) / 255
        cv2.imwrite(f'out/check-{name}.jpg', cv2.resize((rgba[..., :3] * al + bg * (1 - al)).astype(np.uint8), None, fx=2, fy=2, interpolation=cv2.INTER_CUBIC), [cv2.IMWRITE_JPEG_QUALITY, 88])
print('done')
