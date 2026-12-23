import bpy, math, sys, os
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; face,resw,spp=a[0],int(a[1]),int(a[2])
SP=os.path.dirname(os.path.abspath(__file__)); T=SP+'/tex/'
bpy.ops.wm.read_factory_settings(use_empty=True); sc=bpy.context.scene; C=bpy.context.collection
def img(p,data=False):
    i=bpy.data.images.load(T+p,check_existing=True)
    if data: i.colorspace_settings.name='Non-Color'
    return i
def mat(name,tex=None,scale=.4,tint=(1,1,1),joints=0,rough=None,bump=.5,sat=1,joint_size=(1.1,.5),flat=0):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; L=m.node_tree.links.new; b=n['Principled BSDF']
    g=n.new('ShaderNodeNewGeometry'); mp=n.new('ShaderNodeVectorMath'); mp.operation='SCALE'; mp.inputs[3].default_value=scale; L(g.outputs['Position'],mp.inputs[0])
    def t(suf,data):
        i=n.new('ShaderNodeTexImage'); i.image=img(f'{tex}_{suf}.jpg',data); i.projection='BOX'; i.projection_blend=.25; L(mp.outputs[0],i.inputs[0]); return i
    if tex:
        c=t('Diffuse',0); h=n.new('ShaderNodeHueSaturation'); h.inputs['Saturation'].default_value=sat; L(c.outputs[0],h.inputs['Color'])
        mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; mx.blend_type='MULTIPLY'; mx.inputs[0].default_value=1; mx.inputs[7].default_value=(*tint,1); L(h.outputs[0],mx.inputs[6]); col=mx.outputs[2]
        nz=n.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value=.55; nz.inputs['Detail'].default_value=8; nz.inputs['Roughness'].default_value=.62; L(g.outputs['Position'],nz.inputs['Vector']); rp=n.new('ShaderNodeMapRange'); rp.inputs[1].default_value=.3; rp.inputs[2].default_value=.7; rp.inputs[3].default_value=.62; rp.inputs[4].default_value=1.1; L(nz.outputs[0],rp.inputs[0]); m0=n.new('ShaderNodeVectorMath'); m0.operation='SCALE'; L(col,m0.inputs[0]); L(rp.outputs[0],m0.inputs[3]); col=m0.outputs[0]
        if flat:
            fm=n.new('ShaderNodeMix'); fm.data_type='RGBA'; fm.inputs[0].default_value=flat; L(col,fm.inputs[6]); fm.inputs[7].default_value=(.13,.105,.085,1); col=fm.outputs[2]
        bp=n.new('ShaderNodeBump'); bp.inputs['Strength'].default_value=bump; bp.inputs['Distance'].default_value=.02; L(t('Rough',1).outputs[0],bp.inputs['Height'])
        if joints:
            s=n.new('ShaderNodeSeparateXYZ'); L(g.outputs['Position'],s.inputs[0]); ad=n.new('ShaderNodeMath'); L(s.outputs[0],ad.inputs[0]); L(s.outputs[1],ad.inputs[1])
            cb=n.new('ShaderNodeCombineXYZ'); L(ad.outputs[0],cb.inputs[0]); L(s.outputs[2],cb.inputs[1])
            br=n.new('ShaderNodeTexBrick'); L(cb.outputs[0],br.inputs[0]); br.inputs['Scale'].default_value=1; br.inputs['Brick Width'].default_value=joint_size[0]; br.inputs['Row Height'].default_value=joint_size[1]; br.inputs['Mortar Size'].default_value=.008; br.inputs['Mortar Smooth'].default_value=.4
            br.inputs['Color1'].default_value=(1,1,1,1); br.inputs['Color2'].default_value=(.78,.76,.74,1); br.inputs['Mortar'].default_value=(.42,.38,.34,1)
            m2=n.new('ShaderNodeMix'); m2.data_type='RGBA'; m2.blend_type='MULTIPLY'; m2.inputs[0].default_value=joints; L(col,m2.inputs[6]); L(br.outputs[0],m2.inputs[7]); col=m2.outputs[2]
            b2=n.new('ShaderNodeBump'); b2.invert=True; b2.inputs['Strength'].default_value=.7; b2.inputs['Distance'].default_value=.02; L(br.outputs[1],b2.inputs['Height']); L(bp.outputs[0],b2.inputs['Normal']); bp=b2
        L(col,b.inputs['Base Color']); L(bp.outputs[0],b.inputs['Normal'])
    else: b.inputs['Base Color'].default_value=(*tint,1)
    if rough is not None: b.inputs['Roughness'].default_value=rough
    m['col']=0; return m
