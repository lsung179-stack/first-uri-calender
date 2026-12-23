# python3 make.py <작업 폴더>
#   <작업 폴더>/pieces.py 의 PIECES(이름→SVG 안쪽 문자열, 이름은 emo_… 또는 st_…)를 그려
#   svg/ → png/(960) → final/(320: 이모지는 그대로 + 흰 테두리 _st, 스티커는 흰 테두리) 와 확인용 시트를 만든다.
#   선택: SEEDS(이름→흔들림 seed), WOB(이름→(wob,rough)), DEFS(추가 <defs> 내용), ORDER(시트 순서)
import os,sys,shutil,subprocess,importlib.util,numpy as np
from PIL import Image,ImageFilter
KIT=os.path.dirname(os.path.abspath(__file__)); D=os.path.abspath(sys.argv[1]); sys.path.insert(0,D); sys.path.insert(1,KIT)
import style
spec=importlib.util.spec_from_file_location('pieces',D+'/pieces.py'); M=importlib.util.module_from_spec(spec); spec.loader.exec_module(M)
P=M.PIECES; SEEDS=getattr(M,'SEEDS',{}); WOB=getattr(M,'WOB',{}); DEFS=getattr(M,'DEFS',''); ORDER=getattr(M,'ORDER',list(P))
for sub in ('svg','png','final'):
    shutil.rmtree(D+'/'+sub,ignore_errors=True); os.makedirs(D+'/'+sub)
for i,(k,v) in enumerate(P.items()):
    wob,rough=WOB.get(k,(3.4,1.1))
    open(f'{D}/svg/{k}.svg','w').write(style.wrap(v,seed=SEEDS.get(k,3+i),wob=wob,rough=rough,defs=DEFS))
subprocess.run(['node',KIT+'/render.js',D+'/svg',D+'/png'],check=True)
def border(im,r=21):
    a=im.split()[3]; d=a.filter(ImageFilter.MaxFilter(2*r+1)).filter(ImageFilter.GaussianBlur(3)); d=d.point(lambda v:0 if v<110 else (255 if v>150 else int((v-110)*255/40)))
    w=Image.new('RGBA',im.size,(255,255,255,0)); w.putalpha(d); return Image.alpha_composite(w,im)
def small(im): return im.resize((320,320),Image.LANCZOS)
# 그린 그대로(자동 확대 없음) — 기존 묶음처럼 캐릭터 크기·자리가 표정마다 같아야 하므로 320 좌표가 곧 결과다.
warn=[]
for n in P:
    im=Image.open(f'{D}/png/{n}.png').convert('RGBA')
    a=np.array(im)[...,3]; ys,xs=np.where(a>8)
    x0,x1,y0,y1=xs.min()/3,xs.max()/3,ys.min()/3,ys.max()/3; lo,hi=(12,308) if n.startswith('emo_') else (20,300)
    fill=max(x1-x0,y1-y0)/320
    msg=f'{n}: 그림 범위 x {x0:.0f}~{x1:.0f}, y {y0:.0f}~{y1:.0f} (차지 {fill:.2f})'
    if x0<lo or y0<lo or x1>hi or y1>hi: msg+=f'  ⚠ 안전 범위 {lo}~{hi} 를 벗어남 — 잘리거나 흰 테두리가 잘린다'
    if fill<0.70: msg+='  ⚠ 너무 작음(기존 묶음은 0.78~0.89)'
    warn.append(msg)
    if n.startswith('emo_'):
        small(im).save(f'{D}/final/{n}.png'); small(border(im)).save(f'{D}/final/{n}_st.png')
    else:
        small(border(im,23)).save(f'{D}/final/{n}.png')
print('\n'.join(warn))
emo=[n for n in ORDER if n.startswith('emo_')]; stk=[n for n in ORDER if n.startswith('st_')]
def sheet(rows,out,bg,cell=320):
    rows=[r for r in rows if r]
    if not rows: return
    Wd=Image.new('RGB',(cell*max(len(r) for r in rows)+40,cell*len(rows)+40),bg)
    for r,row in enumerate(rows):
        for i,f in enumerate(row):
            im=Image.open(f'{D}/final/{f}.png').convert('RGBA')
            if cell!=320: im=im.resize((cell,cell),Image.LANCZOS)
            Wd.paste(im,(20+i*cell,20+r*cell),im)
    Wd.save(out)
sheet([emo,stk],D+'/sheet.png',(246,238,244))                      # 큰 그림(이모지 + 스티커)
sheet([[x+'_st' for x in emo]],D+'/sheet_st.png',(205,190,215))    # 이모지 흰 테두리 판
# 작은 크기 판 — 실제로 쓰이는 크기(달력 반응 28px, 고르는 창 44px, 스토어 72px), 밝은 바탕과 어두운 바탕
allp=emo+stk; sizes=(72,44,28); pad=10
Wd=Image.new('RGB',(pad+len(allp)*(72+pad),2*(sum(sizes)+pad*4)),(255,250,244))
from PIL import ImageDraw
ImageDraw.Draw(Wd).rectangle((0,sum(sizes)+pad*4,Wd.width,Wd.height),fill=(43,38,58))
for half in (0,1):
    y=half*(sum(sizes)+pad*4)+pad
    for s in sizes:
        for i,f in enumerate(allp):
            im=Image.open(f'{D}/final/{f}.png').convert('RGBA').resize((s,s),Image.LANCZOS)
            Wd.paste(im,(pad+i*(72+pad)+(72-s)//2,y),im)
        y+=s+pad
Wd=Wd.resize((Wd.width*2,Wd.height*2),Image.NEAREST); Wd.save(D+'/sheet_small.png')   # 2배로 키워 저장(보기 편하게)
print('ok',len(P),'->',D+'/sheet.png',D+'/sheet_small.png',D+'/sheet_st.png')
