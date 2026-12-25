# Step 2, run inside Blender. Takes the repainted characters apart, adds the balaclava and the gas mask, moves the
# weights to the game's own bones and works out soft shadows. Usage: blender -b -P build.py -- <source> <work> <team>
import bpy,sys,os,json,math
import numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree
SRC,OUT,TEAM=sys.argv[sys.argv.index('--')+1:][:3];SCALE=.975
WHO={'raider':'Military_Male_03','warden':'Police_Male_02'}[TEAM]
HIPS,CHEST,HEAD,SPINE,NECK=0,1,2,15,16
SIDE={'L':dict(collar=17,arm=3,armt=19,fore=4,foret=21,palm=13,thigh=7,shin=8,foot=9,toe=23),'R':dict(collar=18,arm=5,armt=20,fore=6,foret=22,palm=14,thigh=10,shin=11,foot=12,toe=24)}
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.join(SRC,WHO,WHO+'.fbx'))
ob=[o for o in bpy.data.objects if o.type=='MESH'][0];arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0];me=ob.data
joint={b.name[6:]:np.array(arm.matrix_world@b.head_local) for b in arm.data.bones}
mw=np.array(ob.matrix_world);co=np.empty(len(me.vertices)*3);me.vertices.foreach_get('co',co);co=co.reshape(-1,3)@mw[:3,:3].T+mw[:3,3]
nm=np.empty(len(me.loops)*3,np.float32);me.corner_normals.foreach_get('vector',nm);nm=nm.reshape(-1,3)@np.linalg.inv(mw[:3,:3]);nm/=np.linalg.norm(nm,axis=1,keepdims=True)+1e-9
uv=np.empty(len(me.loops)*2,np.float32);me.uv_layers[0].data.foreach_get('uv',uv);uv=uv.reshape(-1,2)
info=json.load(open(f'{SRC}/{WHO}.json'));island=[f[0] for f in info['faces']];sheets=[m.split('_')[-1] for m in info['mats']]
# Which of the game's bones each source bone becomes.
def goes(name,p):
 n=name[6:]
 while n:
  s=n[0] if n[:2] in ('L ','R ') else '';k=n[2:] if s else n
  if s:
   b=SIDE[s];part=lambda a,c:min(1,max(0,float(np.dot(p-joint[a],joint[c]-joint[a])/np.dot(joint[c]-joint[a],joint[c]-joint[a]))))
   if k.startswith('Clavicle'):return [(b['collar'],1)]
   if k.startswith('UpperArm'):t=min(1,part(s+' UpperArm',s+' Forearm')*1.5);return [(b['armt'],1-t),(b['arm'],t)]
   if k.startswith('Forearm') or 'ForeTwist' in k:t=min(1,max(0,part(s+' Forearm',s+' Hand')*1.5-.4));return [(b['fore'],1-t),(b['foret'],t)]
   if k.startswith(('Hand','Finger')):return [(b['palm'],1)]
   if k.startswith('Thigh'):return [(b['thigh'],1)]
   if k.startswith('Calf'):return [(b['shin'],1)]
   if k.startswith('Foot'):return [(b['foot'],1)]
   if k.startswith('Toe'):return [(b['toe'],1)]
  if k=='Pelvis':return [(HIPS,1)]
  if k=='Spine':return [(SPINE,1)]
  if k=='Spine1':return [(SPINE,.45),(CHEST,.55)]
  if k=='Spine2':return [(CHEST,1)]
  if k=='Neck':return [(NECK,1)]
  if k=='Head':return [(HEAD,1)]
  q=arm.data.bones[name].parent;name=q.name if q else '';n=name[6:]
 return [(HIPS,1)]
groups=[g.name for g in ob.vertex_groups];weight=np.zeros((len(co),25))
for v in me.vertices:
 for g in v.groups:
  if g.weight>.001:
   for b,k in goes(groups[g.group],co[v.index]):weight[v.index,b]+=g.weight*k
