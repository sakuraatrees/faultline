# Step 3. Paints the knit, rubber and metal of the new parts, packs every piece of texture into one square per team and
# writes a body-*.bin plus two pictures per team: colour, and a normal map that keeps roughness in blue.
# Usage: python pack.py <work> <public folder> <team>
import json,sys,struct
import numpy as np
from PIL import Image,ImageDraw,ImageFont
OUT,PUB,TEAM=sys.argv[1:4];SIZE=2048;PAD=5
rgb=lambda h:np.array([(h>>16)&255,(h>>8)&255,h&255],np.float32)/255
rng=np.random.default_rng(11)
def blur(a,r,wrap=False):
 k=np.exp(-.5*(np.arange(-int(r*3)-1,int(r*3)+2)/r)**2);k/=k.sum();p=len(k)//2
 for ax in (0,1):
  pad=[(0,0),(0,0)];pad[ax]=(p,p);b=np.pad(a,pad,mode='wrap' if wrap else 'edge');a=sum(w*np.take(b,range(i,i+a.shape[ax]),ax) for i,w in enumerate(k))
 return a
def noise(h,w,ry,rx=None):
 rx=rx or ry;y,x=max(2,int(h/ry)),max(2,int(w/rx));n=np.asarray(Image.fromarray(rng.random((y,x)).astype(np.float32)).resize((w,h),Image.BICUBIC));return (n-n.mean())/(n.std()+1e-6)
