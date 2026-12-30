# Bakes the bear: python scripts/teddy/bake.py  ->  public/content/teddy/teddy-*.png and src/works/teddy/sheet.json
# Every frame is drawn small, grown one and a half times along its own shapes (grow.py), trimmed, and kept once however often it is shown.
import hashlib, json, os, sys
from multiprocessing import Pool
from acts import *
import pets, box
from grow import grow
K=1.5; SIDE=2048; OX,OY=150,235                                             # (where the hug's layers were laid together before the page did it: every half dot falls as it fell)
# so many sheets that a tablet holds only what he is doing: how he gets about and rests; what he does, in three; petted; the box
SHEETS=(('waddle','waddle.b','cub','cub.b','bounce','bounce.b','run','run.b','down','up','crouch','plop','trip','creep','wiggle','leap','land','rest','gaze.l','gaze.m','gaze.r'),
        ('look','wave','peek','sniff','butterfly'),('film','roll','doze'),('tight','tight.b','wobble','pop','tug','hug','hug.toy','hug.arms','reach','dark','giggle','lake'),
        ('nuzzle','hold','squish'),('melt','tickle','boop'),('box.on','box.bang','box.poof','box.none','box.in'))
def pair(c):
    """where his two open eyes stand in a small picture, uncovered, and whether they are mirrored; None: shut, wide, hidden, or lying down"""
    s=eyes(HEADS['front'][0]); x0,y0=min(x for g in s for x,_ in g),min(y for g in s for _,y in g); h=HEADS['front'][0].load(); P={(x-x0,y-y0):h[x,y] for g in s for x,y in g}; w=max(x for x,_ in P); p=c.load()
    for g in eyes(c):
        a,b=min(x for x,_ in g),min(y for _,y in g)
        for m in (0,1):
            for y in (b,b-2):
                if all(0<=a+(w-i if m else i)<c.width and 0<=y+j<c.height and p[a+(w-i if m else i),y+j]==v for (i,j),v in P.items()): return a,y,m
DK=(K1,K2,K3,W); REF={}
def alike(c,g):
    """his open eyes grown the same in every picture: dot for dot those of the approved sitting face, whose growing is the measure"""
    at=pair(c); u=lambda v:int(v*K)
    if not at: return g
    if not REF:
        f=rest(0).im; b=f.getbbox(); f=f.crop((b[0]-2,b[1]-2,b[2]+2,b[3]+2)); q=grow(f,K).load(); x,y,_=pair(f); REF.update({(i,j):q[u(x)+i,u(y)+j] for i in range(30) for j in range(11) if q[u(x)+i,u(y)+j] in DK})
    x,y,m=at; q=g.load(); box=[(u(x)+i,u(y)+j) for i in range(-1,31) for j in range(-1,12)]
    for z in box:
        if q[z] in DK: q[z]=A
    for (i,j),v in REF.items(): q[u(x)+(29-i if m else i),u(y)+j]=v
    return g
def big(im,g=None):
    """a card grown: its trimmed picture, and where (X, G) falls in it"""
    b=im.getbbox()
    if not b: return Image.new('RGBA',(1,1)),0,0
    c=im.crop((b[0]-3,b[1]-3,b[2]+3,b[3]+3)); o=alike(c.crop((1,1,c.width-1,c.height-1)),grow(c,K)); t=o.getbbox(); return o.crop(t),(X-b[0]+3)*K-t[0],((g or G)-b[1]+3)*K-t[1]
