import {
  Color, CylinderGeometry, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, MeshPhongMaterial, PlaneGeometry,
  Quaternion, SphereGeometry, Sprite, SpriteMaterial, Vector3, type Scene, type PerspectiveCamera
} from 'three'
import { badge, numeral, shadow } from './art.ts'
import { clamp, type Point } from '../model.ts'

const up=new Vector3(0,1,0)
const skin=['#9e5132','#d08e66','#713925','#ba6944','#77452e','#cd8758','#804832','#955735','#e6a578','#5e3427']
const hair=['#231c1e','#342621','#241d20','#18171b','#382621']
const navy='#15223d', red='#ff501b', ivory='#fff6df'
const v=(x:number,y:number,z:number)=>new Vector3(x,y,z)
const rotation=(x:number)=>new Quaternion().setFromAxisAngle(v(1,0,0),x)

export type Pose = {
  foot:Point
  angle:number
  speed:number
  beat:number
  catchBall:number
  reach:number
  raise:number
  jump:number
  push:number
}

export function hand(pose:Pose) {
  const {raise,reach,push,jump}=pose
  return v(0,1.22+raise*.865+push*.13+jump,.505+reach*.23-raise*.28+push*.195)
}

export function grip(pose:Pose) {
  const [x,z]=pose.foot
  return hand(pose).applyAxisAngle(up,pose.angle).add(v(x,0,z))
}

// A small set of shared primitive batches keeps the ten articulated figures inexpensive.
function shapes(scene:Scene) {
  const cloth=new MeshPhongMaterial({shininess:9,specular:'#202027'})
  const parts={
    round:new InstancedMesh(new SphereGeometry(1,10,8),cloth,400),
    taper:new InstancedMesh(new CylinderGeometry(.82,1,1,12),cloth,300),
    band:new InstancedMesh(new CylinderGeometry(1,1,1,18),cloth,200)
  }
  for (const mesh of Object.values(parts)) {
    mesh.frustumCulled=false
    mesh.castShadow=true
    scene.add(mesh)
  }
  const world=new Matrix4(), transform=new Matrix4()
  const identity=new Quaternion(), axis=new Quaternion()
  const tint=new Color()
  function put(mesh:InstancedMesh,color:string,pos:Vector3,scale:Vector3,q=identity) {
    transform.compose(pos,q,scale).premultiply(world)
    mesh.setMatrixAt(mesh.count,transform)
    mesh.setColorAt(mesh.count,tint.set(color))
    mesh.count++
  }
  function oval(color:string,p:Vector3,x:number,y=x,z=x,q=identity) {
    put(parts.round,color,p,v(x,y,z),q)
  }
  function tube(color:string,a:Vector3,b:Vector3,r:number,rz=r,cuff=false) {
    const d=b.clone().sub(a)
    const len=d.length()
    if (len<.0001) return
    axis.setFromUnitVectors(up,d.normalize())
    put(cuff?parts.band:parts.taper,color,a.clone().lerp(b,.5),v(r,len,rz),axis)
  }
  function band(color:string,y:number,z:number,w:number,d:number,h:number){
    tube(color,v(0,y-h/2,z),v(0,y+h/2,z),w,d,true)
  }
  return {oval,tube,band,world,
    start() {for(const p of Object.values(parts)) p.count=0},
    finish() {
      for(const p of Object.values(parts)) {
        p.instanceMatrix.needsUpdate=true
        if (p.instanceColor) p.instanceColor.needsUpdate=true
      }
    }
  }
}

function joint(start:Vector3,end:Vector3,guide:Vector3,limb:number) {
  const line=end.clone().sub(start)
  const half=line.length()/2
  const lift=Math.sqrt(Math.max(0,limb*limb-half*half))
  line.normalize()
  const bend=guide.addScaledVector(line,-guide.dot(line)).normalize()
  return start.clone().lerp(end,.5).addScaledVector(bend,lift)
}

