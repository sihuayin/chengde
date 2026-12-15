import * as T from 'three'
export function streetscape({box,line,sign,scene,center,Y,solid,occupy}){
 const y=Y+.13
 const pair=new T.InstancedMesh(new T.TorusGeometry(.326,.034,6,21),new T.MeshLambertMaterial({color:0x20262a}),18)
 const dummy=new T.Object3D();scene.add(pair)
 for(let i=0;i<9;i++){
  const z=608.3+i*.85,x=center(z)-9.02,c=i%2?0xf4b235:0x2b958e
  occupy(x,y,z,1.82,1.12,.52)
  const p=(u,h)=>[x+u,y+h,z]
  for(let j of [-1,1]){
   dummy.position.set(...p(j*.54,.33));dummy.updateMatrix();pair.setMatrixAt(i*2+(j===1?1:0),dummy.matrix)
   for(let k=0;k<6;k++){
    let a=k*Math.PI/6,u=Math.cos(a)*.32,v=Math.sin(a)*.32
    line(p(j*.54-u,.33-v),p(j*.54+u,.33+v),.009,.01,0x858787)
   }
   line(p(-.03,.31),p(j*.54,.34),.048,.045,c)
   line(p(j*.54,.35),p(-.19,.86),.043,.041,c)
  }
  line(p(.54,.33),p(.38,1.04),.048,.056,c)
  line(p(0,.3),p(.41,.79),.046,.06,c)
  box(...p(-.2,.86),.25,.061,.18,0x382c28);box(...p(.38,1.02),.053,.047,.52,0x313537)
  box(...p(.627,.75),.33,.21,.318,c)
 }
 pair.computeBoundingSphere()
 for(const z of [530,566,657,680]){
  const x=center(z)-8.77
  for(let j=0;j<2;j++){
   solid(x,y,z+j*.61,.52,.89,.53,j?0x367575:0x4b575e)
   box(x,y+.7,z+j*.61,.54,.1,.43,0x191d20)
   box(x,y+.87,z+j*.61,.61,.09,.58,0xbab5a5)
  }
 }
 // Evening snack stands and a municipal handcart, clear of the bicycle lane.
 for(let j=0;j<3;j++){
  const z=542-4.1*j,x=center(z)-12.7,tint=[0x933729,0x1f6560,0xac572d][j]
  solid(x,y,z,.95,.96,2.66,tint)
  box(x,y+.96,z,1.22,.1,2.91,0xdfb883)
  box(x,y+2.37,z,1.73,.21,3.1,tint)
  box(x+.86,y+2.25,z,.071,.1,3.1,0xffbe53,3)
  for(let k of [-1,1]){
   box(x,y+1,z+1.32*k,.071,1.42,.071,0xb58a56)
   box(x+.6,y+1.84,z+1.21*k,.23,.34,.25,0xff8026,3)
  }
  // Stacked bamboo steamers, enamel bowls and a pair of menu slats.
  for(let m=0;m<3;m++){
   const u=x+.16,v=z-.79+.7*m
   for(let k=0;k<2+m;k++){
    box(u,y+1.22+k*.106,v,.41,.104,.48,k%2?0xa96133:0xdbac68,0,.95)
    box(u,y+1.295+k*.106,v,.423,.023,.49,0x6f442b)
   }
   box(u,y+1.22+(m+2)*.106,v,.37,.09,.41,0xe8dcbc,0,.71)
  }
  for(let k of [-1,1])box(x+.39,y+1.86,z+k*.48,.068,.36,.25,0xf2d2a1)
  for(let k=0;k<7;k++)box(x+.23,y+1.07,z-1.07+k*.35,.42,.135,.28,k%2?0xedbc70:0xa25b31)
  sign(x+.907,y+2.43,z,2.46,.45,['杏仁茶','山楂糕','热栗子'][j],tint,1)
 }
 {
  const x=center(665)+9.54,z=665
  solid(x,y+.26,z,.75,.88,1.15,0x358672);box(x,y+1.14,z,.81,.12,1.23,0xb1c4b2)
  for(let k of [-1,1]){
   box(x+.39*k,y+.02,z,.112,.38,.38,0x363a38)
   line([x+k*.32,y+.87,z+.37],[x+k*.32,y+1.26,z+.97],.057,.064,0xbab8a8)
  }
 }
 for(let j=0;j<9;j++){
  const z=656+j*2.15,x=center(z)+13.07
  solid(x,y,z,.19,2.44,2.14,j%3?0x255b5a:0x306762)
  box(x,y+2.44,z,.23,.08,2.16,0xeac58c)
  box(x,y+.16,z,.23,.24,2.16,0xc29248)
  if(j%3===1)sign(x-.15,y+1.42,z,4.86,1.03,['山城花事','街巷更新','慢行承德'][(j-1)/3],0x29595b,-1)
 }
 for(let s of [-1,1]){
  const z=634+s*6,x=center(z)+10.91
  solid(x,y,z,.174,3.25,.187,0x283735);box(x,y+2.77,z,1.43,.16,1.34,0x295758)
  for(let k of [-1,1])sign(x,y+2.39,z+k*.124,2.42,.61,'南营子 · 站',0x265451,1,k>0?0:Math.PI)
 }
}
