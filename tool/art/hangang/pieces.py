# 한강 노을 — 이모지 '둥둥이' 6개 + 스티커 '한강의 저녁' 6개 (320×320)
# 그리기: python3 make.py <이 폴더>  →  final/ (이모지 emo_*.png + 흰 테두리 emo_*_st.png, 스티커 st_*.png)
from style import *
from char import *

FOIL, FOILD, FOILL = '#e3e6f3', '#b3b8d2', '#f6f7fc'
NOODLE, NOODLED = YEL, '#f0ae35'
NOODLEP = '#fff3c4'      # 집어 올린 면(몸 색과 구분되게 옅게)
FRY = '#f2a65a'          # 튀김옷
TYRE = '#6d6577'         # 자전거 타이어
MINT2 = '#7fd6a6'        # 자전거 몸체

def burst(x, y, rot, n=3, ln=13):
    """강조선 — 어두운 바탕에서도 보이게 노란 속 + 갈색 테두리"""
    return ticks(x, y, rot, n, ln, w=10.5) + ticks(x, y, rot, n, ln, w=5, c=YEL)
def steam2(x, y, h=36):
    """김 — 어두운 바탕에서도 보이게 크림색 속 + 갈색 테두리"""
    return line2(f'M{x},{y} q-9,-{h/4:.1f} 0,-{h/2:.1f} q9,-{h/4:.1f} 0,-{h:.1f}', CREAM, 4.5, 6)
def moon(x, y, r=26, w=7, off=0.52, k=0.86, ang=-40):
    """초승달: 원에서 오른쪽 위로 비켜난 작은 원을 뺀 모양(두께 ≈ 0.66r)"""
    a = math.radians(ang); r2 = k * r; d = off * r
    A = (r * r - r2 * r2 + d * d) / (2 * d); h = math.sqrt(max(r * r - A * A, 0))
    mx, my = x + A * math.cos(a), y + A * math.sin(a)
    p1 = (mx - h * math.sin(a), my + h * math.cos(a)); p2 = (mx + h * math.sin(a), my - h * math.cos(a))
    return p(f'M{p1[0]:.1f},{p1[1]:.1f} A{r},{r} 0 1 1 {p2[0]:.1f},{p2[1]:.1f} A{r2:.1f},{r2:.1f} 0 0 0 {p1[0]:.1f},{p1[1]:.1f} Z', YEL, w)
def can(x, y, rot=0, c=LAV, band=CREAM, k=1.0):
    s = rrect(-17, -25, 34, 50, 8, c, W / k) + flat('M-13,-8 h26 v17 h-26 Z', band) + el(0, -25, 12.5, 4.5, '#eef0f6', 6 / k)
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({k})">{s}</g>'
def drop(x, y, rot=0, s=1.0, fill=SKYB):
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">{p("M0,-10 C7,-2 8,4 5,7 C2,10 -2,10 -5,7 C-8,4 -7,-2 0,-10 Z", fill, 5.5 / s)}</g>'

# ───────── 이모지 ─────────
def like():      # 좋아요 — 윙크 + 큼직한 엄지 척
    d = duck('wink', 'open', ('rest', 'none'), tilt=3, sway=-2)
    return g(d, tx=-34) + fist(273, 204, 8, 1.4) + sparkle(282, 96, 22)
def love():      # 좋아해 — 하트 눈 + 하트 안기
    return (duck('heart', 'smile', 'hug', tilt=-3, hold=heart(160, 248, 1.28))
            + heart(264, 60, .66, LPINK, 7, 14) + heart(52, 78, .4, LPINK, 6, -14))