V=[];N=[];U=[];W=[];F=[];FS=[]
def add(p,n,u,w,f,sheet):
 base=len(V);V.extend(p);N.extend(n);U.extend(u);W.extend(w);F.extend([tuple(base+i for i in t) for t in f]);FS.extend([sheet]*len(f))
def bone(*pairs):
 w=np.zeros(25)
 for b,k in pairs:w[b]=k
 return w
def tree(keep):
 faces=[tuple(p.vertices) for p in me.polygons if keep(p)];return BVHTree.FromPolygons([Vector(c) for c in co],faces)
H=SIDE;wrist={s:joint[s+' Hand'] for s in 'LR'};fwd={s:(joint[s+' Hand']-joint[s+' Forearm'])/np.linalg.norm(joint[s+' Hand']-joint[s+' Forearm']) for s in 'LR'}
if TEAM=='raider':
 HEADS={62,65,66};DROP=set()
 HELMET=[i for i,x in enumerate(info['isl']) if sheets[x['mat']] in ('helmet','opacity')];DROP|=set(HELMET)|{53,54}
 HANDS={0,1}
 def keep(p):
  i=island[p.index]
  if i in DROP or sheets[p.material_index]=='head' and i not in HEADS:return False
  c=co[list(p.vertices)].mean(0)
  if i==62:return c[1]<-.045 and 1.585<c[2]<1.735 and abs(c[0])<.072
  if i in HANDS:s='L' if c[0]>0 else 'R';return np.dot(c-wrist[s],fwd[s])<.012
  return True
else:
 HAND=set([1,2,21,22,*range(39,45),*range(54,64),76,77]);DROP=HAND|{16,36,83,84,85,86,87,92,93,106,107,109,110}
 DROP|={i for i,x in enumerate(info['isl']) if sheets[x['mat']]=='opacity'}
 keep=lambda p:island[p.index] not in DROP
# The clothes and gear.
seen={};SKIN=[]
for p in me.polygons:
 if not keep(p):continue
 sh=sheets[p.material_index];L=list(p.loop_indices);ids=[]
 for l in L:
  v=me.loops[l].vertex_index;k=(sh,v,tuple(np.round(uv[l],5)),tuple(np.round(nm[l],2)))
  if k not in seen:
   seen[k]=len(V);V.append(co[v]);N.append(nm[l]);U.append(uv[l]);W.append(weight[v]);SKIN.append(island[p.index]==62)
  ids.append(seen[k])
 for i in range(1,len(ids)-1):F.append((ids[0],ids[i],ids[i+1]));FS.append(sh)
# --- Drawing kit for the new parts -------------------------------------------------------------------------------
def smooth(p,f):
 p=np.asarray(p);n=np.zeros_like(p);f=np.asarray(f);c=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]])
 for i in range(3):np.add.at(n,f[:,i],c)
 return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def weld(p,n):
 at={}
 for i,q in enumerate(np.round(p,6)):at.setdefault(tuple(q),[]).append(i)
 for l in at.values():
  if len(l)>1:m=n[l].sum(0);n[l]=m/(np.linalg.norm(m)+1e-12)
 return n
def grid(rows,cols,close=False):
 return [t for r in range(rows-1) for c in range(cols-1) for t in ((r*cols+c,(r+1)*cols+c,r*cols+c+1),(r*cols+c+1,(r+1)*cols+c,(r+1)*cols+c+1))]
def out(p,n,f,centre):
 # Faces the right way round for a surface that looks away from centre.
 p=np.asarray(p);f=[tuple(t) for t in f];a=p[[t[0] for t in f]];g=np.cross(p[[t[1] for t in f]]-a,p[[t[2] for t in f]]-a);d=((a-centre)*g).sum(1).sum()
 return [(t[0],t[2],t[1]) for t in f] if d<0 else f
