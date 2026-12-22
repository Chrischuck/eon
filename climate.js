// Paleoclimate context, Earth day length, atmospheric O2 estimates and
// supercontinent labels grounded in published geological reconstructions.
// Values are illustrative global summaries; regional conditions varied.
Object.assign(refs,{
 scotese:['Scotese et al. · Phanerozoic paleotemperature','https://doi.org/10.1016/j.earscirev.2021.103503'],
 oxygen:['Lenton et al. · Atmospheric oxygen','https://doi.org/10.1038/ngeo2621'],
 daylen:['Williams · Tidal rhythmites & day length','https://doi.org/10.1029/1999RG900016']
})

let landLabels=true

// Piecewise control points [ageMa, o2Percent, iceIntensity, snowballIntensity, dayHours]
const climateKnots=[
 [3800, 0.0,  0.00, 0.00, 14.0],
 [2500, 0.01, 0.05, 0.00, 17.8],
 [2400, 0.5,  0.72, 0.35, 18.2], // Huronian glaciation
 [2250, 1.0,  0.80, 0.45, 18.6],
 [2100, 1.5,  0.15, 0.00, 19.0],
 [1800, 1.8,  0.00, 0.00, 19.5],
 [1000, 3.0,  0.00, 0.00, 20.6],
 [720,  5.0,  0.22, 0.08, 21.1],
 [700,  5.5,  0.95, 0.92, 21.2], // Sturtian Snowball Earth
 [660,  6.5,  0.85, 0.72, 21.3],
 [650,  7.0,  0.96, 0.95, 21.35], // Marinoan Snowball Earth
 [635,  8.5,  0.42, 0.18, 21.4],
 [580, 12.0,  0.08, 0.00, 21.6],
 [538.8,14.0, 0.02, 0.00, 21.9],
 [485, 15.0,  0.00, 0.00, 22.1],
 [444, 16.0,  0.74, 0.00, 22.3], // End-Ordovician icehouse
 [420, 19.0,  0.08, 0.00, 22.4],
 [372, 21.0,  0.04, 0.00, 22.6],
 [320, 29.0,  0.66, 0.00, 22.8], // Late Paleozoic / Karoo ice age
 [290, 30.0,  0.58, 0.00, 22.95],
 [265, 24.0,  0.05, 0.00, 23.05],
 [252, 16.0,  0.00, 0.00, 23.1], // End-Permian hothouse
 [201, 15.5,  0.00, 0.00, 23.3], // End-Triassic greenhouse
 [145, 21.0,  0.00, 0.00, 23.5],
 [100, 23.5,  0.00, 0.00, 23.6], // Mid-Cretaceous hothouse
 [66,  22.0,  0.00, 0.00, 23.75],
 [50,  21.5,  0.00, 0.00, 23.82], // Eocene thermal maximum
 [34,  21.2,  0.22, 0.00, 23.88], // Antarctic ice sheet onset
 [5,   21.0,  0.30, 0.00, 23.98],
 [2.58,21.0,  0.42, 0.00, 23.99],
 [0.12,21.0,  0.28, 0.00, 24.0],
 [0.022,21.0, 0.62, 0.00, 24.0], // Last Glacial Maximum
 [0.008,21.0, 0.12, 0.00, 24.0],
 [0,   20.95, 0.00, 0.00, 24.0]  // Untouched NASA Blue Marble at present
]

function earthState(a){
 a=Math.max(0,Math.min(3800,a))
 let i=0
 while(i<climateKnots.length-2&&a<climateKnots[i+1][0])i++
 const hi=climateKnots[i],lo=climateKnots[i+1]
 const span=hi[0]-lo[0]
 const t=span>0?clamp01((hi[0]-a)/span):1
 const o2=interpolate(hi[1],lo[1],t)
 const ice=interpolate(hi[2],lo[2],t)
 const snowball=interpolate(hi[3],lo[3],t)
 const dayHours=interpolate(hi[4],lo[4],t)
 let regime='Warm greenhouse'
 if(a>2400)regime='Early anoxic'
 else if(snowball>0.4)regime='Snowball icehouse'
 else if(ice>0.45)regime='Icehouse'
 else if(ice>0.18)regime='Cool / glaciating'
 else if(a<=0.012)regime='Interglacial'
 else if(Math.abs(a-252)<12||Math.abs(a-100)<18||Math.abs(a-52)<6)regime='Hothouse'
 return {o2,ice,snowball,dayHours,regime}
}