def yum():       # 라면 냠냠 — 젓가락으로 면을 후루룩
    top = 240
    bowl = (p(f'M{160-50},{top} L{160-38},{top+38} Q{160-35},{top+46} 160,{top+46} Q{160+35},{top+46} {160+38},{top+38} L{160+50},{top} Z', FOIL)
            + ''.join(p(f'M{160+x},{top+15} L{160+x-k},{top+39}', 'none', 4.5, FOILD) for x, k in ((-29, -4), (-10, -1.5), (10, 1.5), (29, 4)))
            + el(160, top, 54, 11.5, FOILL) + el(160, top, 40, 6.5, NOODLE, 6))
    strands = ''.join(line2(f'M{x},190 q{k},12.5 0,25 q{-k},12.5 0,25', NOODLEP, 9, 6) for x, k in ((147, -5), (160, 4), (173, -4)))
    sticks = line2('M160,216 L266,184', TAN, 7.5, 6) + line2('M160,226 L268,198', TAN, 7.5, 6)
    arms = ({'dx': 56, 'y': 220, 'rot': 42}, {'dx': 98, 'y': 176, 'rot': 30, 's': 1.1})
    d = duck('smile', 'smile', arms, hold=bowl + strands + sticks, nofeet=True)
    return d + bill('smile') + steam2(50, 112, 36) + steam2(74, 82, 40)
def cheer():     # 짠 — 캔을 번쩍
    arm = {'dx': 88, 'y': 212, 'rot': -150, 's': 1.25}
    d = duck('gt', 'open', ('rest', arm), tilt=-6, sway=2, hold=can(287, 140, 16, LAV, CREAM, 1.45))
    fx = burst(292, 96, 12) + drop(250, 92, -24, 1.0) + drop(322, 120, 40, .85)
    return g(d + fx, tx=-26)
def wow():       # 우와 — 큰 눈·올라간 눈썹·동그란 입, 두 날개는 볼에
    up = {'dx': 97, 'y': 206, 'rot': -172, 's': 1.15}
    brows = p('M104,131 q11,-9 22,-1', 'none', 5.5) + p('M194,130 q11,-8 22,1', 'none', 5.5)
    return duck('wow', 'o', (up, up), face=brows) + sparkle(274, 66, 25) + sparkle(44, 88, 18)
def sleepy():    # 잘자 — 튜브를 베고 물 위에서 쿨쿨
    bubble = circ(199, 182, 14, '#d9e9ff', 5.5) + p('M192,176 q4,-6 10,-5', 'none', 4, '#fff')
    arms = ('rest', {'dx': 96, 'y': 226, 'rot': -26})
    d = duck('closed', 'sleep', arms, tilt=11, float_=True, tuft='droop', sink=6, face=bubble)
    zz = line2('M84,48 h16 l-16,20 h16', LAV, 7.5, 7) + line2('M34,22 h26 l-26,32 h26', LAV, 9, 8)
    return d + zz + moon(270, 54, 24)

# ───────── 스티커 속 꼬마 둥둥이 ─────────
def mini_duck(x, y, s=1.0):
    r = line2(f'M{x-6*s},{y-24*s} C{x-8*s},{y-34*s} {x},{y-41*s} {x+9*s},{y-38*s} C{x+5*s},{y-37*s} {x+3*s},{y-33*s} {x+5*s},{y-27*s}', DUCK, 5, 6)
    r += el(x, y, 31*s, 26*s, DUCK, 7)
    r += dot(x - 13*s, y - 2*s, 3.8*s) + dot(x + 13*s, y - 2*s, 3.8*s)
    r += el(x, y + 8*s, 12*s, 6.5*s, BILLC, 5) + p(f'M{x-7.5*s},{y+8.5*s} q{7.5*s},{3.2*s} {15*s},0', 'none', 3)
    r += cheek(x - 23*s, y + 3*s, False, CHEEK, 3.6, 5.5) + cheek(x + 23*s, y + 3*s, True, CHEEK, 3.6, 5.5)
    return r

