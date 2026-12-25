# Step 1. Repaints the source characters: camouflage becomes a checked shirt, plain trousers and a khaki vest, and
# flags, names and badges go. Needs Pillow and numpy. Usage: python paint.py <source folder> <work folder>
import json,os,sys
import numpy as np
from PIL import Image,ImageDraw,ImageFilter,ImageFont
SRC,OUT=sys.argv[1:3];os.makedirs(OUT,exist_ok=True)
rgb=lambda h:np.array([(h>>16)&255,(h>>8)&255,h&255],np.float32)/255
lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def load(p,size=None):
 im=Image.open(p).convert('RGB');im=im.resize(size,Image.LANCZOS) if size and im.size!=size else im;return np.asarray(im,np.float32)/255
def blur(a,r):
 if a.ndim==3:return np.stack([blur(a[...,i],r) for i in range(a.shape[2])],-1)
 lo,hi=float(a.min()),float(a.max())+1e-6;f=Image.fromarray(((a-lo)/(hi-lo)).astype(np.float32),'F')
 # Float images can't be blurred by Pillow, so go through a small copy for wide blurs.
 k=max(1,int(r/3));w,h=f.size;s=f.resize((max(8,w//k),max(8,h//k)),Image.BOX);b=np.asarray(s);q=max(1,round(r/k))
 for ax in (0,1):
  for _ in range(3):b=sum(np.roll(b,i,ax) for i in range(-q//2,q//2+1))/len(range(-q//2,q//2+1))
 return np.asarray(Image.fromarray(b.astype(np.float32),'F').resize((w,h),Image.BICUBIC))*(hi-lo)+lo
rng=np.random.default_rng(7)
def noise(shape,r):
 n=blur(rng.random(shape).astype(np.float32),r);return (n-n.mean())/(n.std()+1e-6)
class Sheet:
 def __init__(s,who,mat,color,normal,spec):
  d=json.load(open(f'{SRC}/{who}.json'));s.mi=[i for i,x in enumerate(d['mats']) if x.endswith('_'+mat)][0];s.d=d
  p=f'{SRC}/{who}/';s.c=load(p+color);s.h,s.w=s.c.shape[:2];s.n=load(p+normal,(s.w,s.h));s.s=load(p+spec,(s.w,s.h));s.src=s.c.copy()
  s.rough=np.clip(.92-s.s.mean(-1)*1.5,.2,.95);s.lum=s.c@np.array([.3,.59,.11],np.float32)
  # Seams, folds and edges as light and dark, worked out from the normal map.
  nx,ny=s.n[...,0]*2-1,s.n[...,1]*2-1;s.nx,s.ny=nx,ny;div=lambda r:(lambda a,b:np.gradient(a,axis=1)-np.gradient(b,axis=0))(blur(nx,r) if r else nx,blur(ny,r) if r else ny)
  s.cav=np.clip((div(1)*1.3+div(3)*3.2+div(8)*8),-1,1)
 def mask(s,ids,grow=13,box=None):
  im=Image.new('L',(s.w,s.h));g=ImageDraw.Draw(im);ids=set(ids)
  for i,m,p in s.d['faces']:
   if m==s.mi and i in ids:g.polygon([(x*s.w,(1-y)*s.h) for x,y in p],fill=255)
  im=im.filter(ImageFilter.MaxFilter(grow|1)) if grow else im;a=np.asarray(im.filter(ImageFilter.GaussianBlur(1)),np.float32)/255
  if box:
   x0,y0,x1,y1=box;Y,X=np.mgrid[0:s.h,0:s.w];a=a*((X>=x0*s.w)&(X<x1*s.w)&((s.h-Y)>=y0*s.h)&((s.h-Y)<y1*s.h))
  return a
 def put(s,m,c,rough=None):
  s.c=s.c*(1-m[...,None])+c*m[...,None]
  if rough is not None:s.rough=s.rough*(1-m)+rough*m
 # Broad light and dark painted into the original, without its camouflage.
 def broad(s,m,r=46):
  a=blur(s.lum*m,r)/(blur(m,r)+1e-3);k=(a*m).sum()/(m.sum()+1e-3);return np.clip(a/(k+1e-3),.55,1.35)
 def flat(s,m):s.n=s.n*(1-m[...,None])+np.array([.5,.5,1],np.float32)*m[...,None]
 def weave(s,p=3.1,k=.05):
  Y,X=np.mgrid[0:s.h,0:s.w];return 1+k*np.sin((X+Y)*2*np.pi/p)*np.sin((X-Y)*2*np.pi/(p*2.1))+k*.7*noise((s.h,s.w),1)
 def cloth(s,m,col,worn=.22,dirt=.16,rough=.9):
  sh=s.broad(m)**.75*(1+s.cav*(np.where(s.cav>0,worn,.55)))*s.weave()*(1+.05*noise((s.h,s.w),60)+.035*noise((s.h,s.w),14))
  c=rgb(col)*sh[...,None];d=np.clip(noise((s.h,s.w),34)*.5,0,1)[...,None]*dirt;s.put(m,np.clip(c*(1-d)+rgb(0x4a4034)*d,0,1),rough)
 def save(s,name):
  for k,a in (('color',s.c),('normal',s.n),('rough',np.repeat(s.rough[...,None],3,-1))):Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).save(f'{OUT}/{name}_{k}.png')
  print(name,flush=True)
def bands(t,period,list_):
 # Yarn-dyed stripes: [centre, half width, colour, strength], all in shares of the period.
 u=(t/period)%1;out=[]
 for c,w,col,k in list_:d=np.abs((u-c+.5)%1-.5);out.append((np.clip((w-d)*period/1.2+.5,0,1)*k,col))
 return out
def plaid(s,m,fade=0,scale=1,turn=False):
 Y,X=np.mgrid[0:s.h,0:s.w].astype(np.float32);X=X+blur(s.nx,5)*10;Y=Y-blur(s.ny,5)*10
 if turn:X,Y=Y,X
 P=104*scale;base=rgb(0xb9a489);warp=np.broadcast_to(base,(s.h,s.w,3)).copy();weft=warp.copy()
 L=[(.18,.135,rgb(0x6b3a2c),.92),(.18,.018,rgb(0xd9c9a8),.8),(.62,.09,rgb(0x3f3a33),.88),(.8,.014,rgb(0x8a2f24),.9),(.45,.014,rgb(0x8a2f24),.9)]
 for tgt,t in ((warp,X),(weft,Y)):
  for a,col in bands(t,P,L):tgt[:]=tgt*(1-a[...,None])+col*a[...,None]
 # A twill: threads of each direction show in turn, in fine diagonals.
 tw=(np.sin((np.mgrid[0:s.h,0:s.w].sum(0))*2*np.pi/3.4)*.5+.5)[...,None]*.5+.25;c=warp*tw+weft*(1-tw)
 c=c*(1-fade)+(c.mean(-1,keepdims=True)*.35+rgb(0xc9bda8)*.65)*fade
 sh=s.broad(m)**.7*(1+s.cav*np.where(s.cav>0,.16,.6))*(1+.05*noise((s.h,s.w),50)+.03*noise((s.h,s.w),2));s.put(m,np.clip(c*sh[...,None],0,1),.93)
def tint(s,m,col,gain=1,contrast=1,rough=None):
 l=s.lum;k=(l*m).sum()/m.sum();s.put(m,np.clip(rgb(col)*(((l/k)**contrast)*gain)[...,None],0,1),rough)
ACT=set((sys.argv[3] if len(sys.argv)>3 else 'raider,warden').split(','))
if 'raider' in ACT:
 # The soldier's body, dressed as a Raider.
 b=Sheet('Military_Male_03','body','sm004_body_color_acu.tga','sm004_body_normal.tga','sm004_body_specular.tga');rows=range(0,62)
 sleeve=b.mask([5,6]);cut=.402;Y=np.mgrid[0:b.h,0:b.w][0];up=np.clip(((b.h-Y)/b.h-cut)*b.h/2+.5,0,1)
 patch=np.clip(b.mask([5,6],0,(.13,.41,.215,.505))+b.mask([5,6],0,(.775,.405,.875,.515)),0,1);patch=blur(patch,4);b.flat(patch*.85);b.cav*=1-patch*.8
 lum=b.lum.copy();b.lum=lum*(1-patch)+patch*.42
 plaid(b,sleeve*up);plaid(b,sleeve*(1-up),fade=.72)
 plaid(b,b.mask([17,18,41]));plaid(b,b.mask([7,15,52]),scale=.8)
 vest=0x93805c
 for g,col in (([10,11,29,30],0x877555),([14,55,56,57],0x756549)):b.cloth(b.mask(g),col)
 web=b.mask([2,19,20,22,23,24,25,31,32,33,34,35,36,39,42,43,45,46,47,48,49,50,51,58,59,60],9);dark=np.clip((.2-b.lum)*9,0,1)*b.mask([25,33,45],5)
 # The name on the back becomes plain cloth.
 name=b.mask([2],0,(.465,.615,.53,.655));name=np.clip(blur(name,2),0,1);b.lum=b.lum*(1-name)+.5*name;b.flat(name*.7)
 hard=np.clip((b.s.mean(-1)-.17)*8,0,1);tint(b,web*(1-dark)*(1-hard*.0),vest,.98,1.05,.88);b.c=b.c*(1+np.clip(b.cav,-1,.25)[...,None]*web[...,None]*.35)
 b.put(web*hard,np.clip(rgb(0x2b2a27)*(b.lum/.5)[...,None],0,1),.5)
 pants=b.mask([3,4]);b.cloth(pants,0x57503c,.3,.2)
 pad=np.zeros((b.h,b.w),np.float32)
 for cx in (.787,.212):
  Yy,Xx=np.mgrid[0:b.h,0:b.w];pad=np.maximum(pad,np.clip((1-(((Xx/b.w-cx)/.0465)**4+(((b.h-Yy)/b.h-.744)/.0545)**4))*14,0,1))
 tint(b,pad,0x34302a,.95,1.1,.62)
 strap=np.clip((np.abs(b.src[...,0]-b.src[...,2]-.085)<.05)*1.,0,1)
 for y0,y1 in ((.757,.782),(.72,.744)):
  band=b.mask([3,4],0,(0,y0,1,y1))*(1-pad);b.put(blur(band,1),np.clip(rgb(0x6f6146)*(b.lum/.45)[...,None],0,1),.85)
 tint(b,b.mask([8,9,26,27,37,38]),0x5c4a37,.85,1.15,.78)
 tint(b,b.mask([12,13]),0xa88470,1,.8,.55);tint(b,b.mask([0,1],5),0x23272a,1,1,.7);b.save('raider_body')
 e=Sheet('Military_Male_03','equipment','sm004_equipment_color_acu.tga','sm004_equipment_normal.tga','sm004_equipment_specular.tga');ids=[i for i,x in enumerate(e.d['isl']) if x['mat']==e.mi]
 keep={135,137,139,142,149,155,159,162,163,170,171,172,175,180,181,184,186,187,188,189}
 e.cloth(e.mask([i for i in ids if i not in keep],7),0x84734f,.34,.14);e.save('raider_equipment')
 h=Sheet('Military_Male_03','head','sm004_head_color.tga','sm004_head_normal.tga','sm004_head_specular.tga');l=h.c.mean(-1,keepdims=True);h.c=np.clip((h.c*.72+l*.28)*np.array([.9,.92,.95],np.float32),0,1);h.save('raider_head')
 p=Sheet('Military_Male_03','pistol','sm004_pistol_color.tga','sm004_pistol_normal.tga','sm004_pistol_specular.tga');p.save('raider_pistol')
if 'warden' in ACT:
 b=Sheet('Police_Male_02','body','m158_body_color.tga','m158_body_normal.tga','m158_body_specular.tga')
 def badge(s,x0,y0,x1,y1,text,flip):
  X0,X1,Y0,Y1=int(x0*s.w),int(x1*s.w),int((1-y1)*s.h),int((1-y0)*s.h);w,h=X1-X0,Y1-Y0;im=Image.new('L',(w*4,h*4));g=ImageDraw.Draw(im)
  for size in range(h*4,8,-2):
   f=ImageFont.truetype('C:/Windows/Fonts/bahnschrift.ttf',size)
   if g.textlength(text,font=f)<w*4*.86 and size<h*4*.82:break
  g.text((w*2,h*2),text,font=f,fill=255,anchor='mm');g.rectangle((8,8,w*4-9,h*4-9),outline=160,width=7);im=im.rotate(180) if flip else im;a=np.asarray(im.resize((w,h),Image.LANCZOS),np.float32)/255
  k=(1+.12*noise((h,w),2)+.1*noise((h,w),9))[...,None];s.c[Y0:Y1,X0:X1]=rgb(0x1d2126)*k*(1-a[...,None])+rgb(0xa9b0b4)*k*a[...,None];s.rough[Y0:Y1,X0:X1]=.85
  s.lum=s.c@np.array([.3,.59,.11],np.float32)
 badge(b,.436,.69,.56,.742,'WARDEN',True);badge(b,.399,.538,.476,.571,'WARDEN',False)
 # Off-black with a little blue, light enough to see on dark maps.
 g=np.clip(b.c,0,1)**.82;l=g.mean(-1,keepdims=True);hands=b.mask([76,77]);cool=g*.45+l*np.array([.9,.99,1.12],np.float32)*.55
 b.c=np.clip(cool*(1+np.clip(b.cav,-.8,.5)*.35)[...,None]*b.weave(3.1,.035)[...,None]*1.12,0,1)
 vest=b.mask([0,13,15,17,20,23,28,29,30,38,45,47,48,49,66,67,69]);b.c=b.c*(1+vest[...,None]*(np.array([1.12,1.08,.98],np.float32)-1));b.rough=np.clip(b.rough*1.1,0,.96);b.save('warden_body')
 for mat,name in (('head','head'),('helmet','helmet'),('equipment','equipment'),('pistol','pistol')):
  s=Sheet('Police_Male_02',mat,f'm158_{mat}_color.tga',f'm158_{mat}_normal.tga',f'm158_{mat}_specular.tga')
  if mat!='pistol':
   g=s.c**.84;l=g.mean(-1,keepdims=True);t=g*.45+l*np.array([.9,.99,1.12],np.float32)*.55;keep=s.mask([83,84,85],3)[...,None] if mat=='head' else 0
   # The hood's white zip teeth are too bright once it is worn under a mask.
   if mat=='head':t=np.minimum(t,.34)
   s.c=s.c*keep+np.clip(t*(1+np.clip(s.cav,-.8,.5)*.3)[...,None]*1.08,0,1)*(1-keep)
  s.save('warden_'+name)