export function squad(scene:Scene) {
  const drawing=shapes(scene)
  const {tube,oval,band}=drawing
  const circle=shadow()
  const details=Array.from({length:10},(_,id)=>{
    const number=new Group()
    const cloth=new MeshBasicMaterial({map:numeral(id%5+1,id<5),transparent:true,depthWrite:false})
    for(const side of [1,-1]) {
      const printed=new Mesh(new PlaneGeometry(.228,.217),cloth)
      printed.position.z=side*.163
      printed.rotation.y=side===1?0:Math.PI
      number.add(printed)
    }
    const spot=new Mesh(new PlaneGeometry(1.46,1),new MeshBasicMaterial({map:circle,transparent:true,depthWrite:false}))
    spot.rotation.x=-Math.PI/2
    scene.add(spot,number)
    const label=id<5?new Sprite(new SpriteMaterial({map:badge(id+1),depthTest:false,depthWrite:false})):null
    if(label){
      label.renderOrder=8
      label.scale.setScalar(.61)
      scene.add(label)
    }
    return {number,spot,label}
  })

  function draw(id:number,p:Pose, camera:PerspectiveCamera, pixels:number) {
    const guard=id>=5
    const cloth=guard?red:navy, piping=guard?navy:ivory
    const skinTone=skin[id], hairstyle=hair[id%5]
    const {angle,foot,jump,beat,catchBall,raise,reach,speed}=p
    const [x,z]=foot
    const upright=clamp(1.9*jump,0,1)
    const squat=(guard?.105:.028)*(1-upright)
    const sway=Math.cos(beat)*speed
    const hip=.941-squat+jump+.046*speed*Math.abs(Math.sin(beat))
    const shoulder=hip+.558
    const lean=.06+.062*speed+(guard?.044:0)-.038*raise
    const {number,spot,label}=details[id]
    drawing.world.makeRotationY(angle).setPosition(x,0,z)
    number.rotation.y=angle
    number.position.set(x+Math.sin(angle)*lean*.62,hip+.349,z+Math.cos(angle)*lean*.62)
    spot.position.set(x,.009,z)
    spot.material.opacity=1-.85*jump
    if (label) {
      const head=v(x,hip+.98,z)
      const depth=-head.clone().applyMatrix4(camera.matrixWorldInverse).z
      const perPixel=2*Math.tan(camera.fov*Math.PI/360)*Math.max(.1,depth)/pixels
      const size=clamp(.61,20*perPixel,42*perPixel)
      label.scale.setScalar(size)
      label.position.copy(head).add(v(0,.51*size,0).applyQuaternion(camera.quaternion))
    }
    const body=v(0,hip+.01,0), chest=v(0,shoulder,lean)
    tube(cloth,chest,body,.256,.154)
    oval(cloth,chest.clone().add(v(0,-.044,0)),.253,.12,.147)
    band(piping,hip+.041,0,.22,.137,.027)
    band(cloth,hip-.024,0,.225,.144,.093)
    tube(skinTone,chest,v(0,shoulder+.166,lean+.029),.081)
    band(piping,shoulder+.017,lean,.127,.107,.026)
    const face=v(0,shoulder+.232,lean+.049)
    oval(skinTone,face,.126,.159,.137)
    oval(skinTone,face.clone().add(v(0,-.057,.052)),.103,.101,.089)
    oval(skinTone,face.clone().add(v(0,-.033,.139)),.018,.025,.022)
    oval(hairstyle,face.clone().add(v(0,.085,-.037)),.139,id%3===0?.137:.11,.142)
    oval('#542e2b',face.clone().add(v(0,-.086,.136)),.032,.005,.006)
    if (id%3===0) band(ivory,face.y+.05,face.z-.013,.144,.151,.036)
    if (id%4===1) oval(hairstyle,face.clone().add(v(0,.149,-.067)),.094,.075,.092)
    for (const side of [-1,1]) {
      oval(skinTone,face.clone().add(v(.121*side,-.018,0)),.023,.041,.025)
      oval('#241d20',face.clone().add(v(.047*side,.001,.133)),.013,.014,.01)
      oval(hairstyle,face.clone().add(v(.047*side,.027,.13)),.025,.008,.011)
      const step=side*sway
      const heelLift=.28*speed*Math.max(0,-Math.sin(beat)*side)
      const top=v(.117*side,hip,0)
      const ankle=v(side*(guard?.327:.218)-side*jump*.18,.123+jump+heelLift,step*.413+side*.089-jump*.35)
      const knee=joint(top,ankle,v(side*.24,0,1),.466)
      const shorts=top.clone().lerp(knee,.71)
      tube(skinTone,top,knee,.112)
      tube(cloth,top.clone().add(v(0,.04,0)),shorts,.13,.135,true)
      tube(piping,top.clone().lerp(knee,.65),shorts,.134,.139,true)
      oval(skinTone,knee,.085,.093,.09)
      tube(skinTone,knee,ankle,.084)
      tube(ivory,knee.clone().lerp(ankle,.51),ankle,.074)
      tube(piping,knee.clone().lerp(ankle,.52),knee.clone().lerp(ankle,.58),.075)
      const sole=ankle.clone().add(v(0,-.078,.067))
      const tilt=rotation(heelLift*1.9)
      oval(ivory,sole,.089,.047,.171,tilt)
      oval(id%3===1?ivory:guard?navy:'#ef5d2c',sole.clone().add(v(0,.046,0)),.085,.07,.166,tilt)

      const arm=v(side*.244,shoulder-.023,lean)
      const relaxed=guard ? v(side*.773,shoulder-.143+side*.085,.367)
        : v(side*.356,hip+.064-step*.24,.292-step*.33)
      const target=hand(p).add(v(.109*side,-.04,-.058))
      const wrist=relaxed.lerp(target,catchBall)
      if (!guard) wrist.y+=.07*reach
      const elbow=joint(arm,wrist,v(side*.21,-1,-.62),.34)
      oval(skinTone,arm,.094,.098,.094)
      tube(skinTone,arm,elbow,.085)
      oval(skinTone,elbow,.062)
      tube(skinTone,elbow,wrist,.067)
      if ((id+side)%3===0) tube(piping,elbow.clone().lerp(wrist,.73),elbow.clone().lerp(wrist,.92),.06)
      oval(skinTone,wrist,.052,.077,.071)
    }
  }
  return (poses:Pose[],withNumbers:boolean,hidden:number,camera:PerspectiveCamera,height:number)=>{
    drawing.start()
    details.forEach(({spot,number,label},id)=>{
      const visible=id<poses.length && hidden!==id
      spot.visible=number.visible=visible
      if (label) label.visible=visible && withNumbers
      if (visible) draw(id,poses[id],camera,height)
    })
    drawing.finish()
  }
}