# ───────── 스티커: 한강 라면 ─────────
def ramen():
    s = ''
    for dx in (0, 17):
        s += line2(f'M{286+dx*0.2},{52+dx} L{186+dx*0.2},{140+dx}', TAN, 9, 7)
    s += p('M44,172 L74,262 Q80,284 160,286 Q240,284 246,262 L276,172 Z', FOIL)
    for x, k in ((84, -9), (112, -5), (140, -2), (180, 2), (208, 5), (236, 9)):
        s += p(f'M{x},{198} L{x-k},{270}', 'none', 4.5, FOILD)
    s += el(160, 170, 120, 27, FOILL)
    s += el(160, 170, 100, 17, SUN, 7)
    s += p('M74,168 C66,146 88,132 104,138 C108,116 142,110 154,126 C168,108 204,112 208,132 '
           'C230,126 252,146 244,168 C238,186 82,186 74,168 Z', NOODLE)
    for d in ('M100,160 q12,-12 24,0 q12,12 24,0', 'M158,150 q12,-12 24,0 q12,12 24,0', 'M190,166 q10,-10 20,0'):
        s += p(d, 'none', 5, NOODLED)
    s += el(122, 142, 27, 21, CREAM, 7.5, -14) + dot(121, 143, 11, SUN)
    s += dot(170, 136, 5, MINT) + dot(214, 150, 5, MINT) + dot(150, 168, 4.5, MINT)
    s += steam(84, 104, 40) + steam(122, 86, 44)
    s += eye(134, 228, 6, 7.5) + eye(186, 228, 6, 7.5) + mouth_w(160, 231, .85) + cheek(108, 236) + cheek(212, 236, True)
    return s

# ───────── 스티커: 오리배 ─────────
def boat():
    s = ''
    for x in (181, 281):
        s += line2(f'M{x},102 L{x},186', CREAM, 7, 7)
    s += flat('M185,106 L277,106 L277,186 L185,186 Z', '#ffdcc4')
    s += mini_duck(231, 158, 1.05)
    roof = 'M170,110 Q174,72 232,70 Q290,72 294,110 Q232,118 170,110 Z'
    s += f'<defs><clipPath id="rf"><path d="{roof}"/></clipPath></defs>'
    s += flat(roof, CREAM)
    st_ = ''.join(f'<rect x="{x}" y="60" width="19" height="62"/>' for x in (171, 209, 247, 285))
    s += f'<g clip-path="url(#rf)" fill="{PEACH}">{st_}</g>' + p(roof, 'none')
    s += p('M74,196 C70,150 60,150 58,120 C54,74 82,50 104,50 C130,50 147,74 145,108 C144,134 138,150 140,178 '
           'L262,178 C270,178 276,170 284,160 C292,172 290,200 280,222 C270,262 234,274 180,274 C120,274 78,262 74,196 Z', CREAM)
    s += el(50, 112, 23, 12.5, BILLC, 7.5, -8)
    s += eye(94, 98, 7.5, 9.5) + cheek(106, 116, True)
    s += p('M150,217 Q206,230 264,215', 'none', 12, LAV)
    s += p('M28,266 q11,-13 24,-4 q13,9 26,0 q13,-9 26,0 q13,9 26,0 q13,-9 26,0 q13,9 26,0 q13,-9 26,0 q13,9 26,0 q13,-9 26,0 '
           'q8,8 4,18 Q290,294 268,294 L52,294 Q30,294 26,280 Q24,272 28,266 Z', SKYB)
    s += p('M70,280 q8,-6 16,0', 'none', 5, '#fff') + p('M226,282 q8,-6 16,0', 'none', 5, '#fff')
    return s

