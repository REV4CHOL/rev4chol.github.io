# The bear for ABOUT's film: python scripts/teddy/film.py  ->  public/content/film/teddy.png and src/about/film/teddy-sheet.json
# (owner, 2026-12-31: "the bear is moving and playing at the BASE of the antenna, and GOD's metal head"). Nothing of him is drawn anew: these are the very
# frames he has on WORK (acts.py), before they are grown there, and his six acts for the roof alone (roof.py). A px of the sheet is the number of a colour, so that
# he costs the card a quarter of a picture.
# EVERY FRAME IS TAKEN APART into its separate shapes (dots that hang together), and each look is on the sheet once, however often and wherever it is seen: he himself
# is the same in many frames while something small goes round him. That is how all of it stays within one sheet of 1024 x 2048.
import json, os, sys, zlib
from multiprocessing import Pool
from acts import *
from roof import ROOF, RX, RG
SIDE,TALL_,JSON_=1024,2048,25000
# what is taken of each act of WORK's, by its own frames; `hug` comes in three layers, so that his little cube can stand between them
TAKE={'waddle':range(10),'waddle.b':range(10),'run':range(6),'run.b':range(6),'down':range(6),'up':range(5),'peek':range(56),'wave':range(60),'roll':range(72),'doze':range(90),'reach':range(20),'giggle':range(24),'hug':range(48)}
# dots this near to each other are one shape. A px of the smallest he is seen takes in dots 5 apart (teddy-shaders.ts): cut farther apart than that, no px of WORK's acts meets other dots than uncut
# (that a look lies elsewhere on the sheet after a new run moves a few px at his edges by a rounding, no more).
# His things on the roof may be parted closer: a few px of theirs share their colours with a neighbour less
NEAR,NEAR_ROOF=5,3
# ...and a long thin thing (a string, a ring) is mostly air: it is cut into shorter ones, each with LAP dots of its neighbour, so that no px falls between two
LAP,WORTH=3,130
# acts whose things hold each picture for two frames (never he himself): the kite and its string look different in every one
SLOW=('kite',)
# the black line where it does not stand against the air (his arms before his tummy, a cut): the same black under another number, for only the line against the air burns in the hole's light
INNER=INK[:3]+(254,)
def dots(im):
    b=im.getbbox(); p=im.load(); return {(x,y):p[x,y] for y in range(b[1],b[3]) for x in range(b[0],b[2]) if p[x,y][3]} if b else {}
def box(g): xs=[x for x,_ in g]; ys=[y for _,y in g]; return min(xs),min(ys),max(xs)+1,max(ys)+1
def size(g): b=box(g); return (b[2]-b[0])*(b[3]-b[1])
def shapes(g,near):
    left=dict.fromkeys(g); out=[]; by=[(i,j) for i in range(-near,near+1) for j in range(-near,near+1) if i or j]
    while left:
        s=next(iter(left)); del left[s]; st=[s]; o=[s]
        while st:
            x,y=st.pop()
            for i,j in by:
                q=(x+i,y+j)
                if q in left: del left[q]; st.append(q); o.append(q)
        out.append({q:g[q] for q in o})
    return out
def shorter(g):
    if len(g)>.45*size(g): return [g]
    b=box(g); best=(size(g)-WORTH,)
    for r in (0,1):
        for c in range(b[r]+LAP+1,b[r+2]-LAP,2):
            two=[{q:v for q,v in g.items() if q[r]<c+LAP},{q:v for q,v in g.items() if q[r]>=c-LAP}]
            if all(two) and (s:=size(two[0])+size(two[1]))<best[0]: best=(s,two)
    return [g] if len(best)<2 else shorter(best[1][0])+shorter(best[1][1])
