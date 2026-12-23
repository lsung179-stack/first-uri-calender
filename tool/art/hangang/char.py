# 둥둥이 — 튜브(수영 튜브)를 허리에 낀 노란 아기 오리.  좌표는 320×320.
# duck(...) 한 함수로 여섯 표정을 모두 잡는다. 부품은 아래 작은 함수들.
from style import *
import math

RING1, RING2 = LAV, CREAM          # 튜브 줄무늬(노을 라벤더 / 흰색)
BILLC = ORG                        # 부리·발
CHEEK = '#f2797a'                  # 볼터치(노란 몸 위에서도 보이게 진한 산호색)
MOUTH = '#e9584f'                  # 벌린 부리 안
PIV = (160, 216)                   # 머리 기울임 중심(턱 밑)
# 시험용으로 바꿔 볼 수 있는 값들
OPT = dict(ex=45, ey=160, erx=10, ery=12.5, by=181, bill='wide', tuft='curl', foot='web',
           fx=37, fy=272, fr=28, cuts=(0.2, 0.56, 0.86), gloss=True, ringR=60, ringr=27, ringy=243, bend=7,
           wing_s=1.0, ringmode='side', tcy=247, tA=104, tB=30, ta=47, tb=10, thy=-8,
           rest=(82, 212, -14))

# ───────── 머리 ─────────
TUFTS = {
    # 오른쪽으로 말린 솜털 한 가닥(머리 윤곽과 한 선으로 이어진다)
    'curl': 'C140,50 146,34 162,31 C173,29 184,35 185,45 C177,41 169,45 169,52 C169,57 171,60 174,63',
    'curl2': 'C142,52 146,38 160,35 C171,33 180,38 181,47 C174,43 168,46 168,53 C168,57 171,60 174,63',
    'leaf': 'C140,48 150,32 170,30 C166,40 168,52 174,63',
    'perk': 'C142,46 150,22 166,18 C176,16 186,22 186,34 C178,29 170,34 170,44 C170,53 171,58 174,63',
    'droop': 'C140,52 144,40 158,38 C172,36 186,42 190,54 C180,48 171,50 170,55 C170,58 172,61 174,63',
}
def head(tuft=None):
    t = TUFTS[tuft or OPT['tuft']]
    d = (f'M54,172 C54,108 96,66 146,63 {t} C224,66 266,108 266,172 '
         f'C266,209 228,222 160,222 C92,222 54,209 54,172 Z')
    return p(d, DUCK)

# ───────── 눈 ─────────
def eyes(kind='open'):
    EX, EY, rx, ry = OPT['ex'], OPT['ey'], OPT['erx'], OPT['ery']
    L, R = 160 - EX, 160 + EX
    if kind == 'open':  return eye(L, EY, rx, ry) + eye(R, EY, rx, ry)
    if kind == 'wink':  return eye(L, EY, rx, ry) + eye_gt(R, EY + 1, True, 10, 7)
    if kind == 'smile': return eye_smile(L, EY, 11, 7) + eye_smile(R, EY, 11, 7)
    if kind == 'closed':return eye_closed(L, EY, 11, 7) + eye_closed(R, EY, 11, 7)
    if kind == 'gt':    return eye_gt(L, EY, False, 10, 7) + eye_gt(R, EY, True, 10, 7)
    if kind == 'heart': return heart(L - 3, EY - 2, .58, RED, 5.5) + heart(R + 3, EY - 2, .58, RED, 5.5)
    if kind == 'wow':   # 반짝이는 큰 눈
        s = ''
        for x in (L, R):
            s += f'<ellipse cx="{x}" cy="{EY}" rx="14" ry="16.5" fill="{O}"/>' + dot(x - 4.5, EY - 6, 5.6, '#fff') + dot(x + 5, EY + 7, 2.8, '#fff')
        return s
    raise ValueError(kind)