def blur2(a,sy,sx,wrap=True):
 for ax,s in ((0,sy),(1,sx)):
  if s<=0:continue
  r=int(s*3)+1;k=np.exp(-.5*(np.arange(-r,r+1)/s)**2);k/=k.sum();pad=[(0,0),(0,0)];pad[ax]=(r,r);b=np.pad(a,pad,mode='wrap' if ax==1 and wrap else 'edge');a=np.apply_along_axis(lambda v:np.convolve(v,k,'valid'),ax,b)
 return a
# A cloth or rubber shell round the head, measured with rays from its middle out.
LON,LAT=(84,50) if TEAM=='raider' else (132,78)
def rays(bvh,low=1.475):
 org=np.zeros((LAT,LON,3));dirs=np.zeros((LAT,LON,3));r=np.zeros((LAT,LON))
 top=int(LAT*.5)
 for i in range(LAT):
  if i<=top:e=math.pi/2*(1-i/top);o=np.array([0,-.018,1.69])
  else:t=(i-top)/(LAT-1-top);e=0;o=np.array([0,-.018+.034*min(1,t*1.4),1.69+(low-1.69)*t])
  for j in range(LON):
   a=2*math.pi*j/LON;d=np.array([math.sin(a)*math.cos(e),math.cos(a)*math.cos(e),math.sin(e)]);org[i,j]=o;dirs[i,j]=d
   far=o+d*.4;hit=bvh.ray_cast(Vector(far),Vector(-d),.4);r[i,j]=np.linalg.norm(np.array(hit[0])-o) if hit[0] is not None else np.nan
 for i in range(LAT):
  if np.isnan(r[i]).all():r[i]=r[i-1]
  bad=np.isnan(r[i]);r[i,bad]=np.interp(np.flatnonzero(bad),np.flatnonzero(~bad),r[i,~bad],period=LON)
 return org,dirs,r
def shell(org,dirs,r,sheet,w,uvs,keep=None,centre=(0,0,1.66)):
 # Closed round the head: the last column repeats the first with the texture's other edge. Columns start at the back.
 P=org+dirs*r[...,None];P=np.concatenate([P,P[:,:1]],1);h,c=P.shape[:2];p=P.reshape(-1,3);f=out(p,None,grid(h,c),np.array(centre));n=weld(p,smooth(p,f));u=np.stack(np.meshgrid(np.linspace(0,1,c),np.linspace(1,0,h)),-1).reshape(-1,2)
 u=u*(uvs[2]-uvs[0],uvs[3]-uvs[1])+(uvs[0],uvs[1])
 if keep:p,n,u,f=clip(p,n,u,f,keep)
 add(p,n,u,[w(q) for q in p],f,sheet);return p,f
def clip(p,n,u,f,keep):
 # Cuts the surface along the line where keep crosses zero.
 p,n,u=[list(map(np.asarray,a)) for a in (p,n,u)];d=[keep(q) for q in p];made={};res=[]
 def mid(a,b):
  k=(min(a,b),max(a,b))
  if k not in made:
   a,b=k;lo,hi=0,1;s=d[a]>0
   for _ in range(18):
    m=(lo+hi)/2;v=keep(p[a]+(p[b]-p[a])*m)>0
    if v==s:lo=m
    else:hi=m
   t=(lo+hi)/2;made[k]=len(p);p.append(p[a]+(p[b]-p[a])*t);n.append(n[a]+(n[b]-n[a])*t);u.append(u[a]+(u[b]-u[a])*t);d.append(0)
  return made[k]
 for t in f:
  if all(d[i]<=0 for i in t):continue
  if all(d[i]>=0 for i in t):res.append(t);continue
  poly=[]
  for i in range(3):
   a,b=t[i],t[(i+1)%3]
   if d[a]>=0:poly.append(a)
   if (d[a]>0)!=(d[b]>0) and d[a]!=0 and d[b]!=0:poly.append(mid(a,b))
  res+=[(poly[0],poly[i],poly[i+1]) for i in range(1,len(poly)-1)]
 used=sorted({i for t in res for i in t});at={v:i for i,v in enumerate(used)};return [p[i] for i in used],[n[i] for i in used],[u[i] for i in used],[tuple(at[i] for i in t) for t in res]
