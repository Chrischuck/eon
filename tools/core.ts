// Flat NCBI tables begin after a scratch area reserved for query and result buffers.
export function search(n:i32,len:i32):i32 {
  let offset=65536+5*n, names=offset+4*n, count=0, exact=0
  for(let i=1;i<n;i++){
    if(load<u8>(65536+4*n+i)!=1)continue
    let p=names+load<i32>(offset+4*i),j=0
    while(true){
      let c=i32(load<u8>(p++))
      if(c==0 || c==124){
        if(j==len){
          if(exact<32) store<i32>(4096+4*(exact++),i)
          break
        }
        if(!c)break
        j=0
      }else if(c==32||c==45||c==95||c==39){
        continue
      }else if(j==len){
        if(count<32)store<i32>(4352+4*(count++),i)
        break
      }else if(j>=0){
        if(c>=65 && c<=90)c+=32
        if(c==load<u8>(2048+j))j++
        else j=-1
      }
    }
  }
  memory.copy(4096+4*exact,4352,4*count)
  return count+exact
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
