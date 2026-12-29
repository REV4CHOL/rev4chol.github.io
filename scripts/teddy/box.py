# The cardboard box he hides in before he is somewhere else (owner, 2026-12-29: "a cardboard box over his head and his body ... before
# teleporting"). It stands upside down over him, its hand hole before his eyes. A taller card than the others: ground at G.
from acts import *
import acts
G=224; H,TOP,HALF=84,22,47
CARD=[hx(c) for c in ('#d9ab73','#c4935c','#a3743f','#f0cf9d','#7a5330')]; TAPE,TAPE2,DIM=map(hx,('#efe2c4','#dccba4','#241a22'))
def tall(): P=Pic(200,240); P.g=G; return P
def whole(P): P.parts+=['arm','arm','leg','leg','head']                           # (in the box he is all there, unseen)
def crate(P,by,h=H,cx=X):
    """by: its lower edge"""
    h=max(2,round(h)); y1=round(by); y0=y1-h; t=max(1,round(TOP*min(1,h/40))); cx=round(cx)
    for y in range(max(0,y0-t),min(P.h,y1)):
        s=0 if y>=y0 else round((y0-y)*7/t)
        for x in range(max(0,cx-HALF+s),min(P.w,cx+HALF-s)):
            edge=x in (cx-HALF+s,cx+HALF-s-1) or y in (y0-t,y1-1,y0); i,j=x-cx+HALF,y-y0+40
            if edge: c=INK
            elif y>y0: c=CARD[2] if y==y0+1 else CARD[1] if x>cx+HALF-9 else CARD[3] if x<cx-HALF+4 else CARD[0] if (i*7+j*3)%19 else CARD[1]
            else: c=TAPE if abs(x-cx)<6 else CARD[3] if (i+j)%9 else CARD[0]
            P.p[x,y]=c
    if h<60: return
    for y in range(max(0,y0+1),y0+20):
        for x in range(cx-6,cx+6): P.p[x,y]=TAPE if (x-cx+y-y0+40)%5 else TAPE2
    for k in (-34,-24): spr(P,['..#..','..#..','..#..','#.#.#','.###.','..#..'],cx+k,y1-17,{'#':CARD[4]})      # THIS SIDE UP, and it is not
    spr(P,['#################'],cx-36,y1-9,{'#':CARD[4]}); spr(P,HEART,cx+26,y1-17,{'#':PINK})
def slot(P,by,cx=X,look_=0,shut=False,glad=False):
    """the hand hole, and behind it his own face, ducked: his eyes as in every picture, level"""
    y0=round(by)-H; a,b=y0+25,y0+43; cx=round(cx); inside=lambda x,y,m=0:a-m<=y<b+m and abs(x+.5-cx)<26+m-(2 if y in (a-m,b+m-1) else 0)
    T=Pic(200,240); T.parts=[]; sit(T,cx,G,'front',hview='tq' if look_ else 'front',mirror=look_<0,eye='shut' if shut else 'glad' if glad else 'open'); src=T.im.load()
    d=(a+b)//2-(G+FACE)
    for y in range(a-1,b+1):
        for x in range(cx-28,cx+28):
            if not inside(x,y,1): continue
            v=src[x,y-d] if inside(x,y) and 0<=y-d<240 else None
            P.p[x,y]=CARD[4] if not inside(x,y) else DIM if v is None or not v[3] else C if y==a and v in (A,L) else v
_=Pic(200,240); sit(_,X,G,'front'); _=[y for g in eyes(_.im) for _x,y in g]; FACE=(min(_)+max(_))//2-G
def feet(P,cx,step):
    for s,k in ((-1,0),(1,1)): u=3 if (step+k)%2 else 0; cream(P,P.ell(cx+s*19,G-1-u,11,7))
def puffs(P,m,big=1.):
    if not 0<=m<11: return                                                       # (the last picture is empty: then he is somewhere else)
    for i in range(-3,9):
        a=2*math.pi*i/9+.3 if i>=0 else 2*math.pi*i/3; d=(10+30*ease(min(1,m/8)))*big*(.3 if i<0 else 1 if i%2 else .74); r=max(0,(15-abs(m-3)*1.7)*(1 if i%2 else .8))
        if r<1.5: continue
        cx,cy=X+d*math.cos(a),G-46+d*.95*math.sin(a)
        for x,y in P.ell(cx,cy,r,r*.92):
            if m<8 or (x+y)%2==0: P.p[x,y]=hx('#fff3d6') if (x-cx)+(y-cy)<2 else hx('#d9ccff')
    for i in range(7): a=2*math.pi*i/7; d=20+m*3.6; spr(P,['.#.','###','.#.'] if m<8 else ['#'],X+d*math.cos(a)-1,G-48+d*.8*math.sin(a),{'#':(LIME,PINK,LAV)[i%3]})