def tube(line,rad,sheet,w,uvs,closed=False,sides=8,up=None,flat=1,turns=1):
 line=np.asarray(line,float);m=len(line);p=[];u=[]
 for i in range(m+(1 if closed else 0)):
  a,b=line[(i-1)%m] if closed or i else line[0],line[(i+1)%m] if closed or i<m-1 else line[-1];t=b-a;t/=np.linalg.norm(t);q=line[i%m];o=np.asarray(up(q) if callable(up) else (up if up is not None else (0,0,1)),float);o=o-t*np.dot(o,t);o/=np.linalg.norm(o)+1e-9;s=np.cross(t,o);R=rad(i/(m-1)) if callable(rad) else rad
  for j in range(sides+1):an=2*math.pi*j/sides;p.append(q+o*math.sin(an)*R*flat+s*math.cos(an)*R);u.append((uvs[0]+(uvs[2]-uvs[0])*(i/m*turns%1.0001),uvs[1]+(uvs[3]-uvs[1])*j/sides))
 f=grid(m+(1 if closed else 0),sides+1);p=np.asarray(p);n=weld(p,smooth(p,f));q0=p[0]-line[0];f=f if np.dot(n[0],q0)>0 else [(a,c,b) for a,b,c in f];n=n if np.dot(n[0],q0)>0 else -n;add(p,n,u,[w(q) for q in p],f,sheet)
def lathe(prof,at,axis,sheet,w,uv0,sides=32,uvr=None,sharp=35):
 # Turns a profile [(radius, height, v)] round axis at a point. Corners sharper than the limit stay crisp.
 z=np.asarray(axis,float);z/=np.linalg.norm(z);x=np.cross(z,(0,0,1));x/=np.linalg.norm(x);y=np.cross(z,x);prof=[tuple(q) for q in prof];runs=[[prof[0]]]
 for i in range(1,len(prof)):
  runs[-1].append(prof[i])
  if i<len(prof)-1:
   a=np.array(prof[i][:2])-prof[i-1][:2];b=np.array(prof[i+1][:2])-prof[i][:2];c=np.dot(a,b)/(np.linalg.norm(a)*np.linalg.norm(b)+1e-12)
   if c<math.cos(math.radians(sharp)):runs.append([prof[i]])
 for run in runs:
  p=[];u=[];n=[]
  for i,(r,h,v) in enumerate(run):
   a=np.array(run[max(0,i-1)][:2]);b=np.array(run[min(len(run)-1,i+1)][:2]);d=b-a;d=d/(np.linalg.norm(d)+1e-12);nr,nh=d[1],-d[0]
   for j in range(sides+1):
    an=2*math.pi*j/sides;e=x*math.cos(an)+y*math.sin(an);p.append(np.asarray(at)+e*r+z*h);n.append(e*nr+z*nh)
    u.append((uv0[0]+(uv0[2]-uv0[0])*j/sides,uv0[1]+(uv0[3]-uv0[1])*v) if uvr is None else ((uvr[0]+uvr[2]*r*math.cos(an)),(uvr[1]+uvr[2]*r*math.sin(an))))
  p=np.asarray(p);n=np.asarray(n);f=grid(len(run),sides+1);good=[]
  for t in f:
   g=np.cross(p[t[1]]-p[t[0]],p[t[2]]-p[t[0]])
   if np.linalg.norm(g)<1e-12:continue
   good.append(t if np.dot(g,n[t[0]]+n[t[1]]+n[t[2]])>0 else (t[0],t[2],t[1]))
  add(p,n,u,[w(q) for q in p],good,sheet)
