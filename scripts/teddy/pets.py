# Petted: what he does under a hand (owner, 2026-12-29: "they can pet the bear and it will react in cute ways").
from acts import *
def hearts(P,n,k=2,x=0,y=0,per=24):
    """small hearts rising by his ears, one after the other; seamless over `per` frames"""
    for i in range(k):
        t=(n/per+i/k)%1; spr(P,HEART,X+x+(24 if i%2 else -34)+5*sn(t*2+i*.3),G+y-86-30*t,{'#':PINK if t<.7 else hx('#7d3354')})
def nuzzle(n):                                                                    # 48, over and over: his head in the hand
    P=card(); s=sn(n/16); sit(P,X,G,'front',tilt=2*round(3*s),dx=round(2*s),squash=1+round(.8*abs(s)),eye='glad',mouth='smile' if n<24 else 'grin'); hearts(P,n); return P
def hold(n):                                                                      # 60: the hand in both paws; 6 to 53 over and over
    P=card(); on=4<=n<56; q=2*round(2.4*sn((n-6)/16)) if 6<=n<54 else 0
    sit(P,X,G,'front',arms=(-128 if on else None,-52 if on else None),over=on,tilt=q,squash=round(1+sn((n-6)/16)) if on else [0,2,4,2][n%4],eye='glad' if n>2 else 'open',mouth='grin' if on else 'smile')
    if on: hearts(P,n-6)
    return P
def melt(n):                                                                      # 72: down he goes; 24 to 71 over and over
    P=card(); z=n>=24; b=round(.5+.5*sn((n-24)/24)) if z else 0
    sit(P,X,G,'front',dy=round(key(n,(0,0),(24,7)))+(b if z else 0),squash=round(key(n,(0,0),(24,6)))+b,tilt=-6 if z else 0,eye='glad' if n<12 else 'half' if n<24 else 'shut',mouth='smile'); hearts(P,n-24,1); return P
def tickle(n): P=roll(26+n%16); hearts(P,n,1,x=14,y=6); return P                  # 48, over and over: on his back, kicking
def boop(n):                                                                      # 36
    P=card(); on=3<=n<9; sit(P,X,G,'front',dy=2 if on else 0,squash=4 if on else [0,5,3,1][n-13] if 13<=n<17 else -2 if n in (11,12) else 0,eye='wide' if n<3 else 'shut' if n<17 else 'glad',mouth='smile' if n<10 else 'oh' if n<17 else 'grin',tilt=0 if n<18 else [-4,4][(n//4)%2] if n<32 else 0)
    if 13<=n<19:
        for i in range(5): spr(P,['#'],X-10+i*5,G-66+(n-13)*3+[0,2,1,3,0][i],{'#':L})
    return P
def squish(n):                                                                    # 18: a click's quick cuddle
    P=card(); on=4<=n<14; sit(P,X,G,'front',squash=[3,6,8,6,3,-1,-3,-2,0,1,0,0,0,0,2,1,0,0][n],arms=(-128+6*sn(n/5),-52-6*sn(n/5)) if on else (None,None),over=on,eye='shut' if n<3 else 'glad',mouth='smile' if n<4 else 'grin',tilt=[-4,4][(n//4)%2] if 6<=n<14 else 0)
    if n>2:
        for i in range(3): t=(n-3)/15; spr(P,HEART,X-4+(i-1)*(22+12*t),G-104-26*t-(4 if i==1 else 0),{'#':PINK if t<.7 else hx('#7d3354')})
    return P
CLIPS.update({'nuzzle':(nuzzle,48),'hold':(hold,60),'melt':(melt,72),'tickle':(tickle,48),'boop':(boop,36),'squish':(squish,18)})