# ───────── 부리 ─────────
def bill_shape(y, rx=35, up=14, dn=13):
    """넓적한 오리 부리(둥근 마름모꼴)"""
    return (f'M{160-rx},{y} C{160-rx},{y-up*.9:.1f} {160-rx*.45:.1f},{y-up} 160,{y-up} C{160+rx*.45:.1f},{y-up} {160+rx},{y-up*.9:.1f} {160+rx},{y} '
            f'C{160+rx},{y+dn*.85:.1f} {160+rx*.5:.1f},{y+dn} 160,{y+dn} C{160-rx*.5:.1f},{y+dn} {160-rx},{y+dn*.85:.1f} {160-rx},{y} Z')
def nostrils(y): return dot(153.5, y - 7, 2.1) + dot(166.5, y - 7, 2.1)
def bill(kind='smile', y=None):
    y = OPT['by'] if y is None else y
    if kind == 'smile':   # 다문 부리 — 끝이 올라간 입 선
        return p(bill_shape(y), BILLC, 7.5) + p(f'M{160-24},{y+1} Q160,{y+11} {160+24},{y+1}', 'none', 5) + nostrils(y)
    if kind == 'open':    # 활짝 벌린 부리(넓은 윗부리 + 아랫부리 안쪽·혀)
        lower = f'M{160-25},{y-2} Q{160-24},{y+26} 160,{y+26} Q{160+24},{y+26} {160+25},{y-2} Z'
        return (flat(lower, MOUTH) + f'<ellipse cx="160" cy="{y+20}" rx="12" ry="6.5" fill="#ffa7ad"/>' + p(lower, 'none', 7.5)
                + p(bill_shape(y - 4, up=13, dn=10), BILLC, 7.5) + nostrils(y - 4))
    if kind == 'o':       # 우와 — 윗부리 아래로 세로로 길게 벌림(입꼬리 없음)
        y2 = y - 8
        return (el(160, y2 + 20, 13, 16, '#a8463f', 7) + f'<ellipse cx="160" cy="{y2+30}" rx="7.5" ry="4.5" fill="#ff9aa0"/>'
                + p(bill_shape(y2, rx=28, up=12, dn=9), BILLC, 7.5) + nostrils(y2))
    if kind == 'sleep':   # 잠든 부리 — 조금 작게, 입 선은 거의 평평
        return p(bill_shape(y, rx=32, up=12, dn=11), BILLC, 7.5) + p(f'M{160-19},{y+1} Q160,{y+6} {160+19},{y+1}', 'none', 5)
    raise ValueError(kind)

def cheeks():
    EY = OPT['ey']; cx = OPT['ex'] + 31
    return cheek(160 - cx, EY + 13, False, CHEEK, 6.5, 11) + cheek(160 + cx, EY + 13, True, CHEEK, 6.5, 11)

# ───────── 튜브 ─────────
def ring(cx=160, cy=None, R=None, r=None, bend=None, cuts=None, c1=None, c2=None, w=W, gloss=None):
    """앞에서 본 도넛: 살짝 휜 소시지 모양 + 바깥으로 불룩한 줄무늬(경선)"""
    c1 = c1 or RING1; c2 = c2 or RING2
    cy = OPT['ringy'] if cy is None else cy; R = OPT['ringR'] if R is None else R; r = OPT['ringr'] if r is None else r
    bend = OPT['bend'] if bend is None else bend; cuts = OPT['cuts'] if cuts is None else cuts
    gloss = OPT['gloss'] if gloss is None else gloss
    def P(sphi, psi):
        x = (R + r * math.cos(psi)) * sphi; y = r * math.sin(psi)
        return cx + x, cy + y - bend * (x / (R + r)) ** 2
    def arc(sphi, a, b, n=14):
        return [P(sphi, a + (b - a) * i / n) for i in range(n + 1)]
    def edge(psi, s0, s1, n=14):
        return [P(s0 + (s1 - s0) * i / n, psi) for i in range(n + 1)]
    q = math.pi / 2
    sil = edge(-q, -1, 1, 40) + arc(1, -q, q) + edge(q, 1, -1, 40) + arc(-1, q, -q)
    D = lambda pts, z=' Z': 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + z
    s = flat(D(sil), c2)
    bs = [-1] + [-c for c in reversed(cuts)] + list(cuts) + [1]
    for i in range(len(bs) - 1):
        if i % 2 == 0:
            a, b = bs[i], bs[i + 1]
            s += flat(D(arc(a, -q, q) + edge(q, a, b) + arc(b, q, -q) + edge(-q, b, a)), c1)
    if gloss:   # 튜브의 반짝임 — 짧은 흰 줄 하나
        s += p(D(arc(-0.93, -1.0, -0.3, 8), ''), 'none', 5, '#fff')
    s += p(D(sil), 'none', w)
    if OPT.get('valve'):   # 바람 넣는 꼭지
        vx, vy = P(0.62, q * 0.92)
        s = rrect(vx - 6, vy - 3, 12, 13, 4, c2, 6.5) + s
    return s

