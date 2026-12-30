// The pivot for each pose is the contact patch of the rear tyre in
// atlas coordinates. Cache the colour variants outside the draw loop.
const poses=[
  [140,3,325,590,306,589,9],
  [701,3,524,590,880,589,10],
  [82,623,569,611,260,1231,628],
  [751,625,393,613,948,1234,632]
]
const objects=[
  [38,90,376,299],[439,44,392,346],[862,16,377,375],
  [12,478,418,308],[431,428,416,360],[852,400,399,389],
  [9,929,433,249],[505,824,265,405],[933,798,205,451]
]
let suits
function riderFrames(){
  if(!suits)suits=paints.map(([,hue])=>poses.map(([x,y,w,h,ax,ay,top],idx)=>{
    const image=bitmap(w,h,()=>{
      if(hue)c.filter='hue-rotate('+hue+'deg)'
      c.drawImage(riderSheet,x,y,w,h,0,0,w,h)
      c.filter='none'
      if(hue&&idx!==3){
        // Keep brake lamps red regardless of the leather trim.
        const by=idx===2?899:268
        c.drawImage(riderSheet,ax-39,by-9,78,20,ax-39-x,by-9-y,78,20)
      }
    })
    return {image,ax:ax-x,ay:ay-y,w,h,size:ay-top}
  }))
  return suits
}
function drawObject(id,x,y,w){
  const [u,v,a,b]=objects[id],h=w*b/a
  c.drawImage(roadSheet,u,v,a,b,x-w/2,y-h,w,h)
}
const scenery=[]
function makeAssets() {
  if(scenery[track])return scenery[track]
  const sky=skyline(),surface=pavement()
  const banner=bitmap(1200,374,()=>{
    for(const x of [20,1158]){
      rect(x,0,22,374,'#151921')
      rect(x+1,0,8,374,'#84909b')
      rect(x+5,0,2,374,'#e1e4df')
      for(let y=300;y<365;y+=22)rect(x+1,y,18,8,'#da9b52')
    }
    rect(10,0,1180,95,'#13181e')
    rect(10,0,1180,4,'#adb1ac')
    rect(10,91,1180,4,coral)
    for(let n=0;n<2;n++)for(let i=0;i<12;i++)for(let j=0;j<4;j++){
      if((i+j)%2===0)rect(46+906*n+i*17,13+j*17,17,17,cream)
    }
    label('TURBO',621,50,73,cream,'right',true)
    label('TIDE',631,50,73,coral,'left',true)
  })
  const pickups=Array.from({length:engine.tide_pickup_count()},(_,id)=>({
    id,at:engine.tide_pickup_at(id),lane:engine.tide_pickup_lane(track,id)
  }))
  return scenery[track]={sky,surface,gravel:verge(),bikes:riderFrames(),banner,pickups,...courseData(track)}
}

