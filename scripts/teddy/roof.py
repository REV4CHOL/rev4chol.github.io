# What he does on the god's roof and nowhere else (owner, 2026-12-31: "give the bear some 3 special cute animations inside About page"). WORK's sheet
# (bake.py) knows nothing of these: film.py alone takes them. WHAT HE PLAYS WITH IS OF THIS WORLD ("the objects the bear carry and interact with, I want them to be
# in the theme of our overall art direction"): the god's metal and his eyes in their own colours (scripts/overseer/bake.py), the black hole, the clouds, the mast, film. A frame is a card of its own, taller than the others: things come down to him from the sky.
import math
from acts import *
RX,RG=130,260
class Sky(Pic):
    """a card of several: what lies behind him, himself, what he holds, his arms over it; `on` begins the next. (He looks the same in many frames, and so do his things:
    apart, each of them is on the sheet once.)"""
    def __init__(s): super().__init__(260,280); s.cards=[s.im]
    def on(s): s.im=Image.new('RGBA',(s.w,s.h),(0,0,0,0)); s.p=s.im.load(); s.cards.append(s.im); return s
    def whole(s):
        o=Image.new('RGBA',(s.w,s.h),(0,0,0,0)); [o.alpha_composite(c) for c in s.cards]; return o
def sky(): return Sky()
none=lambda T,x,y:None
LIME2,WHITE=map(hx,('#8fbf00','#f1ebff')); VIO,VIO3=map(hx,('#b9a7ff','#6b6296')); NIGHT,METAL=map(hx,('#1c1a5a','#5147b0')); GOLD=hx('#f0b03a')
IRIS={'cyan':('#1f55f2','#58d0ee'),'lime':('#8fbf00','#c8ff00'),'pink':('#c41f4b','#ff5fa2'),'lav':('#5147b0','#b9a7ff')}
def area(rows,x,y): return {(round(x)+i,round(y)+j) for j,r in enumerate(rows) for i,c in enumerate(r) if c!='.'}
def line(P,x0,y0,x1,y1,col,sag=0):
    n=int(max(abs(x1-x0),abs(y1-y0)))+1
    for i in range(n+1):
        t=i/n; x,y=round(x0+(x1-x0)*t),round(y0+(y1-y0)*t+sag*4*t*(1-t))
        if 0<=x<P.w and 0<=y<P.h: P.p[x,y]=col
def eye_(P,x,y,rx,ry,colour='cyan',open_=1.,look=(0,0)):
    """one of the god's eyes, small: the almond, the iris, the slit"""
    x,y=round(x),round(y); at=[(X,Y) for Y in range(-ry-1,ry+2) for X in range(-rx-1,rx+2)]; wide=lambda X,Y,g=0.: (abs(X)/(rx+g))**1.7+(abs(Y)/max(.4,ry*open_+g))**1.35<=1
    if open_<.3:                                                                  # (shut, and glad)
        for X in range(-rx+1,rx): P.p[x+X,y+round(-1.6*(1-(X/rx)**2))+1]=INK
        return
    a,b=(hx(c) for c in IRIS[colour]); R=min(rx*.62,ry*.98)
    for X,Y in at:
        if wide(X,Y): P.p[x+X,y+Y]=VIO if Y<-ry*.4 else WHITE
        elif wide(X,Y,1.): P.p[x+X,y+Y]=INK
    for X,Y in at:
        d=math.hypot(X-look[0],Y-look[1])
        if wide(X,Y) and d<=R+.3: P.p[x+X,y+Y]=a if d>R*.62 else b
        if wide(X,Y) and X==look[0] and abs(Y-look[1])<=max(1,R*.6): P.p[x+X,y+Y]=INK
    g=(x+look[0]-max(1,round(R*.4)),y+look[1]-max(1,round(R*.4)))
    P.p[g]=WHITE
