const letters={
 T:'M0 0H98V26H67V100H31V26H0Z',
 U:'M0 0H35V74H62V0H97V84L81 100H16L0 84Z',
 R:'M0 0H83L97 14V51L80 65L101 100H62L43 67H35V100H0ZM35 24V44H62V24Z',
 B:'M0 0H82L96 14V40L85 49L98 59V85L82 100H0ZM35 22V39H61V22ZM35 59V78H63V59Z',
 O:'M17 0H81L98 17V83L81 100H17L0 83V17ZM35 26V74H63V26Z',
 I:'M0 0H38V100H0Z',
 D:'M0 0H76L100 24V76L76 100H0ZM36 25V75H56L64 67V33L56 25Z',
 E:'M0 0H92V24H35V38H84V61H35V76H92V100H0Z'
}
function logo(){
  c.save()
  c.translate(103,95)
  c.transform(1,0,-.205,1,0,0)
  for(const [text,x,y,col] of [['TURBO',0,0,cream],['TIDE',0,111,coral]]){
    c.save();c.translate(x,y)
    let dx=0
    for(const l of text){
      c.save();c.translate(dx,0);c.fillStyle=col
      c.fill(new Path2D(letters[l]),'evenodd')
      c.restore()
      dx+=l==='I'?46:105
    }
    c.restore()
  }
  for(let i=0;i<3;i++)rect(393+34*i,111,19,100,['#f0442f','#ad3124','#70251f'][i])
  c.restore()
  rect(75,353,50,3,coral)
  c.save();c.letterSpacing='6px'
  label('ROAD COMBAT',143,355,23,cream,'left',false,700)
  c.restore()
}
const icons={
 learn:'M1 11L16 4L31 11L16 18ZM6 15V23Q16 30 26 23V15M30 12V24',
 flag:'M5 29V4 M6 6Q11 2 17 6T29 6V21Q22 25 17 21T6 21Z M12 6V20M22 8V22M7 13L28 15',
 people:'M15 10A5 5 0 1 1 5 10A5 5 0 1 1 15 10M1 27V24Q2 18 10 18T19 24V27ZM20 5Q29 5 27 12Q26 16 21 15M23 18Q31 19 31 27H24',
 pad:'M7 8Q1 8 1 25Q2 30 9 23L12 20H20L24 24Q31 31 31 24Q30 8 25 8ZM6 14H12M9 11V17M22 15H22.3M26 12H26.3',
 sound:'M3 12H9L17 5V27L9 20H3ZM22 11Q26 16 22 21M26 6Q34 16 26 26',
 mute:'M3 12H9L17 5V27L9 20H3ZM22 12L30 20M22 20L30 12',
 full:'M4 13V4H13M19 4H28V13M28 19V28H19M13 28H4V19',
 left:'M21 5L10 16L21 27',right:'M11 5L22 16L11 27',pause:'M10 5V27M22 5V27'
}
function icon(name,x,y,size,color=cream){
  c.save(); c.translate(x-size/2,y-size/2); c.scale(size/32,size/32)
  c.strokeStyle=color; c.lineWidth=name==='pause'?6:3; c.lineCap=c.lineJoin='round'
  c.stroke(new Path2D(icons[name])); c.restore()
}
function label(s,x,y,size,col=cream,align='left',italic=false,weight=900){
  c.fillStyle=col; c.textAlign=align; c.textBaseline='middle'
  c.font=(italic?'italic ':'')+weight+' '+size+'px Arial, sans-serif'
  c.fillText(s,x,y)
}
function slab(x,y,w,h,fill,edge=null,skew=0){
  poly(fill,x+skew,y,x+w,y,x+w-skew,y+h,x,y+h)
  if(edge)line(edge,1.5,x+skew,y,x+w,y,x+w-skew,y+h,x,y+h,x+skew,y)
}
function hit(x,y,w,h,action,index=-1) { targets.push({x,y,w,h,action,index}) }
function button(text,x,y,w,index,fn,glyph=''){
  const active=index===focus
  rect(x,y,w,78,active?'#e83a27':'#0d131bce')
  rect(x,y,4,78,active?cream:'#68717e')
  if(glyph)icon(glyph,x+48,y+39,30)
  label(text,x+(glyph?91:39),y+41,29,cream,'left',true)
  icon('right',x+w-40,y+39,23,active?cream:'#96a0ac')
  hit(x,y,w,78,fn,index)
}
function tools(){
  for(const [i,name] of [muted?'mute':'sound','full'].entries()){
    const x=1448+i*78
    oval(x,63,29,29,'#0c1016cb')
    icon(name,x,63,26)
    hit(x-32,31,64,64,()=>action(i?'full':'mute'))
  }
}
function footer(hints) {
  rect(0,826,1600,74,'#070b10e8')
  rect(0,826,1600,2,'#aeb6bf44')
  let x=72
  for(const [key,text] of hints){
    const w=key.length>2?key.length*13+23:47
    c.beginPath(); c.roundRect(x,846,w,35,7); c.fillStyle='#2d363e'; c.fill()
    label(key,x+w/2,865,19,cream,'center')
    label(text,x+w+13,865,20,'#e8ebee','left',false,700)
    x+=w+text.length*13+60
  }
  const n=gamepads.length
  icon('pad',1252,862,32,n?'#85dfba':'#b5bfc9')
  label(n?n+' CONTROLLER'+(n>1?'S':'')+' READY':'PRESS ✕ TO CONNECT',1290,865,19,n?'#85dfba':'#b5bfc9')
}
function panel(title,sub){
  rect(0,0,1600,900,'#090c1088')
  rect(252,98,1096,680,'#090e15f7')
  rect(252,98,1096,5,coral)
  label(title,800,189,72,cream,'center',true)
  label(sub,800,255,24,yellow,'center',true)
  hit(294,131,90,90,()=>action('escape'))
  icon('left',347,179,35)
}
function menu(t){
  hero(t)
  if(mode==='title'){
    logo()
    const items=['SINGLE PLAYER','MULTIPLAYER','TUTORIAL','CONTROLS']
    items.forEach((s,i)=>button(s,73,440+i*90,464,i,()=>choose(i),['flag','people','learn','pad'][i]))
    footer(isPad? [['↑ ↓','Navigate'],['✕','Select'],['○','Back']] : [['↑ ↓','Navigate'],['ENTER','Select'],['ESC','Back']])
  }else if(mode==='help'){
    panel('CONTROLS','ATTACK THE NEAREST RIDER ON EITHER SIDE')
    const rows=[
      ['','PLAYSTATION','KEYBOARD 1','KEYBOARD 2'],
      ['Steer','Left stick / D-pad','←  →','A  D'],
      ['Accelerate','R2  /  ✕','↑','W'],['Brake','L2  /  ○','↓','S'],
      ['Drift','R1','Shift','Space'],['Shield','L1','K','Q'],
      ['Kick / baton','R3 / D-pad ↓','J','C'],
      ['Drop bomb','□  Square','L','E'],['Look back','△  Triangle','I','R'],
      ['Join','✕  Cross','Enter','Space'],
      ['Pause / Start','Options','Esc / Enter','Esc / Enter']
    ]
    rows.forEach((row,i)=>{
      if(i%2)rect(345,281+i*39,910,38,'#1b232d')
      row.forEach((s,j)=>label(s,[374,684,927,1149][j],301+i*39,i?23:19,i?cream:'#9fabb7',j?'center':'left',false,700))
    })
    label('Ride through a gold baton for three longer-range strikes.',800,728,23,yellow,'center')
    footer([[isPad?'○':'ESC','Back']])
  }else{
    panel(multi?'MULTIPLAYER':'SINGLE PLAYER',multi?'2–4 LOCAL PLAYERS   /   PRESS ✕, ENTER OR SPACE TO JOIN':'RACE '+(gridSize-1)+' CPU RIDERS   /   3 LAPS')
    c.save();c.beginPath();c.rect(365,303,870,116);c.clip()
    panorama(track,365,176,870,290)
    rect(365,303,870,116,'#050a10a0');c.restore()
    const course=courseData(track)
    label(tracks[track],715,348,46,cream,'center',true)
    label(['EASY','MEDIUM','HARD'][track]+'   •   '+(lapLength/1000).toFixed(2)+' KM   •   '+course.obstacles.length+' OBSTACLES',715,395,19,cream,'center')
    c.drawImage(course.route,949,311,150,100)
    for(let i=0;i<2;i++) {
      const x=i?1163:438
      icon(i?'right':'left',x,361,38)
      hit(x-63,303,126,116,()=>changeTrack(i?1:-1))
    }
    const styles=[null,['ACE','DRIFT BOOSTS'],['AGGRO','KICKS & RAMS'],['CALM','FIGHTS IF HIT']]
    for(let i=0;i<4;i++){
      const x=368+i*219, driver=drivers[i]
      slab(x,461,207,122,'#1b232d',driver?paints[i][0]:'#414951')
      label(driver?'P'+(i+1):multi?'+':styles[i][0],x+103,501,39,driver||!multi?paints[i][0]:'#a2adb8','center',true)
      label(driver?deviceName(driver):multi?'JOIN':styles[i][1],x+102,550,19,cream,'center')
      if(driver||multi)hit(x,461,207,122,()=>toggleDriver(i))
    }
    const ready=!multi||drivers.length>1
    if(multi)label((gridSize-drivers.length)+' CPU RIVALS ON THE GRID',800,611,19,yellow,'center',true)
    label('Gold baton pickups give you three strikes. Watch for civilian traffic.',800,747,21,cream,'center',false,500)
    button(ready?'START RACE':'ADD PLAYER',549,638,485,0,()=>ready?begin():toggleDriver(drivers.length),'flag')
    footer([['← →','Circuit'],[isPad?'✕':'ENTER',ready?'Start':'Add player'],[isPad?'○':'ESC',isPad&&multi&&drivers.length>1?'Leave':'Back']])
  }
  tools()
}
function overlay(){
  rect(0,0,1600,900,'#030609cc')
  if(mode==='pause'){
    label(disconnected()?'CONTROLLER LOST':'PAUSED',800,229,83,cream,'center',true)
    if(disconnected())label('Reconnect the controller and press ✕ or Options',800,305,26,yellow,'center')
    ;['RESUME','RESTART','MAIN MENU'].forEach((s,i)=>button(s,551,380+i*101,504,i,()=>choose(i)))
  }else{
    if(training){
      label('TUTORIAL COMPLETE',800,250,78,yellow,'center',true)
      label('You landed a kick. Pick up a gold baton for extra reach.',800,350,32,cream,'center')
      ;['PRACTICE AGAIN','MAIN MENU'].forEach((s,i)=>button(s,548,485+i*98,504,i,()=>choose(i)))
      tools()
      return
    }
    label('RACE RESULTS',800,94,74,yellow,'center',true)
    for(const k of racers){
      const y=129+k.rank*52
      slab(415,y-25,770,47,k.id<drivers.length?'#7c2419':'#141c24')
      label(places[k.rank-1],461,y,31,paints[k.id][0],'left',true)
      label(racerName(k.id),671,y,27,cream,'left',true)
      label(k.finish?formatTime(k.finish):'RACING',1122,y,27,cream,'right')
    }
    ;['RACE AGAIN','MAIN MENU'].forEach((s,i)=>button(s,548,614+i*98,504,i,()=>choose(i)))
  }
  tools()
}