def sheet(col,height,rough,strength):
 gy,gx=np.gradient(height.astype(np.float32));n=np.stack([-gx*strength,gy*strength,np.ones_like(gx)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
 return dict(c=np.clip(col,0,1).astype(np.float32),n=(n[...,:2]*.5+.5).astype(np.float32),r=np.clip(rough,0,1).astype(np.float32))
def knit():
 # Rows of knitted stitches: every stitch is a V, and the ribs run up and down. The bottom strip is the ribbed edging.
 w,h=1536,768;Y,X=np.mgrid[0:h,0:w].astype(np.float32);cut=h-int(h*.12);px,py=6,5
 fold=noise(h,w,46,130)*.6+noise(h,w,22,60)*.35;y=Y+fold*1.5;u=(X/px)%1-.5;v=((y+np.abs(u)*px*1.15)/py)%1;leg=np.sqrt(np.clip(1-((np.abs(u)-.24)/.25)**2,0,1));st=leg*np.sin(np.pi*v)**.6
 rib=.5+.5*np.cos(X*2*np.pi/(px*4));hgt=st*1.0+rib*.55
 e=np.clip(1-np.abs((Y-cut-(h-cut)/2)/((h-cut)/2))**6,0,1);trim=(.5+.5*np.sin(X*2*np.pi/7))*1.6*e;low=Y>=cut;hgt=np.where(low,trim,hgt+fold*.5)
 lum=(.60+.40*st+.10*rib)*(1+.06*noise(h,w,90)+.05*noise(h,w,18)+.05*noise(h,w,2));lum=np.where(low,.62+.3*trim/1.6,lum)*(1+.05*fold)
 c=rgb(0x57543b)*lum[...,None];dust=np.clip(noise(h,w,40)*.35,0,.3)[...,None]*(~low)[...,None];c=c*(1-dust)+rgb(0x7d7459)*lum[...,None]*dust;return sheet(c,hgt,np.full((h,w),.96),1.15)
def rubber(h,w,base=0x25282b,scuff=.5):
 g=noise(h,w,2.2)*.5+noise(h,w,4)*.4;s=np.clip(noise(h,w,30)*.4+noise(h,w,7)*.25-.35,0,1)*scuff;l=1+.05*noise(h,w,60)+.04*g;return rgb(base)*l[...,None]*(1-s[...,None])+rgb(0x4b4d4c)*s[...,None],g*.35,.62+.12*s+.03*g
def mask():c,h,r=rubber(640,640);return sheet(c,h,r,.9)
def kit():
 n=768;c=np.zeros((n,n,3),np.float32);h=np.zeros((n,n),np.float32);r=np.ones((n,n),np.float32)*.6
 def put(x0,y0,x1,y1,f):
  X0,X1,Y0,Y1=int(x0*n),int(x1*n),int((1-y1)*n),int((1-y0)*n);a,b,d=f(Y1-Y0,X1-X0);c[Y0:Y1,X0:X1]=a;h[Y0:Y1,X0:X1]=b;r[Y0:Y1,X0:X1]=d
 put(0,0,.5,.5,lambda a,b:rubber(a,b,0x1f2224,.35))
 def metal(a,b,col,wear):
  g=noise(a,b,1.5,40);w=np.clip(noise(a,b,5)*.5-.35,0,1)*wear;return rgb(col)*(1+.08*g+.05*noise(a,b,30))[...,None]*(1-w[...,None])+rgb(0x8b8e90)*w[...,None],g*.12,.42+.05*g-.1*w
 put(.5,0,1,.25,lambda a,b:metal(a,b,0x2c2f32,.7));put(.5,.25,1,.5,lambda a,b:metal(a,b,0x1a1c1e,.85))
 def can(a,b):
  # The filter's side, running from the thread (bottom) to the face (top), with a printed label.
  col,g,ro=metal(a,b,0x3d4238,.35);y=np.linspace(1,0,a)[:,None]*np.ones((1,b));band=(y>.79)&(y<.835);col=np.where(band[...,None],rgb(0xb9a13c)*(1+.06*noise(a,b,3))[...,None],col)
  im=Image.new('L',(b,a));d=ImageDraw.Draw(im);f=ImageFont.truetype('C:/Windows/Fonts/bahnschrift.ttf',17)
  for x in (.18,.68):d.text((x*b,a*.045),'P3  RD 40x1/7"',font=f,fill=200,anchor='mm')
  t=np.asarray(im,np.float32)[...,None]/255;return col*(1-t)+rgb(0xb7b8ae)*t,g,np.clip(ro+.2,0,1)
 put(0,.5,1,.75,can)
 def web(a,b):
  Y,X=np.mgrid[0:a,0:b];w=np.sin(X*2*np.pi/5)*np.sin(Y*2*np.pi/6);return rgb(0x2a2d2f)*(1+.12*w+.06*noise(a,b,20))[...,None],w*.7,np.full((a,b),.86)
 put(0,.75,1,.86,web)
 def glass(a,b):
  Y,X=np.mgrid[0:a,0:b]/np.array([a,b]).reshape(2,1,1);d=np.sqrt((X-.5)**2+(Y-.5)**2)*2;return np.stack([.035+.02*np.clip(1-d,0,1),.036+.017*np.clip(1-d,0,1),.036+.006*np.clip(1-d,0,1)],-1),np.zeros((a,b)),np.full((a,b),.09)+.05*np.clip(noise(a,b,10)*.4,0,1)
 put(.715,.862,.785,.998,glass);return sheet(c,h,r,1)
SCALE={'body':1,'equipment':1,'head':.8 if TEAM=='raider' else .55,'helmet':.62,'pistol':.42,'knit':.8,'mask':.9,'kit':1};made={'knit':knit,'mask':mask,'kit':kit}
def source(team,n):
 if n in made:return made[n]()
 g=lambda k:np.asarray(Image.open(f'{OUT}/{team}_{n}_{k}.png').convert('RGB'),np.float32)/255;return dict(c=g('color'),n=g('normal')[...,:2],r=g('rough')[...,0])
def pieces(d,off,which):
 # Groups triangles that share texture space. Pieces that overlap on the sheet become one rectangle.
 n=len(d['p']);par=np.arange(n)
 def find(a):
  while par[a]!=a:par[a]=par[par[a]];a=par[a]
  return a
 for a,b,c in d['i']:
  a,b,c=find(a),find(b),find(c);par[b]=a;par[c]=a
 at={}
 for v in range(n):
  k=(tuple(np.round(d['u'][v],4)),);at.setdefault(k,[]).append(v)
 root=np.array([find(v) for v in range(n)]);return root
def boxes(d):
 # One box per piece of the sheet. A piece that lies inside another's box shares it.
 res={};root=pieces(d,0,None);tri=root[d['i'][:,0]]
 for r in np.unique(tri):
  t=tri==r;s=str(d['names'][d['s'][t][0]]);u=d['u'][d['i'][t].ravel()];u=u-np.floor(u.min(0)+1e-4);res.setdefault(s,[]).append([*map(float,u.min(0)),*map(float,u.max(0))])
 for s,l in res.items():
  k=[]
  for b in sorted(l,key=lambda b:-(b[2]-b[0])*(b[3]-b[1])):
   if not any(b[0]>q[0]-.004 and b[1]>q[1]-.004 and b[2]<q[2]+.004 and b[3]<q[3]+.004 for q in k):k.append(b)
  res[s]=k
 return res
# The box a piece belongs to: the smallest that holds it, or failing that the one covering most of it.
def home(s,u,where):
 lo,hi=u.min(0),u.max(0);best=None
 for e in where:
  q,b=e[:2]
  if q!=s:continue
  w=[min(hi[k],b[k+2])-max(lo[k],b[k]) for k in (0,1)];c=max(0,w[0]+1e-4)*max(0,w[1]+1e-4)/((hi[0]-lo[0]+1e-4)*(hi[1]-lo[1]+1e-4));v=(round(c,2),-(b[2]-b[0])*(b[3]-b[1]))
  if best is None or v>best[0]:best=(v,e)
 return best[1]
def fit(rects,size):
 # Skyline packing, tallest first.
 sky=[(0,0,size)];pos={}
 for i,(w,h) in sorted(enumerate(rects),key=lambda e:(-e[1][1],-e[1][0])):
  best=None
  for k,(x,y,_) in enumerate(sky):
   if x+w>size:continue
   top=0;j=k
   while j<len(sky) and sky[j][0]<x+w:top=max(top,sky[j][1]);j+=1
   if top+h<=size and (best is None or (top+h,x)<best[:2]):best=(top+h,x,top)
  if not best:return None
  t,x,y=best;pos[i]=(x,y);new=[]
  for a,b,c in sky:
   if c<=x or a>=x+w:new.append((a,b,c));continue
   if a<x:new.append((a,b,x))
   if c>x+w:new.append((x+w,b,c))
  new.append((x,t,x+w));new.sort();sky=new
 return pos
blob=[];head=[];at=0
def store(a):
 global at
 b=a.tobytes();b+=b'\0'*(-len(b)%4);blob.append(b);o=at;at+=len(b);return o
for team in (TEAM,):
 ds=[dict(np.load(f'{OUT}/{team}_{k}.npz',allow_pickle=True)) for k in ('near','far')];src={};bx=boxes(ds[0]);items=[(s,b) for s,l in bx.items() for b in l]
 for s in bx:src[s]=source(team,s)
 lo,hi=.2,1.6
 def rects(k):
  out=[]
  for s,b in items:H,W=src[s]['r'].shape;g=k*SCALE[s];out.append((int(np.ceil((b[2]-b[0])*W*g))+PAD*2,int(np.ceil((b[3]-b[1])*H*g))+PAD*2))
  return out
 for _ in range(12):
  m=(lo+hi)/2;lo,hi=(m,hi) if fit(rects(m),SIZE) else (lo,m)
 R=rects(lo);pos=fit(R,SIZE);print(team,'texture scale',round(lo,2),len(items),'pieces',flush=True)
 col=np.full((SIZE,SIZE,3),.2,np.float32);nor=np.zeros((SIZE,SIZE,3),np.float32)+.5;where=[]
 for i,(s,b) in enumerate(items):
  t=src[s];H,W=t['r'].shape;w,h=R[i];x,y=pos[i];iw,ih=w-PAD*2,h-PAD*2;px,py=(b[2]-b[0])*W/iw*PAD,(b[3]-b[1])*H/ih*PAD
  box=(b[0]*W-px,(1-b[3])*H-py,b[2]*W+px,(1-b[1])*H+py);m=int(np.ceil(max(px,py)))+6
  def cut(a):
   p=np.pad(a,((m,m),(m,m)),mode='edge');return np.asarray(Image.fromarray(p.astype(np.float32)).resize((w,h),Image.BICUBIC if (box[2]-box[0])<w*1.05 else Image.LANCZOS,box=tuple(v+m for v in box)))
  for c in range(3):col[y:y+h,x:x+w,c]=cut(t['c'][...,c])
  for c in range(2):nor[y:y+h,x:x+w,c]=cut(t['n'][...,c])
  nor[y:y+h,x:x+w,2]=cut(t['r']);where.append((s,b,(x+PAD)/SIZE,(y+PAD)/SIZE,iw/SIZE,ih/SIZE))
 save=lambda a,n,q:Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{PUB}/{n}.avif',quality=q,subsampling='4:4:4',speed=4)
 save(col,f'body-{team}',74);save(nor,f'body-{team}-n',80)
 for d,k in zip(ds,('near','far')):
  root=pieces(d,0,None);uv=np.zeros_like(d['u']);tri=root[d['i'][:,0]]
  for r in np.unique(tri):
   t=tri==r;v=np.unique(d['i'][t]);s=str(d['names'][d['s'][t][0]]);u=d['u'][v];u=u-np.floor(u.min(0)+1e-4)
   _,b,x,y,w,h=home(s,u,where);u=np.clip(u,(b[0],b[1]),(b[2],b[3]));uv[v]=np.stack([x+(u[:,0]-b[0])/(b[2]-b[0])*w,y+(b[3]-u[:,1])/(b[3]-b[1])*h],1)
  w=np.round(d['w']*255).astype(int);w[:,0]+=255-w.sum(1);p=d['p'];mn,mx=p.min(0),p.max(0)
  e={'team':team,'level':k,'verts':len(p),'tris':len(d['i']),'min':[float(v) for v in mn],'size':[float(v) for v in mx-mn]}
  e['p']=store(np.round((p-mn)/(mx-mn)*65535).astype(np.uint16));e['n']=store(np.round(np.clip(d['n'],-1,1)*32767).astype(np.int16));e['u']=store(np.round(np.clip(uv,0,1)*65535).astype(np.uint16))
  e['a']=store(np.round(np.clip(d['a'],0,1)*255).astype(np.uint8));e['b']=store(d['b'].astype(np.uint8));e['w']=store(w.astype(np.uint8));e['i']=store(d['i'].astype(np.uint16));head.append(e)
h=json.dumps(head,separators=(',',':')).encode();h+=b' '*(-len(h)%4)
open(f'{PUB}/body-{TEAM}.bin','wb').write(struct.pack('<I',len(h))+h+b''.join(blob))
