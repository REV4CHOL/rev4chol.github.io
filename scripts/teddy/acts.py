# Everything he does, a frame at a time. A frame is a card 200 x 170 with his ground at (X, G), or that card with a robot between
# two layers of him (the hug). 12 frames a second. He looks to the right; the page turns him round.
import json
from bear import *
X,G=100,150; LIME,PINK,LAV,ULT=map(hx,('#c8ff00','#ff5fa2','#b9a7ff','#3a3cff'))
sn=lambda a:math.sin(2*math.pi*a); cs=lambda a:math.cos(2*math.pi*a); ease=lambda t:t*t*(3-2*t)
def key(n,*ks):
    for (a,u),(b,v) in zip(ks,ks[1:]):
        if a<=n<=b: return u+(v-u)*ease((n-a)/max(1,b-a))
    return ks[0][1] if n<ks[0][0] else ks[-1][1]
def hold(n,*ks):
    v=ks[0][1]
    for a,u in ks:
        if n>=a: v=u
    return v
def spr(P,rows,x,y,ink):
    for j,q in enumerate(rows):
        for i,ch in enumerate(q):
            if ch in ink and 0<=round(x)+i<P.w and 0<=round(y)+j<P.h: P.p[round(x)+i,round(y)+j]=ink[ch]
def card(): return Pic(200,170)
def stars(P,m,x=0,y=0):
    for i in range(3): a=m/12+i/3; spr(P,['.#.','###','.#.'],X-4+x+round(27*cs(a)),G-112+y+round(5*sn(a)),{'#':(LIME,PINK,LAV)[i]})
def pads(a,amp=5,lift=4.5): st=lambda b:(-amp*cs(b),max(0,sn(b))*lift); return dict(fn=st(a),hf=st(a+.08),ff=st(a+.5),hn=st(a+.58))
def beat(n,N=10,arms=(152,28),amp=5,lift=5,air=0,back=False,swing=12,**f):
    P=card(); a=(n%N)/N; s=sn(a)
    k=dict(near=(-amp*cs(a),max(0,s)*lift),far=(amp*cs(a),max(0,-s)*lift),sway=round(2.6*s),bob=round(1.6*abs(s)),arms=(arms[0]+swing*s,arms[1]+swing*s),tilt=round(6*sn(a-.08)/2)*2)
    (standb if back else stand)(P,X,G-air,**k,**f); return P
# ---- ways to walk (each also from behind)
def waddle(n,back=False): return beat(n,back=back)
def run(n,back=False): f={} if back else dict(eye='glad',mouth='grin'); return beat(n,N=6,amp=7,lift=8,air=round(5*abs(sn(n/6))),arms=(-152,-30),back=back,**f)
def tight(n,back=False): f={} if back else dict(eye='open'); return beat(n,arms=(178,2),amp=4,back=back,**f)
def cub(n,back=False):
    P=card(); a=(n%12)/12; k=dict(bob=round(1.2*abs(sn(a))),wag=round(2*sn(a)),nod=round(1.2*sn(2*a)),tilt=2*round(2.4*sn(a)))
    if back: cubb(P,X-4,G,**pads(a),**k)
    else: cubq(P,X,G,**pads(a),rump=round(1.5*sn(2*a+.25)),**k)
    return P
def bounce(n,back=False):
    k=n%12; up=[0,0,0,5,10,13,13,10,5,0,0,0][k]; q=[2,5,6,-3,-3,-1,0,-1,-2,6,4,1][k]; fly=2<k<9; P=card()
    if back: sit(P,X,G,'back',squash=q,rise=up)
    else: sit(P,X,G,'tq',squash=q,rise=up,arms=(-160+up,-18-up) if fly else (None,None),eye='glad' if fly else 'open',mouth='grin' if fly else 'smile')
    return P
