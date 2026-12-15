import * as T from 'three'

// Padded cells prevent texture filtering across shop names. Reuse identical artwork.
export function shopSigns(scene){
 const rows=[],cells=new Map(),W=528,H=112,N=7
 function sign(x,y,z,w,h,text,color,side=1,angle=side*Math.PI/2){
  const key=text+'-'+color
  if(!cells.has(key))cells.set(key,{i:cells.size,text,color})
  rows.push({x,y,z,w,h,angle,i:cells.get(key).i})
 }
 function finish(){
  const canvas=document.createElement('canvas')
  canvas.width=W*N;canvas.height=H*Math.ceil(cells.size/N)
  const a=canvas.getContext('2d')
  a.textAlign='center';a.textBaseline='middle';a.font='bold 58px "Songti SC","STSong",serif'
  for(const {text,color,i} of cells.values()){
   const x=i%N*W,y=Math.floor(i/N)*H
   a.fillStyle='#'+color.toString(16).padStart(6,'0');a.fillRect(x,y,W,H)
   a.fillStyle='#f4dfb0'
   const chars=[...text],step=Math.min(81,465/chars.length)
   chars.forEach((ch,j)=>a.fillText(ch,x+W/2+step*(j-(chars.length-1)/2),y+58))
   a.strokeStyle='#dfc18b';a.lineWidth=1.5;a.strokeRect(x+13,y+13,502,86)
  }
  const tex=new T.CanvasTexture(canvas);tex.anisotropy=4
  const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide})
  const groups=new Map()
  for(const {x,y,z,w,h,angle,i} of rows){
   const k=Math.floor(x/120)*1024+Math.floor(z/120)
   if(!groups.has(k))groups.set(k,{p:[],uv:[],idx:[]})
   const {p,uv,idx}=groups.get(k),n=p.length/3
   for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]){
    p.push(x+(u-.5)*w*Math.cos(angle),y+(v-.5)*h,z-(u-.5)*w*Math.sin(angle))
    uv.push((i%N*W+8+512*u)/canvas.width,1-(Math.floor(i/N)*H+8+96*(1-v))/canvas.height)
   }
   idx.push(n,n+1,n+2,n,n+2,n+3)
  }
  const meshes=[]
  for(const {p,uv,idx} of groups.values()){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(p,3))
   g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   g.setIndex(idx);g.computeBoundingSphere()
   const m=new T.Mesh(g,mat);scene.add(m);meshes.push(m)
  }
  return (eye,light)=>{
   mat.color.setScalar(.94+.24*light)
   for(const m of meshes)m.visible=m.geometry.boundingSphere.distanceToPoint(eye)<650
  }
 }
 return {sign,finish}
}