# ───────── 스티커: 돗자리 치킨 ─────────
def drum(x, y, rot=0, s=1.0):
    # 닭다리: 튀김옷 덩어리 + 뼈 손잡이
    d = (p('M-6,30 L-6,52 Q-14,54 -13,62 Q-12,70 -3,67 Q0,74 6,70 Q14,66 9,57 Q8,52 6,52 L6,30 Z', CREAM, 7 / s)
         + p('M0,-34 C-26,-34 -34,-8 -26,10 C-20,26 -10,34 0,34 C10,34 20,26 26,10 C34,-8 26,-34 0,-34 Z', FRY, W / s))
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})">{d}</g>'
def picnic():
    mat = 'M30,228 Q24,216 38,210 L196,152 Q208,148 218,154 L286,204 Q298,214 284,222 L130,284 Q118,288 108,280 Z'
    s = f'<defs><clipPath id="mat"><path d="{mat}"/></clipPath></defs>' + flat(mat, CREAM)
    chk = ''.join(f'<path d="M{-140+i*58},100 l220,220" stroke="{PINK}" stroke-width="28" opacity=".5"/>' for i in range(0, 9))
    chk += ''.join(f'<path d="M{-60+i*58},340 l250,-250" stroke="{PINK}" stroke-width="28" opacity=".5"/>' for i in range(0, 9))
    s += f'<g clip-path="url(#mat)">{chk}</g>' + p(mat, 'none')
    # 치킨 통(얼굴) — 위로 치킨이 수북
    s += drum(148, 104, 180, .98) + drum(110, 96, -26, .92) + drum(186, 96, 26, .92)
    bucket = 'M84,116 L212,116 L198,238 Q196,250 184,250 L112,250 Q100,250 98,238 Z'
    s += f'<defs><clipPath id="bk"><path d="{bucket}"/></clipPath></defs>' + flat(bucket, CREAM)
    s += f'<g clip-path="url(#bk)" fill="{RED}"><rect x="80" y="112" width="136" height="24"/><rect x="80" y="226" width="136" height="28"/></g>' + p(bucket, 'none')
    s += eye(128, 178, 7.5, 9) + eye(168, 178, 7.5, 9) + mouth_w(148, 183, .95) + cheek(106, 190) + cheek(190, 190, True)
    # 음료 캔 + 작은 하트
    s += can(250, 196, 7, LAV, CREAM, 1.3) + heart(262, 112, .55, LPINK, 6.5, 12)
    return s

# ───────── 스티커: 자전거 산책 ─────────
def wheel(x, y=238, r=34):
    return circ(x, y, r, TYRE) + circ(x, y, r - 13, CREAM, 6) + circ(x, y, 6, YEL, 5)
def bike():
    tube = lambda d, c=MINT2: line2(d, c, 10.5, 7)
    s = p('M20,214 h20', 'none', 7.5) + p('M26,240 h14', 'none', 7.5)                 # 달리는 선
    s += wheel(88) + wheel(214)
    s += tube('M88,238 L146,238') + tube('M88,238 L128,172') + tube('M146,238 L128,172') + tube('M132,174 L196,166') + tube('M146,238 L196,166')
    s += tube('M214,238 L198,160') + tube('M198,162 L196,142')
    s += p('M197,140 Q186,130 170,136', 'none', 10)                                    # 손잡이
    s += tube('M128,172 L125,158') + el(120, 150, 28, 10.5, BROWN, 8)                  # 안장
    s += circ(146, 238, 9.5, YEL, 6.5) + p('M146,238 L160,255', 'none', 8) + p('M152,257 L172,255', 'none', 8.5)   # 페달
    # 바구니에 탄 꼬마 둥둥이(날개 끝을 바구니에 걸침)
    s += mini_duck(243, 98, 1.4)
    bsk = 'M198,128 L288,128 L277,182 Q276,190 267,190 L220,190 Q211,190 210,182 Z'
    s += p(bsk, TAN)
    s += ''.join(p(d, 'none', 4.5, BROWN) for d in ('M221,136 l4,46', 'M243,136 v48', 'M265,136 l-4,46', 'M204,158 h78'))
    s += p(bsk, 'none')
    s += el(217, 128, 10.5, 7.5, DUCK, 6.5) + el(269, 128, 10.5, 7.5, DUCK, 6.5)
    s += heart(146, 96, .5, LPINK, 6.5, -10)
    return s

