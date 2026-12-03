import trimesh, numpy as np, sys, os, json
from shapely.geometry import LineString, Point
from shapely.ops import unary_union
SRC="/root/.claude/uploads/53d665cc-99c0-527b-bc03-d1a030a5e4ff/909b0062-severus-snape-bust-15cm.3mf"
sc=trimesh.load(SRC, process=False)
def get(n):
    T,gn=sc.graph[n]; g=sc.geometry[gn].copy(); g.apply_transform(T); return g
bust0,text0,base0=get('1'),get('3'),get('2')
BOOL=dict(engine='manifold')
def union(*m): return trimesh.boolean.union(list(m),**BOOL)
def diff(a,*m): return trimesh.boolean.difference([a]+list(m),**BOOL)
def inter(a,b): return trimesh.boolean.intersection([a,b],**BOOL)
def box(x0,x1,y0,y1,z0,z1):
    e=[x1-x0,y1-y0,z1-z0]; T=np.eye(4); T[:3,3]=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2]
    return trimesh.creation.box(extents=e,transform=T)
BIG=2000
def cyl_z(x,y,z0,z1,r):
    c=trimesh.creation.cylinder(radius=r,height=z1-z0,sections=48)
    c.apply_translation([x,y,(z0+z1)/2]); return c
def diamond_x(x0,x1,y,z,d):
    a=d*2**0.5
    b=trimesh.creation.box(extents=[x1-x0,a,a])
    R=trimesh.transformations.rotation_matrix(np.pi/4,[1,0,0]); b.apply_transform(R)
    b.apply_translation([(x0+x1)/2,y,z]); return b
def section_poly(m,origin,normal):
    s=m.section(plane_origin=origin,plane_normal=normal)
    p2,T=s.to_planar()
    polys=list(p2.polygons_full); poly=max(polys,key=lambda p:p.area)
    return poly,T
def centroid_z(m,z):
    poly,T=section_poly(m,[0,0,z],[0,0,1]); c=poly.centroid
    p=trimesh.transformations.transform_points([[c.x,c.y,0]],T)[0]
    return p[0],p[1],poly,T
