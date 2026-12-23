import math
from PIL import Image, ImageDraw, ImageFilter
# ---- window: the Immaculate Heart of Mary, drawn in window.py
from window import draw_window
im=draw_window(); im.save('tex/window.png')
mk=Image.new('L',(750,1010),0); md=ImageDraw.Draw(mk); hs=355; HH=470; RR=(HH*HH+hs*hs)/(2*hs)
md.polygon([(375-hs,990),(375-hs,500)]+[(375+u,500-math.sqrt(max(0,RR*RR-(abs(u)+RR-hs)**2))) for u in range(-hs,hs+1,5)]+[(375+hs,990)],fill=255)
for x in (255,495): md.rectangle([x-9,0,x+9,1010],fill=0)
g=Image.composite(im.resize((750,1010)),Image.new('RGB',(750,1010)),mk).filter(ImageFilter.GaussianBlur(5)); g.save('tex/gobo.png')
# ---- wall ornament: ogee lattice + leaf
S=1024; w=Image.new('L',(S,S),0); d=ImageDraw.Draw(w)
def og(x0,s):
    for ph in (0,1):
        pts=[(x0+s*(S/4)*math.sin(2*math.pi*t/200+ph*math.pi)+0,t/200*S) for t in range(201)]
        d.line(pts,fill=255,width=20,joint='curve')
for x in (-S/2,0,S/2,S,1.5*S): og(x,1)
def leaf(x,y,s):
    for k in range(4):
        a=math.pi/2*k; 
        for sg in (-1,1):
            p=[(x+s*(u*math.cos(a)-sg*.34*math.sin(math.pi*u)*math.sin(a)), y+s*(u*math.sin(a)+sg*.34*math.sin(math.pi*u)*math.cos(a))) for u in [i/20 for i in range(21)]]
            d.line(p,fill=255,width=15,joint='curve')
        ex,ey=x+s*1.13*math.cos(a),y+s*1.13*math.sin(a); d.ellipse([ex-16,ey-16,ex+16,ey+16],fill=255)
    d.ellipse([x-24,y-24,x+24,y+24],fill=255)
for x in range(0,S+1,S//2):
    for y in range(0,S+1,S//2): leaf(x+(S/4),y,100); 
w.filter(ImageFilter.GaussianBlur(1)).save('tex/orn.png')
# ---- labyrinth, 11 rings with staggered turns
S=2048; l=Image.new('L',(S,S),0); d=ImageDraw.Draw(l); c=S/2; n=11; R=S*.485; ri=R*.24; st=(R-ri)/n
gaps={0:[270],1:[0,180],2:[90],3:[180,270],4:[0],5:[90,180],6:[270],7:[0,90],8:[180],9:[270,0],10:[90],11:[262]}
for i in range(n+1):
    r=ri+st*i; g=gaps[i]; gw=math.degrees(st*1.0/r)
    b=sorted((x%360) for x in g); 
    for j,x in enumerate(b):
        e=b[(j+1)%len(b)]+(360 if j==len(b)-1 else 0); d.arc([c-r,c-r,c+r,c+r],x+gw,e-gw,fill=255,width=20)
for i in range(n):
    for a in {90:[1,4,6,9],0:[0,3,6,8],180:[0,2,4,7],270:[2,5,8]}.items():
        if i in a[1]:
            t=math.radians(a[0]); d.line([c+(ri+st*i)*math.cos(t),c+(ri+st*i)*math.sin(t),c+(ri+st*(i+1))*math.cos(t),c+(ri+st*(i+1))*math.sin(t)],fill=255,width=20)
for k in range(6):
    t=math.pi/3*k; x,y=c+ri*.55*math.cos(t),c+ri*.55*math.sin(t); d.ellipse([x-ri*.27,y-ri*.27,x+ri*.27,y+ri*.27],outline=255,width=14)
l.save('tex/lab.png')
s=Image.new('RGB',(1500,680)); s.paste(im.resize((500,673)),(0,0)); s.paste(w.resize((480,480)).convert('RGB'),(510,0)); s.paste(l.resize((490,490)).convert('RGB'),(1000,0)); s.save('out/art.png')