def one(a):
    """a frame's picture and his foot in it; of the hug three, laid on one another by the page: himself, the robot as it is (its
    own dots, however large they are beside his; its top so many dots over his foot: `lift`), and his arms round it"""
    name,n=a; f=CLIPS[name][0](n); has=sorted(q for part in (f if isinstance(f,tuple) else (f,)) if isinstance(part,Pic) for q in part.parts)
    assert has==([] if name=='dark' else ['arm','arm','head','leg','leg']),f'{name} {n}: he has {has}'      # (in the dark only his eyes)
    if not isinstance(f,tuple): g,ax,ay=big(f.im,getattr(f,'g',None)); return [((name,n),g.size,g.tobytes(),round(ax),round(ay))]
    U,(im,dx,dy),O=f; assert dx==0; out=[((name+'.toy',n),im.size,im.tobytes(),im.width//2,0,OY-round(OY+dy*K))]
    for part,k in ((U,name),(O,name+'.arms')): g,ax,ay=big(part.im); out.append(((k,n),g.size,g.tobytes(),OX-round(OX-ax),OY-round(OY-ay)))
    return out
def main():
    out=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'../..'); jobs=[(k,n) for k,(f,N) in CLIPS.items() for n in range(N)]
    with Pool(min(14,os.cpu_count() or 4)) as po: all_=[q for l in po.imap_unordered(one,jobs,8) for q in l]
    got={q[0]:q[1:5] for q in all_}; lift={q[0]:q[5] for q in all_ if len(q)>5}; N={}
    for k in CLIPS: N[k]=CLIPS[k][1]; N.update({k+e:N[k] for e in ('.toy','.arms') if (k+e,0) in got})
    where={c:g for g,cs in enumerate(SHEETS) for c in cs}; assert set(where)==set(N),set(where)^set(N)
    d=os.path.join(out,'public/content/teddy'); os.makedirs(d,exist_ok=True); rows,clips,files,cols=[],{},[],{}
    for g,names in enumerate(SHEETS):
        pics={}                                                            # one picture a look; a frame is a picture and its foot
        for k in names:
            for n in range(N[k]): pics.setdefault(got[k,n],len(pics))
            clips[k]=[len(rows)+pics[got[k,n]] for n in range(N[k])]
        frames=list(pics); at={}; x=y=row=0
        for i in sorted(range(len(frames)),key=lambda i:(-frames[i][0][1],-frames[i][0][0])):
            w,h=frames[i][0]
            if x+w+1>SIDE: x,y,row=0,y+row+1,0
            at[i]=(x,y); x+=w+1; row=max(row,h)
        sheet=Image.new('RGBA',(SIDE,y+row)); assert sheet.height<=SIDE,(g,sheet.size)
        for i,(s,b,ax,ay) in enumerate(frames): sheet.paste(Image.frombytes('RGBA',s,b),at[i])
        c=sheet.getcolors(1<<20); assert len(c)<=256; pal=sorted((v for _,v in c),key=lambda v:v[3]); ix={v:i for i,v in enumerate(pal)}; raw=sheet.tobytes()
        q=Image.frombytes('P',sheet.size,bytes(ix[tuple(raw[i:i+4])] for i in range(0,len(raw),4))); q.putpalette([v for p in pal for v in p[:3]]+[0]*(768-3*len(pal)))
        p=os.path.join(d,f'teddy-{g}.png'); q.save(p,optimize=True,transparency=bytes(v[3] for v in pal))       # a palette keeps every dot exact in a quarter of the bytes
        files.append(f'teddy-{g}.png?v='+hashlib.sha1(open(p,'rb').read()).hexdigest()[:8]); rows+=[[g,*at[i],*s,ax,ay] for i,(s,b,ax,ay) in enumerate(frames)]
        print(files[-1],sheet.size,len(frames),'pictures',os.path.getsize(p),'bytes')
    j=os.path.join(out,'src/works/teddy'); os.makedirs(j,exist_ok=True)
    with open(os.path.join(j,'sheet.json'),'w',encoding='utf8',newline='\n') as f:
        f.write('{"files":%s,\n"frames":%s,\n"lift":%s,\n"clips":{\n%s\n}}\n'%(json.dumps(files),json.dumps(rows,separators=(',',':')),json.dumps([lift['hug.toy',n] for n in range(N['hug'])],separators=(',',':')),',\n'.join('"%s":%s'%(k,json.dumps(clips[k],separators=(',',':'))) for k in N)))
    print(len(jobs),'frames',len(rows),'pictures')
if __name__=='__main__': main()