// Integrate one metre at a time for both the scrolling horizon and the
// overhead route. Coral Coast runs counterclockwise, so keep its sign.
const courses=[]
function courseData(id){
  if(courses[id])return courses[id]
  const bends=[],headings=[0]
  for(let i=0;i<lapLength;i++) {
    bends.push(engine.tide_curve(id,i))
    headings.push(headings[i]+bends[i])
  }
  const pads=Array.from({length:engine.tide_pad_count()},(_,i)=>[engine.tide_pad_distance(i),engine.tide_pad(id,i)])
  const obstacles=Array.from({length:engine.tide_obstacle_count()},(_,i)=>{
    const [at,lane,kind,radius]=[0,1,2,3].map(f=>engine.tide_obstacle(id,i,f))
    return {at,lane,kind,radius}
  })
  const curvature=2*Math.PI/Math.abs(headings[lapLength])
  const path=[]
  let x=0,y=0
  for(const heading of headings){
    const angle=heading*curvature
    path.push({x,y,angle})
    x+=Math.cos(angle);y+=Math.sin(angle)
  }
  // Spread the sub-metre rounding error across the loop so the join is exact.
  const end=path[lapLength]
  for(const [i,p] of path.entries()){
    p.x-=end.x*i/lapLength
    p.y-=end.y*i/lapLength
  }
  const xs=path.map(p=>p.x),ys=path.map(p=>p.y)
  const left=Math.min(...xs),top=Math.min(...ys)
  const w=Math.max(...xs)-left,h=Math.max(...ys)-top
  const scale=Math.min(254/w,160/h)
  for(const p of path){
    p.x=150+(p.x-left-w/2)*scale
    p.y=100+(p.y-top-h/2)*scale
  }
  const route=bitmap(300,200,()=>{
    c.beginPath()
    c.moveTo(path[0].x,path[0].y)
    for(let i=4;i<lapLength;i+=4)c.lineTo(path[i].x,path[i].y)
    c.closePath()
    c.lineJoin='round'
    for(const [color,width] of [[ink,21],['#d3d9db',14],['#3c4652',8]]){
      c.strokeStyle=color;c.lineWidth=width;c.stroke()
    }
    for(const [at] of pads){
      const p=path[at],q=path[at+20]
      line('#76c5df',8,p.x,p.y,q.x,q.y)
    }
    const start=path[0]
    rect(start.x-7,start.y-13,14,26,ink)
    for(let j=0;j<4;j++)rect(start.x-6+j%2*6,start.y-12+j*6,6,6,cream)
  })
  return courses[id]={bends,headings,curvature,pads,obstacles,path,route}
}
function minimap(k){
  c.save()
  c.translate(36,657)
  slab(-12,-12,328,224,'#0b1016db','#c4cbd047',19)
  c.drawImage(art.route,0,0)
  for(const a of [...racers.filter(a=>a!==k),k]){
    const d=wrap(a.distance),i=Math.floor(d),p=art.path[i],q=art.path[i+1]
    const x=p.x+(q.x-p.x)*(d-i),y=p.y+(q.y-p.y)*(d-i)
    const color=paints[a.id][0]
    if(a!==k){
      oval(x,y,8,8,ink)
      oval(x,y,5.6,5.6,color)
    }else{
      c.save();c.translate(x,y);c.rotate(p.angle)
      for(const [r,fill] of [[20,ink],[16,cream],[11,color]])
        poly(fill,r,0,-r*.75,r*.78,-r*.4,0,-r*.75,-r*.78)
      c.restore()
    }
  }
  c.restore()
}
const wrap=x=>(x%lapLength+lapLength)%lapLength
const mod=(x,n)=>(x%n+n)%n
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const driverStyles=['P','AGGRO ','CALM ','ACE ','RAGE ']
function racerName(i){return driverStyles[racers[i].style]+(i+1)}
function formatTime(s){
  const n=Math.max(0,Math.floor(s*100))
  return Math.floor(n/6000)+':'+String(Math.floor(n/100)%60).padStart(2,'0')+'.'+String(n%100).padStart(2,'0')
}
function tyreSlip(k){
  const sideways=Math.abs(k.angle*k.speed-k.lateral)
  return clamp((sideways-5)/14+k.drift*Math.abs(k.steer)*.6,0,1)*clamp(k.speed/22,0,1)
}
function drawBike(k,x,y,s,t,front=false){
  c.save();c.translate(x,y)
  const dir=front?-1:1,skid=tyreSlip(k)
  // Contact patch, a soft cast shadow, and the single rear tyre's skid.
  oval(-s*.12,-s*.035,s*.73,s*.155,'#04070970')
  oval(0,0,s*.34,s*.079,'#020304ce')
  if(!front&&skid>.08){
    const tail=-k.lateral/Math.max(18,k.speed)*s*2.7
    poly(grad(0,1.3*s,'#0c0d0e97','#0c0d0e00'),-s*.12,0,s*.12,0,tail+s*.18,s*1.3,tail-s*.18,s*1.3)
    for(let i=0;i<6;i++){
      const age=mod(t*3+i/6,1),r=(.07+.24*age)*s
      c.globalAlpha=skid*.32*(1-age)
      oval(age*(tail*.7+s*.2),s*(age*.38-.12),r*1.3,r,cream)
    }
    c.globalAlpha=1
  }
  if(k.shield>0){
    c.strokeStyle='#87dbf6';c.lineWidth=.025*s
    c.beginPath();c.ellipse(0,-s*.03,.94*s,.31*s,0,0,Math.PI*2);c.stroke()
    halo(0,-.84*s,s*1.3,'#40dfff88')
  }
  if(k.impact>0){
    const x=dir*k.impactSide*s*.49,y=-s*.89
    c.save();c.globalAlpha=Math.min(1,k.impact*1.9)
    for(let i=0;i<13;i++){
      const a=i*2.4,reach=s*(1.15-k.impact)*(.63+.5*Math.sin(i*7))
      const dx=Math.cos(a)*reach,dy=Math.sin(a)*reach
      line(i%2?cream:yellow,s*.012,x+dx*.53,y+dy*.53,x+dx,y+dy)
    }
    c.restore()
  }
  // Bank about the tyre, with a quick opposite weight shift on a kick.
  const swinging=!front&&k.swing>.045
  const phase=swinging?Math.sin(k.swing/.34*Math.PI):0
  const bank=k.lean*.84+k.yaw*.037+k.swingSide*phase*(k.swing-.16)*.95
  c.rotate(dir*bank)
  const frame=front?3:swinging?(k.armedSwing?2:1):0
  const {image,ax,ay,w,h,size}=art.bikes[k.id][frame]
  const scale=s*2.12/size
  if(swinging&&k.swingSide<0)c.scale(-1,1)
  c.drawImage(image,-ax*scale,-ay*scale,w*scale,h*scale)
  if(!front){
    const brake=k.load>.52
    halo(0,-s*1.175,s*(brake?.41:.25),brake?'#ff3321db':'#ff220063','#f10c0000')
    if(k.boost>0)for(const side of [-1,1]){
      const x=side*s*.29,y=-s*.65
      halo(x,y,s*.29,'#85caffdd','#318cff00')
      oval(x,y,s*.058,s*.058,cream)
    }
  }
  c.restore()
}
// Suppress distant and overlapping tags to keep the route readable.
function drawNames(names){
  const taken=[]
  for(const {k,x,y,s} of names.reverse()){
    const z=clamp(s*.42,16,23),half=z*(k.style?2.45:1.35)
    const top=y-s*2.16-z*1.7
    if(taken.some(r=>Math.abs(x-r.x)<half+r.half+4&&Math.abs(top-r.top)<z*1.6))continue
    taken.push({x,half,top})
    rect(x-half,top,half*2,z*1.37,'#080d13db')
    rect(x-half,top,3,z*1.37,paints[k.id][0])
    label(racerName(k.id),x,top+z*.74,z*.86,cream,'center',false,700)
  }
}
function landSide(side,dir){
  return track===1||track===0&&side*dir>0
}
function trackside(p,side,d,bend,dir){
  const {s,y}=p,x=p.x+side*(wall+.48)*s
  if(landSide(side,dir)&&d%12===0&&d!==0){
    const n=Math.sin(d*.7+side)
    const w=s*(2.9+n*.94)
    const treeX=x+side*(2.6+n)*s
    oval(treeX,y,w*.73,w*.11,'#10100cc9')
    drawObject(8,treeX,y,w)
    if(n>.26)drawObject(8,x+side*6.6*s,y,w*.85)
  }
  if(d%48===0&&d!==0){
    const z=x-side*2.85*s
    line('#242b32',s*.14,x,y,x,y-7.5*s,x-side*.75*s,y-8.6*s,z,y-8.9*s)
    line('#a3a9a9',s*.04,x-side*.04*s,y,x-side*.04*s,y-7.5*s)
    rect(z-.5*s,y-8.93*s,s,.17*s,'#252526')
    rect(z-.43*s,y-8.76*s,.86*s,.079*s,'#fffada')
    if(track!==1)halo(z,y-8.65*s,s*1.02,'#ffdea167')
  }
  if(Math.abs(bend)>.35&&side*bend<0&&d%16===0){
    rect(x-.057*s,y-2.7*s,s*.114,s*2.7,'#52595e')
    rect(x-.64*s,y-3.1*s,1.28*s,1.66*s,'#e8b350')
    const w=-side*s
    poly(ink,x-.53*w,y-3.02*s,x-.04*w,y-3.02*s,x+.49*w,y-2.27*s,x-.04*w,y-1.52*s,x-.53*w,y-1.52*s,x-.02*w,y-2.27*s)
  }
}
function drawTraffic(x,y,s,id,rear){
  oval(x,y,1.19*s,.25*s,'#080b0fbe')
  drawObject(id%3+(rear?3:0),x,y,s*2.26)
}
function drawPickup(x,y,s,t){
  const size=clamp(s*.64,10,62),h=y-s*(1.26+.1*Math.sin(t*5))
  halo(x,h,size*1.64,'#ffb43387','#ffc45700')
  oval(x,y,size*1.2,size*.31,'#ffaf3190')
  c.save();c.translate(x,h);c.scale(size,size)
  c.rotate(-Math.PI/4)
  rect(-.75,-.75,1.5,1.5,'#ffbe49')
  rect(-.68,-.68,1.36,1.36,'#221b11')
  rect(-.58,-.095,1.14,.19,yellow)
  rect(-.55,-.16,.11,.32,yellow)
  rect(-.16,-.21,.09,.42,yellow)
  rect(-.43,-.11,.24,.22,'#946830')
  c.restore()
}
function scene(k,width,t) {
  const rush=clamp((k.speed-25)/45,0,1),shake=k.impact*k.impact
  const look=clamp(k.angle*50+k.lateral*.68,-36,36)
  const cx=width/2-(k.rear?-1:1)*look+shake*10*Math.sin(t*93)
  const roadY=345+shake*6*Math.sin(t*127), eye=3.72+.21*rush, focal=922-77*rush
  // Project along the viewing direction. Flipping both lateral and
  // longitudinal axes turns the camera without reversing the controls.
  const dir=k.rear?-1:1, distance=k.distance*dir, base=Math.floor(wrap(k.distance))
  const bendAt=d=>dir*art.bends[wrap(dir*d)]
  const heading=art.headings[base]+art.bends[base]*(wrap(k.distance)-base)
  const scroll=mod(heading/Math.abs(art.headings[lapLength])*3600+(k.rear?1800:0)+800-width/2,3600)
  for(let x=-scroll;x<width;x+=3600)c.drawImage(art.sky,x,-99,3601,1000)

  // Project world-space road strips from the chase camera and integrate
  // curvature twice to find the horizontal displacement at each depth.
  const eyeZ=distance-8.6
  const start=Math.floor((eyeZ+4)/2)*2
  const points=[]
  // The first strip changes as the camera moves. Start at its fractional
  // offset from the sight line to avoid a lateral jump every two metres.
  const shift=start-eyeZ-5, bend=bendAt(start)
  let dx=2*(shift-1)*art.curvature*bend, offset=.5*art.curvature*shift*shift*bend
  for(let i=0;i<=120;i++){
    const world=start+i*2, d=wrap(world), z=world-eyeZ
    const s=focal/z
    points.push({x:cx+(offset-dir*k.lane*.91)*s,y:roadY+eye*s,s,d,world})
    dx+=bendAt(d)*4*art.curvature
    offset+=dx
  }
  function project(world){
    const u=(world-start)/2,i=Math.floor(u),p=points[i],q=points[i+1],a=u-i
    const s=focal/(world-eyeZ)
    const x=cx+s*((p.x-cx)/p.s*(1-a)+(q.x-cx)/q.s*a)
    return {x,y:roadY+eye*s,s}
  }
  // Draw flat road markings first, then depth-sort scenery, walls and rivals.
  for(let i=points.length-2;i>=0;i--){
    const a=points[i],b=points[i+1],d=a.d
    function band(l,r,col) {
      poly(col,a.x+l*a.s,a.y+.8,a.x+r*a.s,a.y+.8,b.x+r*b.s,b.y,b.x+l*b.s,b.y)
    }
    if(b.y>901)continue
    // A textured embankment carries the trees on the landward side.
    // On the seaward side the deck rests on a continuous parapet.
    for(const j of [-1,1]){
      if(!landSide(j,dir))continue
      const x=a.x+j*(wall-.4)*a.s,X=b.x+j*(wall-.4)*b.s
      if(j<0?Math.max(x,X)<0:Math.min(x,X)>width)continue
      const w=a.s*12.5
      const left=j>0?Math.min(x,X):Math.max(x,X)-w
      c.drawImage(art.gravel,0,(22-d%24)*20,512,40,left,b.y,w,a.y-b.y+1)
    }
    band(-wall,wall,['#524f50','#606365','#333b47'][track])
    // Subdivide close strips for continuous perspective of the grain.
    const n=i<9?8:i<25?3:1
    for(let j=0;j<n;j++){
      const lo=j?project(a.world+2*j/n):a
      const hi=j===n-1?b:project(a.world+2*(j+1)/n)
      const u=640-d%16*40-(j+1)*80/n
      const w=lo.s*wall*2
      c.drawImage(art.surface,0,Math.max(0,u),1024,80/n,lo.x-w/2,hi.y,w,lo.y-hi.y+1)
    }
    band(-.22,-.08,'#e1a54d')
    band(.08,.22,'#e1a54d')
    for(const j of [-1,1]){
      band(j*roadEdge,j*wall,'#080b113d')
      band(j*(roadEdge-.2),j*roadEdge,'#e4e1d7')
      if(d%14<6)band(j*4.94,j*5.09,'#f1f0e2d9')
      if(d%8===0&&i<29)band(j*(roadEdge+.3),j*(roadEdge+.72),'#20232859')
    }
    if(d===0){
      const tile=(roadEdge-.2)/12
      for(let m=-12;m<12;m++)band(m*tile,(m+1)*tile,m%2?'#eeeee1ce':'#12151ab5')
    }
  }
  rect(0,roadY+eye*points.at(-1).s,width,135,grad(roadY+eye*points.at(-1).s,135,
    ['#e9b29760','#bad1d939','#69839932'][track],'#ffffff00','#ffffff00'))
  for(const [at,lane] of art.pads){
    const z=wrap((k.rear?-at:at+7)-start)
    if(z<1||z>225)continue
    const a=project(start+Math.max(0,z-7)),b=project(start+z)
    const x=(p,m)=>p.x+(dir*lane+m)*p.s
    for(const w of [1.73,1.56])poly(w>1.6?'#b0dde8':'#21657e',x(a,-w),a.y,x(a,w),a.y,x(b,w),b.y,x(b,-w),b.y)
    for(let j=1;j<=6;j+=2){
      if(z-j<1.3) continue
      const u=project(start+z-j+1),v=project(start+z-j),w=project(start+z-j-1)
      poly(cream,x(u,0),u.y,x(v,1.4),v.y,x(w,1.4),w.y,x(v,0),v.y,x(w,-1.4),w.y,x(v,-1.4),v.y)
    }
  }
  const visible=[], names=[]
  if(!training)for(const obstacle of art.obstacles){
    const gap=wrap(dir*obstacle.at-distance+3)-3
    if(gap<188)visible.push({obstacle,world:distance+gap})
  }
  if(!training){
    for(const {id,at,lane} of traffic){
      const gap=wrap(dir*at-distance+3.45)-3.45
      if(gap<188)visible.push({car:id,lane,world:distance+gap})
    }
    for(const item of art.pickups){
      const gap=wrap(dir*item.at-distance+2)-2
      const key=Math.floor((k.distance+gap*dir)/lapLength)*art.pickups.length+item.id
      if(gap<160&&key>=0&&key!==k.lastPickup&&key<laps*art.pickups.length)
        visible.push({item,world:distance+gap})
    }
  }
  for(const rival of racers) {
    if(rival.bombLife>0||rival.blast>0){
      const gap=wrap(dir*rival.bombAt-distance+2)-2
      if(gap<188)visible.push({bomb:rival,world:distance+gap})
    }
    if(rival===k||rival.finish)continue
    const gap=wrap(dir*rival.distance-distance+2)-2
    if(gap<188)visible.push({rival,world:distance+gap})
  }
  visible.sort((a,b)=>a.world-b.world)
  for(let i=points.length-2;i>=0;i--){
    const a=points[i],b=points[i+1],d=a.d
    for(const j of [-1,1]){
      const x=a.x+j*wall*a.s, X=b.x+j*wall*b.s
      if((x<0&&X<0&&j<0)||(x>width&&X>width&&j>0))continue
      trackside(a,j,wrap(dir*d),bendAt(d+10),dir)
      if(!landSide(j,dir)){
        poly('#353a42',x,a.y+1,X,b.y+1,X,b.y-.67*b.s,x,a.y-.67*a.s)
        poly('#686970',x,a.y-.1*a.s,X,b.y-.1*b.s,X,b.y-.38*b.s,x,a.y-.38*a.s)
      }
      // Steel beams catch the light along their folded upper edge.
      if(d%4===0){
        rect(x-.09*a.s,a.y-1.04*a.s,.18*a.s,1.04*a.s,'#393e42')
        rect(x-.07*a.s,a.y-1.04*a.s,.05*a.s,a.s,'#a4a7a5')
      }
      poly('#181d23b5',x,a.y,X,b.y,X-j*.52*b.s,b.y,x-j*.52*a.s,a.y)
      poly('#4b5159',x,a.y-.41*a.s,X,b.y-.41*b.s,X,b.y-.93*b.s,x,a.y-.93*a.s)
      poly('#a0a4a7',x,a.y-.7*a.s,X,b.y-.7*b.s,X,b.y-.57*b.s,x,a.y-.57*a.s)
      poly('#d1cec6',x,a.y-.94*a.s,X,b.y-.94*b.s,X,b.y-.85*b.s,x,a.y-.85*a.s)
      if(d%8===0)rect(x-.076*a.s,a.y-.84*a.s,.152*a.s,.28*a.s,j>0?coral:cream)
    }
    if(d===0){
      const span=(wall+.65)*a.s
      c.drawImage(art.banner,a.x-span,a.y-.64*span,2*span,.64*span)
    }
    while(visible.length&&visible.at(-1).world>=a.world){
      const {world,rival,bomb,obstacle,car,lane,item}=visible.pop(), pos=project(world)
      if(car!==undefined)drawTraffic(pos.x+dir*lane*pos.s,pos.y,pos.s,car,k.rear)
      else if(item)drawPickup(pos.x+dir*item.lane*pos.s,pos.y,pos.s,t)
      else if(obstacle)drawObstacle(pos.x+dir*obstacle.lane*pos.s,pos.y,pos.s,obstacle,t)
      else if(bomb)drawBomb(pos.x+dir*bomb.bombLane*pos.s,pos.y,pos.s,bomb,t)
      else {
        const x=pos.x+dir*rival.lane*pos.s
        drawBike(rival,x,pos.y,pos.s,t,k.rear)
        if(pos.s>16)names.push({k:rival,x,y:pos.y,s:pos.s})
      }
    }
  }
  drawNames(names)
  if(k.rear)return
  const own=project(distance)
  if(k.boost>0||rush>.52||k.draft>.35) {
    c.save()
    c.globalAlpha=k.boost>0 ? .21 : clamp((rush-.52)*.65+k.draft*.19,0,.32)
    for(let i=0;i<28;i++){
      const a=i*2.4,r=.67+mod(t*(1.6+rush)+i*.93,1)*.52
      const x=Math.cos(a)*width/2,y=Math.sin(a)*500
      poly(k.draft>.35?'#aac7d3':'#f6efe5',cx+x*r,410+y*r,cx+x*(r+.28),410+y*(r+.28),cx+x*(r+.29)+3,410+y*(r+.29)+5)
    }
    c.restore()
  }
  drawBike(k,own.x+k.lane*own.s,own.y,own.s,t)
}
function hud(k,width) {
  const x=width/2, color=paints[k.id][0], lap=clamp(Math.floor(k.distance/lapLength)+1,1,laps)
  if(training)guide()
  else {
    slab(25,27,296,87,'#0b1016ea')
    slab(23,27,103,87,color)
    label('P'+(k.id+1),73,74,45,ink,'center',true)
    label(places[k.rank-1],212,74,61,cream,'center',true)
    slab(25,126,230,54,'#0b1016d9')
    label('LAP  '+lap+' / '+laps,137,155,32,cream,'center',true)
    rect(25,176,230*clamp(k.distance/(laps*lapLength),0,1),4,color)
    slab(width-344,27,233,69,'#0b1016d9')
    label(formatTime(k.finish||raceTime),width-227,65,39,cream,'center',true)
  }
  equipmentHud(k,width)
  const warningRange=Math.max(70,k.speed*1.35)
  if(!k.rear&&!k.finish&&racers.some(other=>other!==k&&other.bombLife>0&&
      wrap(other.bombAt-k.distance)<warningRange&&Math.abs(other.bombLane-k.lane)<2.7)){
    slab(x-223,125,446,59,k.shield>0?'#006579':'#b8183c')
    label(k.shield>0?'SHIELD ACTIVE':'BOMB!   DODGE OR SHIELD',x,157,28,cream,'center',true)
  }else if(!training&&!k.rear&&!k.finish){
    const danger=art.obstacles.find(o=>wrap(o.at-k.distance)<warningRange&&Math.abs(o.lane-k.lane)<o.radius+.56)
    let gap=danger?wrap(danger.at-k.distance):Infinity
    let name=danger?['BARRIER','DRUM','OIL SLICK'][danger.kind]:''
    for(const car of traffic){
      const delta=wrap(car.at-k.distance)
      if(delta<Math.min(gap,Math.max(20,(k.speed-20)*1.3))&&Math.abs(car.lane-k.lane)<1.9){
        gap=delta;name='TRAFFIC'
      }
    }
    if(name){
      slab(x-179,125,358,58,'#161c20e8','#ffad40')
      poly(yellow,x-155,171,x-136,137,x-117,171)
      label('!',x-136,160,24,ink,'center')
      label(name,x-103,156,26,cream,'left',true)
      label(Math.ceil(gap)+' M',x+147,156,25,yellow,'right',true)
    }
  }
  if(k.rear){
    slab(x-147,704,294,57,ink)
    label('REAR VIEW',x,735,32,yellow,'center',true)
  }
  slab(width-336,778,302,90,'#0b1016e8')
  label(Math.round(k.speed*3.6),width-147,830,67,k.boost>0?'#8bd2ef':cream,'right',true)
  label('KM/H',width-132,840,25,cream,'left',true)
  if(k.draft>.22&&!k.finish){
    slab(width-298,719,260,50,'#0d213feb')
    label('SLIPSTREAM',width-169,743,26,'#8bd2ef','center',true)
    rect(width-286,763,k.draft*228,5,'#8bd2ef')
  }
  if(!training){
    minimap(k)
  }
  if(k.slip>0||k.contact>0||k.charge>0||k.boost>0||Math.abs(k.lane)>roadEdge){
    const text=k.slip>0?'GRIP LOST':k.contact>0?'CONTACT':k.boost>0?'BOOST':Math.abs(k.lane)>roadEdge?'OFF ROAD':k.charge>=.45?'RELEASE!':'DRIFT'
    const y=training?798:560
    slab(33,y,258,70,ink)
    label(text,158,y+32,32,k.boost>0?'#8bd2ef':yellow,'center',true)
    if(k.charge)rect(45,y+58,k.charge*207,6,k.charge>=.45?'#8bd2ef':yellow)
  }
  if(!training && (k.finish || raceTime<.75)) {
    const text=k.finish?places[k.rank-1]+' FINISH':raceTime>=0?'GO!':Math.ceil(-raceTime)
    slab(x-178,57,356,145,'#0b1016e0',null,18)
    label(text,x,139,k.finish?52:112,yellow,'center',true)
  }
}
// Snapshot traffic once for all split-screen views and hazard warnings.
let traffic=[]
function drawRace(t) {
  traffic=training?[]:Array.from({length:engine.tide_traffic_count()},(_,id)=>{
    const at=engine.tide_car_distance(id,raceTime)
    return {id,at,lane:engine.tide_car_lane(id,track,at)}
  })
  const count=drivers.length
  for(let i=0;i<count;i++) {
    const w=count===2?3200:1600
    c.save()
    if(count>1){
      c.scale(.5,.5)
      c.translate(count>2?i%2*1600:0,(count===2?i:Math.floor(i/2))*900)
    }
    c.beginPath();c.rect(0,0,w,900);c.clip()
    scene(racers[i],w,t)
    hud(racers[i],w)
    c.restore()
  }
  if(count===3) {
    rect(800,450,800,450,ink)
    label(tracks[track],1200,493,38,yellow,'center',true)
    for(const k of racers) {
      const y=502+k.rank*45
      if(k.rank%2)rect(890,y-21,620,40,'#202730')
      label(places[k.rank-1],925,y,29,paints[k.id][0],'left',true)
      label(racerName(k.id),1080,y,27,cream,'left',true)
      label(k.finish?formatTime(k.finish):Math.max(0,Math.floor(k.distance))+' M',1470,y,26,cream,'right')
    }
  }
  if(count>1)rect(0,447,1600,6,ink)
  if(count>2)rect(797,0,6,900,ink)
  if(mode==='race'){
    const x=count>1?1568:1542,y=count>1?31:61
    oval(x,y,24,24,ink);icon('pause',x,y,22)
    hit(x-32,y-31,64,64,()=>action('pause'))
  }else overlay()
}

