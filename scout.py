"""Finds camera shots worth trimming. Reads the small 240p copy of each listed file and writes contact sheets, one still per shot with its start time.
Sheets are run artifacts for the editors. They are not committed and not published with the app."""
import subprocess, sys, os, time, urllib.request, urllib.error
import numpy as np, cv2
W, H, FPS = 160, 90, 5
def get(url, out):
    for _ in range(6):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'DiamondIQ-film-trim/1.0'})) as r, open(out, 'wb') as f:
                while (b := r.read(1 << 20)): f.write(b)
            return True
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503): print(url, e.code); return False
            time.sleep(int(e.headers.get('Retry-After') or 600) + 15)
    return False
def step(name, src, every):
    os.makedirs('sheets', exist_ok=True)
    subprocess.run(['ffmpeg', '-nostdin', '-loglevel', 'error', '-y', '-i', src, '-vf', f"fps=1/{every},scale=240:-2,drawtext=text='%{{eif\\:t\\:d}}':fontcolor=yellow:fontsize=20:box=1:boxcolor=black,tile=8x10", '-q:v', '8', f'sheets/{name}-%d.jpg'])
def scout(name, url, work, every=None):
    src = f'{work}/src'
    if not get(url, src): print(name, 'not fetched', flush=True); return
    if every: return step(name, src, every)
    p = subprocess.Popen(['ffmpeg', '-nostdin', '-loglevel', 'error', '-i', src, '-vf', f'fps={FPS},scale={W}:{H}', '-pix_fmt', 'bgr24', '-f', 'rawvideo', '-'], stdout=subprocess.PIPE)
    shots, last, cur, n = [], None, [], 0
    def close():
        if len(cur) >= 4: shots.append((cur[0][0], cur[len(cur) // 2][1], len(cur) / FPS, cur[2][1]))
    while len(b := p.stdout.read(W * H * 3)) == W * H * 3:
        f = np.frombuffer(b, np.uint8).reshape(H, W, 3); s = cv2.resize(f, (16, 9), interpolation=cv2.INTER_AREA).astype(np.int16)
        if last is not None and np.abs(s - last).mean() > 22: close(); cur = []
        cur.append((n / FPS, f.copy())); last = s; n += 1
    close()
    small = np.stack([cv2.resize(m, (16, 9), interpolation=cv2.INTER_AREA).astype(np.int16) for _, m, _, _ in shots])
    dist = np.stack([np.abs(small - x).mean(axis=(1, 2, 3)) for x in small]); near = (dist < 16).sum(1)
    pitch = dist[near.argmax()] < 24  # the center-field pitch camera is by far the most repeated shot
    os.makedirs('sheets', exist_ok=True)
    with open(f'sheets/{name}.tsv', 'w') as f:
        for (t, _, d, _), k in zip(shots, pitch): f.write(f'{t:.1f}\t{d:.1f}\t{"pitch" if k else "other"}\n')
    rest = [s for s, k in zip(shots, pitch) if not k and s[2] <= 25]
    print(name, len(shots), 'shots,', int(pitch.sum()), 'pitch camera,', len(rest), 'on sheets', flush=True)
    per, cols = 180, 12
    for i in range(0, len(rest), per):
        part = rest[i:i + per]; sheet = np.zeros(((len(part) + cols - 1) // cols * H, cols * W, 3), np.uint8)
        for j, (t, m, d, _) in enumerate(part):
            c = m.copy(); cv2.rectangle(c, (0, 0), (42, 11), (0, 0, 0), -1); cv2.putText(c, f'{t:.0f}', (2, 9), cv2.FONT_HERSHEY_SIMPLEX, 0.35, (0, 255, 255), 1); y, x = j // cols * H, j % cols * W; sheet[y:y + H, x:x + W] = c
        cv2.imwrite(f'sheets/{name}-{i // per + 1}.jpg', sheet, [cv2.IMWRITE_JPEG_QUALITY, 60])
for line in open(sys.argv[1]):
    if line.strip(): n, u, *e = line.rstrip('\n').split('\t'); scout(n, u, os.environ.get('RUNNER_TEMP', '/tmp'), *e); time.sleep(5)
