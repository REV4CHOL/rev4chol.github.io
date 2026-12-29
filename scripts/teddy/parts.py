# The approved bear taken apart into pieces that can be posed. Nothing is redrawn here: heads, bow, arms and bodies are the stills' own pixels.
from PIL import Image
import math, os
hx=lambda s:tuple(int(s[i:i+2],16) for i in (1,3,5))+(255,)
INK=(6,6,6,255); L,A,M,C,B,DEEP=map(hx,('#fff7e4','#f8ecce','#efdfbb','#e4d0a8','#cfb48a','#c2a47a'))
K1,K2,K3,W=map(hx,('#15161f','#2b2d3b','#565a72','#ffffff')); INKS=hx('#4d3038')
BAY=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]; N4=((1,0),(-1,0),(0,1),(0,-1)); N8=N4+((1,1),(1,-1),(-1,1),(-1,-1))
def tone(v,x,y,steps,wide=.13):
    t=v+(BAY[y%4][x%4]/16-.5)*wide
    for lim,c in steps:
        if t<lim: return c
    return steps[-1][1]
class Pic:
    # parts: what of him has been drawn on this card, a word a limb: the bake counts them (he once had three arms at the lake)
    head=None                                                                     # (where his head is on this card, once it is on)
    def __init__(s,w=132,h=134,im=None): s.im=im or Image.new('RGBA',(w,h),(0,0,0,0)); s.w,s.h=s.im.size; s.p=s.im.load(); s.parts=[]
    def ell(s,cx,cy,rx,ry,deg=0,n=2.0):
        t=math.radians(deg); c,q=math.cos(t),math.sin(t); R=int(max(rx,ry)*1.5)+2; out=set()
        for y in range(max(0,int(cy)-R),min(s.h,int(cy)+R)):
            for x in range(max(0,int(cx)-R),min(s.w,int(cx)+R)):
                dx,dy=x+.5-cx,y+.5-cy; a,b=(dx*c+dy*q)/rx,(-dx*q+dy*c)/ry
                if abs(a)**n+abs(b)**n<=1: out.add((x,y))
        return out
    def put(s,area,col,line=True,keep=()):
        if line:
            for x,y in area:
                for a,b in N4:
                    q=(x+a,y+b)
                    if q not in area and 0<=q[0]<s.w and 0<=q[1]<s.h and q not in keep: s.p[q]=INK
        for q in area: s.p[q]=col(*q) if callable(col) else col
    def ball(s,area,tones,lift=0):
        xs=[x for x,_ in area]; ys=[y for _,y in area]; x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
        def col(x,y):
            u,v=((x-x0+.5)/(x1-x0+1)-.5)*2,((y-y0+.5)/(y1-y0+1)-.5)*2
            return tone(max(0,u*.40+v*.50+.34*(u*u+v*v)-lift),x-x0,y-y0,tones)
        return col
    def stick(s,part,x,y):   # a part's own anchor goes to (x,y)
        im,(ax,ay)=part; s.im.alpha_composite(im,(max(0,round(x)-ax),max(0,round(y)-ay)),(max(0,ax-round(x)),max(0,ay-round(y)))); s.p=s.im.load()
CREAM=[(.52,A),(.80,C),(9,DEEP)]; BAND=[(.45,hx('#d6b594')),(.85,hx('#c09a7a')),(9,hx('#9c775b'))]
LIT,MID,DARK=(hx('#cba888'),hx('#b99779')),(hx('#a98568'),hx('#9a785d')),(hx('#775845'),hx('#6b4d3b'))
def flood(p,w,h,s,ok=None):
    seen={s}; st=[s]
    while st:
        x,y=st.pop()
        for a,b in N4:
            q=(x+a,y+b)
            if q not in seen and 0<=q[0]<w and 0<=q[1]<h and p[q][3] and p[q]!=INK and (ok is None or ok(*q)): seen.add(q); st.append(q)
    return seen
def cut(im,seeds,anchor,ok=None,fill=False):
    """a piece of a still: what the seeds flood, with its black line"""
    p=im.load(); w,h=im.size; a=set()
    for s in seeds: a|=flood(p,w,h,s,ok)
    ink={(x+i,y+j) for x,y in a for i,j in N8 if 0<=x+i<w and 0<=y+j<h and p[x+i,y+j]==INK}; o=Image.new('RGBA',im.size,(0,0,0,0)); q=o.load()
    for z in a|ink: q[z]=p[z]
    if fill:                       # what the flood goes round (nothing should be) is taken too
        for y in range(h):
            xs=[x for x in range(w) if q[x,y][3]]
            for x in range(min(xs),max(xs)) if xs else (): q[x,y]=q[x,y] if q[x,y][3] else p[x,y]
    return (o,anchor)