STONE=mat('stone','plastered_wall_04',.35,(1.05,.93,.78),joints=.8,rough=.85,bump=.5)
PLAIN=mat('plain','plastered_wall_04',.3,(1.7,1.53,1.3),rough=.62,bump=.8)
SHAFT=mat('shaft','plastered_wall_04',.5,(1.2,1.06,.88),rough=.6,bump=.9)
WEB=mat('web','plastered_wall_04',.3,(.85,.74,.62),joints=.6,rough=.9,sat=.8,joint_size=(.7,.3))
FLOOR=mat('floor','worn_tile_floor',.42,(1.15,1.0,.9),rough=.3,bump=.2,sat=.35,flat=.45)
WOOD=mat('wood','walnut_veneer_02',.7,(.5,.32,.2),rough=.36,bump=.3)
WOODL=mat('woodl','walnut_veneer_02',.9,(.8,.5,.31),rough=.38,bump=.3)
GOLD=mat('gold',tint=(.9,.58,.2),rough=.3); GOLD.node_tree.nodes['Principled BSDF'].inputs['Metallic'].default_value=1
WAX=mat('wax',tint=(.85,.75,.55),rough=.5)
def emi(name,col,s):
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; n.clear(); e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=(*col,1); e.inputs[1].default_value=s; o=n.new('ShaderNodeOutputMaterial'); m.node_tree.links.new(e.outputs[0],o.inputs[0]); return m
FLAME=emi('flame',(1,.55,.18),60); PALE=emi('pale',(.42,.56,.8),.3)
def lead(m):
    n=m.node_tree.nodes; L=m.node_tree.links.new; g=n.new('ShaderNodeNewGeometry'); s=n.new('ShaderNodeSeparateXYZ'); L(g.outputs['Position'],s.inputs[0]); M=lambda op,a,b:(lambda q:([L(v,q.inputs[k]) if hasattr(v,'links') else setattr(q.inputs[k],'default_value',v) for k,v in enumerate((a,b))],setattr(q,'operation',op),q.outputs[0])[2])(n.new('ShaderNodeMath'))
    h=M('ADD',s.outputs[0],s.outputs[1]); z=M('MULTIPLY',s.outputs[2],.62); u=M('MULTIPLY',M('ADD',h,z),3.2); v=M('MULTIPLY',M('SUBTRACT',h,z),3.2)
    k=M('MULTIPLY',M('GREATER_THAN',M('FRACT',M('ADD',u,100),0),.09),M('GREATER_THAN',M('FRACT',M('ADD',v,100),0),.09)); bar=M('GREATER_THAN',M('FRACT',M('MULTIPLY',s.outputs[2],1.1),0),.06); k=M('MULTIPLY',k,bar)
    w=n.new('ShaderNodeTexWhiteNoise'); c=n.new('ShaderNodeCombineXYZ'); L(M('FLOOR',M('ADD',u,100),0),c.inputs[0]); L(M('FLOOR',M('ADD',v,100),0),c.inputs[1]); L(c.outputs[0],w.inputs[0]); L(M('MULTIPLY',k,M('ADD',M('MULTIPLY',w.outputs[0],.28),.16)),[q for q in n if q.type=='EMISSION'][0].inputs[1])
