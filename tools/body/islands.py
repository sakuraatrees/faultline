# Dumps every UV island of each material: id, faces, uv box, 3D box. And per-face data for drawing.
import bpy,sys,os,json
root,n=sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=os.path.join(root,n,n+'.fbx'))
o=[o for o in bpy.data.objects if o.type=='MESH'][0];m=o.data;mw=o.matrix_world
uv=m.uv_layers[0].data;par=list(range(len(m.polygons)))
def f(a):
 while par[a]!=a:par[a]=par[par[a]];a=par[a]
 return a
seen={}
for p in m.polygons:
 L=list(p.loop_indices)
 for i in range(len(L)):
  a,b=L[i],L[(i+1)%len(L)];ka=(m.loops[a].vertex_index,round(uv[a].uv.x,4),round(uv[a].uv.y,4));kb=(m.loops[b].vertex_index,round(uv[b].uv.x,4),round(uv[b].uv.y,4));k=(p.material_index,)+tuple(sorted((ka,kb)))
  if k in seen:par[f(p.index)]=f(seen[k])
  else:seen[k]=p.index
isl={};faces=[]
for p in m.polygons:
 r=f(p.index);e=isl.setdefault(r,{'mat':p.material_index,'n':0,'u':[9,9,-9,-9],'b':[9,9,9,-9,-9,-9]});e['n']+=1
 for l in p.loop_indices:
  x,y=uv[l].uv;e['u']=[min(e['u'][0],x),min(e['u'][1],y),max(e['u'][2],x),max(e['u'][3],y)];c=mw@m.vertices[m.loops[l].vertex_index].co;e['b']=[min(e['b'][i],c[i]) for i in range(3)]+[max(e['b'][i+3],c[i]) for i in range(3)]
 faces.append([r,p.material_index,[[round(uv[l].uv.x,4),round(uv[l].uv.y,4)] for l in p.loop_indices]])
order=sorted(isl,key=lambda k:(isl[k]['mat'],-isl[k]['n']));idx={k:i for i,k in enumerate(order)}
json.dump({'mats':[x.name for x in m.materials],'isl':[isl[k] for k in order],'faces':[[idx[a],b,c] for a,b,c in faces]},open(os.path.join(root,n+'.json'),'w'))
print(n,len(order))