def ribbon(line,ups,width,thick,sheet,w,uvs,turns=1):
 # A flat strap with rounded edges.
 line=np.asarray(line,float);prof=[(-.5,0),(-.47,.8),(-.38,1),(.38,1),(.47,.8),(.5,0)];p=[];u=[];m=len(line)
 for i,q in enumerate(line):
  t=line[min(m-1,i+1)]-line[max(0,i-1)];t/=np.linalg.norm(t);o=np.asarray(ups[i],float);o-=t*np.dot(o,t);o/=np.linalg.norm(o);s=np.cross(t,o)
  for a,b in prof:p.append(q+s*a*width+o*b*thick);u.append((uvs[0]+(uvs[2]-uvs[0])*(i/(m-1)),uvs[1]+(uvs[3]-uvs[1])*(a+.5)))
 f=grid(m,len(prof));p=np.asarray(p);n=smooth(p,f)
 if np.dot(n[2],ups[0])<0:f=[(a,c,b) for a,b,c in f];n=-n
 add(p,n,u,[w(q) for q in p],f,sheet)
rng=np.random.default_rng(5)
def wavy(sy,sx):n=blur2(rng.random((LAT,LON)),sy,sx);return (n-n.mean())/n.std()
head=lambda q:bone((HEAD,1))
if TEAM=='raider':
 # The balaclava: knitted cloth drawn over the head, with holes for the eyes and mouth.
 org,dirs,r=rays(tree(lambda p:island[p.index]==62));y=org[...,2]+dirs[...,2]*r
 true=r.copy();wide=blur2(r,3,4);raw=np.minimum(r,wide+.007);r=blur2(np.maximum(raw,blur2(raw,1.3,1.3)),1,1)+.0036
 low=np.clip((1.60-y)/.05,0,1);tuck=np.clip((1.552-y)/.02,0,1);r+=low*(.0018*wavy(1.1,5)+.0012)*(1-tuck)-.0034*tuck+.0005*wavy(1.8,2.4)
 face=np.clip((-org[...,1]-dirs[...,1]*r-.05)/.02,0,1)*(np.abs(dirs[...,0]*r)<.05);r=np.maximum(r,(blur2(true,.45,.45)+.0032)*face)
 EYES=[(.0325,1.6845,.0235,.0155),(-.0325,1.6845,.0235,.0155)];MOUTH=(0,1.6105,.0285,.0105);HOLES=EYES+[MOUTH]
 def hole(q):
  if q[1]>.0:return .1 if q[2]>1.56 else -.1
  if q[1]>-.03:return .1
  return min(((abs((q[0]-x)/a)**2.3+abs((q[2]-z)/b)**2.3)**(1/2.3)-1)*b for x,z,a,b in HOLES)
 # Skin away from the holes sinks a little, so it can never show through the cloth.
 for i in range(len(V)):
  if SKIN[i]:V[i]=V[i]-N[i]*.0055*min(1,max(0,(hole(V[i])-.0015)/.005))
 def soft(q):t=min(1,max(0,(q[2]-1.5)/.085));return bone((NECK,1-t),(HEAD,t)) if q[2]>1.5 else bone((NECK,.7),(CHEST,.3))
 p,f=shell(org,dirs,r,'knit',soft,(0,.125,1,1),keep=hole);cloth=BVHTree.FromPolygons([Vector(q) for q in p],f)
 for x,z,a,b in HOLES:
  ring=[]
  for i in range(44):
   t=2*math.pi*i/44;c,s=math.cos(t),math.sin(t);k=(abs(c)**2.3+abs(s)**2.3)**(-1/2.3)*1.045;h=cloth.ray_cast(Vector((x+a*c*k,-.3,z+b*s*k)),Vector((0,1,0)));ring.append(np.array(h[0])+(0,-.0004,0))
  ring=np.asarray(ring);ring=(np.roll(ring,1,0)+ring*2+np.roll(ring,-1,0))/4;tube(ring,.0031,'knit',head,(0,.01,1,.115),closed=True,sides=8,up=(0,-1,0),flat=.75)
