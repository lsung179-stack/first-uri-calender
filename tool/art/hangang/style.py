# 공통 그리기 도구 — 우리 캘린더 '친구들' 그림체(굵은 갈색 선 · 납작한 색 · 분홍 사선 볼)
# 좌표는 모두 320×320 기준. 조각 하나 = SVG 안쪽 문자열(<g> … </g>), wrap() 이 손그림 흔들림 필터를 씌운다.
import math
# ── 기존 묶음에서 잰 색(그대로 쓸 것) ──
O='#492e29'        # 테두리(짙은 갈색)
CREAM='#fffaf4'    # 흰 몸
RED='#fa6a60'; YEL='#ffda65'; PINK='#ff898a'; LPINK='#ffa8af'; TAN='#eaa978'; MINT='#91d9ae'; BROWN='#af7360'; PALEYEL='#ffedbc'; SLATE='#636479'
# ── 한강 노을 묶음 색 ──
LAV='#b7a2e6'; LAVD='#8f7bd0'; PEACH='#ffb38a'; ORG='#ffa94d'; DUCK='#ffe27a'; SKYB='#a9c4f7'; SUN='#ffbd62'; SUNL='#ffd27c'; CLOUD='#ffd3dc'
W=8.5              # 기본 선 굵기(기존 묶음 실측 8~9)
def st(w=W,c=O): return f'stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'
def el(cx,cy,rx,ry,fill,w=W,rot=0,extra=''):
    t=f' transform="rotate({rot} {cx} {cy})"' if rot else ''
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" {st(w)}{t} {extra}/>'
def circ(cx,cy,r,fill,w=W,extra=''): return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}" {st(w)} {extra}/>'
def p(d,fill='none',w=W,c=O,extra=''): return f'<path d="{d}" fill="{fill}" {st(w,c)} {extra}/>'
def flat(d,fill,extra=''): return f'<path d="{d}" fill="{fill}" {extra}/>'          # 선 없는 면
def dot(cx,cy,r,fill=O): return f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{fill}"/>'
def rrect(x,y,w_,h_,r,fill,w=W,extra=''): return f'<rect x="{x}" y="{y}" width="{w_}" height="{h_}" rx="{r}" fill="{fill}" {st(w)} {extra}/>'
def line2(d,c,w=7,ow=6): return p(d,'none',w+ow)+p(d,'none',w,c)                    # 테두리 있는 색 선
def g(inner,tx=0,ty=0,rot=0,cx=160,cy=160,s=1,sx=None,sy=None):
    sx=s if sx is None else sx; sy=s if sy is None else sy
    t=f'translate({tx} {ty})'
    if rot: t+=f' rotate({rot} {cx} {cy})'
    if sx!=1 or sy!=1: t+=f' translate({cx} {cy}) scale({sx} {sy}) translate({-cx} {-cy})'
    return f'<g transform="{t}">{inner}</g>'
def sparkle(x,y,r,fill=YEL,w=7):
    k=r*.22
    return p(f'M{x},{y-r} Q{x+k},{y-k} {x+r},{y} Q{x+k},{y+k} {x},{y+r} Q{x-k},{y+k} {x-r},{y} Q{x-k},{y-k} {x},{y-r} Z',fill,w)
def star(x,y,r,fill=YEL,w=7,rot=-90):
    pts=[]
    for i in range(10):
        rr=r if i%2==0 else r*.52; a=math.radians(rot+i*36); pts.append(f'{x+rr*math.cos(a):.1f},{y+rr*math.sin(a):.1f}')
    return f'<polygon points="{" ".join(pts)}" fill="{fill}" {st(w)}/>'
