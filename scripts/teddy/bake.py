# Bakes the bear: python scripts/teddy/bake.py  ->  public/content/teddy/teddy-*.png and src/works/teddy/sheet.json
# Every frame is drawn small, grown one and a half times along its own shapes (grow.py), trimmed, and kept once however often it is shown.
import hashlib, json, os, sys
from multiprocessing import Pool
from acts import *
from grow import grow
K=1.5; SIDE=2048
# four sheets, so that a tablet holds only what he is doing: how he gets about and rests; then what he does, in three
SHEETS=(('waddle','waddle.b','cub','cub.b','bounce','bounce.b','run','run.b','down','up','crouch','plop','trip','creep','wiggle','leap','land','rest','gaze.l','gaze.m','gaze.r'),
        ('look','wave','peek','sniff','butterfly'),('film','roll','doze','nose'),('tight','tight.b','wobble','pop','tug','hug','reach','dark','giggle','lake'))
def big(im):
    """a card grown: its trimmed picture, and where (X, G) falls in it"""
    b=im.getbbox()
    if not b: return Image.new('RGBA',(1,1)),0,0
    c=im.crop((b[0]-3,b[1]-3,b[2]+3,b[3]+3)); g=grow(c,K); t=g.getbbox(); return g.crop(t),(X-b[0]+3)*K-t[0],(G-b[1]+3)*K-t[1]
def one(a):
    name,n=a; f=CLIPS[name][0](n)
    if isinstance(f,tuple):
        U,(im,dx,dy),O=f; W_=Image.new('RGBA',(300,260)); ox,oy=150,235
        for part in (U.im,None,O.im):
            if part is None: W_.alpha_composite(im,(ox-im.width//2+dx,round(oy+dy*K)))
            else: g,ax,ay=big(part); W_.alpha_composite(g,(round(ox-ax),round(oy-ay)))
        t=W_.getbbox(); g,ax,ay=W_.crop(t),ox-t[0],oy-t[1]
    else: g,ax,ay=big(f.im)
    return a,g.size,g.tobytes(),round(ax),round(ay)
def main():
    out=sys.argv[1] if len(sys.argv)>1 else os.path.join(HERE,'../..'); jobs=[(k,n) for k,(f,N) in CLIPS.items() for n in range(N)]
    with Pool(min(14,os.cpu_count() or 4)) as po: got={a:(s,b,ax,ay) for a,s,b,ax,ay in po.imap_unordered(one,jobs,8)}
    where={c:g for g,cs in enumerate(SHEETS) for c in cs}; assert set(where)==set(CLIPS),set(where)^set(CLIPS)
    d=os.path.join(out,'public/content/teddy'); os.makedirs(d,exist_ok=True); rows,clips,files,cols=[],{},[],{}
    for g,names in enumerate(SHEETS):
        pics={}                                                            # one picture a look; a frame is a picture and its foot
        for k in names:
            for n in range(CLIPS[k][1]): pics.setdefault(got[k,n],len(pics))
            clips[k]=[len(rows)+pics[got[k,n]] for n in range(CLIPS[k][1])]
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
        f.write('{"files":%s,\n"frames":%s,\n"clips":{\n%s\n}}\n'%(json.dumps(files),json.dumps(rows,separators=(',',':')),',\n'.join('"%s":%s'%(k,json.dumps(clips[k],separators=(',',':'))) for k in CLIPS)))
    print(len(jobs),'frames',len(rows),'pictures')
if __name__=='__main__': main()
