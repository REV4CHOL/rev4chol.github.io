# The bear for ABOUT's film: python scripts/teddy/film.py  ->  public/content/film/teddy.png and src/about/film/teddy-sheet.json
# (owner, 2026-12-31: "the bear is moving and playing at the BASE of the antenna, and GOD's metal head"). Nothing of him is drawn anew: these are the very
# frames he has on WORK (acts.py), before they are grown there, each trimmed and kept once. A px of the sheet is the number of a colour, so that
# he costs the card a quarter of a picture.
import json, os, sys
from multiprocessing import Pool
from acts import *
SIDE=1024
# what is taken of each act, by its own frames; `hug` comes in three layers, so that the mast can stand between them
TAKE={'waddle':range(10),'waddle.b':range(10),'run':range(6),'run.b':range(6),'down':range(6),'up':range(5),'peek':range(56),'wave':range(60),'roll':range(72),'doze':range(90),'reach':range(20),'giggle':range(24),'hug':range(48)}
def trimmed(im):
    b=im.getbbox()
    return None if not b else (b[2]-b[0],b[3]-b[1],im.crop(b).tobytes(),b[0]-X,b[1]-G)                            # (its place: dots from the ground under him)
def hugged(n):
    """the hug as on WORK, with the head apart from the body: the body is behind the mast, the head and the arms are before it"""
    U,_,O=CLIPS['hug'][0](n); q=(n//5)%2 if n>8 else 0; none=lambda T,x,y:None; bare=card(); nobody=(Image.new('RGBA',(1,1)),(0,0))
    sit(bare,X,G,'front',arms=(none,none),squash=2*q,h=nobody); a,b=U.im.load(),bare.im.load(); H=card()
    for y in range(170):
        for x in range(200):
            if a[x,y]!=b[x,y]: H.im.putpixel((x,y),a[x,y])
    return bare.im,H.im,O.im
def one(a):
    k,n=a
    if k=='hug': return a,[trimmed(i) for i in hugged(n)]
    P=CLIPS[k][0](n); assert sorted(P.parts)==['arm','arm','head','leg','leg'],(k,n,P.parts); return a,[trimmed(P.im)]
def main():
    out=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'../..'); jobs=[(k,n) for k,r in TAKE.items() for n in r]
    with Pool(min(6,os.cpu_count() or 4)) as po: got=dict(po.map(one,jobs,8))
    pics={}; clips={}
    for k,n in jobs: clips.setdefault(k,[]).append([-1 if q is None else pics.setdefault(q,len(pics)) for q in got[k,n]])
    # (one picture of the same look at two places is on the sheet once)
    looks={}; [looks.setdefault(q[:3],None) for q in pics]; at={}; x=y=row=0
    for q in sorted(looks,key=lambda q:(-q[1],-q[0])):
        if x+q[0]+1>SIDE: x,y,row=0,y+row+1,0
        at[q]=(x,y); x+=q[0]+1; row=max(row,q[1])
    sheet=Image.new('RGBA',(SIDE,y+row))
    for q,p in at.items(): sheet.paste(Image.frombytes('RGBA',q[:2],q[2]),p)
    cols=[c for _,c in sheet.getcolors(1<<20) if c[3]]; assert len(cols)<64,len(cols); cols.sort(key=lambda c:(c!=INK,sum(c[:3]))); ix={c:i+1 for i,c in enumerate(cols)}
    raw=sheet.tobytes(); flat=Image.frombytes('L',sheet.size,bytes(ix.get(tuple(raw[i:i+4]),0)*4+2 for i in range(0,len(raw),4)))
    # (in the middle of its four, and as RGB: a browser that turns a grey picture into its own colours moves a value by one or two, and he would lose his outline)
    flat=Image.merge('RGB',(flat,)*3)
    p=os.path.join(out,'public/content/film/teddy.png'); flat.save(p,optimize=True); print(p,flat.size,len(looks),'looks',os.path.getsize(p),'bytes',len(cols),'colours')
    with open(os.path.join(out,'src/about/film/teddy-sheet.json'),'w',encoding='utf8',newline='\n') as f:
        f.write('{"size":%s,\n"ink":%s,\n"pics":%s,\n"clips":{\n%s\n}}\n'%(json.dumps(list(flat.size)),json.dumps([''.join('%02x'%v for v in c[:3]) for c in cols]),json.dumps([[*at[q[:3]],q[0],q[1],q[3],q[4]] for q in pics],separators=(',',':')),
            ',\n'.join('"%s":%s'%(k,json.dumps([f if len(f)>1 else f[0] for f in v],separators=(',',':'))) for k,v in clips.items())))
if __name__=='__main__': main()
