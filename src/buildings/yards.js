export function yards({sites,height,box,line,quad}){
 for(const [x,z,w,l,type] of sites){
  const y=Math.max(...[-.5,.5].flatMap(j=>[-.5,.5].map(i=>height(x+j*w,z+i*l))))+.08
  const pad=(a,b,u,v,h,c,k=0)=>box(x+a,y+h,z+b,u,v[0],v[1],c,k)
  const mark=(a,b,u,v,c=0xece6cf)=>quad([x+a,y+.028,z+b],[x+u,y+.028,z+b],[x+u,y+.028,z+v],[x+a,y+.028,z+v],c)
  box(x,y-1.65,z,w,1.65,l,({pitch:0x44876a,factory:0x969797,parking:0x787b78,square:0xd3c2ae,court:0xbcb49e})[type],type==='square'?7:0)
  if(type==='pitch'){
   for(let j of [-1,1]){
    mark(-10,5.6*j,10,5.6*j+.1);mark(10*j,-5.6,10*j+.1,5.6)
    for(let i of [-1,1])pad(10*j,1.6*i,.13,[1.9,.13],0,0xffffff)
    pad(10*j,0,.13,[.13,3.3],1.9,0xffffff)
   }
   mark(-.08,-5.6,.08,5.6)
   for(let k=0;k<24;k++){const pt=i=>[x+Math.sin(i*.2618)*2.3,y+.04,z+Math.cos(i*.2618)*2.3];line(pt(k),pt(k+1),.12,0,0xffffff)}
  }else if(type==='parking'){
   for(let j=-3;j<=3;j++){
    let a=j*2.65;mark(a,-4.9,a+.1,.5)
    if(j===3||Math.floor(a+x)%3===0)continue
    pad(a+1.3,-2.25,1.89,[.8,4.35],.14,j%2?0xa9b3b8:0x464f54);pad(a+1.3,-2.2,1.68,[.66,2.43],.92,0x3f5561)
   }
  }else if(type==='factory'){
   for(let j=-3;j<=3;j++){pad(j*2.6,-1,2.47,[2.4,6],0,j%2?0x697f8f:0xa95942);for(let i=0;i<5;i++)pad(j*2.6-1+i*.5,-4.08,.08,[2.22,.13],.08,0x4a595e)}
  }else{
   for(let a of [-7,7])for(let b of [-3,3]){
    pad(a,b,3.5,[.38,2.5],0,0x726455);pad(a,b,3.1,[.67,2.1],.31,0x546a42);pad(a*.65,b,.68,[.51,2.5],0,0x8e5433)
   }
   if(type==='square')for(let i=-2;i<=2;i++)mark(i*1.35,-5,i*1.35+.24,5,0x89715a)
  }
 }
}