def closed(im):
    p=im.load(); w,h=im.size; at=lambda x,y:p[x,y] if 0<=x<w and 0<=y<h else (0,0,0,0)
    add=[(x+a,y+b) for y in range(1,h-1) for x in range(1,w-1) if p[x,y][3] and p[x,y]!=INK for a,b in N4 if not at(x+a,y+b)[3]]
    for q in add: p[q]=INK
    return im
def epx(im):
    p=im.load(); w,h=im.size; o=Image.new('RGBA',(w*2,h*2)); q=o.load(); g=lambda x,y:p[min(max(x,0),w-1),min(max(y,0),h-1)]
    for y in range(h):
        for x in range(w):
            P,a,b,c,d=g(x,y),g(x,y-1),g(x+1,y),g(x-1,y),g(x,y+1)
            q[2*x,2*y]=a if c==a and c!=d and a!=b else P; q[2*x+1,2*y]=b if a==b and a!=c and b!=d else P
            q[2*x,2*y+1]=c if d==c and d!=b and c!=a else P; q[2*x+1,2*y+1]=d if b==d and b!=a and d!=c else P
    return o
BIG={}
def turned(part,deg,key=None):
    """a part turned a little, its pixels still clean (scaled up smoothly by the pixels' own shapes, turned, sampled back)"""
    if not deg: return part
    im,(ax,ay)=part; k=(key or id(im)); pad=40
    if (k,deg) in BIG: return BIG[k,deg]
    if k not in BIG:
        e=Image.new('RGBA',(im.width+2*pad,im.height+2*pad),(0,0,0,0)); e.paste(im,(pad,pad)); BIG[k]=(epx(epx(e)),im)
    b=BIG[k][0]; r=b.rotate(-deg,Image.NEAREST,center=((ax+pad+.5)*4,(ay+pad+.5)*4)); w,h=im.width+2*pad,im.height+2*pad
    o=Image.new('RGBA',(w,h)); q,rp=o.load(),r.load()
    for y in range(h):
        for x in range(w): q[x,y]=rp[4*x+2,4*y+2]
    at=lambda x,y:q[x,y][3] if 0<=x<w and 0<=y<h else 0
    for z in [(x,y) for y in range(h) for x in range(w) if q[x,y][3] and q[x,y]!=INK and any(not at(x+a,y+b) for a,b in N4)]: q[z]=INK
    BIG[k,deg]=(o,(ax+pad,ay+pad)); return BIG[k,deg]
def flip(part): im,(ax,ay)=part; return (im.transpose(Image.FLIP_LEFT_RIGHT),(im.width-1-ax,ay))
def moved(part,dx,dy): im,(ax,ay)=part; return (im,(ax-dx,ay-dy))
# ---- faces: the approved eyes and smile, opened, shut, glad, yawning
# THE PAIR OF EYES NEVER TURNS (owner, 2026-12-29, of his face in the sitting still: "whenever the bear look straight at me, I want his eye
# to always be like this, not being slanted"): a tilted head carries the two as one, the right one as far from the left as in the stills.
def eyes(im):
    p=im.load(); left={(x,y) for y in range(im.height) for x in range(im.width) if p[x,y] in (K1,K2,K3,W)}; out=[]
    while left:
        s={left.pop()}; st=list(s)
        while st:
            x,y=st.pop()
            for a,b in N8:
                q=(x+a,y+b)
                if q in left: left.discard(q); s.add(q); st.append(q)
        if len(s)>8: out.append(s)
    return out