def build(name,s,cuts_side,pr):
    out=f"/home/user/-cole-de-magie/impression-3d/{name}"; os.makedirs(out,exist_ok=True)
    cx,cy=128.0,127.5
    def prep(m):
        m=m.copy(); m.apply_translation([-cx,-cy,0]); m.apply_scale(s); return m
    bust=prep(bust0); base=union(prep(base0),prep(text0))
    hb=12.9*s; zh=84*s
    pieces={}
    torso=inter(bust,box(-BIG,BIG,-BIG,BIG,hb,zh))
    head=inter(bust,box(-BIG,BIG,-BIG,BIG,zh,BIG))
    # neck peg on torso, hole in head
    nx,ny,poly,T=centroid_z(torso,zh-0.01)
    r=pr['neck_r']; L=pr['neck_L']
    # make sure peg inside
    while r>4 and not all(torso.contains([[nx+r*np.cos(a)*1.0,ny+r*np.sin(a),zh-4] for a in np.linspace(0,6.28,12,endpoint=False)])): r-=1
    print(name,'neck peg',round(nx,1),round(ny,1),'r',r)
    neck_peg=cyl_z(nx,ny,zh-4,zh+L,r)
    neck_hole=cyl_z(nx,ny,zh-1,zh+L+1.5,r+pr['clr'])
    head=diff(head,neck_hole)
    # base pegs positions & holes
    cl=pr['clr']; BL=pr['base_L']; br=pr['base_r']
    peg_pos=[]
    if cuts_side:
        xl,xr=-30*s,30*s
        center=inter(torso,box(xl,xr,-BIG,BIG,-BIG,BIG))
        left=inter(torso,box(-BIG,xl,-BIG,BIG,-BIG,BIG))
        right=inter(torso,box(xr,BIG,-BIG,BIG,-BIG,BIG))
        center=union(center,neck_peg)
        # side joints: pegs on side pieces into center
        sl=pr['side_L']; sd=pr['side_d']
        zs=[hb+0.3*(zh-hb),hb+0.7*(zh-hb)]
        for xf,side,sign in((xl,'left',+1),(xr,'right',-1)):
            pegs=[];holes=[]
            for z in zs:
                sec=center.section(plane_origin=[xf+sign*0.5,0,0],plane_normal=[1,0,0])
                p2,T2=sec.to_planar()
                poly=max(list(p2.polygons_full),key=lambda p:p.area)
                # find plane coords for horizontal line at z: map back
                inv=np.linalg.inv(T2)
                pt=trimesh.transformations.transform_points([[xf,0,z]],inv)[0]
                zline=pt[1]
                p_a=trimesh.transformations.transform_points([[xf,-BIG,z]],inv)[0]
                p_b=trimesh.transformations.transform_points([[xf,BIG,z]],inv)[0]
                inter_l=poly.intersection(LineString([(p_a[0],p_a[1]),(p_b[0],p_b[1])]))
                segs=list(inter_l.geoms) if hasattr(inter_l,'geoms') else [inter_l]
                seg=max(segs,key=lambda g:g.length)
                mid=seg.interpolate(0.5,normalized=True)
                y=trimesh.transformations.transform_points([[mid.x,mid.y,0]],T2)[0][1]
                if sign>0: pegs.append(diamond_x(xf-4,xf+sl,y,z,sd)); holes.append(diamond_x(xf-1,xf+sl+1.5,y,z,sd+cl*1.42))
                else: pegs.append(diamond_x(xf-sl,xf+4,y,z,sd)); holes.append(diamond_x(xf-sl-1.5,xf+1,y,z,sd+cl*1.42))
            piece=left if sign>0 else right
            piece=union(piece,*pegs)
            center=diff(center,*holes)
            if sign>0: left=piece
            else: right=piece
        parts={'torse_centre':center,'torse_gauche':left,'torse_droite':right}
    else:
        parts={'torse':union(torso,neck_peg)}
    # base pegs/holes
    newparts={}; bpegs=[]
    for k,p in parts.items():
        bx,by,poly,T=centroid_z(p,hb+0.01)
        bounds=p.bounds
        if k in('torse_centre','torse'):
            w=poly.bounds[2]-poly.bounds[0]
            pts=[(bx-0.22*w,by),(bx+0.22*w,by)]
        else: pts=[(bx,by)]
        holes=[];
        for (x,y) in pts:
            rr=br
            while rr>3 and not all(p.contains([[x+rr*np.cos(a),y+rr*np.sin(a),hb+4] for a in np.linspace(0,6.28,12,endpoint=False)])): rr-=1
            bpegs.append(cyl_z(x,y,hb-4,hb+BL,rr)); holes.append(cyl_z(x,y,hb-1,hb+BL+1.5,rr+cl))
        newparts[k]=diff(p,*holes)
    parts=newparts
    base=union(base,*bpegs)
    parts['tete']=head; parts['socle']=base
    rep={}
    allm=[]
    for k,p in parts.items():
        p.merge_vertices(); 
        q=p.copy(); b=q.bounds; q.apply_translation([-(b[0,0]+b[1,0])/2,-(b[0,1]+b[1,1])/2,-b[0,2]])
        q.export(f"{out}/{k}.stl")
        ext=(b[1]-b[0]).round(1).tolist()
        rep[k]=dict(dim_mm=ext,watertight=bool(p.is_watertight),volume_cm3=round(p.volume/1000,1),fits_220=bool(max(ext[0],ext[1])<=220 and ext[2]<=220))
        allm.append((k,p))
    json.dump(rep,open(f"{out}/rapport.json","w"),indent=1,ensure_ascii=False)
    print(json.dumps(rep,indent=1,ensure_ascii=False))
    import pickle; pickle.dump({k:(p.vertices,p.faces) for k,p in allm},open(f"/tmp/claude-0/-home-user--cole-de-magie/53d665cc-99c0-527b-bc03-d1a030a5e4ff/scratchpad/work/{name}.pkl","wb"))
if __name__=="__main__":
    which=sys.argv[1]
    if which=='B':
        build("option-B-22cm",22/15,False,dict(neck_r=11,neck_L=10,clr=0.25,base_L=9,base_r=8,side_L=8,side_d=5))
    else:
        build("option-A-40cm",40/15,True,dict(neck_r=20,neck_L=18,clr=0.25,base_L=14,base_r=11,side_L=14,side_d=9))