lead(PALE)
# painted wall
RED=mat('red','plastered_wall_04',.4,(.42,.035,.04),rough=.6); 
def add_orn(m,ax):
    n=m.node_tree.nodes; L=m.node_tree.links.new; b=n['Principled BSDF']; g=n.new('ShaderNodeNewGeometry'); s=n.new('ShaderNodeSeparateXYZ'); L(g.outputs['Position'],s.inputs[0]); c=n.new('ShaderNodeCombineXYZ'); L(s.outputs[ax],c.inputs[0]); L(s.outputs[2],c.inputs[1])
    v=n.new('ShaderNodeVectorMath'); v.operation='SCALE'; v.inputs[3].default_value=.42; L(c.outputs[0],v.inputs[0]); i=n.new('ShaderNodeTexImage'); i.image=img('orn.png',1); L(v.outputs[0],i.inputs[0])
    src=b.inputs['Base Color'].links[0].from_socket; mx=n.new('ShaderNodeMix'); mx.data_type='RGBA'; L(i.outputs[0],mx.inputs[0]); L(src,mx.inputs[6]); mx.inputs[7].default_value=(.8,.46,.13,1); L(mx.outputs[2],b.inputs['Base Color'])
add_orn(RED,1)
def link(o,m): o.data.materials.append(m); C.objects.link(o); return o
def box(x0,x1,y0,y1,z0,z1,m,bev=.0):
    me=bpy.data.meshes.new('b'); v=[(x,y,z) for x in(x0,x1) for y in(y0,y1) for z in(z0,z1)]
    me.from_pydata(v,[],[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)]); o=link(bpy.data.objects.new('b',me),m)
    if bev: k=o.modifiers.new('b','BEVEL'); k.width=bev; k.segments=3
    return o
def lathe(x,y,prof,m,seg=40):
    v=[];f=[]
    for r,z in prof:
        for k in range(seg): t=2*math.pi*k/seg; v.append((x+r*math.cos(t),y+r*math.sin(t),z))
    for i in range(len(prof)-1):
        for k in range(seg): q=(k+1)%seg; f.append((i*seg+k,i*seg+q,(i+1)*seg+q,(i+1)*seg+k))
    me=bpy.data.meshes.new('l'); me.from_pydata(v,[],f); me.polygons.foreach_set('use_smooth',[1]*len(f)); o=link(bpy.data.objects.new('l',me),m); k=o.modifiers.new('e','EDGE_SPLIT'); k.split_angle=.7; return o
def tube(pts,r,m,cyc=False):
    c=bpy.data.curves.new('t','CURVE'); c.dimensions='3D'; c.bevel_depth=r; c.bevel_resolution=4; s=c.splines.new('POLY'); s.points.add(len(pts)-1)
    for p,q in zip(s.points,pts): p.co=(*q,1)
    s.use_cyclic_u=cyc; s.use_smooth=True; return link(bpy.data.objects.new('t',c),m)
def ph(u,s,H):
    R=(H*H+s*s)/(2*s); c=R-s; return math.sqrt(max(0,R*R-(abs(u)+c)**2))
def archpts(s,H,n=48): return [(u,ph(u,s,H)) for u in [ -s*math.cos(math.pi*i/n) for i in range(n+1)]]
def P(ax,c,k,u,z): return (k,c+u,z) if ax=='y' else (c+u,k,z)   # ax = direction the arch spans
def arch(ax,c,k,s,H,zs,m=SHAFT,big=1):
    for off,dk,r in ([(0,0,.2),(.24,.26,.13),(.24,-.26,.13),(.44,.45,.09),(.44,-.45,.09)] if big else [(0,0,.09),(.12,.1,.05)]):
        q=[P(ax,c,k+dk,u,zs+z) for u,z in archpts(s+off,H+off)]; tube(q,r,m)
def bake(o,m):
    C.objects.link(o); bpy.context.view_layer.update(); dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); me.transform(o.matrix_world); bpy.data.objects.remove(o); me.materials.clear(); return link(bpy.data.objects.new('wm',me),m)
