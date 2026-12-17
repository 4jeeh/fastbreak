import { CanvasTexture, SRGBColorSpace } from 'three'

export function paint(w:number,h:number,draw:(ctx:CanvasRenderingContext2D)=>void) {
  const paper=document.createElement('canvas')
  paper.width=w
  paper.height=h
  const context=paper.getContext('2d')
  if (!context) throw new Error('Kanvas tidak tersedia')
  draw(context)
  const map=new CanvasTexture(paper)
  map.colorSpace=SRGBColorSpace
  map.anisotropy=4
  return map
}

export function randomSource(seed:number) {
  return ()=>{
    seed=(seed*16807)%2147483647
    return seed/2147483647
  }
}

export function word(ctx:CanvasRenderingContext2D,text:string,x:number,y:number,size:number,color:string) {
  ctx.save()
  ctx.translate(x,y)
  ctx.fillStyle=color
  ctx.font='italic 800 '+size+'px "Barlow Condensed", Arial, sans-serif'
  ctx.textAlign='center'
  ctx.textBaseline='middle'
  ctx.fillText(text,0,0)
  ctx.restore()
}

export function maple() {
  const random=randomSource(8467)
  return paint(2048,2048,c=>{
    const [cx,baseline,end]=[1024,205,1413]
    c.fillStyle='#222430'
    c.fillRect(0,0,2048,2048)
    for (let y=baseline;y<2048;y+=16) {
      for (let x=256-random()*200;x<1792;) {
        const w=125+random()*230
        c.fillStyle='hsl('+(31+random()*4)+' 66% '+(66+random()*9)+'%)'
        const start=Math.max(x,256), length=Math.min(1792,x+w)-start
        c.fillRect(start,y,length,16)
        c.strokeStyle='#a5794770'
        c.lineWidth=.8
        c.strokeRect(start,y,length,16)
        for (let k=0;k<10;k++) {
          c.beginPath()
          const t=y+random()*16
          c.moveTo(start,t)
          c.quadraticCurveTo(start+length*random(),t+(random()-.5)*3,start+length,t)
          c.strokeStyle=random()>.5?'#fff6c830':'#95513726'
          c.stroke()
        }
        x+=w
      }
    }
    const white='#fffbea'
    const ink='#252733'
    const orange='#fb562a'
    c.lineWidth=6
    c.strokeStyle=white
    c.fillStyle='rgba(26,30,43,.94)'
    c.fillRect(773,baseline,502,577)
    c.strokeRect(773,baseline,502,577)
    c.strokeRect(256,baseline,1536,2500)
    function stroke(draw:()=>void) {c.beginPath();draw();c.stroke()}
    stroke(()=>{
      c.moveTo(367,baseline)
      c.lineTo(367,442)
      c.ellipse(cx,442,657,650,0,Math.PI,0,true)
      c.lineTo(1681,baseline)
    })
    stroke(()=>c.arc(cx,782,178,0,Math.PI))
    c.setLineDash([20,19])
    stroke(()=>c.arc(cx,782,178,Math.PI,2*Math.PI))
    c.setLineDash([])
    stroke(()=>{
      c.moveTo(cx-128,354)
      c.arc(cx,365,128,Math.PI,0,true)
      c.lineTo(cx+128,354)
    })
    for (const x of [773,1275]) {
      c.fillStyle=white
      for (const y of [384,496,600,698]) c.fillRect(x===773?750:x,y,23,7)
    }
    c.fillStyle=orange
    c.fillRect(256,55,1536,9)
    c.fillRect(256,196,1536,6)
    c.fillRect(243,202,7,1846)
    c.fillRect(1798,202,7,1846)
    word(c,'BEKASI',590,128,102,white)
    word(c,'FASTBREAK',1457,128,102,white)
    c.fillStyle=ink
    c.beginPath()
    c.arc(cx,end,183,0,Math.PI*2)
    c.fill()
    c.stroke()
    c.strokeStyle=orange
    c.lineWidth=5
    stroke(()=>c.arc(cx,end,161,0,Math.PI*2))
    c.fillStyle=white
    c.fillRect(256,end-3,607,6)
    c.fillRect(1185,end-3,607,6)
    word(c,'X3',cx,end-7,200,white)
    c.fillStyle=orange
    c.fillRect(cx-70,end+83,139,10)
    for(const x of [245,1796]) {
      c.save()
      c.translate(x===245?130:1918,925)
      c.rotate(x===245?-Math.PI/2:Math.PI/2)
      word(c,'FASTBREAK    /    BASKETBALL',0,0,76,'#838691')
      c.restore()
    }
    const light=c.createRadialGradient(cx,900,200,cx,900,1190)
    light.addColorStop(0,'rgba(255,251,212,.08)')
    light.addColorStop(.65,'rgba(50,33,40,.01)')
    light.addColorStop(1,'rgba(9,11,17,.54)')
    c.fillStyle=light
    c.fillRect(0,0,2048,2048)
  })
}

export function led() {
  return paint(1536,104,c=>{
    c.fillStyle='#11131d'
    c.fillRect(0,0,1536,104)
    for (let i=0;i<4;i++) {
      c.fillStyle=i%2?'#f15b2a':'#171923'
      c.fillRect(i*384,0,384,104)
      word(c,i%2?'FASTBREAK':'BEKASI   /   X3',192+i*384,51,66,i%2?'#1e1621':'#f5f7ff')
    }
    c.fillStyle='#0d121c35'
    for (let i=0;i<104;i+=4) c.fillRect(0,i,1536,1)
  })
}

export function numeral(n:number,light:boolean) {
  return paint(128,128,c=>{
    c.textAlign='center'
    c.textBaseline='middle'
    c.font='900 119px Arial'
    c.fillStyle=light?'#fff7e8':'#181725'
    c.fillText(String(n),64,70)
  })
}

export function badge(n:number) {
  return paint(96,96,c=>{
    c.beginPath()
    c.arc(48,48,42,0,Math.PI*2)
    c.fillStyle='#191921'
    c.fill()
    c.lineWidth=5
    c.strokeStyle='#fff7ee'
    c.stroke()
    c.textAlign='center'
    c.textBaseline='middle'
    c.font='bold 58px Arial'
    c.fillStyle='#fffdf8'
    c.fillText(String(n),48,52)
  })
}

export function shadow() {
  return paint(96,96,c=>{
    const g=c.createRadialGradient(48,48,0,48,48,48)
    g.addColorStop(0,'rgba(25,12,8,.7)')
    g.addColorStop(.5,'rgba(36,16,10,.38)')
    g.addColorStop(1,'rgba(26,9,6,0)')
    c.fillStyle=g
    c.fillRect(0,0,96,96)
  })
}