def heart(x,y,s=1,fill=RED,w=7.5,rot=0):
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})"><path d="M0,24 C-46,-6 -24,-42 0,-18 C24,-42 46,-6 0,24 Z" fill="{fill}" stroke="{O}" stroke-width="{w/s:.2f}" stroke-linejoin="round" stroke-linecap="round"/></g>'
def ticks(x,y,rot=0,n=3,ln=15,gap=17,w=7,c=O):
    # 기존 묶음의 ' ' ' 강조선 — (x,y)에서 부채꼴로 n개
    s=''
    for i in range(n):
        a=math.radians(rot+(i-(n-1)/2)*26); x0=x+gap*i*math.cos(math.radians(rot+90))*0; 
        cx=x+math.sin(a)*gap*1.2; cy=y-math.cos(a)*gap*1.2
        s+=f'<path d="M{cx:.1f},{cy:.1f} l{math.sin(a)*ln:.1f},{-math.cos(a)*ln:.1f}"/>'
    return f'<g fill="none" {st(w,c)}>{s}</g>'
def cheek(x,y,flip=False,c=PINK,w=5.5,ln=9):
    # 사선 두 줄 볼터치(왼쪽 볼은 flip=False, 오른쪽 볼은 flip=True 로 좌우 대칭)
    d=-1 if flip else 1
    return f'<g fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round"><path d="M{x},{y} l{d*-4},{ln}"/><path d="M{x+d*10},{y+2} l{d*-4},{ln}"/></g>'
def eye(x,y,rx=7,ry=8.5,hl=True):
    s=f'<ellipse cx="{x}" cy="{y}" rx="{rx}" ry="{ry}" fill="{O}"/>'
    if hl: s+=f'<circle cx="{x-rx*.3:.1f}" cy="{y-ry*.38:.1f}" r="{rx*.34:.1f}" fill="#fff"/>'
    return s
def eye_smile(x,y,r=10,w=7): return p(f'M{x-r},{y+4} Q{x},{y-r} {x+r},{y+4}','none',w)      # ∩ 웃는 눈
def eye_closed(x,y,r=10,w=7): return p(f'M{x-r},{y-3} Q{x},{y+r-2} {x+r},{y-3}','none',w)  # ∪ 감은 눈
def eye_gt(x,y,flip=False,r=9,w=7):                                                        # > < 꼭 감은 눈
    d=-1 if flip else 1
    return p(f'M{x-d*r},{y-r*.8} L{x+d*r*.7},{y} L{x-d*r},{y+r*.8}','none',w)
def mouth_w(x,y,s=1,w=6):                                                                  # ω 입
    return p(f'M{x-11*s},{y} Q{x-10*s},{y+8*s} {x-5*s},{y+8*s} Q{x},{y+8*s} {x},{y+1*s} Q{x},{y+8*s} {x+5*s},{y+8*s} Q{x+10*s},{y+8*s} {x+11*s},{y}','none',w)
def zzz(x,y,s=1,c=O,w=6): return f'<g fill="none" {st(w,c)}><path d="M{x},{y} h{14*s} l{-14*s},{15*s} h{14*s}"/><path d="M{x+20*s},{y-20*s} h{9*s} l{-9*s},{10*s} h{9*s}"/></g>'
def steam(x,y,h=34,w=6.5): return p(f'M{x},{y} q-9,-{h/4:.1f} 0,-{h/2:.1f} q9,-{h/4:.1f} 0,-{h:.1f}','none',w)
def wrap(inner,seed=3,wob=3.4,rough=1.1,defs=''):
    # wob = 선이 손그림처럼 살짝 휘는 정도, rough = 가장자리 크레용 거칠기(0 이면 끔)
    r=(f'<feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves="1" seed="{seed+11}" result="n2"/><feDisplacementMap in="a" in2="n2" scale="{rough}" xChannelSelector="G" yChannelSelector="R"/>' if rough else '')
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="960" height="960">
<defs><filter id="wob" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.028" numOctaves="2" seed="{seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="{wob}" xChannelSelector="R" yChannelSelector="G" result="a"/>{r}</filter>{defs}</defs>
<g filter="url(#wob)">{inner}</g></svg>'''