def wall(ax,c0,c1,k,z1,holes,m,th=.6,z0=0):
    c=bpy.data.curves.new('w','CURVE'); c.dimensions='2D'; c.fill_mode='BOTH'; c.extrude=th/2
    def sp(pts):
        s=c.splines.new('POLY'); s.points.add(len(pts)-1); s.use_cyclic_u=True
        for p,q in zip(s.points,pts): p.co=(q[0],q[1],0,1)
    sp([(c0,z0),(c1,z0),(c1,z1),(c0,z1)])
    for hc,hs,hH,b,zs in holes: sp([(hc-hs,b)]+[(hc+u,zs+z) for u,z in archpts(hs,hH,24)]+[(hc+hs,b)])
    o=bpy.data.objects.new('w',c); 
    o.rotation_euler=(math.pi/2,0,0) if ax=='x' else (math.pi/2,0,math.pi/2); o.location=(0,k,0) if ax=='x' else (k,0,0); return bake(o,m)
ZS,AH=11.5,7.6
def vault(x0,x1,y0,y1):
    n=44; sx,sy=(x1-x0)/2,(y1-y0)/2; cx,cy=(x0+x1)/2,(y0+y1)/2; v=[];f=[]
    for i in range(n+1):
        for j in range(n+1):
            x=-sx+2*sx*i/n; y=-sy+2*sy*j/n; v.append((cx+x,cy+y,ZS+.25+max(ph(x,sx,AH),ph(y,sy,AH))))
    for i in range(n):
        for j in range(n): f.append((i*(n+1)+j,i*(n+1)+j+1,(i+1)*(n+1)+j+1,(i+1)*(n+1)+j))
    me=bpy.data.meshes.new('v'); me.from_pydata(v,[],f); me.polygons.foreach_set('use_smooth',[1]*len(f)); link(bpy.data.objects.new('v',me),WEB)
    for sg in (1,-1):
        for r,dz in ((.13,.02),(.07,-.12)): tube([(cx+sx*t,cy+sg*sy*t,ZS+dz+.2+ph(t*sx,sx,AH)) for t in [-math.cos(math.pi*i/60) for i in range(61)]],r,SHAFT)
    lathe(cx,cy,[(0,ZS+AH-.25),(.3,ZS+AH-.2),(.42,ZS+AH-.02),(.3,ZS+AH+.2)],GOLD)
YW=5.2; X0,X1=-5,7; CX=-1.8
cells=[(X0,X1,-YW,YW),(7,15.5,-YW,YW),(15.5,24,-YW,YW),(-13.5,-5,-YW,YW),(-22,-13.5,-YW,YW),(X0,X1,YW,13),(X0,X1,-13,-YW)]
for c in cells: vault(*c)
def pier(x,y,R=.62,n=8,top=ZS+.1):
    base=[(R*1.5,0),(R*1.5,.35),(R*1.36,.42),(R*1.36,.6),(R*1.2,.7),(R*1.25,.78),(R*1.05,.88)]
    lathe(x,y,base+[(R*.86,.9),(R*.86,top-.9)],SHAFT)
    for k in range(n):
        t=2*math.pi*k/n+math.pi/8*0; r=.17 if k%2==0 else .11; q=R*.95; px,py=x+q*math.cos(t),y+q*math.sin(t)
        lathe(px,py,[(r*1.5,.85),(r*1.5,.95),(r,1.02),(r,top-1),(r*1.25,top-.95),(r,top-.9),(r*1.15,top-.6),(r*2.0,top-.18),(r*2.2,top-.15)],SHAFT,20)
    lathe(x,y,[(R*1.0,top-.95),(R*1.12,top-.55),(R*1.5,top-.18),(R*1.62,top-.14),(R*1.62,top+.02),(R*1.4,top+.1),(0,top+.1)],SHAFT,8)
for x,y in ((X0,YW),(X1,YW),(X1,-YW)): pier(x,y)
pier(-4.2,-YW,.42)   # only the about view sees this one: moved in to leave room for the labyrinth
for x in (15.5,-13.5):
    for y in (-YW,YW): pier(x,y,.42)