def trimmed(g,at): b=box(g); im=Image.new('RGBA',(b[2]-b[0],b[3]-b[1])); im.putdata([g.get((x,y),(0,0,0,0)) for y in range(b[1],b[3]) for x in range(b[0],b[2])]); return (*im.size,im.tobytes(),b[0]-at[0],b[1]-at[1])     # (its place: dots from the ground under him)
def hugged(n):
    """the hug as on WORK, with the head apart from the body: the body is behind the mast, the head and the arms are before it"""
    U,_,O=CLIPS['hug'][0](n); q=(n//5)%2 if n>8 else 0; none=lambda T,x,y:None; bare=card(); nobody=(Image.new('RGBA',(1,1)),(0,0))
    sit(bare,X,G,'front',arms=(none,none),squash=2*q,h=nobody); a,b=U.im.load(),bare.im.load(); H=card()
    for y in range(170):
        for x in range(200):
            if a[x,y]!=b[x,y]: H.im.putpixel((x,y),a[x,y])
    return bare.im,H.im,O.im
himself=lambda g:len(g)>3000
FUR={L,A,M,C,B,DEEP}
his=lambda g:himself(g) or sum(v in FUR for v in g.values())>len(g)/3                # (he, or his arms on a card of their own)
def roofed(k,n):
    """a frame of the roof's own acts, card by card from behind: its shapes, the black line marked where it is not against the air"""
    P=ROOF[k][0](n); assert sorted(P.parts)==['arm','arm','head','leg','leg'],(k,n,P.parts); cards=[dots(c) for c in P.cards]; me=next(i for i,c in enumerate(cards) if any(map(himself,shapes(c,NEAR_ROOF))))
    if k in SLOW: was=ROOF[k][0](n-n%2).cards; cards=[c if i==me else dots(was[i]) for i,c in enumerate(cards)]
    out=[]; under=set()
    for i,c in enumerate(cards):
        under=(under if i>me else set())|set(c); mine=[]
        for g in shapes(c,NEAR_ROOF):
            for s in [g] if himself(g) else shorter(g):
                airs=lambda x,y:[q for a,b in N4 if (q:=(x+a,y+b)) not in s]
                mine.append((*trimmed({q:INNER if v==INK and (o:=airs(*q)) and all(z in under for z in o) else v for q,v in s.items()},(RX,RG)),not his(g)))
        out.append(mine)
    return out
def one(a):
    k,n=a
    if k in ROOF: return a,roofed(k,n)
    if k=='hug': ims=hugged(n)
    else: P=CLIPS[k][0](n); assert sorted(P.parts)==['arm','arm','head','leg','leg'],(k,n,P.parts); ims=[P.im]
    return a,[[(*trimmed(g,(X,G)),False) for g in shapes(dots(i),NEAR)] for i in ims]
def packed(sizes):
    """every look a place of its own, no dot of the sheet between them: the largest first, each into the free room it fits closest (`free`: every room that is still empty, as large as it goes)"""
    free=[(0,0,SIDE,TALL_*2)]; at={}
    for q in sorted(sizes,key=lambda q:(-max(q[1],q[0]),-q[1],-q[0],q[2])):
        w,h=q[:2]; _,x,y=min((y+h if h>40 else min(W-w,H-h)+(y+h)//256*1000,x,y) for x,y,W,H in free if w<=W and h<=H); at[q]=(x,y); new=[]
        for r in free:
            X_,Y_,W,H=r
            if x>=X_+W or x+w<=X_ or y>=Y_+H or y+h<=Y_: new.append(r); continue
            if x>X_: new.append((X_,Y_,x-X_,H))
            if x+w<X_+W: new.append((x+w,Y_,X_+W-x-w,H))
            if y>Y_: new.append((X_,Y_,W,y-Y_))
            if y+h<Y_+H: new.append((X_,y+h,W,Y_+H-y-h))
        new=sorted(set(new),key=lambda r:-r[2]*r[3]); free=[]
        for r in new:
            if not any(r[0]>=o[0] and r[1]>=o[1] and r[0]+r[2]<=o[0]+o[2] and r[1]+r[3]<=o[1]+o[3] for o in free): free.append(r)
    return at,max(y+q[1] for q,(_,y) in at.items())
def main():
    out=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'../..'); jobs=[(k,n) for k,r in TAKE.items() for n in r]+[(k,n) for k,(_,N) in ROOF.items() for n in range(N)]
    with Pool(min(6,os.cpu_count() or 4)) as po: got=dict(po.map(one,jobs,4))
    # (`looks`: what is on the sheet, from `things` on what he holds and what flies about him on the roof; `pics`: a look at a place; a frame: its pics, -1 between two cards of it)
    seen=dict.fromkeys((*q[:3],q[5]) for j in jobs for c in got[j] for q in c); looks={q:i for i,q in enumerate(sorted(seen,key=lambda q:q[3]))}; things=sum(not q[3] for q in looks); pics={}; clips={}
    for k,n in jobs:
        f=[]
        for i,c in enumerate(got[k,n]): f+=[-1]*(i>0)+[pics.setdefault((looks[*q[:3],q[5]],*q[3:5]),len(pics)) for q in sorted(c,key=lambda q:(-q[0]*q[1],q[3:]))]
        clips.setdefault(k,[]).append(f)
    at,tall=packed(looks); sheet=Image.new('RGBA',(SIDE,tall)); most=max(sum(i>=0 for i in f) for v in clips.values() for f in v)
    for q,p in at.items(): sheet.paste(Image.frombytes('RGBA',q[:2],q[2]),p)
    cols=[c for _,c in sheet.getcolors(1<<20) if c[3]]; cols.sort(key=lambda c:(c!=INK,sum(c[:3]),c)); ix={c:i+1 for i,c in enumerate(cols)}
    raw=sheet.tobytes(); flat=Image.frombytes('L',sheet.size,bytes(ix.get(tuple(raw[i:i+4]),0)*4+2 for i in range(0,len(raw),4)))
    # (in the middle of its four, and as RGB: a browser that turns a grey picture into its own colours moves a value by one or two, and he would lose his outline)
    flat=Image.merge('RGB',(flat,)*3); row=lambda v:json.dumps(v,separators=(',',':'))
    said='{"size":%s,\n"things":%d,\n"ink":%s,\n"looks":%s,\n"pics":%s,\n"clips":{\n%s\n}}\n'%(row(list(flat.size)),things,row([''.join('%02x'%v for v in c[:3]) for c in cols]),row([v for q in looks for v in (*at[q],*q[:2])]),row([v for q in pics for v in q]),',\n'.join('"%s":%s'%(k,row([f if len(f)>1 else f[0] for f in v])) for k,v in clips.items()))
    small=len(zlib.compress(said.encode(),9)); print(flat.size,f'{sum(q[0]*q[1] for q in looks)/SIDE/tall:.1%} of it taken,',len(looks),'looks,',len(pics),'pics, at most',most,'in a frame,',len(cols),'colours; json',len(said),'bytes,',small,'packed')
    assert tall<=TALL_ and len(cols)<64 and small<JSON_,'too much for one sheet: see SLOW, WORTH and NEAR_ROOF'
    p=os.path.join(out,'public/content/film/teddy.png'); flat.save(p,optimize=True); print(p,os.path.getsize(p),'bytes')
    with open(os.path.join(out,'src/about/film/teddy-sheet.json'),'w',encoding='utf8',newline='\n') as f: f.write(said)
if __name__=='__main__': main()