function drawObstacle(x,y,s,{kind,radius:r}){
  if(kind!==2){
    oval(x,y,s*r*1.08,s*.22,'#06080b9e')
    drawObject(6+kind,x,y,(kind===0?2.08:1.55)*r*s)
    return
  }
  c.save();c.translate(x,y);c.scale(s,s)
  oval(0,0,r,.51,'#0e1117')
  oval(-.86,.31,.8,.29,ink)
  oval(1.05,-.3,.73,.27,ink)
  oval(-1.68,-.46,.21,.08,ink)
  oval(1.8,.42,.25,.09,ink)
  oval(.05,-.04,1.49,.34,grad(-.38,.68,'#51797a','#594968','#774552'))
  oval(-.09,-.08,1.32,.28,'#171b21')
  oval(-.76,-.21,.38,.042,'#adbdc2')
  c.restore()
}
function drawBomb(x,y,s,k,t){
  c.save();c.translate(x,y);c.scale(s,s)
  if(k.blast>0){
    const r=1+(.42-k.blast)*6
    halo(0,-.8,1.8*r,'#ffb32f','#ff4b0000')
    halo(0,-.72,r,'#fffada','#ffb40000')
  }else{
    oval(0,0,1.15,.24,'#1b100fcc')
    oval(0,-.14,.73,.2,'#141619')
    rect(-.73,-.37,1.46,.24,grad(-.37,.24,'#262724','#12171d'))
    oval(0,-.37,.73,.19,'#545a58')
    oval(0,-.4,.51,.14,'#191a1d')
    halo(0,-.45,.95+Math.sin(22*t)*.2,'#f52610d9','#ff280000')
    oval(0,-.47,.19,.085,'#ffb77a')
  }
  c.restore()
}
function attackButton(d){
  return isController(d)?'R3':d==='wasd'?'C':'J'
}
function equipmentHud(k,width){
  const device=drivers[k.id]
  const [guard,drop,view]=isController(device)?['L1','□','△']:device==='wasd'?['Q','E','R']:['K','L','I']
  const rows=[
    [guard,'SHIELD',k.shieldWait,k.shield,'#8bd6ef'],
    [drop,'BOMB',k.bombWait,0,'#ff8059'],
    [view,'REAR',0,k.rear,'#c4cbd0']
  ]
  rows.forEach(([key,name,wait,on,color],i)=>{
    const x=width-232,y=112+i*46
    rect(x,y,202,41,on?'#14536a':'#080d13db')
    label(key,x+29,y+22,23,color,'center')
    label(name,x+56,y+22,21,wait&&!on?'#aeaeb1':cream)
    if(wait>0){
      label(Math.ceil(on||wait)+'s',x+190,y+22,20,on?color:cream,'right')
      rect(x,y+38,202*(on?on/3:1-wait/10),3,color)
    }
  })
  if(training||k.finish)return
  const side=k.targetSide*(k.rear?-1:1)
  const ready=side&&k.attackWait<=0&&k.hit<=0
  const x=width/2,y=818,col=k.baton?yellow:cream
  const name=k.baton?'BATON  × '+k.baton:'KICK'
  rect(x-127,y,254,58,ready?'#d03620':'#080d13ed')
  rect(x-117,y+9,52,40,col)
  label(attackButton(device),x-91,y+31,24,ink,'center')
  label(name,x+29,y+31,26,col,'center',true)
  if(k.attackWait>0)rect(x-127,y+55,254*clamp(1-k.attackWait/(k.armedSwing?.8:.66),0,1),3,col)
  if(ready)icon(side<0?'left':'right',x+side*151,y+28,31,cream)
  if(k.swing>0&&k.strikeResult){
    const msg=k.strikeResult===2?'BLOCKED':k.armedSwing?'BATON HIT':'KICK HIT'
    rect(x-111,765,222,44,'#090e15cc')
    label(msg,x,789,23,yellow,'center',true)
  }
}
function guide(){
  const wasd=drivers[0]==='wasd'
  const steps=[
    ['ACCELERATE','R2 or ✕',wasd?'W':'↑','Hold the accelerator to reach 62 km/h.'],
    ['STEER LEFT','Left stick ←',wasd?'A':'←','Keep moving and steer left for a moment.'],
    ['STEER RIGHT','Left stick →',wasd?'D':'→','Keep moving and steer right.'],
    ['BRAKE','L2 or ○',wasd?'S':'↓','Lift off the accelerator and brake below 29 km/h.'],
    ['DRIFT RIGHT','R1 + →',wasd?'Space + D':'Shift + →','Hold drift and steer right until the meter turns blue.'],
    ['BOOST','Release R1',wasd?'Release Space':'Release Shift','Release drift now for a burst of speed!'],
    ['LOOK BACK','△',wasd?'R':'I','Hold to see behind you, then release to face forward.'],
    ['DROP A BOMB','□',wasd?'E':'L','Tap to drop a bomb. A rival who hits it loses speed.'],
    ['SHIELD','L1',wasd?'Q':'K','Block strikes and bombs for 3 seconds. Gear recharges in 10.'],
    ['SIDE KICK','R3 or D-pad ↓',wasd?'C':'J','Attack the rider next to you. A gold baton extends your reach.']
  ]
  if(!steps[lesson])return
  const [title,pad,key,hint]=steps[lesson]
  slab(286,26,1028,170,'#0b1016f5','#747f8b',27)
  label((lesson+1)+' / 10',355,78,27,yellow)
  label(title,469,78,37,cream,'left',true)
  label(pad+'   /   '+key,1244,78,30,'#64fafa','right')
  label(hint,800,138,27,cream,'center',false,700)
  for(let i=0;i<10;i++)rect(350+i*91,176,82,6,i<=lesson?yellow:'#514766')
}