for x in (X0,X1,15.5,-13.5): arch('y',0,x,YW-.62 if x in(X0,X1) else YW-.42,AH-.55,ZS)
for y in (-YW,YW): arch('x',1,y,6-.62,AH-.55,ZS)
# side walls of chancel and nave
for y in (-YW-.5,YW+.5):
    for x0,x1 in ((7,15.5),(15.5,24),(-13.5,-5),(-22,-13.5)):
        c=(x0+x1)/2; h=[(c+d,.75,1.4,10.6,14.2) for d in(-1.0,1.0)]+[(c+d,1.6,2.4,.0,4.6) for d in(-1.85,1.85)]+[(c+d,.42,.7,8.1,8.8) for d in(-2.6,-1.3,0,1.3,2.6)]
        wall('x',x0,x1,y,20,h,STONE)
        wall('x',x0,x1,y+(.9 if y>0 else -.9),9.8,[],STONE,.1)
        box(c-2.2,c+2.2,y-.1,y+.1,10,16.4,PALE)
        box(x0,x1,y-.42,y+.42,7.55,7.8,SHAFT,.05); box(x0,x1,y-.42,y+.42,9.75,9.95,SHAFT,.05)
        for d in(-1.85,1.85): arch('x',c+d,y+(-.3 if y>0 else .3),1.72,2.4,4.6,big=0)
        for d in(-1.0,1.0): arch('x',c+d,y+(-.3 if y>0 else .3),.75,1.4,14.2,big=0)
        for d in(-3.7,0,3.7): lathe(c+d,y+(-.3 if y>0 else .3),[(.2,0),(.2,.2),(.11,.3),(.11,4.2),(.14,4.25),(.12,4.3),(.24,4.6),(.24,4.7)],SHAFT,20)
for x,y in((23.75,YW-.15),(23.75,-YW+.15),(X0+.2,12.8),(X1-.2,12.8),(X0+.2,-12.8),(X1-.2,-12.8)):
    for dx,rr in((0,.2),): lathe(x,y,[(rr*1.6,0),(rr*1.6,.8),(rr,.95),(rr,ZS-.8),(rr*1.3,ZS-.75),(rr,ZS-.7),(rr*2.2,ZS),(rr*2.2,ZS+.15)],SHAFT,24)
# transept side walls + ends
for sgn in (1,-1):
    for x in (X0-.4,X1+.4):
        lo,hi=sorted((sgn*YW,sgn*13)); wall('y',lo,hi,x,20,[(sgn*9.2,.9,1.6,10.4,14)],STONE); box(x-.05,x+.05,sgn*9.2-1,sgn*9.2+1,10.3,15.8,PALE)
    wall('x',X0,X1,sgn*13,20,[(1+d,.95,1.7,9.6,13.6) for d in(-2.6,0,2.6)],STONE); box(-2,6,sgn*13.15-.03,sgn*13.15+.03,9.5,15.5,PALE)
wall('y',-YW,YW,-22,20,[],STONE)
# chancel end: painted wall, window
wc,ws,wH,wb,wz=0,2.55,3.0,9.8,13.6
wall('y',-YW,YW,24,20,[(0,ws,wH,wb,wz)],RED,.8)
for off,dx,r in((.0,-.42,.16),(.3,-.46,.12),(.55,-.46,.07)):
    s=ws+off; tube([(24+dx,-s,wb-off)]+[(24+dx,u,wz+z) for u,z in archpts(s,wH+off)]+[(24+dx,s,wb-off)],r,PLAIN,True)
for y in(-.87,.87): box(23.75,23.95,y-.07,y+.07,wb,wz+ph(y,ws,wH),PLAIN)
WIN=bpy.data.materials.new('win'); WIN.use_nodes=True; n=WIN.node_tree.nodes; n.clear(); i=n.new('ShaderNodeTexImage'); i.image=img('window.png'); e=n.new('ShaderNodeEmission'); e.inputs[1].default_value=1.0; o=n.new('ShaderNodeOutputMaterial'); WIN.node_tree.links.new(i.outputs[0],e.inputs[0]); WIN.node_tree.links.new(e.outputs[0],o.inputs[0])
def quad(p,m,uv=((0,0),(1,0),(1,1),(0,1))):
    me=bpy.data.meshes.new('q'); me.from_pydata(p,[],[(0,1,2,3)]); l=me.uv_layers.new(); 
    for k,u in enumerate(uv): l.data[k].uv=u
    return link(bpy.data.objects.new('q',me),m)