def star(P,x,y,n=0,face_=True,awake=True,r=15,tilt=0):
    """a spark of the god that has come down as the comet does: four long points in steps, white hot, and one of his eyes, which looks at the bear; (x, y) its middle"""
    x,y=round(x),round(y); o={(x+i,y+j) for i in range(-r-4,r+5) for j in range(-r-4,r+5) if (abs(i)//2*2/(r+4))**.72+(abs(j)//2*2/(r+4))**.72<=1}   # (in steps of two: all here is made of blocks)
    P.put(o,lambda X,Y:METAL if (X-x)+(Y-y)>9 else VIO if (X-x)+(Y-y)>4 or (abs(X-x)<2 or abs(Y-y)<2) and abs(X-x)+abs(Y-y)>13 else WHITE)
    eye_(P,x,y,7,5,'cyan',1. if awake else .1)
def glints(P,x,y,n,r=17,k=4):
    for i in range(k):
        a=i/k+n/40; q=(n//3+i)%4
        if q<3: spr(P,['#'] if q!=1 else ['.#.','###','.#.'],x+r*cs(a)-(q==1),y+r*.9*sn(a)-(q==1),{'#':WHITE if i%2 else VIO})
def held(P,n,thing,**f):
    """he sits with something between his tummy and his paws: his body, the thing, his arms over it"""
    q=f.pop('squash',0); U=sky(); sit(U,RX,RG,'front',arms=(none,none),squash=q,**f); P.im.alpha_composite(U.im); P.on(); thing(P); P.on()
    y0=RG-120+q; k=f.get('_k',0); arm(P,RX-45+25,y0+66,f_:=62+round(2*sn(n/22)),on=U); arm(P,RX-45+64,y0+65,180-f_,on=U); P.parts+=['leg','leg','head']
def catch(n):                                                                     # 96: a star falls, he catches it, holds it, lets it go
    P=sky()
    if n<24:
        t=n/24; sx,sy=RX+86-86*t**1.1,RG-242+111*t**1.6; up=n>=8
        for i in range(1,7): spr(P,['##','##'] if i<3 else ['#'],sx+i*6*(1.05-t*.5),sy-i*9*(.6+t*.4),{'#':WHITE if i<3 else VIO if i<5 else METAL})
        P.on(); sit(P,RX,RG,'front',arms=(-118,-62) if up else (None,None),over=up,eye='wide',mouth='oh' if n>=6 else 'smile',look=(0,0),dy=-1 if up else 0,squash=-2 if up else 0,tilt=4 if n<12 else 0); P.on(); star(P,sx,sy,n,tilt=(1-t)*1.2); return P
    if n<32:
        k=n-24; q=[2,6,8,6,3,1,0,0][k]; sit(P,RX,RG,'front',arms=(-118,-62),over=True,eye='shut' if k<3 else 'glad',mouth='smile' if k<3 else 'grin',squash=q); P.on(); star(P,RX,RG-131+q,n); glints(P,RX,RG-131,n,26+k,6); return P
    if n<76:
        s=sn((n-32)/22); held(P,n,lambda T:star(T,RX,RG-52+(1 if s>0 else 0),n,awake=(n//2)%16!=0),squash=1+round(.8*s),tilt=2*round(2.4*s),eye='glad',mouth='smile' if n<44 else 'grin',dy=1); glints(P,RX,RG-50,n,46,6); return P
    t=(n-76)/20; sy=RG-131-110*t**1.5; sit(P,RX,RG,'front',arms=(-118,-62) if n<90 else (None,None),over=n<90,eye='glad' if n%20>2 else 'shut',mouth='grin',squash=-1); P.on(); star(P,RX+8*sn(t),sy,n)
    for i in range(1,4): spr(P,['#'],RX+8*sn(t-.05*i)+[-3,3,0][i-1],sy+14+i*6,{'#':VIO})
    return P
def cube(P,x,y,s=11,turn=0,colour='cyan',open_=1.):
    """one of the god's own cubes, small: his night metal, a lit top, an eye"""
    x,y=round(x),round(y); f={(x+i,y+j) for i in range(s) for j in range(s)}; t={(x+i+j,y-1-j) for j in range(4) for i in range(s)}; r={(x+s+j,y+i-j) for j in range(4) for i in range(s)}
    P.put(f|t|r,lambda X,Y:(WHITE if Y==y-1 or X-x==-(Y-y)-1 else VIO) if (X,Y) in t else METAL if (X,Y) in r else VIO3 if X==x or Y==y else NIGHT); eye_(P,x+s//2,y+s//2+1,s//2-1,3 if s>9 else 2,colour,open_)
def hole(P,x,y,n,front,r=27):
    """the black hole as his halo: a wide flat ring, white where it is hottest, going round"""
    for Y in range(-9,10):
        for X in range(-r-1,r+2):
            d=math.hypot(X,Y*3.4)
            if (Y>=0)!=front or not r-8<=d<=r: continue
            a=math.atan2(Y*3.4,X)/math.tau-n/40; k=(d-(r-8))/8; q=(math.floor(a*22)+math.floor(k*3))%3
            P.p[round(x)+X,round(y)+Y]=WHITE if k<.4 and q else VIO if k<.72 and q!=1 or k<.4 else METAL
def little(n):                                                                    # 96: he plays the god: his eyes shut, he floats, and four cubes go round him
    P=sky(); up=key(n,(6,0),(26,20),(66,20),(70,0)) if n<70 else 0; bob=round(2*sn(n/20)) if 24<n<66 else 0; r=round(up)+bob if n<70 else 0; g=min(1,max(0,(n-4)/18)); m=n-70
    def round_(front):
        for i in range(4):
            a=n/34+i/4; near=sn(a)>0
            if m>=0: cy=[0,0,-9,-13,-9,0,-4,0][min(7,m)]; near=i%2==0; x,y=RX+(-50,38,-34,24)[i],RG-13+(cy if i%2 else cy*.6)-(4 if not near else 0)
            else: x=RX-5+44*cs(a)*g; y=RG-52-r*.6+15*sn(a)*g-(1-g)*0+(1-g)*39
            if near==front and n>3 and m<18: cube(P,x-1,y,9 if not near else 13,i*3+n,('cyan','lime','pink','lav')[i],1. if (n+i*13)%41>3 and not 0<=m<3 else .1)
    if 14<n<68: hole(P,RX-1,RG-128-r,n,False)                                         # his halo
    round_(False); P.on()
    if m<0: sit(P,RX,RG,'front',rise=r,arms=(172,8) if n>8 else (None,None),eye='shut' if not 46<=n<56 else 'half',mouth='smile',squash=0,tilt=0)
    else: sit(P,RX,RG,'front',squash=[8,6,-2,2,0][min(4,m)],eye='shut' if m<3 else 'wide' if m<12 else 'glad',mouth='oh' if m<12 else 'grin',tilt=0 if m<12 else [-4,4][(m//3)%2])
    P.on()
    if 14<n<68: hole(P,RX-1,RG-128-r,n,True)
    round_(True); return P
def kite(n):                                                                      # 96: the wind takes his kite, and him
    P=sky(); gust=round(key(n,(28,0),(44,30),(58,24),(70,30),(80,0))); w=n/14; fly=gust>4
    kx,ky=RX+46+7*sn(w)+(6 if fly else 0),RG-190-gust*.8+6*sn(w*1.3); px,py=RX+25+(2 if fly else 0),RG-gust-76
    line(P,px,py,kx-2,ky+16,VIO,sag=6 if not fly else 1)
    X0,Y0=round(kx),round(ky); a={(X0+i,Y0+j) for j in range(-18,23) for i in range(-17,18) if abs(i)/17+(abs(j)/18 if j<0 else j/22)<=1}; rim=lambda X,Y:any((X+u,Y+v) not in a for u,v in N4)
    P.put(a,lambda X,Y:(WHITE if (X-X0)+(Y-Y0)<0 else VIO) if rim(X,Y) else METAL if X==X0 or Y==Y0 or (Y<Y0)==(X<X0) else NIGHT); eye_(P,X0,Y0,9,6,'pink',1. if n%37>3 else .1,(1 if sn(w)>.5 else -1 if sn(w)<-.5 else 0,2))
    at=lambda i:(kx+1-i*6+3*sn(w+i*.2),ky+23+i*8)
    for i in range(1,6):                                                          # (its tail: five frames of film on a thread)
        x,y=at(i); line(P,*at(i-1),x,y,VIO); x,y=round(x),round(y); P.put({(x+u,y+v) for u in range(-4,5) for v in range(-3,4)},lambda X,Y:VIO3 if abs(Y-y)==3 and (X-x)%2 else NIGHT if abs(Y-y)==3 or abs(X-x)==4 else (LIME,PINK,GOLD,hx('#58d0ee'),VIO)[i-1] if (X-x)+(Y-y)<2 else (LIME2,hx('#c41f4b'),hx('#c09a62'),hx('#1f55f2'),METAL)[i-1])
    s=sn(n/8); P.on()
    if fly: stand(P,RX,RG-gust,near=(-7*s,3+3*s),far=(7*s,3-3*s),sway=round(3+2*s),arms=(-140,-62),h=head('tq',4,'wide' if n<52 else 'glad','oh' if n<52 else 'grin'))
    else:
        q=max(0,3-abs(n-81)) if n>78 else 0; stand(P,RX,RG,near=(-3,0),far=(3,0),bob=round(1+s)+q,sway=round(1.5*s),arms=(150,-62),h=head('tq',0,'glad' if n>84 else 'open','grin' if n>84 or n>16 else 'smile',(0,-1) if 4<n<84 else (0,0)))
    P.on()
    if fly:
        for i in range(5): x=RX-70+((n*9+i*47)%150); y=RG-20-i*31; line(P,x,y,x+12+i%3*4,y,VIO3)
    return P
def helmet(P,cx,cy,n,r=36):
    cx,cy=round(cx),round(cy); ring={(x,y) for x in range(cx-r-3,cx+r+4) for y in range(cy-r-3,cy+r+4) if r-4<math.hypot(x+.5-cx,(y+.5-cy)*1.04)<=r}
    P.put(ring,lambda X,Y:WHITE if math.hypot(X+.5-cx,(Y+.5-cy)*1.04)>r-1.4 and X+Y<cx+cy-r*.5 else VIO if math.hypot(X+.5-cx,(Y+.5-cy)*1.04)>r-1.8 else METAL if (X+Y)%2 or X+Y<cx+cy else NIGHT)
    for i in range(-14,15):                                                       # (the hole on the glass)
        a=math.radians(228+i*1.7); d=r-9-abs(i)%2; P.p[round(cx+d*math.cos(a)),round(cy+d*math.sin(a))]=WHITE if abs(i)<7 else VIO
        if abs(i)<9: P.p[round(cx+(d-3)*math.cos(a)),round(cy+(d-3)*math.sin(a))]=METAL
    for sd in (-1,1):                                                             # (a lens over each ear)
        P.put(P.ell(cx+sd*(r-1),cy+6,5,8),lambda X,Y:METAL if (X-cx)*sd>r-1 else VIO3); P.put(P.ell(cx+sd*r,cy+6,2.2,3.6),lambda X,Y:LIME if (n//4)%6>1 else LIME2,False)
    P.put({(cx+i,cy-r-1-j) for i in range(-6,7) for j in range(3) if abs(i)<7-j},lambda X,Y:METAL if Y<cy-r-2 else VIO3)
    P.put({(cx,cy-r-4-j) for j in range(9)}|{(cx+i,cy-r-8) for i in (-2,-1,1,2)},VIO); P.put({(cx+i,cy-r-15+j) for i in (-1,0,1) for j in (0,1,2)},LIME if (n//6)%2 else LIME2)
def moon(n):                                                                      # 96: a small astronaut: long slow hops, and a salute
    P=sky(); k=n%32; u=0 if n>=64 else round(34*max(0,sn((k-4)/52))) if 4<=k<30 else 0; q=3 if n<64 and (k<4 or k>29) else 0; f=u>2; s=sn(n/16)
    if n<64: stand(P,RX,RG-u,near=(-5,4) if f else (0,0),far=(6,2) if f else (0,0),bob=q,arms=(-165,-22) if f else (150,30),h=head('tq',4 if f else 0,'glad' if f else 'open','grin')); cy=RG-u-86-q*0
    else: stand(P,RX,RG,arms=(150,-74 if n<88 else 30),h=head('tq',0,'open' if n%20>2 else 'shut','grin')); cy=RG-86
    P.on(); helmet(P,RX+3,cy-3,n); return P
MOSS,MOSS2=map(hx,('#6a9200','#34500a')); HX,HY,BAND,CA,CB,IN,LOW,EARS=1.,-19.,21.6,7,10,-2,4.5,((-21.5,-12.5),(21,-12.2))     # (his head's middle from his neck, its half width; a cup's half width and height, how far in and down it sits; his ears from his head's middle)
def music(n):                                                                     # 96: the antenna's radio in his headphones
    P=sky(); b=(n//6)%2; s=1 if (n//12)%2 else -1; q=2 if b else 0; t=6*s if b else 2*s
    sit(P,RX,RG,'front',squash=q,tilt=t,arms=(170+18*s,10+18*s) if b else (150,30),eye='glad' if n%48<36 else 'shut',mouth='grin' if n>12 else 'smile'); P.on()
    # (owner, of these: "Just take previous headphone shape, then change colors and add engraving stuff"; then "the headphone should be greenish, and it should be cupping his ear".
    # So they are drawn in his head's own frame, which turns about his neck: a cup over each ear, the band close over his crown)
    c,z=math.cos(math.radians(t)),math.sin(math.radians(t)); nx,ny=RX-3,RG-64+q
    def of(X,Y): x,y=X+.5-nx,Y+.5-ny; return x*c+y*z-HX,y*c-x*z-HY                  # (from his head's middle, upright)
    box=lambda r:((x,y) for x in range(nx-r,nx+r+1) for y in range(ny-72,ny))
    def cut(X,Y):                                                                 # (the band: a lit edge, a groove along it, short cuts across it, and a mark at its crown)
        u,v=of(X,Y); d,a=math.hypot(u,v),math.degrees(math.atan2(-v,u)); m=abs(a-90)*.44
        if m<6: return WHITE if m+abs(d-BAND-2.6)*1.1<1.9 else MOSS2 if m+abs(d-BAND-2.6)*1.1<3.6 else LIME if d>BAND+4 else LIME2
        return LIME if d>BAND+4 else MOSS2 if d<BAND+1.2 or round(a/4.6)%3==0 and d<BAND+3.4 else LIME2
    P.put({(x,y) for x,y in box(44) if BAND<math.hypot(*of(x,y))<=BAND+5.4 and of(x,y)[1]<-9},cut)
    for sd,(ex,ey) in ((-1,EARS[0]),(1,EARS[1])):
        l=math.hypot(ex,ey); ax,ay=ex/l,ey/l
        def at(X,Y): u,v=of(X,Y); u-=ex; v-=ey; return u*ax+v*ay-IN,(v*ax-u*ay)*sd-LOW      # (outwards from his head, and down along the cup)
        def shell(X,Y):
            o,w=at(X,Y); k=(abs(o)/CA)**2.5+(abs(w)/CB)**2.5; g=math.hypot(o/CA,w/CB)
            if o<-CA*.52: return NIGHT if o>-CA*.68 else VIO3 if w<-2 else METAL       # (the cushion against his head)
            if k>.72: return LIME if w<3 or o>CA*.5 and w<6 else MOSS                 # (its lit edge)
            u,k=o-CA*.16,round(w/3.2)                                             # (three slots that light on the beat, as on the god's jaw, in an oval groove)
            if abs(k)<2 and abs(w-k*3.2)<1.1 and abs(u)<CA*.36: return (WHITE if (n//6+k)%3==0 else LIME) if u<CA*.36-1 else MOSS2
            if .9<math.hypot(u/(CA*.56),w/(CB*.62))<1.13 or abs(u)<.6 and abs(w)>CB*.62: return MOSS2
            return LIME2 if w<5 else MOSS
        P.put({(x,y) for x,y in box(48) if (abs(at(x,y)[0])/CA)**2.5+(abs(at(x,y)[1])/CB)**2.5<=1},shell)
    for sd in (-1,1):
        for i in range(3):
            h_=2+round(5*abs(sn(n/18+i*.21+(sd>0)*.13))); x=round(RX-2+sd*(45+i*6)); P.put({(x+u,RG-94+q-v) for u in (0,1,2) for v in range(-h_,h_+1)},(LIME,PINK,VIO)[i])
    return P
def toast(n):                                                                     # 96: a marshmallow, toasted at the hole's glow
    P=sky(); d=min(1,max(0,(n-10)/50)); eat=n>=64; w=sn(n/16); px,py=RX+35,RG-52; ex,ey=(RX+76,RG-72+w) if not eat else (RX+22,RG-74)
    sit(P,RX,RG,'tq',arms=(None,-14 if not eat else -48),over=eat,eye='open' if n<40 else 'wide' if n<64 else 'glad',mouth='smile' if n<40 else 'oh' if n<72 else 'grin',look=(1,0) if n<64 else (0,0),tilt=0 if not eat else [-4,4][(n//4)%2] if n>76 else 0,squash=2 if n%8<2 and eat else 0)
    P.on()
    if not eat:
        line(P,px-6,py+2,ex,ey-1,VIO); line(P,px-6,py+3,ex,ey,METAL); line(P,px-6,py+4,ex,ey+1,INK)
        for t in (.35,.62): spr(P,['#','#','#'],px-6+(ex-px+6)*t,py+2+(ey-py-3)*t-1,{'#':VIO})
    if n<84:
        X0,Y0=round(ex+4),round(ey); big=max(0,(84-n)/20) if n>=72 else 1; k=max(.45,min(1,big)); m=set()
        for u,v,q in ((-7,2,6),(0,-3,8),(7,1,6.5),(1,4,6)): m|=P.ell(X0+u*k,Y0+v*k,q*k,q*k)
        cool=[(.30,WHITE),(.52,VIO),(.78,hx('#7f9fd6')),(9,METAL)]; warm=[(.34,WHITE),(.60,hx('#ffb3d4')),(.86,PINK),(9,hx('#c41f4b'))]
        P.put(m,lambda X,Y:tone(((Y//2*2-Y0)+(X//2*2-X0)*.35+9)/20,X//2,Y//2,warm if (d>.25 and (X-X0)*.6-(Y-Y0)*.3>12-26*d) else cool))
        if d>.3 and not eat:
            for i in range(3): u=((n/18)+i/3)%1; spr(P,['##','##'] if u<.4 else ['#'],ex+i*6-4,ey-14-15*u,{'#':WHITE if u<.4 else PINK})
    if n>78: spr(P,HEART,RX+34+3*sn(n/12),RG-104-(n-78),{'#':PINK})
    return P
ROOF={'catch':(catch,96),'little':(little,96),'kite':(kite,96),'moon':(moon,96),'music':(music,96),'toast':(toast,96)}
