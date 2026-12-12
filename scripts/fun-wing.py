# Draws fun mode's wing (layered feathers) and prints its paths as JSON; with any argument, prints a
# preview SVG instead. Root at the right edge (it touches the button); the arm rises up and out to
# the wrist; three layers of feathers hang from it, pointing down at the root and outward at the tip,
# longest at the tip. Paste the output into Hero.astro (wingL/wingR) if you change it.
import math, sys, json
root=(100,62); wrist=(44,14)
pts=[]
def feather(bx,by,ang,length,width):
    a=math.radians(ang); dx,dy=math.cos(a),-math.sin(a); nx,ny=-dy,dx
    P=lambda t,s:(bx+dx*length*t+nx*width*s, by+dy*length*t+ny*width*s)
    tip=P(1,0); a1=P(.35,1); a2=P(.92,.9); b2=P(.92,-.9); b1=P(.35,-1)
    pts.extend([tip,a2,b2])
    f=lambda p:f"{p[0]:.1f} {p[1]:.1f}"
    return f"M{bx:.1f} {by:.1f}C{f(a1)} {f(a2)} {f(tip)}C{f(b2)} {f(b1)} {bx:.1f} {by:.1f}Z"
def layer(n,len0,len1,w0,w1,ang0,ang1,t0,t1):
    d=''
    for i in range(n):
        t=t0+(t1-t0)*i/(n-1)
        bx=root[0]+(wrist[0]-root[0])*t; by=root[1]+(wrist[1]-root[1])*t
        d+=feather(bx,by,ang0+(ang1-ang0)*t,len0+(len1-len0)*t**0.8,w0+(w1-w0)*t)
    return d
back=layer(13,34,70,7,8,264,182,0.0,1.0)
mid=layer(11,24,42,7,7.5,252,190,0.0,0.92)
front=layer(9,13,22,6.5,6.5,238,200,0.0,0.85)
arm=f"M{root[0]} {root[1]-7}Q{(root[0]+wrist[0])/2+4} {(root[1]+wrist[1])/2-16} {wrist[0]-6} {wrist[1]-1}Q{wrist[0]-2} {wrist[1]+7} {wrist[0]+6} {wrist[1]+5}Q{(root[0]+wrist[0])/2+10} {(root[1]+wrist[1])/2} {root[0]} {root[1]+7}Z"
pts += [(wrist[0]-8,wrist[1]-6),(root[0],root[1]-8),(root[0],root[1]+8)]
x0=min(p[0] for p in pts)-1; y0=min(p[1] for p in pts)-1; x1=root[0]; y1=max(p[1] for p in pts)+1
vb=f"{x0:.0f} {y0:.0f} {x1-x0:.0f} {y1-y0:.0f}"
if len(sys.argv)>1:
    print(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="600" style="background:#0B0D12"><path d="{back}" fill="#9A9890" stroke="#3d4350" stroke-width=".9"/><path d="{mid}" fill="#C9C7C1" stroke="#3d4350" stroke-width=".9"/><path d="{front}" fill="#E8E6E1" stroke="#3d4350" stroke-width=".9"/><path d="{arm}" fill="#E8E6E1" stroke="#3d4350" stroke-width=".9"/></svg>')
else:
    print(json.dumps({'vb':vb,'w':x1-x0,'h':y1-y0,'back':back,'mid':mid,'front':front,'arm':arm}))