quad([(24.05,ws,wb),(24.05,-ws,wb),(24.05,-ws,wz+wH),(24.05,ws,wz+wH)],WIN)
box(23.4,24,-YW,YW,8.6,8.85,GOLD,.04)
# floor
box(-22,24,-13,13,-.3,0,FLOOR)
# choir screen
SX,SW,SH=6.6,4.5,4.1
box(SX,SX+.7,-SW,SW,0,SH-.25,PLAIN)
box(SX-.16,SX+.8,-SW,SW,0,.2,PLAIN,.03); box(SX-.09,SX+.8,-SW,SW,.2,.36,PLAIN,.05)
box(SX-.1,SX+.8,-SW,SW,SH-.85,SH-.77,PLAIN,.03)
box(SX-.12,SX+.8,-SW,SW,SH-.3,SH-.2,PLAIN,.03); box(SX-.24,SX+.95,-SW,SW,SH-.2,SH,PLAIN,.05)
N=22; w=2*SW/N
for k in range(N):
    y=-SW+w*(k+.5); q=[(SX-.02,y-w/2+.03,SH-.77)]+[(SX-.02,y+u,SH-.55+z) for u,z in archpts(w/2-.03,.23,16)]+[(SX-.02,y+w/2-.03,SH-.77)]; tube(q,.028,PLAIN)
    tube([(SX-.01,y+.065*math.cos(t),SH-.56+.065*math.sin(t)) for t in [math.pi*2*j/20 for j in range(20)]],.016,PLAIN,True)
def candle(x,y,z,h=.45,light=6):
    lathe(x,y,[(.1,z),(.1,z+.03),(.03,z+.06),(.03,z+.16),(.07,z+.2),(.07,z+.22)],GOLD,16); lathe(x,y,[(.032,z+.2),(.032,z+.2+h),(0,z+.21+h)],WAX,12)
    lathe(x,y,[(0,z+.23+h),(.017,z+.26+h),(.012,z+.3+h),(0,z+.36+h)],FLAME,10)
    if light: l=bpy.data.lights.new('c','POINT'); l.energy=light; l.color=(1,.6,.28); l.shadow_soft_size=.04; o=bpy.data.objects.new('c',l); o.location=(x,y,z+.45+h); C.objects.link(o)
for k in range(-4,5):
    if k: candle(SX+.3,k*.98,SH,.4+.12*(4-abs(k))/4)
# hanging lamps
for x,y in((11,-2.7),(11,2.7)):
    tube([(x,y,18),(x,y,8.6)],.012,GOLD); lathe(x,y,[(0,7.75),(.1,7.8),(.3,8.0),(.34,8.15),(.26,8.25),(.12,8.5),(0,8.6)],GOLD); 
    l=bpy.data.lights.new('h','POINT'); l.energy=120; l.color=(1,.62,.3); l.shadow_soft_size=.3; o=bpy.data.objects.new('h',l); o.location=(x+.2,y,7.4); C.objects.link(o)
# transept backing walls
PAGE=PLAIN.copy()   # evenly toned, so the About text stays readable across it
for q in PAGE.node_tree.nodes:
    if q.type=='MAP_RANGE': q.inputs[3].default_value=.95; q.inputs[4].default_value=1.12
for sgn,bk,h,xa in((1,8.3,1.25,X0+.05),(-1,-8.3,1.25,X0+.5)):
    lo,hi=sorted((bk,bk+sgn*.6)); box(xa,X1+.1,lo,hi,0,6.2+h,PAGE)
    for z0,z1,d in((0,.3,.14),(5.95+h,6.08+h,.12),(6.08+h,6.3+h,.24)): lo,hi=sorted((bk-sgn*d,bk+sgn*.7)); box(xa,X1+.1,lo,hi,z0,z1,PLAIN,.04)
# choir stalls, left: one seat to a project. No posts in front, so nothing crosses the panels.
WOODD=mat('woodd','walnut_veneer_02',.7,(.13,.075,.045),rough=.5,bump=.3)
yb=8.25; w=1.26; x0=-4.7; ns=9; xe=x0+ns*w
box(x0-.15,xe+.15,yb-1.35,yb,0,.18,WOOD,.02); box(x0-.05,xe+.05,yb-.12,yb,.18,3.5,WOOD)
def panel(x,y,z0,z1,hw,m=WOODL,r=.022,H=None):
    tube([(x-hw,y,z0)]+[(x+u,y,z1+z) for u,z in archpts(hw,H or hw*1.1,20)]+[(x+hw,y,z0)],r,m,True)