def face(part,eye='open',mouth='smile',look=(0,0)):
    im,an=part; im=im.copy(); p=im.load()
    for s in eyes(im):
        x0,y0=min(x for x,_ in s),min(y for _,y in s); old={q:p[q] for q in s}
        if eye=='open' and look==(0,0): continue
        for x,y in s: p[x,y]=A
        if eye=='open':
            for (x,y),c in old.items(): p[x+look[0],y+look[1]]=c
            continue
        rows={'shut':['','','','k...k','.kkk.'],'glad':['','.kkk.','k...k'],'half':['','','.kkk.','kkkkk','.kkk.'],'wide':['.kkkk.','kwwkkk','kwwkkk','kkkkkk','kkkkqk','.kkqk.']}[eye]
        for j,r in enumerate(rows):
            for i,ch in enumerate(r):
                if ch in 'kqwC': p[x0+i,y0+j]={'k':K1,'q':K2,'w':W,'C':C}[ch]
    if mouth!='smile':
        m=[(x,y) for y in range(im.height) for x in range(im.width) if p[x,y]==INKS]
        if m:
            x0,x1,y0,y1=min(x for x,_ in m),max(x for x,_ in m),min(y for _,y in m),max(y for _,y in m); cx=(x0+x1)//2
            for q in m: p[q]=L
            rows={'yawn':['..mmm..','.mmmmm.','mmmmmmm','mmpppmm','mmpppmm','.mmpmm.','..mmm..'],'oh':['.mm.','mmmm','mppm','.mm.'],'grin':['mmmmmmm','mmpppmm','.mpppm.','..mmm..']}[mouth]
            for j,r in enumerate(rows):
                for i,ch in enumerate(r):
                    if ch in 'mp': p[cx-len(r)//2+i,y0+(0 if mouth=='yawn' else 1)+j]=INKS if ch=='m' else hx('#e59a93')
    return (im,an)
N1,N2,N3=map(hx,('#4a2e22','#6b4635','#8d6350')); LOOK={}
def head(view,tilt=0,eye='open',mouth='smile',look=(0,0)):
    """the head turned, its eyes and nose kept as they were drawn: only their places turn, the two eyes as one"""
    k=(view,tilt,eye,mouth,look)
    if k in LOOK: return LOOK[k]
    part=face(HEADS[view],eye,mouth,look)
    if tilt and view!='back':
        im,(ax,ay)=part; im=im.copy(); p=im.load(); f=[]; DK=(K1,K2,K3,W)
        g=set(); sets=[(DK,A)]+([((N1,N2,N3),L)] if view!='side' else [])
        for inks,skin in sets:
            left={(x,y) for y in range(im.height) for x in range(im.width) if p[x,y] in inks}
            if skin==A and view!='side': g=left; left=set(); st=[]          # the eyes: one piece, so the line between them stays the still's
            while left or g:
                if not g: g={left.pop()}; st=list(g)
                while st:
                    x,y=st.pop()
                    for a,b in N8+((2,0),(-2,0)):
                        z=(x+a,y+b)
                        if z in left: left.discard(z); g.add(z); st.append(z)
                xs=[x for x,_ in g]; ys=[y for _,y in g]; c=((min(xs)+max(xs))/2,(min(ys)+max(ys))/2); f.append((c,{z:p[z] for z in g}))
                for z in g: p[z]=skin
                g=set()
        o,(bx,by)=turned((im,(ax,ay)),tilt,('h',)+k); o=o.copy(); q=o.load(); t=math.radians(tilt)
        for (cx,cy),g in f:
            dx,dy=cx-ax,cy-ay; nx,ny=bx+dx*math.cos(t)-dy*math.sin(t),by+dx*math.sin(t)+dy*math.cos(t); mx,my=round(nx-cx),round(ny-cy)
            for (x,y),c in g.items(): q[x+mx,y+my]=c
        part=(o,(bx,by))
    elif tilt: part=turned(part,tilt,('h',view))
    LOOK[k]=part; return part
HERE=os.path.dirname(os.path.abspath(__file__)); S={k:Image.open(os.path.join(HERE,f'c-{k}.png')).convert('RGBA') for k in ('front','tq','side','back')}
up=lambda x,y:y<=57
HEADS={'front':cut(S['front'],[(42,28),(21,24),(65,24)],(42,56),up),'tq':cut(S['tq'],[(43,34),(21,24),(62,23)],(44,56),up),
       'side':cut(S['side'],[(43,30),(50,24),(18,40)],(46,55),up),'back':cut(S['back'],[(44,36),(20,26),(72,26)],(47,56),up)}
BOW=cut(S['tq'],[(41,63),(53,63)],(47,63),lambda x,y:57<y<76 and 36<x<62)
BOWF=cut(S['front'],[(38,63),(50,65)],(43,63),lambda x,y:57<y<78 and 30<x<56)