else:
 hood=tree(lambda p:island[p.index]==82);org,dirs,r=rays(hood);full=r.copy();r=blur2(np.maximum(r,blur2(r,4,4)),2.4,2.4);P0=org+dirs*r[...,None]
 # The rubber face piece follows the face loosely, bulges over the nose and mouth and thins to a sealing edge.
 X,Z=P0[...,0],P0[...,2];front=P0[...,1]<.0;ax=np.abs(X)
 g=lambda x,z,sx,sz:np.exp(-((X-x)/sx)**2-((Z-z)/sz)**2)*front
 edge=lambda q:(1-((abs(q[0])/(.083-.018*max(0,(1.64-q[2])/.09)))**3+(abs((q[2]-1.648)/.0885))**3)**(1/3))*.08 if q[1]<-.004 else -.1
 E=np.vectorize(lambda x,yy,z:edge((x,yy,z)))(P0[...,0],P0[...,1],P0[...,2]);lift=np.clip(E/.012,0,1);lift=lift*lift*(3-2*lift)
 r2=r+.0025+.0075*lift+.017*g(0,1.63,.034,.034)+.006*g(0,1.66,.018,.035)+.006*(g(.036,1.683,.032,.027)+g(-.036,1.683,.032,.027))-.004*(g(.047,1.64,.016,.013)+g(-.047,1.64,.016,.013))+.0045*np.exp(-((E-.0085)/.0028)**2)
 UVM=(0,0,1,1);p,f=shell(org,dirs,blur2(r2,.8,.8),'mask',head,(-.9,-.34,1.9,1.6),keep=edge);rub=BVHTree.FromPolygons([Vector(q) for q in p],f)
 def on(x,z):h=rub.ray_cast(Vector((x,-.4,z)),Vector((0,1,0)));return np.array(h[0]),np.array(h[1])
 KIT={'rubber':(.02,.02,.48,.48),'metal':(.52,.02,.98,.23),'rim':(.52,.27,.98,.48),'can':(.02,.52,.98,.73),'web':(.02,.77,.98,.86)};GLASS=(.75,.93,.055/.03)
 for s in (1,-1):
  # Eyepieces: a rubber collar, a metal ring with a groove, and a domed lens.
  c,_=on(s*.0365,1.683);a=np.array([s*.3,-1,.06]);a/=np.linalg.norm(a);c=c-a*.0035
  lathe([(.0365,-.008,0),(.0352,.0005,.2),(.0325,.0032,.4),(.0302,.0038,.6),(.0288,.0034,1)],c,a,'kit',head,KIT['rubber'],36)
  lathe([(.0304,.002,0),(.0304,.0062,.25),(.0297,.0071,.4),(.0284,.0071,.55),(.0279,.0062,.65),(.0268,.0062,.75),(.0262,.0056,.85),(.0258,.0034,1)],c,a,'kit',head,KIT['rim'],40)
  lathe([(.0262,.0036,0),(.021,.0056,.2),(.0145,.0072,.4),(.0075,.0081,.7),(0,.0084,1)],c,a,'kit',head,None,36,uvr=GLASS)
 # The voice port with its grille, low in the middle.
 c,_=on(0,1.619);a=np.array([0,-1,-.28]);a/=np.linalg.norm(a);c=c-a*.004
 lathe([(.0285,-.006,0),(.0275,.004,.15),(.0262,.0065,.25),(.0262,.0118,.45),(.0252,.0128,.55),(.0226,.0128,.65),(.0218,.0118,.7),(.0218,.0098,.8),(.0205,.0098,1)],c,a,'kit',head,KIT['rubber'],36)
 lathe([(.0208,.0096,0),(.0196,.0112,.2),(.0186,.0112,.3),(.0176,.0098,.4),(.0148,.0098,.5),(.0138,.0116,.6),(.0126,.0116,.7),(.0116,.0098,.8),(.0086,.0098,.85),(.0076,.0118,.9),(0,.0124,1)],c,a,'kit',head,KIT['metal'],32)
 # The filter, off to the left so a rifle stock still fits on the right.
 c,_=on(.046,1.612);a=np.array([.74,-.78,-.34]);a/=np.linalg.norm(a);c=c-a*.007
 ribs=[(.0385,.0225,.22)]
 for i in range(6):h=.0235+i*.0036;ribs+=[(.0392,h,.25+i*.09),(.0392,h+.0018,.28+i*.09),(.0381,h+.0024,.3+i*.09),(.0381,h+.0032,.33+i*.09)]
 lathe([(.029,-.004,0),(.0275,.006,.04),(.0245,.0075,.07),(.0245,.0125,.1),(.031,.0145,.14),(.0375,.0185,.18)]+ribs+[(.0392,.0465,.84),(.0384,.0482,.87),(.0345,.0492,.9),(.0335,.0474,.93),(0,.0474,1)],c,a,'kit',head,KIT['can'],44)
 lathe([(.0235,.0474,0),(.0235,.0488,.2),(.0205,.0494,.4),(.0175,.0488,.6),(.0175,.0476,1)],c,a,'kit',head,KIT['rim'],32)
 # Straps back over the hood, each with a buckle.
 helmet=BVHTree.FromPolygons([Vector(q) for q in co],[tuple(p.vertices) for p in me.polygons if island[p.index]==82])
 for s in (1,-1):
  for (x,z),(ye,ze) in (((.071,1.672),(.075,1.695)),((.066,1.604),(.075,1.628))):
   pts=[];ups=[]
   y0=on(s*x,z)[0][1]
   for i in range(15):
    t=i/14;an=math.atan2(x,-(y0+.018));an=an+(2.55-an)*t;h=z+(ze-z)*t;d=np.array([s*math.sin(an),-math.cos(an),0]);o=np.array([0,-.018,h]);hh=helmet.ray_cast(Vector(o+d*.4),Vector(-d));q=np.array(hh[0]) if hh[0] is not None else o+d*.08;pts.append(q+d*(.0012+.0035*(1-t)*(t<.1)));ups.append(d)
   pts=np.asarray(pts);pts[1:-1]=(pts[:-2]+pts[1:-1]*2+pts[2:])/4;ribbon(pts,ups,.0165,.0024,'kit',head,KIT['web'])
   q,o=pts[2],ups[2];t=pts[3]-pts[1];t/=np.linalg.norm(t);sd=np.cross(t,o)
   for L_,B_ in ((-.0085,.0032),(.0085,.0032),(0,.0026)):tube([q+t*L_+sd*k+o*.003 for k in (-.0112,-.0098,0,.0098,.0112)],lambda k:B_*(.62 if k in (0,1) else 1)*.62,'kit',head,KIT['metal'],sides=8,up=o)
   for k in (-1,1):tube([q+t*l+sd*k*.0102+o*.003 for l in (-.0095,-.004,.004,.0095)],.0019,'kit',head,KIT['metal'],sides=8,up=o)
