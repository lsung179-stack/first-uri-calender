# 한강 노을 이모지(둥둥이 6) + 스티커(6) SVG 생성
import os
OUT=os.path.dirname(os.path.abspath(__file__))+'/svg/'; os.makedirs(OUT,exist_ok=True)
O='#4b332d'; CREAM='#fffaf0'; ORG='#ffa64d'; LAV='#b7a2e6'; PINK='#ff9aa2'; CORAL='#ff8a8f'; YEL='#ffd95a'
def st(w=9,c=O): return f'stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"'
def el(cx,cy,rx,ry,fill,w=9,rot=0,extra=''):
    t=f' transform="rotate({rot} {cx} {cy})"' if rot else ''
    return f'<ellipse cx="{cx}" cy="{cy}" rx="{rx}" ry="{ry}" fill="{fill}" {st(w)}{t} {extra}/>'
def p(d,fill='none',w=9,c=O,extra=''): return f'<path d="{d}" fill="{fill}" {st(w,c)} {extra}/>'
def nostroke(d,fill,extra=''): return f'<path d="{d}" fill="{fill}" {extra}/>'
def line2(d,c,w=7,ow=6): return p(d,'none',w+ow)+p(d,'none',w,c)   # 테두리 있는 선
def sparkle(x,y,r,fill=YEL,w=7):
    k=r*.22
    return p(f'M{x},{y-r} Q{x+k},{y-k} {x+r},{y} Q{x+k},{y+k} {x},{y+r} Q{x-k},{y+k} {x-r},{y} Q{x-k},{y-k} {x},{y-r} Z',fill,w)
def heart(x,y,s,fill=CORAL,w=8):
    return f'<g transform="translate({x} {y}) scale({s})">'+f'<path d="M0,24 C-46,-6 -24,-42 0,-18 C24,-42 46,-6 0,24 Z" fill="{fill}" stroke="{O}" stroke-width="{w/s}" stroke-linejoin="round"/></g>'
# ── 눈·부리 ──
def eye_dot(x,y): return f'<circle cx="{x}" cy="{y}" r="8.5" fill="{O}"/>'
def eye_happy(x,y): return p(f'M{x-11},{y+4} Q{x},{y-11} {x+11},{y+4}','none',7.5)
def eye_sleep(x,y): return p(f'M{x-11},{y-3} Q{x},{y+9} {x+11},{y-3}','none',7.5)
def eye_wink(x,y): return p(f'M{x+9},{y-8} L{x-7},{y} L{x+9},{y+8}','none',7.5)
def eye_spark(x,y): return f'<circle cx="{x}" cy="{y}" r="13" fill="{O}"/><circle cx="{x-4}" cy="{y-5}" r="5" fill="#fff"/><circle cx="{x+5}" cy="{y+5}" r="2.4" fill="#fff"/>'
def beak(): return el(160,151,25,14.5,ORG,8)+p('M143,151 Q160,159 177,151','none',5)
def beak_open(): return el(160,153,25,18,ORG,8)+f'<ellipse cx="160" cy="157" rx="14" ry="9" fill="#b9483c"/>'+nostroke('M150,161 Q160,154 170,161 Q160,168 150,161 Z','#ff8f8f')
def beak_o(): return el(160,153,15,14,ORG,8)+f'<ellipse cx="160" cy="154" rx="6" ry="6.5" fill="#b9483c"/>'
def cheeks(): return f'<g stroke="{PINK}" stroke-width="6.5" stroke-linecap="round"><path d="M84,153 l9,-6"/><path d="M97,157 l9,-6"/><path d="M214,151 l9,6"/><path d="M227,147 l9,6"/></g>'
def tuft(): return p('M158,56 Q146,38 160,28','none',8)+p('M162,56 Q172,36 188,42','none',8)
def scarf(tail=True):
    s=p('M92,196 Q160,252 228,196 Q238,208 228,217 Q160,268 92,217 Q82,208 92,196 Z',LAV)
    if tail: s+=p('M198,226 Q212,244 206,266 Q220,272 232,262 Q236,238 220,216 Z',LAV)
    return s
