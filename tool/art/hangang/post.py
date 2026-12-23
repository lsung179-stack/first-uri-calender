import os,sys,numpy as np
from PIL import Image,ImageFilter
D=os.path.dirname(os.path.abspath(__file__)); P=D+'/png/'; F=D+'/final/'; os.makedirs(F,exist_ok=True)
def fit(im,pad=14):
    a=np.array(im)[...,3]; ys,xs=np.where(a>8); im=im.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
    s=min((960-2*pad*3)/im.width,(960-2*pad*3)/im.height); im=im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS)
    c=Image.new('RGBA',(960,960),(0,0,0,0)); c.paste(im,((960-im.width)//2,(960-im.height)//2)); return c
def border(im,r=24):
    a=im.split()[3]; d=a.filter(ImageFilter.MaxFilter(2*r+1)).filter(ImageFilter.GaussianBlur(3)); d=d.point(lambda v:0 if v<110 else (255 if v>150 else int((v-110)*255/40)))
    w=Image.new('RGBA',im.size,(255,255,255,0)); w.putalpha(d); return Image.alpha_composite(w,im)
def small(im): return im.resize((320,320),Image.LANCZOS)
names=sorted(f[:-4] for f in os.listdir(P))
for n in names:
    im=Image.open(P+n+'.png').convert('RGBA')
    if n.startswith('emo_'):
        small(fit(im,14)).save(F+n+'.png',optimize=True)
        small(border(fit(im,36))).save(F+n+'_st.png',optimize=True)
    else:
        small(border(fit(im,36))).save(F+n+'.png',optimize=True)
# 확인용 시트
def sheet(fs,out,bg):
    W=Image.new('RGB',(320*6+40,320*len(fs)+40),bg)
    for r,row in enumerate(fs):
        for i,f in enumerate(row):
            im=Image.open(F+f+'.png'); W.paste(im,(20+i*320,20+r*320),im)
    W.save(out)
e=['emo_like','emo_love','emo_yum','emo_cheer','emo_wow','emo_sleepy']; s=['st_ramen','st_boat','st_picnic','st_bike','st_bridge','st_cloud']
sheet([e,s],D+'/sheet.png',(246,238,244)); sheet([[x+'_st' for x in e]],D+'/sheet_st.png',(205,190,215))
# 용량 줄이기 — 255색 팔레트(다른 묶음 파일과 같은 P 모드)
for f in os.listdir(F):
    if 'bridge' in f: continue   # 노을 배지는 색 띠가 생겨 그대로 둔다
    im=Image.open(F+f).convert('RGBA'); im.quantize(colors=255,method=Image.FASTOCTREE,dither=Image.Dither.NONE).save(F+f,optimize=True)