def held(P,y,**f): sit(P,X,G,'front',arms=(-118,-62),**f); crate(P,y)              # over his head on two raised paws
UP=G-90
def on(n):                                                                        # 86: nobody looking? 32 to 85 he is in it
    P=tall()
    if n<14: v=1 if n<7 else -1; sit(P,X,G,'front',hview='tq',mirror=v<0,dx=v,squash=2 if n%7<2 else 0,eye='shut' if n in (6,7) else 'open'); return P
    if n<20: crate(P,key(n,(14,G),(19,UP)),cx=X+round(key(n,(14,30),(19,0)))); sit(P,X,G,'front',arms=(None,None) if n<17 else (-118,-62),eye='glad',mouth='grin'); return P
    if n<24: held(P,UP+[0,-3,-4,-3][n-20],eye='glad',mouth='grin'); return P
    if n<28: sit(P,X,G,'front',squash=[0,2,6,8][n-24],eye='shut'); crate(P,[G-60,G-30,G-6,G+4][n-24]); return P
    whole(P)
    if n<32: crate(P,G+4,[H-8,H-4,H+4,H][n-28]); return P
    if n<56: k=n-32; crate(P,G+4); slot(P,G+4,look_=0 if k<5 else 1 if k<11 else -1 if k<18 else 0,shut=k in (0,5,11,18,22),glad=k>18); return P
    if n<80:                                                                      # off on his toes, box and all, and back
        k=n-56; dx=round(key(n,(56,0),(66,12),(68,12),(78,0))); u=0 if 10<=k<13 else [6,8,6,4][k%4]
        if u: feet(P,X+dx,k//2)
        crate(P,G+4-u,cx=X+dx); slot(P,G+4-u,cx=X+dx,look_=0 if not u else 1 if k<10 else -1); return P
    k=n-80; crate(P,G+4); slot(P,G+4,shut=k in (2,3)); return P
def bang(n):                                                                      # 14: found! it jumps
    P=tall(); whole(P); u=[4,10,13,13,10,4,0,0,0,0,0,0,0,0][n]
    if u>6: feet(P,X,n)
    crate(P,G+4-u,[H,H+4,H+4,H,H,H,H-6,H-2,H,H,H,H,H,H][n]); 
    if n not in (6,7): slot(P,G+4-u-(4 if n in (1,2) else 0),shut=n in (10,))
    if 1<=n<12: spr(P,['#####']*2+['.###.']*7+['.....','.###.','.###.','.###.'],X-2,G-H-TOP-22-u-(3 if n in (1,2) else 0),{'#':LIME})
    return P
def poof(n):                                                                      # 16: it squeezes up, and there is a soft cloud
    P=tall(); whole(P)
    if n<3: crate(P,G+4,[H-10,H-22,H-30][n])
    elif n<5: T=tall(); crate(T,G+4); c=T.im.crop(T.im.getbbox()); w,h=[(62,126),(26,142)][n-3]; P.im.alpha_composite(c.resize((w,h),Image.NEAREST),(X-w//2,G+4-h)); P.p=P.im.load()
    puffs(P,n-4,1.15); return P
def none(n):                                                                      # 44: it goes up by itself, and there is nobody
    P=tall(); whole(P)
    if n<30:
        u=round(key(n,(0,0),(8,40),(20,40),(24,0))); crate(P,G+4-u)
        if u>8:
            for i in range(3): spr(P,['.#.','###','.#.'],X-21+i*20+(n%3),G-round(u*.4)-4+(i%2)*4,{'#':(LIME,PINK,LAV)[i]})
        if 12<=n<20: spr(P,['.###.','#...#','....#','..##.','..#..','.....','..#..'],X-2,G-24,{'#':TAPE})
    elif n<38: crate(P,G+4,[66,48,30,16,8,5,3,2][n-30])
    elif n<43:
        for i in range(8): a=2*math.pi*i/8; d=30+(n-38)*6; spr(P,['##','##'] if n<41 else ['#'],X+d*math.cos(a),G+d*.35*math.sin(a),{'#':CARD[3]})
    return P
def back_(n):                                                                     # 70: it lands, he looks out, over his shoulder it goes
    P=tall()
    if n<8: whole(P); crate(P,[G-104,G-78,G-36,G+4,G-10,G-13,G-6,G+4][n],[H-24,H,H+4,H-14,H-2,H+2,H,H-6][n]); return P
    if n<30: whole(P); k=n-8; crate(P,G+4); slot(P,G+4,look_=-1 if 3<=k<9 else 1 if 9<=k<15 else 0,shut=k in (0,3,9,15,19),glad=k>15); return P
    if n<34: sit(P,X,G,'front',arms=(-118,-62),squash=[5,3,0,-2][n-30],eye='glad',mouth='grin'); crate(P,[G-22,G-54,G-86,UP-2][n-30]); return P
    if n<42: held(P,UP+[0,-2,-3,-2][n%4],eye='glad',mouth='grin',tilt=[-4,4][(n//4)%2]); return P
    if n<47:
        k=n-42; T=tall(); crate(T,G-90); c=T.im.crop(T.im.getbbox()); z=[.9,.72,.5,.3,.14][k]; c=c.resize((round(c.width*z),round(c.height*z)),Image.NEAREST)
        P.im.alpha_composite(c,(X-10+k*14,34+k*k*3)); P.p=P.im.load(); sit(P,X,G,'front',arms=(-140,-40),eye='glad',mouth='grin'); return P
    sit(P,X,G,'front',arms=(-150+10*sn(n/6),-30-10*sn(n/6)) if n<64 else (None,None),eye='glad',mouth='grin',tilt=[-4,4][(n//4)%2] if n<64 else 0); return P
CLIPS.update({'box.on':(on,86),'box.bang':(bang,14),'box.poof':(poof,16),'box.none':(none,44),'box.in':(back_,70)})