# ───────── 스티커: 노을 철교(동그란 배지) ─────────
def bridge():
    R = 124
    s = f'<defs><clipPath id="bd"><circle cx="160" cy="160" r="{R}"/></clipPath></defs>'
    g_ = flat('M0,0 H320 V320 H0 Z', LAV)
    g_ += flat('M0,130 q40,-18 80,-6 t80,2 t80,-8 t80,4 V320 H0 Z', '#ffbfae')        # 아래 하늘(살구빛)
    # 해(얼굴)
    g_ += circ(112, 104, 40, '#ffe7a0', 7)
    g_ += eye_closed(98, 100, 8, 5.5) + eye_closed(126, 100, 8, 5.5) + mouth_w(112, 109, .66, 4.8) + cheek(82, 106, False, PINK, 5, 8) + cheek(142, 106, True, PINK, 5, 8)
    # 높은 타워 하나(끝이 둥근 실루엣)
    g_ += p('M190,206 L201,90 Q203,78 206,86 L207,91 L208,86 Q211,78 213,90 L224,206 Z', LAVD, 6.5) + p('M207,104 V200', 'none', 4, '#cbbff2')
    # 강
    g_ += flat('M0,206 H320 V320 H0 Z', SKYB)
    g_ += p('M132,236 h40', 'none', 6.5, '#ffe7a0') + p('M142,250 h20', 'none', 6.5, '#ffe7a0')
    g_ += p('M184,268 q10,-7 20,0', 'none', 6, CREAM) + p('M112,270 q10,-7 20,0', 'none', 6, CREAM)
    g_ += rrect(86, 212, 16, 34, 4, '#8e97b8', 6) + rrect(218, 212, 16, 34, 4, '#8e97b8', 6)      # 교각
    # 아치 하나
    g_ += line2('M50,206 Q160,62 270,206', MINT, 9.5, 7)
    # 전철(얼굴 + 큰 창 셋)
    g_ += rrect(80, 166, 160, 40, 14, CREAM, 7) + flat('M86,192 h148 v7 h-148 Z', RED)
    g_ += ''.join(f'<rect x="{x}" y="174" width="26" height="14" rx="4.5" fill="{YEL}" {st(4)}/>' for x in (134, 168, 202))
    g_ += dot(98, 181, 3.8) + dot(116, 181, 3.8) + p('M102,187 q5,4.5 10,0', 'none', 3.6)
    g_ += line2('M20,212 H300', MINT, 8, 7)                                               # 상판
    s += f'<g clip-path="url(#bd)">{g_}</g>'
    s += f'<circle cx="160" cy="160" r="{R}" fill="none" {st(9)}/>'
    return s

# ───────── 스티커: 노을 구름 ─────────
def cloud_shape(fill=CLOUD):
    return p('M70,262 C36,262 26,224 54,208 C48,176 86,158 110,176 C122,146 172,142 186,174 C214,160 246,178 240,206 '
             'C270,208 284,244 256,258 C250,262 244,262 236,262 Z', fill)
def cloud():
    s = ''.join(p(d, 'none', 8.5, '#ffab2e') for d in ('M196,40 v-18', 'M132,62 l-13,-12', 'M260,62 l13,-12', 'M284,122 h13'))
    s += circ(196, 122, 62, SUN) + f'<circle cx="196" cy="122" r="44" fill="{SUNL}"/>'
    s += eye(178, 112, 6, 7.5) + eye(214, 112, 6, 7.5) + cheek(160, 120, False, RED, 5, 8) + cheek(232, 120, True, RED, 5, 8)
    s += cloud_shape()
    s += eye_closed(128, 216, 9, 6.5) + eye_closed(176, 216, 9, 6.5) + mouth_w(152, 224, .8) + cheek(100, 226, False, PINK, 5.5, 9) + cheek(204, 226, True, PINK, 5.5, 9)
    s += sparkle(52, 128, 17) + sparkle(290, 190, 12, YEL, 6)
    return s

PIECES = {
    'emo_like': like(),
    'emo_love': love(),
    'emo_yum': yum(),
    'emo_cheer': cheer(),
    'emo_wow': wow(),
    'emo_sleepy': sleepy(),
    'st_ramen': g(ramen(), ty=6),
    'st_boat': boat(),
    'st_picnic': picnic(),
    'st_bike': g(bike(), tx=5),
    'st_bridge': bridge(),
    'st_cloud': g(cloud(), ty=5, tx=-6),
}