for k in range(ns):
    x=x0+w*(k+.5); y=yb-.13
    pts=[(x-.5,y,1.02)]+[(x+u,y,2.62+z) for u,z in archpts(.5,.55,24)]+[(x+.5,y,1.02)]
    me=bpy.data.meshes.new('n'); me.from_pydata(pts,[],[tuple(range(len(pts)))]); link(bpy.data.objects.new('n',me),WOODD)
    panel(x,y-.01,1.02,2.62,.5,WOODL,.03,.55); panel(x,y-.01,1.07,2.62,.455,GOLD,.01,.5)
    box(x-w/2+.04,x+w/2-.04,yb-.62,yb-.12,.62,.7,WOODL,.025); box(x-w/2,x+w/2,yb-.18,yb-.1,.18,.62,WOOD)
    tube([(x+u,yb-.42,3.02+z) for u,z in archpts(w/2-.04,.34,20)],.035,WOOD); tube([(x+u*.92,yb-.42,3.02+z*.88) for u,z in archpts(w/2-.04,.34,20)],.014,GOLD)
for k in range(ns+1):
    x=x0+w*k
    box(x-.04,x+.04,yb-.66,yb,.18,.98,WOOD,.015); box(x-.07,x+.07,yb-.72,yb-.1,.96,1.03,WOODL,.025); lathe(x,yb-.66,[(0,1.03),(.06,1.06),(.08,1.14),(.045,1.21),(0,1.24)],WOODL,16)
    box(x-.03,x+.03,yb-.2,yb-.1,1.03,3.0,WOODL,.012); lathe(x,yb-.42,[(0,2.82),(.045,2.88),(.055,2.95),(.03,3.02)],WOODL,12)
    lathe(x,yb-.42,[(.055,3.62),(.03,3.76),(.055,3.82),(0,4.02)],WOODL,12)
box(x0-.05,xe+.05,yb-.5,yb,3.5,3.62,WOODL,.03); box(x0-.03,xe+.03,yb-.4,yb,3.36,3.5,WOOD)
# right: bench, candle stand, and past the pier a low wall for the carved labyrinth (drawn by the page)
box(-4.2,6.3,-8.3,-7.95,.3,.46,PLAIN,.03)
def stand(x,y,h,ch,e):
    k=h/1.58; lathe(x,y,[(.22*k,0),(.22*k,.05),(.06,.14*k),(.035,.3*k),(.035,.8*k),(.07,.85*k),(.035,.9*k),(.03,h-.13),(.16,h-.03),(.17,h),(0,h)],GOLD,20); candle(x,y,h-.02,ch,e)