# ---- between poses
def down(n): P=card(); (stand(P,X,G,bob=2*n) if n<2 else sit(P,X,G,'front',squash=[8,5,-2,2][n-2])); return P
def up(n): P=card(); (sit(P,X,G,'front',squash=[5,8][n]) if n<2 else stand(P,X,G-[3,5,2][n-2])); return P
def crouch(n): P=card(); (sit(P,X,G,'tq',squash=[5,8][n]) if n<2 else cubq(P,X,G,nod=[9,4][n-2],bob=[-2,0][n-2])); return P
def plop(n): P=card(); (cubq(P,X,G,nod=[4,9][n],bob=[0,-2][n]) if n<2 else sit(P,X,G,'tq',squash=[8,5,-2,2][n-2])); return P
# ---- moves
def trip(n):
    P=card()
    if n<8: k=n; stand(P,X+[1,3,4,5,3,5,4,2][k],G,near=(-6,0),far=(6,[0,4,7,5,2,6,4,0][k]),sway=[2,5,6,3,-3,-5,-2,0][k],arms=((-150,-20),(160,60),(-140,-60),(150,30))[k%4],tilt=[4,10,12,6,-6,-10,-6,0][k],eye='wide',mouth='oh'); return P
    k=n-8; q=([8,6,-2,4,0]+[0]*99)[k]; r=([0,0,5,0,0]+[0]*99)[k]
    sit(P,X,G,'tq',squash=q,rise=r,eye='tight' if k<4 else 'wide' if k<14 else hold(k,(14,'shut'),(16,'open'),(20,'glad')),mouth='oh' if k<16 else 'smile' if k<20 else 'grin',tilt=0 if k<6 else 6 if k<14 else [-6,6][(k//2)%2] if k<20 else [-4,4][(k//3)%2])
    if 2<=k<16: stars(P,k)
    return P
def creep(n): P=card(); cubq(P,X,G,**pads((n%8)/8,3.5,3),nod=9,rump=5); return P
def wiggle(n): P=card(); w=0 if n<3 else 3 if (n//2)%2 else -3; cubq(P,X,G,rump=8,nod=12,reach=3,wag=w,fn=(4,0),ff=(4,0),eye='wide'); return P
def leap(n): P=card(); cubq(P,X,G-round(78*(n/8)*(1-n/8)),fn=(12,8),ff=(12,10),hn=(-8,-4 if n<6 else 0),hf=(-8,-4 if n<6 else 0),rump=-4 if n<5 else 3,nod=-2,eye='wide',mouth='oh'); return P
def land(n): k=n; P=card(); b=k in (13,14,23); cubq(P,X,G,fn=(4,0),ff=(4,0),nod=[13,9,4,2][min(k,3)],bob=[-3,-2,0,0][min(k,3)],rump=[5,2,0,0][min(k,3)],tilt=0 if k<5 else -8 if k<14 else 8 if k<24 else 0,eye='shut' if b else 'open',look=(0,-1) if k>=5 and not b else (0,0)); return P
# ---- resting, and looking after something
def rest(n): P=card(); sit(P,X,G,'front',squash=round(.5+.5*sn(n/28)),eye='shut' if n in (20,21,47,48) else 'open',tilt=4 if 30<=n<44 else 0); return P
def gaze(n,way): P=card(); sit(P,X,G,'front',hview='tq' if way else 'front',mirror=way<0,dx=way,squash=round(.5+.5*sn(n/12)),look=(0,1) if n!=6 else (0,0),eye='shut' if n==6 else 'open'); return P
# ---- idles
def look(n):
    v=hold(n,(0,('front',0)),(10,('tq',0)),(28,('front',0)),(34,('tq',1)),(52,('front',0)),(60,('front',2)),(74,('front',0))); sh=n in (9,10,27,28,33,34,51,52,66,67); P=card()
    sit(P,X,G,'front',hview=v[0],mirror=v[1]==1,tilt=(8 if n>62 else 4) if v[1]==2 else 0,squash=round(.5+.5*sn(n/28)),eye='shut' if sh else 'open',dx={'front':0,'tq':1}[v[0]]*(-1 if v[1]==1 else 1)); return P
def wave(n):
    P=card(); on=10<=n<46; t=key(n,(4,0),(12,6),(46,6),(54,0)); q=round(key(n,(4,0),(8,3),(12,-2),(16,0)))
    paw=lambda T,x,y:arm(T,x+63,y+61,-47+20*sn((n-10)/8),11.5)
    sit(P,X,G,'front',arms=(None,paw if on else (key(n,(6,20),(10,-40)) if 6<=n<10 else None)),over=on,tilt=round(t/2)*2,squash=q,eye='glad' if 12<=n<48 else 'open',mouth='grin' if 14<=n<44 else 'smile'); return P
def peek(n):
    P=card(); k=key(n,(4,0),(11,1),(34,1),(36,-.15),(39,0),(50,0),(56,1),(68,1),(70,-.15),(73,0)); pk=key(n,(22,0),(25,1),(31,1),(33,0)); dn=18*k-8*pk; on=k>.12; gl=36<=n<49 or n>=70
    def paw(sx,ex,ey):
        def f(T,x,y): r=math.degrees(math.atan2(ey+18-64,ex-sx)); d0=150 if sx<44 else 30; d1=r if sx>44 else r%360; arm(T,x+sx,y+64,d0+(d1-d0)*min(1,max(0,k)),11.5)
        return f
    sit(P,X,G,'front',arms=(paw(28,34,34),paw(59.5,49.5,31.5)) if on else (None,None),over=on,dy=round(dn),squash=round(2*k) if k>=0 else -3,eye='glad' if gl else 'open',mouth='grin' if gl else 'smile',tilt=[-4,4][(n//4)%2] if 39<=n<49 or n>=73 else 0); return P
def sniff(n):
    P=card(); u=30<=n<54; w=(n//2)%2
    for i in range(6):
        x=X+68-i*7-(0 if u else n%6)
        if i<3 or not u: spr(P,['##','##'] if i%2 else ['#'],x,G-2+(i*i)%4,{'#':(LIME,LAV)[i%2]})
    cubq(P,X,G,nod=19+w if not u else round(key(n,(30,19),(35,-3),(50,-3),(54,19))),reach=6+w if not u else round(key(n,(30,6),(35,1),(50,1),(54,6))),rump=8 if not u else round(key(n,(30,8),(35,1),(50,1),(54,8))),wag=[0,2,0,-2][(n//3)%4] if not u else 0,fn=(-2,0),ff=(5,0),tilt=6 if not u else -8 if n<44 else -4,eye='shut' if n in (20,21,38,39,40,41) else 'open')
    if u and n>36:
        for i in range(3): spr(P,['#'],X+54+i*4,G-76-i*5-(n%4),{'#':LAV})
    return P
FLY=(['.pp...pp.','pPPp.pPPp','pPPPkPPPp','.pPPkPPp.','..pp.pp..'],['...p.p...','..pPkPp..','..pPkPp..','..pPkPp..','...p.p...'])
def butterfly(n):
    P=card(); m=n
    if m<34: t=m/34; bx=57-55*ease(t)+13*sn(t*2.2)*(1-t); by=-116+30*ease(t)+9*sn(t*3)*(1-t)
    elif m<58: bx,by=2,-86-(1 if m>=50 else 0)
    else: t=(m-58)/20; bx=2+60*t+6*sn(t*2); by=-86-46*t+5*sn(t*3)
    on=34<=m<58; sz=58<=m<62; pre=50<=m<58
    sit(P,X,G,'tq',look=(1 if m<20 else 0,-1) if not on and m<34 else (0,0),eye='wide' if 34<=m<50 else 'shut' if pre or sz else 'glad' if m>66 else 'open',mouth='oh' if 34<=m<62 else 'smile',tilt=-4 if pre else 6 if sz else 4 if m>66 else 0,dy=-1 if pre else 3 if sz else 0,squash=-2 if pre else 5 if sz else 0)
    if sz:
        for i in range(5): spr(P,['#'],X+18+i*4+(m-58)*3,G-78+[0,4,-3,6,2][i],{'#':L})
    if m<78: spr(P,FLY[(m//(3 if on else 1))%2],X+bx-4,G+by,{'p':PINK,'P':hx('#ffc0dc'),'k':hx('#2b2d3b')})
    return P
def film(n):
    c=(hx('#dfe8ff'),hx('#ffd9b0'),hx('#b9a7ff'),hx('#9fe3ff'),hx('#ffb3cf'),hx('#dfe8ff'))[(n//9)%6]; cl=48<=n<62; P=card()
    sit(P,X,G,'tq',tilt=2*round(3*sn(n/36)),squash=(3 if (n//2)%2 else 0) if cl else round(.6+.6*sn(n/18)),arms=((-165,-20) if (n//2)%2 else (175,5)) if cl else (None,None),look=(1,0) if not cl and n not in (20,21) else (0,0),eye='glad' if cl else 'shut' if n in (20,21) else 'wide' if 30<=n<44 else 'open',mouth='grin' if cl else 'oh' if 30<=n<44 else 'smile')
    q=P.im.load()
    for y in range(170):
        r=0
        for x in range(199,X-12,-1):
            if q[x,y][3] and q[x,y]!=INK:
                r+=1
                if (r<=5 and (x+y)%2==0 or r<=2) and q[x,y] not in (N1,N2,N3,K1,K2,W): q[x,y]=tuple(int(a*.55+b*.45) for a,b in zip(q[x,y][:3],c[:3]))+(255,)
    return P
def roll(n):
    m=n; d=round(key(m,(6,0),(10,6),(20,-78),(24,-70),(28,-78),(34,-70),(40,-78),(46,-70),(50,-78),(60,8),(65,0))/4)*4; fun=18<=m<54; T=Pic(135,150); kick=fun and (m//2)%2
    sit(T,68,134,'tq',arms=((-165,-30) if kick else (175,-10)) if fun else (None,None),eye='glad' if fun else 'wide' if 10<m<18 else 'open',mouth='grin' if fun else 'oh' if 10<m<18 else 'smile',squash=round(key(m,(60,0),(63,4),(67,0))))
    ek=[]; tp=T.im.load()
    if d and not fun:
        for g in eyes(T.im):
            xs=[x for x,_ in g]; ys=[y for _,y in g]; ek.append((((min(xs)+max(xs))/2,(min(ys)+max(ys))/2),{z:tp[z] for z in g}))
            for z in g: tp[z]=A
    im,an=turned((T.im,(68,110)),d,('roll',m)) if d else (T.im,(68,110))
    if ek:
        im=im.copy(); q=im.load(); t=math.radians(d)
        for (ex,ey),g in ek:
            dx,dy=ex-68,ey-110; mx,my=round(an[0]+dx*math.cos(t)-dy*math.sin(t)-ex),round(an[1]+dx*math.sin(t)+dy*math.cos(t)-ey)
            for (x,y),c in g.items(): q[x+mx,y+my]=c
    c=im.crop(im.getbbox()); P=card(); P.im.alpha_composite(c,(round(X-c.width/2+key(m,(10,0),(20,-5),(50,-5),(60,0))),G+2-c.height)); return P
ZED=(['###','..#','.#.','###'],['####','..#.','.#..','####'],['#####','...#.','..#..','.#...','#####'])
def doze(n):
    P=card(); m=n; nod=round(key(m,(8,0),(16,4),(18,1),(30,6),(66,6),(68,-2),(72,0))); sl=30<=m<66
    if sl: nod=6+round(.5+.5*sn(m/18))
    e='open' if m<6 else 'half' if m<13 else 'shut' if m<17 else 'half' if m<23 else 'shut' if m<66 else 'wide' if m<76 else 'open'; ya=74<=m<84
    sit(P,X,G,'front',dy=nod,tilt=-6 if sl else -8 if 78<=m<84 else 4 if 66<=m<74 else 0,eye='shut' if ya else e,mouth='yawn' if ya else 'oh' if 66<=m<72 else 'smile',squash=round(.5+.5*sn(m/18)) if sl else -2 if 66<=m<69 else 0)
    if sl:
        for i in range(3):
            a=(m-30)/12-i/3; f=a%1
            if a>=0: spr(P,ZED[0 if f<.35 else 1 if f<.7 else 2],X+32+f*14+2*sn(f*1.3),G-82-f*34,{'#':LAV if f<.75 else hx('#6b6296')})
    return P
# ---- mischief
def nose(n):
    P=card()
    if n<18:
        k=n%6; stand(P,X,G,arms=(152,-62 if k<3 else -46),h=head('front',4))
        if k in (1,2):
            for a in range(0,360,45): r=9+k*2; spr(P,['#'],X+31+r*cs(a/360),G-79+r*sn(a/360),{'#':L})
        return P
    if n<50:
        q=key(n,(18,0),(22,1),(42,1),(46,0)); h=head('front',0,'wide' if n<34 else 'glad'); im=h[0].copy(); p=im.load()
        for y in range(36,54):
            for x in range(30,55):
                if p[x,y] in (N1,N2,N3): p[x,y]=L
        T=Pic(im=im); T.put(T.ell(41.5,43,5.6*(.8+.3*q),3.2),lambda a,b:N2 if b<42 else N1,False)
        stand(P,X,G,arms=(-140,-40),h=(im,h[1]),bob=round(-2*q))
        for s in (-25,25): e=P.ell(X+s,G-71,8.2,8.6); P.put(e,P.ball(e,[(.6,L),(9,A)]))
        if 26<n<46:
            f=(n-26)/20
            for a,b in P.ell(X+17,G-62,3+12*f,2+8*f):
                if (a+b)%2==0 and (a*7+b*3)%5<4*(1-f*.5): P.p[a,b]=(214,222,240,255)
        return P
    m=n-50; sit(P,X,G,'front',squash=[7,5,-2,1][min(3,m)],eye='glad',mouth='grin',tilt=[-4,4][(m//3)%2]); return P
def pop(n):   # from behind a film's edge (the page lets him up and down): 0 to 11 wide-eyed, then glad
    P=card(); g=n>=12; sit(P,X,G,'front',eye='glad' if g else 'shut' if n==6 else 'wide',mouth='grin' if g else 'smile',arms=(None,lambda T,x,y:arm(T,x+63,y+61,-55+18*sn(n/6),11.5)) if g else (None,None),over=True,tilt=6 if g else 0); return P
def pull(n): return key(n,(12,0),(20,.4),(24,.3),(32,1),(36,.8),(42,1.2)) if n<44 else (0,-.35,.2,-.1,0)[min(4,n-44)]
def tug(n):
    P=card(); k=pull(n)
    if n<44: w=(n//2)%2 if n>28 else 0; stand(P,X,G,near=(-6+w,0),far=(6-w,0),sway=round(-3+6*k)+w,bob=round(3-3*k),arms=(72,112),h=head('front',round((-2+7*k)/2)*2,'open' if n<=28 else 'tight','smile' if n<28 else 'oh',(0,1) if n<14 else (0,0))); return P
    m=n-44; sit(P,X,G,'front',squash=[8,5,-2,1,0][min(4,m)],rise=[0,0,5,0][min(3,m)],eye='tight' if m<4 else 'wide' if m<18 else 'glad',mouth='oh' if m<18 else 'grin',tilt=0 if m<18 else [-4,4][(m//3)%2])
    if m<16: stars(P,m,2)
    return P
def wobble(n): P=card(); w=round(5*sn(n/9)); stand(P,X,G,near=(-3,0),far=(3,6 if (n//3)%2 else 0),sway=w,arms=(150+45*sn(n/7),30+45*sn(n/7)),tilt=2*w,eye='wide',mouth='oh'); return P
CASTJ=json.load(open(os.path.join(HERE,'../../src/lib/cast.json'),encoding='utf8'))['figures']; CASTP=Image.open(os.path.join(HERE,'../../public/content/figures/cast.png')).convert('RGBA')
def robot(name,clip,n): f=CASTJ[name]; q=f['clips'][clip]; q=q[n%len(q)]; im=CASTP.crop((q['x'],q['y'],q['x']+f['w'],q['y']+f['h'])); return im.crop(im.getbbox())
HEART=['.##.##.','#######','#######','.#####.','..###..','...#...']
def hug(n):
    q=(n//5)%2 if n>8 else 0; rise=round(key(n,(0,8),(6,0),(42,0),(47,8))); f=dict(squash=2*q,tilt=[-6,6][(n//10)%2],eye='glad',mouth='smile' if n<16 else 'grin')
    U,O=card(),card(); none=lambda T,x,y:None; sit(U,X,G,'front',arms=(none,none),**f)
    y0=G-120+2*q; arm(O,X-45+27,y0+66,38-q*8); arm(O,X-45+62,y0+65,142+q*8)
    if n>10:
        for i in range(2):
            t=((n-10)/16+i/2)%1; spr(O,HEART,X+26+6*sn(t*2)+i*5,G-96-26*t,{'#':PINK if t<.75 else hx('#7d3354')})
    return U,(robot('sheep','move.sw' if n%2 or q else 'idle',n*2),0,-63+rise-q),O     # the robot, its foot in cards' px from (X, G)
def reach(n):  # looks up at the cord, then hops for it
    P=card(); u=[0,0,0,0,0,0,0,0,0,0,0,0,0,6,11,13,11,5,0,0][n]; lo=u>0; stand(P,X,G-u,arms=(150,-58 if lo else 20),h=head('front' if not lo else 'tq',0,'open','grin' if lo else 'smile',(0,-1) if not lo else (0,0)),bob=-1 if lo else 1 if n==12 else 0); return P
def dark(n):   # all that is seen of him with the lights out
    P=card()
    if n%14 not in (0,1):
        for s in (-9,6):
            x,y=X+s+(1 if n>14 else 0),G-79; e=P.ell(x+2.5,y+2.5,2.6,2.6); P.put(e,W,False); P.p[x+2,y+2]=P.p[x+3,y+2]=P.p[x+2,y+3]=P.p[x+3,y+3]=K1
    return P
def giggle(n): P=card(); stand(P,X,G,bob=n//2%2,arms=(150-14*(n//2%2),30+14*(n//2%2)),h=head('front',[-4,4][(n//4)%2],'glad','grin')); return P
def lake(n):
    P=card(); m=n; hit=m in (14,15,16,24,25,26); u=m in (11,12,13,21,22,23); q=2 if hit else 0; t=2*round(3*sn(n/36)); sit(P,X,G,'back',tilt=t,squash=q); arm(P,X+17,G-61,-62 if u else -18 if hit else -30); P.stick(head('back',t),X+2,G-64+q)
    for s in (14,24):
        f=(m-s)/9
        if 0<=f<1:
            for i in range(9): a=(i/8-.5)*2; spr(P,['##','##'],X+46+a*20*f,G-74-(31*f*(1-f)*4*(1-abs(a)*.5))+10*f,{'#':hx('#96dcff') if i%2 else hx('#f0faff')})
    return P
back=lambda f:lambda n:f(n,True)
CLIPS={'waddle':(waddle,10),'waddle.b':(back(waddle),10),'cub':(cub,12),'cub.b':(back(cub),12),'bounce':(bounce,12),'bounce.b':(back(bounce),12),'run':(run,6),'run.b':(back(run),6),'tight':(tight,10),'tight.b':(back(tight),10),
 'down':(down,6),'up':(up,5),'crouch':(crouch,4),'plop':(plop,6),'trip':(trip,38),'creep':(creep,8),'wiggle':(wiggle,18),'leap':(leap,9),'land':(land,29),
 'rest':(rest,56),'gaze.l':(lambda n:gaze(n,-1),12),'gaze.m':(lambda n:gaze(n,0),12),'gaze.r':(lambda n:gaze(n,1),12),
 'look':(look,84),'wave':(wave,60),'peek':(peek,80),'sniff':(sniff,60),'butterfly':(butterfly,84),'film':(film,72),'roll':(roll,72),'doze':(doze,90),
 'nose':(nose,68),'pop':(pop,24),'tug':(tug,84),'wobble':(wobble,22),'hug':(hug,48),'reach':(reach,20),'dark':(dark,28),'giggle':(giggle,24),'lake':(lake,72)}