def feet(): return el(131,285,22,11.5,ORG)+el(189,285,22,11.5,ORG)
def body(): return el(160,236,64,52,CREAM)
def wingL(rot=18,cx=98,cy=234): return el(cx,cy,17,29,CREAM,9,rot)
def wingR(rot=-18,cx=222,cy=234): return el(cx,cy,17,29,CREAM,9,rot)
def head(): return el(160,132,92,79,CREAM)
def duck(eyes, bk, wl=None, wr=None, ft=True, mid='', pre='', sc=True, tail=True):
    return (pre+(feet() if ft else '')+body()+(wl if wl is not None else wingL())+(wr if wr is not None else wingR())+mid
            +(scarf(tail) if sc else '')+head()+tuft()+eyes+bk+cheeks())
def wrap(inner,seed=3,scale=4.2):
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320" width="960" height="960">
<defs><filter id="wob" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="{seed}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="{scale}" xChannelSelector="R" yChannelSelector="G"/></filter>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a996e8"/><stop offset=".45" stop-color="#f6a2c0"/><stop offset=".78" stop-color="#ffc38e"/><stop offset="1" stop-color="#ffd9a0"/></linearGradient>
<linearGradient id="water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7aebc"/><stop offset="1" stop-color="#9a8ada"/></linearGradient>
<clipPath id="badge"><circle cx="160" cy="160" r="126"/></clipPath>
<clipPath id="mat"><path d="M34,204 L190,150 L290,214 L132,272 Z"/></clipPath>
</defs><g filter="url(#wob)">{inner}</g></svg>'''
E={}
# 1 좋아요
E['like']=f'<g transform="translate(-16 4)">'+duck(eye_dot(120,127)+eye_wink(201,127),beak(),wr=el(240,196,17,31,CREAM,9,-52))+'</g>'+sparkle(270,82,25)
# 2 좋아해
E['love']=(f'<g transform="translate(0 -6)">'+feet()+body()+scarf(False)+head()+tuft()+eye_happy(120,128)+eye_happy(200,128)+beak()+cheeks()
  +heart(160,246,1.72)+el(100,238,16,26,CREAM,9,-40)+el(220,238,16,26,CREAM,9,40)+'</g>'+heart(268,86,.62,'#ff9aa8',6.5)+heart(238,46,.4,'#ffb3bd',6))
# 3 냠냠(한강 라면)
bowl=(p('M84,236 L236,236 L218,292 Q160,304 102,292 Z','#dfe4ec')
  +f'<g stroke="#aeb7c9" stroke-width="4.5" stroke-linecap="round"><path d="M116,254 l5,34"/><path d="M146,256 l2,38"/><path d="M176,256 l-2,38"/><path d="M204,254 l-5,34"/></g>'
  +el(160,236,78,16,'#f5f7fb')+el(160,234,60,10,'#ffdc78',6))
E['yum']=(f'<g transform="translate(0 -22)">'+duck(eye_happy(120,128)+eye_happy(200,128),beak(),ft=False,wr='',mid='')+'</g>'
  +line2('M150,222 Q144,188 154,146','#ffdc78',7,6)+line2('M170,222 Q176,188 166,146','#ffdc78',7,6)
  +bowl+line2('M246,108 L176,148','#c99563',6,6)+line2('M256,122 L182,156','#c99563',6,6)+el(236,150,17,26,CREAM,9,-58)
  +p('M62,120 q-11,-13 0,-26 q11,-13 0,-26','none',6.5)+p('M36,138 q-8,-10 0,-20','none',6.5))
# 4 짠
can=(f'<g transform="rotate(14 250 110)">'+f'<rect x="228" y="76" width="44" height="66" rx="9" fill="#ff8f7a" {st(9)}/>'
  +nostroke('M232.5,98 h35 v18 h-35 Z','#fff1dc')+el(250,78,20,6,'#e9edf3',7)+'</g>')
E['cheer']=(f'<g transform="translate(-14 6)">'+duck(eye_happy(120,128)+eye_happy(200,128),beak_open(),wr='')+'</g>'+can+el(226,192,17,34,CREAM,9,-38)
  +f'<g stroke="#ffb02e" stroke-width="7.5" stroke-linecap="round"><path d="M286,58 l12,-14"/><path d="M296,84 l18,-4"/><path d="M262,50 l2,-18"/></g>')
# 5 우와(노을)
cloud=lambda x,y,s,f:f'<g transform="translate({x} {y}) scale({s})">'+f'<path d="M-58,20 Q-74,20 -72,4 Q-70,-12 -52,-10 Q-48,-34 -22,-30 Q-6,-50 18,-34 Q44,-40 50,-14 Q74,-12 72,6 Q70,20 54,20 Z" fill="{f}" stroke="{O}" stroke-width="{9/s}" stroke-linejoin="round"/></g>'
E['wow']=(f'<circle cx="212" cy="112" r="80" fill="#ffbd62" {st(9)}/>'+f'<circle cx="212" cy="112" r="58" fill="#ffd27c"/>'
  +cloud(262,186,.78,'#ffd3dc')
  +f'<g transform="translate(-28 14) scale(.96)">'+duck(eye_spark(120,127)+eye_spark(200,127),beak_o())+'</g>'+sparkle(50,60,17))
# 6 잘자
moon=p('M262,34 A44,44 0 1 0 296,104 A34,34 0 1 1 262,34 Z',YEL,8)
ring_back=el(160,264,112,38,'#ffb39c')
ring_front=(p('M48,264 A112,38 0 0 0 272,264 A112,9 0 0 1 48,264 Z','#ffb39c')
  +nostroke('M82,277 L74,292 Q94,299 116,301 L118,281 Q98,280 82,277 Z','#fff1dc')+nostroke('M238,277 L246,292 Q226,299 204,301 L202,281 Q222,280 238,277 Z','#fff1dc')
  +p('M48,264 A112,38 0 0 0 272,264 A112,9 0 0 1 48,264 Z','none'))
E['sleepy']=(moon+sparkle(196,36,12,YEL,6)+sparkle(292,150,10,YEL,6)
  +f'<g transform="rotate(-5 160 200) translate(-6 2)">'+ring_back+body()+wingL(30)+wingR(-30)+scarf(False)+head()+tuft()+eye_sleep(120,130)+eye_sleep(200,130)+beak()+cheeks()+ring_front+'</g>'
  +f'<g fill="none" stroke="#8fb0ee" stroke-width="7" stroke-linecap="round"><path d="M14,300 q10,-8 20,0"/><path d="M286,304 q10,-8 20,0"/></g>')
S={}
# 스티커 1 한강 라면
S['ramen']=(p('M112,96 q-12,-14 0,-28 q12,-14 0,-28','none',7)+p('M160,84 q-12,-14 0,-28 q12,-14 0,-28','none',7)+p('M70,112 q-9,-11 0,-22','none',7)
  +p('M48,172 L272,172 L246,266 Q160,286 74,266 Z','#e8ecf3')
  +f'<g stroke="#bcc5d6" stroke-width="5" stroke-linecap="round"><path d="M86,200 l8,60"/><path d="M122,204 l5,68"/><path d="M160,206 v70"/><path d="M198,204 l-5,68"/><path d="M234,200 l-8,60"/></g>'
  +el(160,172,114,27,'#f5f7fb')+el(160,170,94,18,'#ff9455',7)
  +p('M78,166 Q82,138 114,142 Q126,118 156,130 Q178,112 204,132 Q234,128 242,164 Q216,187 160,187 Q102,187 78,166 Z','#ffdf80',7)
  +f'<g fill="none" stroke="#d39a3c" stroke-width="4.5" stroke-linecap="round"><path d="M100,160 q10,-10 22,-2 t22,0"/><path d="M128,142 q10,-10 22,-2 t22,0"/><path d="M150,172 q10,-10 22,-2 t22,0"/><path d="M108,176 q10,-8 22,-2"/></g>'
  +el(206,152,28,19,'#fffdf6',7)+f'<circle cx="206" cy="150" r="11.5" fill="#ffb52e"/>'
  +f'<g fill="#7fcf86" stroke="{O}" stroke-width="4"><circle cx="104" cy="150" r="7"/><circle cx="142" cy="158" r="6.5"/><circle cx="170" cy="140" r="6.5"/></g>'
  +line2('M286,70 L150,160','#c99563',8,7)+line2('M300,92 L166,172','#c99563',8,7))
# 스티커 2 오리배
S['boat']=(p('M30,262 q21,-17 42,0 t42,0 t42,0 t42,0 t42,0 t42,0 L288,286 Q160,304 34,286 Z','#a9c4f7')
  +p('M268,214 Q298,202 290,176 Q272,190 252,198 Z',CREAM)
  +line2('M138,198 L138,122','#e9a16b',7,7)+line2('M244,198 L244,122','#e9a16b',7,7)
  +p('M50,236 Q50,198 96,198 L250,198 Q274,198 270,222 Q262,266 218,266 L98,266 Q54,266 50,236 Z',CREAM)
  +el(42,134,24,12,ORG)+p('M62,214 L62,150 L114,150 L118,214 Z',CREAM)+f'<rect x="68" y="186" width="44" height="34" fill="{CREAM}"/>'
  +f'<circle cx="88" cy="124" r="42" fill="{CREAM}" {st(9)}/>'+f'<rect x="70" y="150" width="38" height="20" fill="{CREAM}"/>'
  +p('M84,84 Q76,68 88,60','none',7.5)+p('M88,84 Q96,66 110,72','none',7.5)
  +f'<circle cx="76" cy="118" r="7.5" fill="{O}"/>'+f'<g stroke="{PINK}" stroke-width="6" stroke-linecap="round"><path d="M92,140 l8,-5"/><path d="M104,143 l8,-5"/></g>'
  +p('M112,122 Q190,80 270,122 Q274,138 262,138 L122,138 Q108,138 112,122 Z','#ff9382')+nostroke('M150,104 Q160,100 170,97 L174,134 L156,134 Z','#fff1dc')+nostroke('M210,97 Q222,100 232,105 L226,134 L208,134 Z','#fff1dc')
  +p('M112,122 Q190,80 270,122 Q274,138 262,138 L122,138 Q108,138 112,122 Z','none')
  +f'<path d="M128,236 H246" stroke="{LAV}" stroke-width="12" stroke-linecap="round"/>'
  +p('M30,262 q21,-17 42,0 t42,0 t42,0 t42,0 t42,0 t42,0 L288,286 Q160,304 34,286 Z','#a9c4f7')
  +f'<g fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"><path d="M70,282 q10,-7 20,0"/><path d="M190,284 q10,-7 20,0"/></g>')
# 스티커 3 돗자리 치킨
ging=''.join(f'<path d="M{20+i*30},130 l150,150" stroke="#ff8fa3" stroke-width="14" opacity=".42"/>' for i in range(-4,9))+''.join(f'<path d="M{-40+i*30},330 l190,-190" stroke="#ff8fa3" stroke-width="14" opacity=".42"/>' for i in range(0,11))
bucket=(p('M84,120 L160,120 L150,214 L94,214 Z','#fffdf6')+nostroke('M99,124 h12 l-1,86 h-9 Z','#f0635a')+nostroke('M123,124 h12 l-1,86 h-10 Z','#f0635a')+nostroke('M146,124 h10 l-9,86 h-3 Z','#f0635a')
  +p('M84,120 L160,120 L150,214 L94,214 Z','none'))
drum=lambda x,y,r:f'<g transform="translate({x} {y}) rotate({r})">'+f'<path d="M0,10 L0,-22" stroke="{O}" stroke-width="15" stroke-linecap="round"/><path d="M0,10 L0,-22" stroke="#fff6e4" stroke-width="7" stroke-linecap="round"/>'+f'<ellipse cx="0" cy="-34" rx="19" ry="23" fill="#eea044" stroke="{O}" stroke-width="8"/>'+f'<path d="M-7,-42 q6,-7 13,0" fill="none" stroke="#c97a22" stroke-width="4" stroke-linecap="round"/></g>'
canf=lambda x,y,c:f'<rect x="{x}" y="{y}" width="34" height="54" rx="8" fill="{c}" {st(8)}/>'+nostroke(f'M{x+4},{y+20} h26 v13 h-26 Z','#fff1dc')+el(x+17,y+3,15,5,'#e9edf3',6)
S['picnic']=(p('M34,204 L190,150 L290,214 L132,272 Z','#fff1ec')+f'<g clip-path="url(#mat)">{ging}</g>'+p('M34,204 L190,150 L290,214 L132,272 Z','none')
  +drum(104,128,-24)+drum(142,122,18)+drum(124,116,-2)+bucket
  +canf(186,150,LAV)+canf(226,170,'#ffb36b'))
# 스티커 4 자전거
def tube(d,c=LAV): return p(d,'none',17)+p(d,'none',8.5,c)
wheel=lambda x:f'<circle cx="{x}" cy="218" r="50" fill="#fff8ec" {st(10)}/><circle cx="{x}" cy="218" r="37" fill="none" stroke="#c9bfe0" stroke-width="3"/>'+''.join(f'<path d="M{x},218 l{37*__import__("math").cos(a*0.785):.1f},{37*__import__("math").sin(a*0.785):.1f}" stroke="#c9bfe0" stroke-width="3"/>' for a in range(8))+f'<circle cx="{x}" cy="218" r="7" fill="{O}"/>'
S['bike']=(wheel(88)+wheel(232)
  +tube('M88,218 L150,218')+tube('M88,218 L128,150')+tube('M150,218 L128,150')+tube('M128,150 L204,144')+tube('M150,218 L204,144')+tube('M232,218 L204,144')
  +tube('M204,144 L198,112','#8f7bd0')+p('M198,110 Q186,100 170,106','none',9)
  +tube('M128,150 L124,134','#8f7bd0')+el(120,128,25,10,'#b9794d',8)
  +f'<circle cx="150" cy="218" r="11" fill="{YEL}" {st(7)}/>'+p('M150,218 L166,236','none',8)+p('M158,238 L176,236','none',8)
  +p('M214,96 L268,96 L258,146 L224,146 Z','#efc27e')+f'<g stroke="#c58f44" stroke-width="4" stroke-linecap="round"><path d="M228,100 l4,42"/><path d="M241,100 v42"/><path d="M254,100 l-4,42"/><path d="M219,120 h44"/></g>'+p('M214,96 L268,96 L258,146 L224,146 Z','none')
  +f'<g stroke="{O}" stroke-width="6.5"><circle cx="226" cy="84" r="14" fill="#ff9aa8"/><circle cx="254" cy="80" r="14" fill="{YEL}"/><circle cx="240" cy="66" r="14" fill="#fff"/></g>'
  +f'<g fill="{ORG}"><circle cx="226" cy="84" r="4.5"/><circle cx="254" cy="80" r="4.5"/><circle cx="240" cy="66" r="4.5"/></g>')
# 스티커 5 노을 철교(배지)
sky=(f'<g clip-path="url(#badge)"><rect x="20" y="20" width="280" height="190" fill="url(#sky)"/>'
  +f'<circle cx="112" cy="190" r="52" fill="#ffe7a8" opacity=".55"/><circle cx="112" cy="190" r="34" fill="#fff3c4"/>'
  +f'<path d="M24,84 q30,-14 62,-4 q22,-12 46,0" fill="none" stroke="#ffd3e0" stroke-width="9" stroke-linecap="round" opacity=".8"/><path d="M196,62 q26,-12 52,-2 q16,-8 34,0" fill="none" stroke="#ffd3e0" stroke-width="8" stroke-linecap="round" opacity=".7"/>'
  +f'<g fill="#8d78cc"><rect x="150" y="168" width="22" height="42"/><rect x="176" y="150" width="20" height="60"/><rect x="200" y="172" width="26" height="38"/><path d="M236,210 L240,96 Q244,84 248,96 L254,210 Z"/><rect x="260" y="160" width="20" height="50"/><rect x="284" y="176" width="20" height="34"/><rect x="24" y="178" width="24" height="32"/><rect x="52" y="164" width="18" height="46"/></g>'
  +f'<rect x="20" y="208" width="280" height="100" fill="url(#water)"/>'
  +f'<g stroke="#fff3c4" stroke-width="5" stroke-linecap="round" opacity=".9"><path d="M92,224 h40"/><path d="M100,238 h26"/><path d="M106,252 h14"/></g>'
  +f'<g fill="#4b3a6e"><rect x="52" y="214" width="14" height="50"/><rect x="153" y="214" width="14" height="60"/><rect x="254" y="214" width="14" height="50"/></g>'
  +f'<rect x="78" y="186" width="164" height="24" rx="9" fill="#fff8ec" stroke="#4b3a6e" stroke-width="4"/><rect x="78" y="200" width="164" height="6" fill="#ff8a8f"/>'
  +''.join(f'<rect x="{90+i*24}" y="191" width="15" height="8" rx="2" fill="#ffd95a"/>' for i in range(6))
  +f'<g fill="none" stroke="#4b3a6e" stroke-width="7" stroke-linecap="round"><path d="M20,212 H300"/><path d="M60,212 Q110,142 160,212"/><path d="M160,212 Q210,142 260,212"/></g>'
  +f'<g stroke="#4b3a6e" stroke-width="4"><path d="M85,212 V186"/><path d="M110,212 V177"/><path d="M135,212 V186"/><path d="M185,212 V186"/><path d="M210,212 V177"/><path d="M235,212 V186"/></g></g>')
S['bridge']=sky+f'<circle cx="160" cy="160" r="119" fill="none" stroke="#ffe3a0" stroke-width="3.5"/>'+f'<circle cx="160" cy="160" r="127" fill="none" {st(10)}/>'
# 스티커 6 노을 구름
S['cloud']=(f'<g stroke="#ffb02e" stroke-width="8" stroke-linecap="round"><path d="M176,36 v-18"/><path d="M108,62 l-14,-12"/><path d="M244,62 l14,-12"/><path d="M82,118 h-18"/><path d="M270,118 h18"/></g>'
  +f'<circle cx="176" cy="128" r="66" fill="#ffb45e" {st(9)}/><circle cx="176" cy="128" r="46" fill="#ffca7a"/>'
  +cloud(150,212,1.52,'#ffd3dc')+nostroke('M70,222 Q150,206 236,222 Q150,236 70,222 Z','#ffe7ec')
  +cloud(250,150,.5,'#fff3f5')+sparkle(52,150,15)+sparkle(286,222,11,YEL,6))
for k,v in E.items(): open(OUT+'emo_'+k+'.svg','w').write(wrap(v,seed=3+len(k)))
for k,v in S.items(): open(OUT+'st_'+k+'.svg','w').write(wrap(v,seed=7+len(k)))
print('ok',len(E),len(S))
