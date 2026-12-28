# The bear larger, his dots still the robots' size: grown along the pixels' own shapes, then his black line drawn anew one dot thin.
from parts import *
def grow(im,k):
    """k 2: once by shape; k 1.5: twice by shape, then sampled back"""
    b=im.getbbox(); im=im.crop((b[0]-2,b[1]-2,b[2]+2,b[3]+2)) if b[0]>2 and b[1]>2 else im
    e=epx(im); 
    if k!=2:
        e=epx(e); w,h=round(im.width*k),round(im.height*k); o=Image.new('RGBA',(w,h)); q,p=o.load(),e.load()
        for y in range(h):
            for x in range(w): q[x,y]=p[min(e.width-1,int((x+.5)*4/k)),min(e.height-1,int((y+.5)*4/k))]
        e=o
    return thin(e)
def thin(im):
    """lines two dots thick become one: an ink dot goes to the colour beside it when the line still holds without it"""
    p=im.load(); w,h=im.size; ink=lambda x,y:0<=x<w and 0<=y<h and p[x,y]==INK; col=lambda x,y:0<=x<w and 0<=y<h and p[x,y][3] and p[x,y]!=INK
    for (a,b_) in ((1,0),(0,1),(-1,0),(0,-1)):
        ch=[]
        for y in range(h):
            for x in range(w):
                # colour on this side, ink on the far side, and beyond that something that is not ink: the dot is the line's inner half
                if ink(x,y) and col(x-a,y-b_) and ink(x+a,y+b_) and not ink(x+2*a,y+2*b_): ch.append((x,y,p[x-a,y-b_]))
        S={(x,y) for x,y,_ in ch}
        for x,y,c in ch:
            if c not in (K1,K2,W,N1,N2,N3,INKS): p[x,y]=c
    return im
