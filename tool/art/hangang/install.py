# python3 install.py <작업 폴더> <저장소 루트>
#   final/*.png(320) 을 용량을 줄여(255색 팔레트 — 색 띠가 생기는 그림은 그대로) 저장소 themes/ 에 넣는다.
#   키·주소는 그대로, 파일만 바꾼다: themes/seoul/emo_<표정>.png · st_<이름>.png (원본 주소),
#   themes/friends/dung_<표정>.png(+ 흰 테두리 _st) · hangang_hg_<이름>.png (화면에 그리는 파일)
import os,sys,numpy as np
from PIL import Image
D=os.path.abspath(sys.argv[1]); R=os.path.abspath(sys.argv[2])
EMO=['like','love','yum','cheer','wow','sleepy']; STK=['ramen','boat','picnic','bike','bridge','cloud']
def put(src,*dsts):
    im=Image.open(src).convert('RGBA'); assert im.size==(320,320),(src,im.size)
    q=im.quantize(colors=255,method=Image.FASTOCTREE,dither=Image.Dither.NONE)
    a=np.asarray(im).astype(float); b=np.asarray(q.convert('RGBA')).astype(float); m=a[...,3]>0
    err=float(np.abs(a[m][:,:3]-b[m][:,:3]).mean()) if m.any() else 0
    out=q if err<2.6 else im          # 부드러운 색 번짐(그러데이션)은 팔레트로 줄이면 띠가 생긴다 — 납작한 색 그림은 2.6 미만
    for d in dsts:
        out.save(d,optimize=True)
    return os.path.getsize(dsts[0]),round(err,2),('P' if out is q else 'RGBA')
tot=0
for e in EMO:
    r=put(f'{D}/final/emo_{e}.png',f'{R}/themes/seoul/emo_{e}.png',f'{R}/themes/friends/dung_{e}.png'); r2=put(f'{D}/final/emo_{e}_st.png',f'{R}/themes/friends/dung_{e}_st.png'); tot+=r[0]*2+r2[0]; print('emo',e,r,r2)
for s in STK:
    r=put(f'{D}/final/st_{s}.png',f'{R}/themes/seoul/st_{s}.png',f'{R}/themes/friends/hangang_hg_{s}.png'); tot+=r[0]*2; print('st',s,r)
print('total KB',tot//1024)