# --- Finish --------------------------------------------------------------------------------------------------------
V=np.asarray(V);N=np.asarray(N);U=np.asarray(U,np.float32);W=np.asarray(W);F=np.asarray(F,np.int32);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-9
names=sorted(set(FS));S=np.array([names.index(s) for s in FS],np.int32);print(TEAM,'verts',len(V),'tris',len(F),{n:int((S==i).sum()) for i,n in enumerate(names)},flush=True)
# Soft shadows: how much open sky each point sees, from rays over the half space above it.
def shade(P,N,F,n=72):
 bvh=BVHTree.FromPolygons([Vector(p) for p in P],[tuple(f) for f in F]);res=np.ones(len(P));g=(1+5**.5)/2;hemi=[]
 for i in range(n):z=math.sqrt((i+.5)/n);a=2*math.pi*i/g;q=math.sqrt(1-z*z);hemi.append((q*math.cos(a),q*math.sin(a),z))
 memo={}
 for i in range(len(P)):
  k=(tuple(np.round(P[i],4)),tuple(np.round(N[i],1)))
  if k in memo:res[i]=memo[k];continue
  z=N[i];x=np.cross(z,(0,0,1) if abs(z[2])<.9 else (1,0,0));x/=np.linalg.norm(x);y=np.cross(z,x);o=P[i]+z*.0022;s=0
  for a,b,c in hemi:
   h=bvh.ray_cast(Vector(o),Vector(x*a+y*b+z*c),.35)
   if h[0] is not None:s+=1-(h[3]/.35)**.6
  res[i]=memo[k]=1-s/n
 return res
