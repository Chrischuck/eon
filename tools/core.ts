// Flat NCBI tables begin after a scratch area reserved for query and result buffers.
// Scratch layout: query at 2048..2148, tiered i32 result lists in 4096..11776.
function matchAt(p:i32,len:i32):i32 {
  let j=0
  while(true){
    let c=i32(load<u8>(p++))
    if(c==0||c==124)return j==len?2:0
    if(c==32||c==45||c==95||c==39)continue
    if(j==len)return 1
    if(c>=65&&c<=90)c+=32
    if(c!=i32(load<u8>(2048+j)))return 0
    j++
  }
}
export function search(n:i32,len:i32):i32 {
  if(len<=0)return 0
  let offset=65536+5*n, names=offset+4*n
  let c0=0,c1=0,c2=0,c3=0,c4=0
  for(let i=1;i<n;i++){
    if(load<u8>(65536+4*n+i)!=1)continue
    let p=names+load<i32>(offset+4*i)
    let tier=5
    let lm=matchAt(p,len)
    if(lm==2)tier=0
    else if(lm==1)tier=4
    if(tier>0){
      // Advance to the first '|' (start of common names).
      let c=i32(load<u8>(p))
      while(c!=0&&c!=124){p++;c=i32(load<u8>(p))}
      if(c==124){
        if(tier==4)tier=2
        let atAlias=true,atWord=false
        p++
        while(tier>0){
          c=i32(load<u8>(p))
          if(c==0)break
          if(c==124){atAlias=true;atWord=false;p++;continue}
          if(c==32||c==45||c==95){if(!atAlias)atWord=true;p++;continue}
          if(c==39){p++;continue}
          if(atAlias){
            let m=matchAt(p,len)
            if(m==2){tier=0;break}
            if(m==1&&tier>2)tier=2
            atAlias=false;atWord=false
          }else if(atWord){
            let m=matchAt(p,len)
            if(m==2&&tier>1)tier=1
            else if(m==1&&tier>3)tier=3
            atWord=false
          }
          p++
        }
      }
    }
    if(tier==0){if(c0<128)store<i32>(4096+4*(c0++),i)}
    else if(tier==1){if(c1<512)store<i32>(4608+4*(c1++),i)}
    else if(tier==2){if(c2<512)store<i32>(6656+4*(c2++),i)}
    else if(tier==3){if(c3<512)store<i32>(8704+4*(c3++),i)}
    else if(tier==4){if(c4<256)store<i32>(10752+4*(c4++),i)}
  }
  let pos=4096+4*c0
  if(c1>0){memory.copy(pos,4608,4*c1);pos+=4*c1}
  if(c2>0){memory.copy(pos,6656,4*c2);pos+=4*c2}
  if(c3>0){memory.copy(pos,8704,4*c3);pos+=4*c3}
  if(c4>0){memory.copy(pos,10752,4*c4)}
  return c0+c1+c2+c3+c4
}
export function ageAt(x:f64):f64{
  return 3800.0*(1-x)*(1-x)*(1-x)
}
export function project(lon:f64,lat:f64,center:f64,tilt:f64):void {
  const d=0.017453292519943295
  let x=(lon-center)*d,y=lat*d,b=tilt*d,z=Math.cos(x)*Math.cos(y)
  store<f64>(2048,Math.sin(x)*Math.cos(y))
  store<f64>(2056,z*Math.sin(b)-Math.sin(y)*Math.cos(b))
  store<f64>(2064,z*Math.cos(b)+Math.sin(y)*Math.sin(b))
}
