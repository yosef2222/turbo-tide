const ink='#0b1016', cream='#f7f6f1', yellow='#ffc66b', coral='#f0442f'
function random(seed) {
  return () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296
}
function bitmap(w,h,paint) {
  const b=document.createElement('canvas')
  b.width=w; b.height=h
  const old=c; c=b.getContext('2d')
  paint()
  c=old
  return b
}
function grad(y,h,...colors) {
  const g=c.createLinearGradient(0,y,0,y+h)
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
function rect(x,y,w,h,color) { c.fillStyle=color; c.fillRect(x,y,w,h) }
function oval(x,y,w,h,color) {
  c.fillStyle=color; c.beginPath(); c.ellipse(x,y,w,h,0,0,Math.PI*2); c.fill()
}
function poly(color,...p) {
  c.fillStyle=color; c.beginPath(); c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.closePath(); c.fill()
}
function line(col,w,...p) {
  c.strokeStyle=col; c.lineWidth=w; c.beginPath(); c.moveTo(p[0],p[1])
  for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.stroke()
}
function hero(){
  c.drawImage(cover,0,0,1600,900)
  const shade=c.createLinearGradient(0,0,810,0)
  shade.addColorStop(0,'#03080db8')
  shade.addColorStop(1,'#03080d00')
  rect(0,0,1600,900,shade)
}
function panorama(id,x,y,w,h){
  const [top,height]=[[1,418],[421,412],[836,417]][id]
  c.drawImage(landscape,0,top,1254,height,x,y,w,h)
}
// Build a seamless mirrored background once per course. One circuit
// advances a full panorama, including when heading counter-clockwise.
function skyline(){
  return bitmap(3600,1000,()=>{
    const r=random(3174)
    for(let side=0;side<2;side++){
      c.save()
      if(side){c.translate(3600,0);c.scale(-1,1)}
      panorama(track,0,0,1800,600)
      // Continue the water below the guardrails when the rider moves
      // to the very edge of the road. Sample only open water.
      const bottom=[419,833,1253][track],depth=[21,52,68][track]
      let y=600
      for(let i=0;y<1000;i++){
        const h=depth*(1.8+i*.35)
        c.save();c.translate(0,i%2?y:y+h)
        if(i%2===0)c.scale(1,-1)
        c.drawImage(landscape,0,bottom-depth,1254,depth,0,0,1800,h)
        c.restore();y+=h
      }
      rect(0,594,1800,406,grad(594,406,'#080e1800','#0b142077','#0a0f1bba'))
      for(let i=0;i<10000;i++){
        const x=r()*1800,y=598+r()*401
        rect(x,y,r()*48+1,r()*2,i%3?'#1a263421':'#e2eef31a')
      }
      c.restore()
    }
  })
}
function verge(){
  return bitmap(512,480,()=>{
    const r=random(1367)
    rect(0,0,512,480,track===1?'#656443':'#554639')
    for(let i=0;i<22000;i++){
      const x=r()*512,y=r()*480
      rect(x,y,r()*11+1,r()*8+1,i%3?'#1a1b1373':'#ccb99242')
    }
    const edge=c.createLinearGradient(0,0,512,0)
    edge.addColorStop(0,'#90806f99')
    edge.addColorStop(.24,'#0e11151c')
    edge.addColorStop(1,'#0c0f13bb')
    rect(0,0,512,480,edge)
  })
}
function halo(x,y,r,center,edge='#ffffff00'){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,center);g.addColorStop(1,edge)
  rect(x-r,y-r,2*r,2*r,g)
}
// Fine aggregate and longitudinal tyre wear. One tile spans the road
// width and 16 metres of travel. Render it in strips at the road depth.
function pavement(){
  return bitmap(1024,640,()=>{
    const r=random(317)
    rect(0,0,1024,640,['#464448','#55585a','#303740'][track])
    for(let i=0;i<2200;i++){
      const x=r()*1024
      rect(x,0,r()*5+.2,640,i%2?'#080f1505':'#e0e1e104')
    }
    for(let i=0;i<78000;i++){
      rect(r()*1024,r()*640,r()*2.2+.2,r()*3.8+.4,i%3?'#131a232b':'#efe7dc33')
    }
    for(let x=197;x<930;x+=210)for(const d of [-37,37]){
      for(let j=0;j<14;j++)rect(x+d-j*1.6,0,3+j*3,640,'#06080b04')
    }
    for(let i=0;i<75;i++){
      const x=r()*1024,y=r()*640
      line('#080b1033',.5+r(),x,y,x+1,y+8,x-2,y+13,x+2,y+21+r()*33)
    }
  })
}