def ring_top(cx=160, cy=None, A=None, B=None, a=None, b=None, hy=None, n=10, c1=None, c2=None, w=W, gloss=None):
    """위에서 비스듬히 본 도넛: 바깥 타원 + 구멍 타원 + 부채꼴 줄무늬. 몸은 구멍에서 올라온다."""
    c1 = c1 or RING1; c2 = c2 or RING2
    cy = OPT['tcy'] if cy is None else cy; A = OPT['tA'] if A is None else A; B = OPT['tB'] if B is None else B
    a = OPT['ta'] if a is None else a; b = OPT['tb'] if b is None else b; hy = OPT['thy'] if hy is None else hy
    gloss = OPT['gloss'] if gloss is None else gloss
    o = lambda t: (cx + A * math.cos(t), cy + B * math.sin(t))
    h = lambda t: (cx + a * math.cos(t), cy + hy + b * math.sin(t))
    D = lambda pts, z=' Z': 'M' + ' L'.join(f'{x:.1f},{y:.1f}' for x, y in pts) + z
    s = f'<ellipse cx="{cx}" cy="{cy}" rx="{A}" ry="{B}" fill="{c2}"/>'
    step = 2 * math.pi / n; t0 = math.pi / 2 - step / 2
    for k in range(0, n, 2):
        ts = [t0 + k * step + step * i / 12 for i in range(13)]
        s += flat(D([o(t) for t in ts] + [h(t) for t in reversed(ts)]), c1)
    if gloss:
        ts = [math.pi * (0.80 + 0.12 * i / 8) for i in range(9)]
        s += p(D([(cx + (A - 13) * math.cos(t), cy + 2 + (B - 9) * math.sin(t)) for t in ts], ''), 'none', 5, '#fff')
    s += f'<ellipse cx="{cx}" cy="{cy}" rx="{A}" ry="{B}" fill="none" {st(w)}/>'
    # 구멍에서 올라온 몸(가슴)
    yb = cy + hy
    s += p(f'M{cx-a},{yb} A{a},{b} 0 0 0 {cx+a},{yb} C{cx+a},{yb-16} {cx+a-8},{yb-34} {cx+a-12},{yb-44} L{cx-a+12},{yb-44} C{cx-a+8},{yb-34} {cx-a},{yb-16} {cx-a},{yb} Z', DUCK, w)
    return s

# ───────── 날개 ─────────
WING = 'M-12,0 C-12,-13 12,-13 12,0 C12,14 8,26 0,26 C-8,26 -12,14 -12,0 Z'
def wing(x, y, rot, s=None, fill=None):
    s = OPT['wing_s'] if s is None else s
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">{p(WING, fill or DUCK, W / s)}</g>'
def wings(kind='rest'):
    k = kind if isinstance(kind, (tuple, list)) else (kind, kind)
    out = ''
    for side, kk in zip((-1, 1), k):
        X = lambda dx: 160 + side * dx
        if kk == 'rest':
            rx_, ry_, rr_ = OPT['rest']; out += wing(X(rx_), ry_, side * rr_)   # 튜브 위에 얹음
        elif kk == 'up':  out += wing(X(94), 212, side * -156)      # 번쩍
        elif kk == 'hug': out += wing(X(58), 218, side * 52)        # 앞으로 모아 안음
        elif kk == 'none': pass
        elif isinstance(kk, dict): out += wing(X(kk['dx']), kk['y'], side * kk['rot'], kk.get('s'))   # 자리 직접 지정
        else: raise ValueError(kk)
    return out