def save(name,P,N,U,W,F,S):
 A=shade(P,N,F);turn=lambda a:np.stack([-a[:,0],a[:,2],a[:,1]],1)
 idx=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,idx,1);w/=w.sum(1,keepdims=True);np.savez(f'{OUT}/{name}.npz',p=turn(P)*SCALE,n=turn(N),u=U,i=F,s=S,b=idx,w=w,a=A,names=names);print(name,len(P),len(F),'shade',round(float(A.min()),2),round(float(A.mean()),2),flush=True)
save(TEAM+'_near',V,N,U,W,F,S)
# The version for players far away.
m=bpy.data.meshes.new('far')
key={};weldv=[];to=[]
for q in np.round(V,5):
 k=tuple(q)
 if k not in key:key[k]=len(weldv);weldv.append(k)
 to.append(key[k])
faces=[];src=[]
have=set()
for t,f in enumerate(F):
 g=tuple(to[i] for i in f)
 if len(set(g))==3 and tuple(sorted(g)) not in have:have.add(tuple(sorted(g)));faces.append(g);src.append(t)
m.from_pydata(weldv,[],faces);m.update();o=bpy.data.objects.new('far',m);bpy.context.scene.collection.objects.link(o)
for n in names:m.materials.append(bpy.data.materials.new(n))
lay=m.uv_layers.new(name='uv');mats=np.zeros(len(m.polygons),np.int32)
for p in m.polygons:
 t=src[p.index];mats[p.index]=S[t]
 for k,l in enumerate(p.loop_indices):lay.data[l].uv=U[F[t][k]]
m.polygons.foreach_set('material_index',mats)
vw=np.zeros((len(weldv),25))
for i,k in enumerate(to):vw[k]=W[i]
for b in range(25):
 g=o.vertex_groups.new(name=str(b))
 for i in np.flatnonzero(vw[:,b]>.001):g.add([int(i)],float(vw[i,b]),'REPLACE')
bpy.context.view_layer.objects.active=o;d=o.modifiers.new('d','DECIMATE');d.ratio=4600/len(faces);d.delimit={'UV'};d.use_collapse_triangulate=True
m2=bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get()));m2.shade_smooth()
v2=np.array([v.co for v in m2.vertices]);w2=np.zeros((len(v2),25))
for v in m2.vertices:
 for g in v.groups:w2[v.index,g.group]=g.weight
seen={};P,N_,U_,W_,F_,S_=[],[],[],[],[],[];nn=np.array([v.normal for v in m2.vertices]);ul=m2.uv_layers[0].data
for p in m2.polygons:
 ids=[]
 for l in p.loop_indices:
  v=m2.loops[l].vertex_index;k=(p.material_index,v,tuple(np.round(ul[l].uv,4)))
  if k not in seen:seen[k]=len(P);P.append(v2[v]);N_.append(nn[v]);U_.append(tuple(ul[l].uv));W_.append(w2[v]+(0 if w2[v].sum()>0 else bone((HIPS,1))))
  ids.append(seen[k])
 for i in range(1,len(ids)-1):F_.append((ids[0],ids[i],ids[i+1]));S_.append(p.material_index)
save(TEAM+'_far',np.array(P),np.array(N_),np.array(U_,np.float32),np.array(W_),np.array(F_,np.int32),np.array(S_,np.int32))
if TEAM=='raider':json.dump({k:[round(float(-v[0]*SCALE),4),round(float(v[2]*SCALE),4),round(float(v[1]*SCALE),4)] for k,v in joint.items() if 'Finger' not in k},open(f'{OUT}/joints.json','w'),indent=0)
