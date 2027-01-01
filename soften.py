"""Softens advertising boards in a trimmed clip and keeps every person sharp. Usage: soften.py in out fps crf segment...
A segment is start:end:x:y:w:h with times in frames and the box in fractions of the picture, or start:end:above to soften everything above the field."""
import json, sys, subprocess, numpy as np, cv2
from ultralytics import YOLO
src, out, fps, crf, *segs = sys.argv[1:]
net = YOLO('yolo11s-seg.pt')
def people(img, scale):
    r = net.predict(cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_CUBIC), imgsz=960, conf=0.12, classes=[0, 34, 38], verbose=False, retina_masks=True)[0]
    if r.masks is None: return np.zeros(img.shape[:2], np.float32)
    m = r.masks.data.cpu().numpy().max(0).astype(np.uint8); m = cv2.resize(m, img.shape[1::-1], interpolation=cv2.INTER_LINEAR)
    return cv2.GaussianBlur(cv2.dilate(m, np.ones((5, 5), np.uint8)).astype(np.float32), (0, 0), 1.2)
def skyline(img):
    """Row of the top edge of the field across the picture, or None when there is no clear field."""
    h, w = img.shape[:2]; hsv = cv2.cvtColor(cv2.resize(img, (160, 90), interpolation=cv2.INTER_AREA), cv2.COLOR_BGR2HSV); H, S, V = cv2.split(hsv)
    ground = (((H > 28) & (H < 90) & (S > 22) & (V > 50)) | ((H < 20) & (S > 30) & (S < 200) & (V > 70))).astype(np.float32); ys, xs = [], []
    for b in range(16):
        col = ground[:78, b * 10:b * 10 + 10].mean(1)
        for y in range(0, 56):
            if col[y] > 0.7 and col[y:y + 18].mean() > 0.82: ys.append(y); xs.append(b * 10 + 5); break
    if len(ys) < 9: return None
    ys = np.array(ys, float); med = np.median(ys); ok = np.abs(ys - med) < 26; ys, xs = ys[ok], np.array(xs)[ok]
    ys = np.convolve(np.pad(ys, 1, 'edge'), np.ones(3) / 3, 'valid'); m, c = np.polyfit(xs, ys, 1); x = np.arange(w) * 160 / w
    line = np.interp(x, xs, ys); return np.where((x < xs[0]) | (x > xs[-1]), np.maximum(line, m * x + c), line) * h / 90
def shots(src, ref):
    c = cv2.VideoCapture(src); last, out, k = None, [], 0
    while True:
        ok, f = c.read()
        if not ok: break
        s = cv2.resize(f, (16, 9), interpolation=cv2.INTER_AREA).astype(np.int16)
        if last is None or np.abs(s - last).mean() > 14: out.append([k, k, np.abs(s - ref).mean()])
        else: out[-1][2] = min(out[-1][2], np.abs(s - ref).mean())
        out[-1][1] = k + 1; last = s; k += 1
    return out
BOARD = {'gs26': [0.05, 0.295, 0.56, 0.145], 'dc26': [0.05, 0.295, 0.56, 0.145], 'sm26': [0.08, 0.285, 0.62, 0.155], 'clock': [0.082, 0.285, 0.092, 0.12]}
cap = cv2.VideoCapture(src); W, H = int(cap.get(3)), int(cap.get(4)); plans = []
if segs[0].startswith('auto:'):  # auto:game or auto:game:clock. The pitch camera gets its board softened, other views get everything above the field.
    game, *rest = segs[0].split(':')[1:]; ref = np.array(json.load(open('views.json'))[game], np.int16)
    for a, b, d in shots(src, ref): plans.append((a, b, BOARD[rest[0] if rest else game] if d < 14 else None)); print(a, b, round(float(d)), 'pitch camera' if d < 14 else 'other')
    segs = segs[1:]
for s in segs:
    p = s.split(':'); plans.append((int(p[0]), int(p[1]), None if p[2] == 'above' else [float(v) for v in p[2:6]]))
pipe = subprocess.Popen(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'bgr24', '-s', f'{W}x{H}', '-r', fps, '-i', '-', '-vf', 'format=yuv420p', '-c:v', 'libx264', '-preset', 'slow', '-crf', crf, '-g', '6', '-bf', '0', '-movflags', '+faststart', out], stdin=subprocess.PIPE)
k, hold = 0, {}
while True:
    ok, f = cap.read()
    if not ok: break
    for a, b, box in plans:
        if not a <= k < b: continue
        if box: x0, y0, x1, y1 = int(box[0] * W), int(box[1] * H), int((box[0] + box[2]) * W), int((box[1] + box[3]) * H)
        else:
            top = skyline(f); old = hold.get(a); top = old if top is None else top if old is None else 0.25 * old + 0.75 * top; hold[a] = top
            if top is None: continue
            x0, y0, x1, y1 = 0, 0, W, int(top.max()) + 14
        if y1 - y0 < 8: continue
        pad = 40; X0, Y0, X1, Y1 = max(0, x0 - pad), max(0, y0 - pad), min(W, x1 + pad), min(H, y1 + pad); c = f[Y0:Y1, X0:X1]
        keep = people(c, 2.0 if box else 1.0); sig = 16 if box else 28
        near = 1 - keep; soft = cv2.GaussianBlur(c.astype(np.float32) * near[..., None], (0, 0), sig) / np.maximum(cv2.GaussianBlur(near, (0, 0), sig), 1e-3)[..., None]  # blur the board without smearing players into it
        area = np.zeros(c.shape[:2], np.float32); area[y0 - Y0:y1 - Y0, x0 - X0:x1 - X0] = 1
        if not box: area *= np.arange(Y0, Y1)[:, None] < top[None, X0:X1] + 10
        area = cv2.GaussianBlur(area, (0, 0), 2.5) * near
        f[Y0:Y1, X0:X1] = (c * (1 - area[..., None]) + soft * area[..., None]).clip(0, 255).astype(np.uint8)
    pipe.stdin.write(f.tobytes()); k += 1
pipe.stdin.close(); sys.exit(pipe.wait())