FIST = 'M-18,5 C-18,-8 -11,-13 -5,-13 C-6,-24 -5,-36 4,-36 C13,-36 14,-24 12,-13 C19,-11 21,-2 19,7 C16,19 -16,19 -18,5 Z'
def fist(x, y, rot=0, s=1.0):
    """엄지를 세운 날개 주먹"""
    inner = p(FIST, DUCK, W / s) + p('M3,0 q6,3 13,0', 'none', 4.5 / s)
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">{inner}</g>'

# ───────── 발 ─────────
PICK = 'M-8,-16 C-18,-10 -24,2 -20,10 C-17,17 -8,19 0,19 C8,19 17,17 20,10 C24,2 18,-10 8,-16 C3,-18 -3,-18 -8,-16 Z'
# 물갈퀴 발: 앞쪽이 세 갈래로 올록볼록
WEB = 'M-9,-15 C-19,-9 -26,2 -23,11 C-21,20 -11,21 -8,13 C-6,22 6,22 8,13 C11,21 21,20 23,11 C26,2 19,-9 9,-15 C3,-18 -3,-18 -9,-15 Z'
def foot(x, y, rot):
    v = OPT['foot']
    if v == 'oval':   inner = el(0, 0, 24, 16.5, BILLC)
    elif v == 'pick': inner = p(PICK, BILLC)
    elif v == 'web':  inner = p(WEB, BILLC)
    else: raise ValueError(v)
    return f'<g transform="translate({x} {y}) rotate({rot})">{inner}</g>'
def feet():
    fx, fy, fr = OPT['fx'], OPT['fy'], OPT['fr']
    return foot(160 - fx, fy, fr) + foot(160 + fx, fy, -fr)

# ───────── 물 ─────────
def water(y=258, x0=36, n=6, per=41.5, amp=8, h=33):
    """튜브 앞을 지나는 물결 띠 — 위는 올록볼록, 아래는 둥글게. 양옆에 잔물결."""
    d = f'M{x0},{y+4}'
    for i in range(n):
        d += f' q{per/4:.1f},{-amp} {per/2:.1f},0 q{per/4:.1f},{amp*0.7:.1f} {per/2:.1f},0'
    x1 = x0 + n * per
    d += f' q8,12 -6,{h-6} Q{(x0+x1)/2},{y+h+9} {x0+6},{y+h-2} q-14,-9 -6,-{h-6} Z'
    hl = p(f'M{x0+34},{y+h-9} q8,-6 16,0', 'none', 5, '#fff') + p(f'M{x1-64},{y+h-7} q8,-6 16,0', 'none', 5, '#fff')
    return p(d, SKYB) + hl

# ───────── 본체 ─────────
def duck(eye='open', bil='smile', arms='rest', back='', front='', tilt=0, tuft=None,
         float_=False, hold='', sway=0, sink=0, face='', nofeet=False):
    """eye: open|wink|smile|closed|gt|heart|wow · bil: smile|open|o|sleep
       arms: 한 이름 또는 (왼쪽, 오른쪽) — rest|up|hug|none|{dx,y,rot,s} · back/front: 뒤·앞에 놓을 소품
       hold: 튜브 앞·날개 뒤에 놓을 소품 · tilt: 머리 기울임(도) · sway: 튜브·발 기울임(도)
       sink: 머리를 튜브 쪽으로 내림(px) · face: 머리와 함께 기울 소품 · float_: 물에 떠 있음(발 대신 물)
       nofeet: 발을 그리지 않음(앞에 놓인 소품이 가릴 때)"""
    if OPT['ringmode'] == 'top':
        low = ring_top() + (water() if float_ else feet())
    else:
        low = el(160, 250, 52, 38, DUCK) + ring() + (water() if float_ else ('' if nofeet else feet()))
    if sway: low = g(low, rot=sway, cx=160, cy=OPT['ringy'])
    fc = head(tuft) + eyes(eye) + bill(bil) + cheeks() + face
    if sink: fc = g(fc, ty=sink)
    hd = g(fc, rot=tilt, cx=PIV[0], cy=PIV[1])
    return back + low + hd + hold + wings(arms) + front