// Major ancient landmasses & oceans anchored to plate IDs or paleogeographic centroids.
// [label, oldMa, youngMa, lon, lat, plateId|null, kind]
const paleolandLabels=[
 ['COLUMBIA', 1800, 1450,  15,  12, null, 'land'],
 ['RODINIA',  1100,  720,   0,  -8, null, 'land'],
 ['GONDWANA',  550,  175,  25, -36, 701,  'land'],
 ['LAURASIA',  340,  125, -26,  38, 101,  'land'],
 ['PANGAEA',   310,  195,  12,  -6, 701,  'land'],
 ['PANTHALASSA',360, 140,-135,   8, null, 'ocean'],
 ['TETHYS SEA',245,   50,  58,  10, null, 'ocean'],
 ['LAURENTIA', 560,  340, -78,  -8, 101,  'land'],
 ['BALTICA',   560,  390,  22, -16, 301,  'land'],
 ['LARAMIDIA', 100,   64,-108,  45, 101,  'land'],
 ['INDIA',      95,   50,  72, -18, 501,  'land']
]

function drawLandLabels(ctx,size,px,dot){
 if(!landLabels||observing||age<25||sequence>=0)return
 ctx.save()
 ctx.textAlign='center';ctx.textBaseline='middle'
 for(const [text,oldMa,youngMa,x,y,plateId,kind] of paleolandLabels){
  if(age>oldMa||age<youngMa)continue
  const fadeIn=smooth(oldMa,Math.max(youngMa+1,oldMa-18),age)
  const fadeOut=smooth(youngMa,Math.min(oldMa-1,youngMa+18),age)
  const alpha=Math.min(fadeIn,fadeOut)*(kind==='ocean'?0.34:0.50)
  if(alpha<0.04)continue
  let pxLon=x,pxLat=y
  if(plateId!=null&&typeof continents!=='undefined'){
   try{
    const located=continents.locate([x,y,plateId,0,x,y],Math.min(1800,age))
    if(Number.isFinite(located[0])&&Number.isFinite(located[1])){pxLon=located[0];pxLat=located[1]}
   }catch{}
  }
  const [u,v,z]=dot(pxLon,pxLat)
  if(z<0.18)continue
  const edgeFade=smooth(0.18,0.45,z)
  ctx.font=(kind==='ocean'?'italic ':'')+'600 '+Math.round(10.5*px)+'px Manrope, sans-serif'
  ctx.fillStyle=kind==='ocean'?'rgba(165,214,232,'+(alpha*edgeFade)+')':'rgba(255,235,196,'+(alpha*edgeFade)+')'
  ctx.shadowColor='rgba(4,10,18,0.85)';ctx.shadowBlur=4*px
  const spread=text.split('').join('\u200A')
  ctx.fillText(spread,u,v)
 }
 ctx.restore()
}

function climateCardHTML(a){
 const st=earthState(a)
 const w=320,h=64
 const pts=climateKnots.slice().reverse().map(([ageVal,o2])=>{
  const x=(1-Math.cbrt(ageVal/3800))*w
  const y=h-8-(o2/34)*(h-18)
  return x.toFixed(1)+','+y.toFixed(1)
 }).join(' ')
 const cx=(1-Math.cbrt(Math.max(0,a)/3800))*w
 const cy=h-8-(st.o2/34)*(h-18)
 return '<div class="climateCard"><h3>Earth at this time</h3>'+
  '<div class="climateStats"><span><strong>'+esc(st.regime)+'</strong><small>Climate regime</small></span>'+
  '<span><strong>'+(st.o2<0.1?'<0.1%':st.o2.toFixed(1)+'%')+'</strong><small>Est. O₂</small></span>'+
  '<span><strong>'+st.dayHours.toFixed(1)+' hr</strong><small>Day length</small></span></div>'+
  '<svg class="climateSpark" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Estimated atmospheric oxygen over 3.8 billion years">'+
  '<line x1="0" y1="'+(h-8)+'" x2="'+w+'" y2="'+(h-8)+'" stroke="#ffffff22"/>'+
  '<polyline fill="none" stroke="#6ec5d9" stroke-width="1.8" points="'+pts+'"/>'+
  '<line x1="'+cx.toFixed(1)+'" y1="4" x2="'+cx.toFixed(1)+'" y2="'+(h-8)+'" stroke="#ffca7266" stroke-dasharray="2 2"/>'+
  '<circle cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="4" fill="#ffca72" stroke="#08121d" stroke-width="1.5"/>'+
  '<text x="2" y="11" fill="#8fa2b4" font-size="9">O₂ % · 3.8 Ga → Now</text></svg>'+
  '<small>Published geological models; regional conditions varied. '+link('scotese')+' · '+link('oxygen')+' · '+link('daylen')+'</small></div>'
}
