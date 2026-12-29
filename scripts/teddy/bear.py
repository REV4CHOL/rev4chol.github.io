# His poses: standing and on all fours (three-quarter, looking right; and from behind, going up to the right), and the approved sitting bear in layers.
from parts import *
def cords(P,area,ox,oy,dark=0,line=True,keep=()):
    xs=[x for x,_ in area]; ys=[y for _,y in area]; x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
    def col(x,y):
        u,v=((x-x0+.5)/(x1-x0+1)-.5)*2,((y-y0+.5)/(y1-y0+1)-.5)*2
        t=dark+max(0,u*.36+v*.42+.30*(u*u+v*v))+(BAY[(y-oy)%4][(x-ox)%4]/16-.5)*.15; return (LIT if t<.44 else MID if t<.86 else DARK)[((x-ox)//2)%2]
    P.put(area,col,line,keep)
def cream(P,area,dark=0,keep=()): P.put(area,P.ball(area,CREAM,-dark),True,keep)
def arm(P,sx,sy,deg,ln=11.5,dark=0,on=None):
    """a short arm grown out of the shoulder at (sx,sy), which stays where it is however the arm turns (owner, 2026-12-29: "I dont like his arm
    looking detached"): a round of fur at the joint, widening into the paw, and no black line where it lies on his body (on his head there is one). on: the card his body is on"""
    t=math.radians(deg); c,s=math.cos(t)*8.5,math.sin(t)*8.5; a=P.ell(sx+c,sy+s,ln,8.4,deg)
    for i in range(5): a|=P.ell(sx+c*i/5,sy+s*i/5,5.6+.5*i,6.8+.3*i)
    p=(on or P).p; joint={(x,y) for x in range(max(0,round(sx)-9),min(P.w,round(sx)+10)) for y in range(max(0,round(sy)-3),min(P.h,round(sy)+10)) if p[x,y][3] and p[x,y]!=INK and not (P.head and P.head[x,y][3])}
    cream(P,a,dark,joint); P.parts.append('arm'); return a
def stand(P,cx,gy,near=(0,0),far=(0,0),sway=0,bob=0,arms=(150,35),h=None,tilt=0,**face_):
    """near and far: each foot's step (along, up); sway: the body's lean over the foot it stands on; arms: degrees, 0 to his front, 90 down"""
    g=gy; b=g-bob; s=sway
    fl=P.ell(cx+10+far[0],g-7-far[1],9.6,6.8)|P.ell(cx+9+far[0]*.7,g-14-far[1]*.7,8,9); cream(P,fl,.12)
    arm(P,cx+15+s,b-55,arms[1],dark=.06)
    t=P.ell(cx+s*.7,b-50,16.5,15); cream(P,t)
    for x0 in (-11,8):                                                          # the straps
        st={(x,y) for x,y in t if x0<=x-round(cx+s*.8)<x0+5 and y<b-42}; P.put(st,lambda x,y:hx('#d6b594') if x-round(cx+s*.8)<x0+3 else hx('#c09a7a'),True)
    nl=P.ell(cx-8+near[0],g-7-near[1],10.6,7.4)|P.ell(cx-8+near[0]*.7,g-14-near[1]*.7,8.6,9); 
    hipf=P.ell(cx+9+far[0]*.45+s*.3,b-22-far[1]*.5,10.5,8.8); hipn=P.ell(cx-8+near[0]*.45+s*.3,b-21.5-near[1]*.5,11.6,9.4)
    seat=P.ell(cx+s*.5,b-32,20.5,14.5,0,2.3); ox=round(cx+s*.5)
    cords(P,hipf,ox,b,.22); cream(P,nl); shorts=seat|hipn; cords(P,shorts,ox,b,0,True,keep=hipf); 
    for q in [(ox+3,y) for y in range(b-38,b-20)]:
        if q in shorts: P.p[q]=DARK[1]
    for k in range(5): 
        q=(ox-14+k*3,round(b-24+k*.6))
        if q in shorts and k in (0,1): P.p[q]=DARK[0]
    c=cx+s*.6; band={(x,y) for x in range(int(c-18),int(c+19)) for y in range(b-48,b-36) if -47+.010*(x-c)**2*-1+3.2<=y-b<-41.4+3.2-.010*(x-c)**2 and abs(x-c)<17.6}
    P.put(band,lambda x,y:hx('#9c775b') if x>c+12 else hx('#d6b594') if y-b<-41.4-.010*(x-c)**2 and x<c+8 else hx('#c09a7a'))
    P.stick(BOW,cx+3+s*.9,b-54)
    arm(P,cx-15+s,b-54,arms[0])
    P.stick(h or head('tq',tilt,**face_),cx+s*1.3,b-60); P.parts+=['leg','leg','head']
def cubq(P,cx,gy,fn=(0,0),ff=(0,0),hn=(0,0),hf=(0,0),bob=0,rump=0,nod=0,reach=0,wag=0,tilt=0,**face_):
    """on all fours, THREE-QUARTER (owner: no side angle): he comes toward the lower right, his bottom behind him to the upper left.
    Steps are (along, up); along goes down the floor's own slope. wag: his bottom from side to side"""
    g=gy; b=g-bob; r=b-rump; W_=wag; at=lambda p:(p[0],p[0]*.38-p[1])
    x,y=at(hf); cream(P,P.ell(cx-13+x,g-13+y,8.6,6.2)|P.ell(cx-14+x*.7,g-19+y*.7,7,8),.22)                    # the far hind foot
    x,y=at(hn); hipy=r-27+y*.4
    seat=P.ell(cx-20+W_,r-37,19,17,-10); torso=P.ell(cx-3+W_*.4,b-33,18,16,8); cream(P,torso)
    cords(P,seat,cx+W_,r)
    ring={(X,Y) for X in range(cx-22,cx+8) for Y in range(r-60,b-14) if abs(X+.5-(cx-7+W_*.7-.016*(Y-(r-36))**2+(Y-(r-36))*.16))<3.4 and abs(Y-(r-36))<17}; wide=torso|seat
    ring={(X,Y) for X,Y in ring if any((X,Y+k) in wide for k in (-1,0,1))}
    P.put(ring,lambda X,Y:hx('#d6b594') if Y<r-38 else hx('#c09a7a') if Y<r-28 else hx('#9c775b'))
    for x0,y0,n in ((-34,-46,8),(-37,-39,9)):                                                                  # the cloth pulled over his bottom
        for k in range(n):
            q=(round(cx+W_+x0+k),round(r+y0-k*.45+.05*k*k))
            if q in seat: P.p[q]=DARK[0]
    foot=P.ell(cx-26+x,g-10+y,10.6,7)|P.ell(cx-27+x*.7,(g-9+y+hipy)/2,8.4,9); cream(P,foot)
    hip=P.ell(cx-27+x*.5+W_,hipy,12.4,11.4); cords(P,hip,cx+W_,r,.06,True,keep=seat)
    for X,Y in hip:
        if (X,Y-1) not in hip and (X,Y-1) in seat and X>cx-37+W_: P.p[X,Y-1]=DARK[0]
    x,y=at(ff); a=P.ell(cx+19+x,g-12.5+y,7.6,11.6)
    if x>6:                                                                                                  # stretched out before him: the arm between paw and shoulder
        for i in range(6): a|=P.ell(cx+14+(5+x)*i/6,b-25+(12.5+y)*i/6,7.4,7.4+.6*i)
    cream(P,a,.14)                                                   # his far front paw
    neck=P.ell(cx+9,b-26+nod*.6,13,9); cream(P,neck,.10)
    P.stick(BOW,cx+13+reach*.6,b-24+nod*.7)
    x,y=at(fn); cream(P,P.ell(cx+x,g-11.5+y,8.8,13))                                                            # and the near one
    P.stick(head('tq',tilt,**face_),cx+10+reach,b-26+nod); P.parts+=['leg','leg','arm','arm','head']
# ---- the approved sitting bear in layers: his head and arms come off, his body stays the still's own pixels
def layers(view,armseeds,torso):
    im=S[view].copy(); p=im.load(); h=HEADS[view][0].load(); hp={(x,y) for y in range(124) for x in range(90) if h[x,y][3]}
    arms=[cut(S[view],[s],s,lambda x,y:54<y<86) for s in armseeds]; ap=set()
    for a,_ in arms: q=a.load(); ap|={(x,y) for y in range(124) for x in range(90) if q[x,y][3] and q[x,y]!=INK}
    for z in hp|ap: p[z]=(0,0,0,0)
    keep=[(x,y) for y in range(124) for x in range(90) if p[x,y]==INK and not any(0<=x+a<90 and 0<=y+b<124 and p[x+a,y+b][3] and p[x+a,y+b]!=INK for a,b in N8)]
    for z in keep: p[z]=(0,0,0,0)
    U=Pic(90,124); cream(U,U.ell(*torso),.05); U.im.alpha_composite(im); return U.im,arms
SIT={'front':layers('front',[(20,65),(70,65)],(43,66,15.5,14)),'tq':layers('tq',[(20,64),(70,62)],(45,66,16,14)),'back':layers('back',[],(47,66,14,14)),'back.arm':layers('back',[(20,65),(70,65)],(47,66,14,14))}
STRAP=cut(S['front'],[(57,62)],(0,0),lambda x,y:54<y<86 and 40<x<60)[0]                       # (cut away with his right arm: put back when that arm moves)
NECK={'front':(42,56),'tq':(44,56),'side':(46,55),'back':(47,56)}; SHO={'front':((29,63),(64,62)),'tq':((31,62),(62,61)),'back':((30,62),(62,62))}
def sit(P,ox,gy,view='front',arms=(None,None),squash=0,h=None,dx=0,dy=0,tilt=0,hview=None,mirror=False,over=False,rise=0,**face_):
    """the sitting bear; arms: None as in the still, or an angle; squash: rows taken out of (or added to) his body; over: his arms before his face"""
    body,rest=SIT['back.arm' if view=='back' and arms!=(None,None) else view]; T=Pic(130,150); X,Y=20,20; T.im.alpha_composite(body,(X,Y)); T.p=T.im.load()
    def limbs():
        for k,a in enumerate(arms):
            if not rest: T.parts.append('arm'); continue                          # (a body whose arms were never taken off it)
            if k and a is not None and view=='front': T.im.alpha_composite(STRAP,(X,Y+squash)); T.p=T.im.load()
            if a is None: T.im.alpha_composite(rest[k][0],(X,Y+squash)); T.p=T.im.load(); T.parts.append('arm')
            elif callable(a): a(T,X,Y+squash)
            else: arm(T,SHO[view][k][0]+X,SHO[view][k][1]+Y+squash,a)
    if squash:                                                                    # soft: rows leave the body evenly, never the face
        b=T.im.crop((0,Y+56,130,Y+124)); n=68-squash; o=Image.new('RGBA',(130,150)); o.paste(b.resize((130,n),Image.NEAREST),(0,Y+124-n)); T=Pic(im=o)
    if not over: limbs()
    hp=h or head(hview or view,tilt,**face_); hp=flip(hp) if mirror else hp; at=(X+NECK[view][0]+dx,Y+NECK[view][1]+dy+squash); T.stick(hp,*at); H=Pic(*T.im.size); H.stick(hp,*at); T.head=H.p
    if over: limbs()
    P.stick((T.im,(X+45,Y+120)),ox,gy-rise); P.parts+=T.parts+['leg','leg','head']

# ---- from behind, going away up the floor to the right
def pocket(P,cloth,x,y,w=13,h=13,sk=-.28):
    a={(X,Y) for X in range(x,x+w) for Y in range(y-8,y+h+8) if y<=Y-round((X-x)*sk)<y+h and (X,Y) in cloth}
    P.put(a,lambda X,Y:LIT[1] if (X-x)//2%2 else hx('#c09a7a'),True)
    for X,Y in a:
        if Y-round((X-x)*sk)==y+2 and (X-x)%3!=2: P.p[X,Y]=hx('#ecd9b8')
def standb(P,cx,gy,near=(0,0),far=(0,0),sway=0,bob=0,arms=(155,25),tilt=0,h=None):
    g=gy; b=g-bob; s=sway; at=lambda p:(p[0],-p[0]*.3-p[1])
    x,y=at(far); f=P.ell(cx+9+x,g-9+y,9.4,6.4)|P.ell(cx+9+x*.7,g-15+y*.7,8,9); cream(P,f,.12)
    x2,y2=at(near); n=P.ell(cx-8+x2,g-7+y2,10.2,7)|P.ell(cx-8+x2*.7,g-14+y2*.7,8.6,9); cream(P,n)
    arm(P,cx+14+s,b-54,arms[1],dark=.06); arm(P,cx-14+s,b-54,arms[0])
    t=P.ell(cx+s*.7,b-50,16.5,15); cream(P,t,.04); ox=round(cx+s*.8)
    for sg in (-1,1):                                                               # the straps cross behind him
        a={(X,Y) for X,Y in t if abs((X+.5-ox)-sg*(Y-(b-53))*.62)<2.9 and Y<b-41}; P.put(a,lambda X,Y:hx('#d6b594') if (X*3+Y)%7 else hx('#ecd9b8'),True)
    seat=P.ell(cx+s*.5,b-32,20.8,14.8,0,2.3); hf=P.ell(cx+9+x*.4+s*.3,b-22+y*.4,10.8,9); hn=P.ell(cx-8+x2*.4+s*.3,b-21.5+y2*.4,11.4,9.4); o2=round(cx+s*.5)
    cloth=seat|hf|hn; cords(P,cloth,o2,b)
    for Y in range(b-40,b-19):
        if (o2,Y) in cloth: P.p[o2,Y]=DARK[1]
    pocket(P,cloth,o2+4,b-31)
    c=cx+s*.6; band={(X,Y) for X in range(int(c-20),int(c+21)) for Y in range(b-50,b-34) if abs(X-c)<18.4 and -45.4-.010*(X-c)**2*1<=Y-b<-39.6-.010*(X-c)**2}
    P.put(band,lambda X,Y:hx('#9c775b') if X>c+12 else hx('#d6b594') if Y-b<-42.6-.010*(X-c)**2 and X<c+8 else hx('#c09a7a'))
    P.stick(h or head('back',tilt),cx+s*1.3,b-60); P.parts+=['leg','leg','head']
def cubb(P,cx,gy,fn=(0,0),ff=(0,0),hn=(0,0),hf=(0,0),bob=0,rump=0,wag=0,nod=0,tilt=0):
    """on all fours, from behind: his bottom nearest, his head beyond it to the upper right"""
    g=gy; b=g-bob; r=b-rump; at=lambda p:(p[0],-p[0]*.38-p[1])
    x,y=at(fn); cream(P,P.ell(cx+x*.6,g-23+y,7.6,9),.08)                                                # his left front leg, beyond him: hidden by him
    P.stick(head('back',tilt),cx+15,b-29+nod)
    t=P.ell(cx+6+wag*.4,b-32,17,14,-14); cream(P,t,.06)
    for d in (-6,6):
        a={(X,Y) for X,Y in t if abs((X-cx-8)+(Y-(b-40))*.5-d)<2.6 and Y<b-30}; P.put(a,lambda X,Y:hx('#d6b594') if (X*3+Y)%7 else hx('#ecd9b8'),True)
    # his right front leg is on the side we see: whole, from his shoulder to its paw, before his cheek (owner, 2026-12-29, of the
    # paw alone, when his head hid the leg: "This animation got a leftover arm or leg")
    x,y=at(ff); x4,y4=x*.4,y; a=set()
    for i in range(7): a|=P.ell(cx+17+(5+x*.8)*i/6,b-30+(g-19+y-b+30)*i/6,7.6-.2*i,7.6+.1*i)
    cream(P,a,.10)
    x,y=at(hf); cream(P,P.ell(cx+7+x,g-8+y,9,6.4)|P.ell(cx+6+x*.7,g-14+y*.7,7.6,8),.10)
    x,y=at(hn); cream(P,P.ell(cx-19+x,g-7+y,10.4,6.9)|P.ell(cx-18+x*.7,g-13+y*.7,8.4,9))
    w_=cx+wag; seat=P.ell(w_-7,r-29,22,18.6,-8,2.15); 
    ring={(X,Y) for X in range(w_-26,w_+22) for Y in range(r-62,r-22) if abs(math.hypot((X+.5-(w_-6))/21.5,(Y+.5-(r-30))/21.5)-.93)<.115 and Y<r-34+(X-w_)*.62 and X>w_-19}
    P.put(ring,lambda X,Y:hx('#d6b594') if X<w_+4 else hx('#c09a7a'))
    cords(P,seat,w_,r)
    for k in range(29):
        q=(round(w_-5-.004*(k-14)**2),r-44+k)
        if q in seat: P.p[q]=DARK[1]
    pocket(P,seat,w_-1,r-34); P.parts+=['leg','leg','arm','arm','head']
    seen=flood(P.p,P.w,P.h,(round(cx+19.5+x4),round((b-30+g-19+y4)/2))); ys=[Y for _,Y in seen]
    assert max(ys)-min(ys)>=21,f'his front leg is in pieces: {max(ys)-min(ys)} dots of it hold together'