stand(6.3,-7.6,1.58,.6,90)
box(-9,-4.3,-5.3,-5.08,0,5.1,PAGE); box(-9,-4.3,-5.3,-4.98,0,.3,PLAIN,.04); box(-9,-4.3,-5.3,-4.98,4.95,5.07,PLAIN,.03); box(-9,-4.3,-5.3,-4.88,5.07,5.27,PLAIN,.05)
stand(-5.6,-4.75,.66,.24,16)
# lights
def area(loc,to,size,e,col):
    l=bpy.data.lights.new('a','AREA'); l.energy=e; l.size=size; l.color=col; o=bpy.data.objects.new('a',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=False; C.objects.link(o)
def spot(loc,to,deg,e,col,blend=.7,soft=.35):
    l=bpy.data.lights.new('s','SPOT'); l.energy=e; l.spot_size=math.radians(deg); l.spot_blend=blend; l.shadow_soft_size=soft; l.color=col; o=bpy.data.objects.new('s',l); o.location=loc; o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler(); o.visible_camera=False; o.visible_glossy=False; C.objects.link(o)
l=bpy.data.lights.new('st','POINT'); l.energy=55; l.color=(1,.66,.36); l.shadow_soft_size=.2; o=bpy.data.objects.new('st',l); o.location=(5.6,5.9,2.9); o.visible_camera=False; o.visible_glossy=False; C.objects.link(o)
spot((-7,-3.2,10.5),(6.6,.1,1.9),38,13500,(1,.88,.7))
spot((.4,-2.2,10),(.6,8.3,3.6),64,7400,(1,.84,.64)); spot((.4,2.2,10),(.4,-8.3,3.6),66,7800,(1,.87,.7))
area((2,0,10.5),(2,0,0),5,170,(.62,.74,1)); area((1.5,11.5,13),(6,8.5,4),2,150,(.6,.74,1)); area((1.5,-11.5,13),(6,-8.5,4),2,150,(.6,.74,1))
area((18.5,0,4),(24,0,13),2.2,1100,(1,.72,.45)); area((12,0,8.5),(12,0,19),3,60,(1,.66,.36)); area((1,0,9),(1,0,19),4,22,(.5,.66,1))
spot((-3.2,1.5,8),(-6,-5.1,3.0),42,2900,(1,.82,.6))
# colored sun: spotlight through a projected pane
sp=bpy.data.lights.new('sun','SPOT'); sp.energy=230000; sp.spot_size=math.radians(24); sp.spot_blend=.1; sp.shadow_soft_size=.03; sp.use_nodes=True; n=sp.node_tree.nodes; L=sp.node_tree.links.new
tc=n.new('ShaderNodeTexCoord'); s=n.new('ShaderNodeSeparateXYZ'); L(tc.outputs['Normal'],s.inputs[0]); dv=n.new('ShaderNodeVectorMath'); dv.operation='DIVIDE'; L(tc.outputs['Normal'],dv.inputs[0]); cb=n.new('ShaderNodeCombineXYZ'); 
for k in range(3): L(s.outputs[2],cb.inputs[k])
L(cb.outputs[0],dv.inputs[1]); mp=n.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value=(5.4,4.0,1); mp.inputs['Location'].default_value=(.5,.5,0); L(dv.outputs[0],mp.inputs[0]); i=n.new('ShaderNodeTexImage'); i.image=img('gobo.png'); i.extension='CLIP'; L(mp.outputs[0],i.inputs[0]); L(i.outputs[0],n['Emission'].inputs[0])
o=bpy.data.objects.new('sun',sp); o.location=(-9.5,-4.4,15.5); o.rotation_euler=(Vector((1.75,3.35,0))-o.location).to_track_quat('-Z','Y').to_euler(); C.objects.link(o)
wd=bpy.data.worlds.new('w'); sc.world=wd; wd.use_nodes=True; wd.node_tree.nodes['Background'].inputs[0].default_value=(.03,.036,.052,1)
# camera
cam=bpy.data.cameras.new('c'); cam.lens=18; cam.sensor_width=36; cam.sensor_fit='HORIZONTAL'; cam.shift_y=.075; cam.clip_start=.05
o=bpy.data.objects.new('c',cam); o.location=(CX,0,1.7); o.rotation_euler=(math.pi/2,0,{'front':-math.pi/2,'left':0,'right':math.pi,'back':math.pi/2}[face]); C.objects.link(o); sc.camera=o
r=sc.render; r.engine='CYCLES'; r.resolution_x=resw; r.resolution_y=int(resw*.95); r.resolution_percentage=100
pr=bpy.context.preferences.addons['cycles'].preferences; pr.compute_device_type='OPTIX'; pr.get_devices(); [setattr(d,'use',d.type=='OPTIX') for d in pr.devices]; sc.cycles.device='GPU'
sc.cycles.samples=spp; sc.cycles.use_denoising=True; sc.cycles.denoiser='OPENIMAGEDENOISE'; sc.cycles.sample_clamp_indirect=6; sc.cycles.max_bounces=7
sc.view_settings.view_transform='AgX'; sc.view_settings.look='AgX - Medium High Contrast'; sc.view_settings.exposure=float(os.environ.get('EXPO','0'))
r.image_settings.file_format='PNG'; r.filepath=f'{SP}/out/{face}.png'; bpy.ops.render.render(write_still=True)
