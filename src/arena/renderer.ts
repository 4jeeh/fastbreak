import {
  BufferGeometry, Color, Line, LineDashedMaterial, Material, Mesh, MeshBasicMaterial,
  MeshPhongMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, RingGeometry,
  Scene, SphereGeometry, Texture, TorusGeometry, Vector3, WebGLRenderer, Plane, Raycaster, Vector2
} from 'three'
import { type Frame, type Point } from '../model.ts'
import { shadow } from './art'
import { action } from './motion'
import { lineDistance, pathSamples, type Adjustments, type PlayState, type Attempt, type CameraMode, type Coverage } from './play'
import { squad } from './players'
import { venue } from './venue'

export type View = {
  state:PlayState
  frames:Frame[]
  time:number
  coverage:Coverage
  adjustments:Adjustments
  camera:CameraMode
  pov:number
  angle:number
  tilt:number
  zoom:number
  numbers:boolean
  trial:Attempt|null
  selected:number
  defender:number
}

function ballMesh() {
  const ball=new Mesh(new SphereGeometry(.129,28,18),new MeshPhongMaterial({color:'#ff5710',shininess:13}))
  ball.castShadow=true
  const mat=new MeshBasicMaterial({color:'#39180c'})
  for(const side of [-1,1]) {
    const seam=new Mesh(new TorusGeometry(.129,.005,5,32),mat)
    seam.rotation.y=side*.785
    ball.add(seam)
    const band=new Mesh(new TorusGeometry(.102,.005,5,32),mat)
    band.rotation.x=Math.PI/2
    band.position.y=side*.079
    ball.add(band)
  }
  return ball
}

function marker(scene:Scene,color:number) {
  const ring=new Mesh(new RingGeometry(.53,.599,56),new MeshBasicMaterial({color}))
  ring.rotation.x=-Math.PI/2
  scene.add(ring)
  return ring
}

function updatePath(line:Line,points:Vector3[]) {
  const {position,lineDistance}=line.geometry.attributes
  let length=0
  for (const [i,p] of points.entries()) {
    if (i) length+=p.distanceTo(points[i-1])
    position.setXYZ(i,p.x,p.y,p.z)
    lineDistance.setX(i,length)
  }
  position.needsUpdate=true
  lineDistance.needsUpdate=true
}

function clearResources(scene:Scene) {
  const disposable=new Set<Texture|Material|BufferGeometry>()
  scene.traverse(node=>{
    if ('geometry' in node && node.geometry instanceof BufferGeometry) disposable.add(node.geometry)
    if ('material' in node && node.material instanceof Material) {
      disposable.add(node.material)
      for (const value of Object.values(node.material)) if(value instanceof Texture) disposable.add(value)
    }
    if ('isInstancedMesh' in node && 'dispose' in node && typeof node.dispose==='function') node.dispose()
  })
  for(const resource of disposable) resource.dispose()
  scene.clear()
}

export function buildArena(canvas:HTMLCanvasElement) {
  const gpu=canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'high-performance'})
  if(!gpu) throw new Error('WebGL 2 tidak tersedia')
  const renderer=new WebGLRenderer({canvas,context:gpu,antialias:true})
  const scene=new Scene()
  const camera=new PerspectiveCamera(37,1,.065,85)
  const {net,sun,cutaway}=venue(scene)
  const drawTeam=squad(scene)
  const basketball=ballMesh()
  const shade=new Mesh(new PlaneGeometry(.66,.54),new MeshBasicMaterial({map:shadow(),transparent:true,depthWrite:false}))
  shade.rotation.x=-Math.PI/2
  const main=marker(scene,0xff672c)
  const target=marker(scene,0xfafcef)
  const guardMarker=marker(scene,0xffae3b)
  const line=new Line(new BufferGeometry().setFromPoints([new Vector3(),new Vector3()]),
    new LineDashedMaterial({color:new Color('#342317'),dashSize:.235,gapSize:.146}))
  line.frustumCulled=false
  line.computeLineDistances()
  scene.add(basketball,shade,line)
  const trace=new Line(new BufferGeometry().setFromPoints(Array.from({length:pathSamples},()=>new Vector3())),
    new LineDashedMaterial({color:'#ff8934',dashSize:.18,gapSize:.095}))
  trace.frustumCulled=false
  trace.computeLineDistances()
  scene.add(trace)
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=PCFShadowMap
  const observer=new ResizeObserver(()=>resize())
  let last:View|undefined

  function resize() {
    const w=canvas.clientWidth,h=canvas.clientHeight
    if (!w||!h) return
    const dpr=Math.min(2,window.devicePixelRatio||1,1680/w)
    renderer.setPixelRatio(dpr)
    renderer.setSize(w,h,false)
    camera.aspect=w/h
    if (last) render(last)
  }
  observer.observe(canvas)
  resize()

  function render(view:View) {
    if(renderer.getContext().isContextLost()) return
    last=view
    const {frames,state:s,time,trial,coverage,selected}=view
    const {poses,ball,net:stretch,trace:path}=action(frames,s,coverage,time,trial,view.adjustments)
    trace.visible=path.length>0
    if (trace.visible) updatePath(trace,path)
    net.scale.set(1-stretch*.19,1+stretch*.57,1-stretch*.19)
    basketball.position.copy(ball)
    basketball.rotation.set(time*4+(trial?.elapsed??0)*6,time*1.4,.35)
    shade.position.set(ball.x,.015,ball.z)
    shade.material.opacity=1/(.96+ball.y*.65)
    const shooter=s.attack[s.holder]
    const end=s.attack[selected]
    main.position.set(shooter[0],.014,shooter[1])
    target.visible=line.visible=!!end && !trial && view.camera!=='player'
    if (target.visible) {
      target.position.set(end[0],.014,end[1])
      updatePath(line,[new Vector3(shooter[0],.032,shooter[1]),new Vector3(end[0],.032,end[1])])
    }
    const firstPerson=view.camera==='player'
    const defender=s.guard[view.defender]
    guardMarker.visible=!!defender && !firstPerson
    if (defender) guardMarker.position.set(defender[0],.021,defender[1])
    if(firstPerson) {
      const eye=poses[view.pov]
      camera.position.set(eye.foot[0],1.69+eye.jump,eye.foot[1])
      const lookAtBall=view.pov!==s.holder && view.pov!==s.to
      const centerX=lookAtBall?ball.x*.48:0
      const centerZ=lookAtBall?ball.z*.48+.82:1.57
      const angle=Math.atan2(centerX-camera.position.x,centerZ-camera.position.z)+view.angle
      const tilt=.025+view.tilt
      camera.lookAt(camera.position.x+Math.sin(angle),camera.position.y+Math.tan(tilt),camera.position.z+Math.cos(angle))
      camera.fov=64/view.zoom
      main.visible=false
    } else {
      main.visible=true
      const side=view.camera==='sideline'
      const azimuth=(side?1.18:.167)+view.angle
      const elevation=(side?.33:.615)+view.tilt
      const radius=(side?21:20.95)/view.zoom
      const height=side?1.54:1.1
      const center=side?5.9:5.6
      const horizontal=Math.cos(elevation)*radius
      camera.position.set(horizontal*Math.sin(azimuth),height+radius*Math.sin(elevation),center+horizontal*Math.cos(azimuth))
      camera.lookAt(0,height,center)
      camera.fov=side?33:35
    }
    cutaway(camera.position,firstPerson)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    drawTeam(poses,view.numbers,firstPerson?view.pov:-1,camera,canvas.clientHeight||1)
    renderer.render(scene,camera)
  }

  const floor=new Plane(new Vector3(0,1,0),0)
  const ray=new Raycaster()
  function ground(event:PointerEvent):Point|null {
    const box=canvas.getBoundingClientRect()
    const coords=new Vector2((event.clientX-box.x)/box.width*2-1,1-(event.clientY-box.y)/box.height*2)
    ray.setFromCamera(coords,camera)
    const point=ray.ray.intersectPlane(floor,new Vector3())
    return point?[point.x,point.z]:null
  }

  function pick(event:PointerEvent) {
    if (!last || last.camera==='player') return -1
    const box=canvas.getBoundingClientRect()
    const cursor:Point=[event.clientX-box.x,event.clientY-box.y]
    const screen=([x,z]:Point,y:number):Point=>{
      const p=new Vector3(x,y,z).project(camera)
      return [(1+p.x)*box.width/2,(1-p.y)*box.height/2]
    }
    let hit=-1
    let best=Infinity
    const team=[...last.state.attack,...last.state.guard]
    team.forEach((p,id)=>{
      const low=screen(p,.12),high=screen(p,id<5?2.34:1.78)
      const radius=Math.max(11,Math.hypot(high[1]-low[1],high[0]-low[0])*.26)
      const delta=lineDistance(low,high,cursor)
      if (delta<radius && delta<best) {best=delta;hit=id}
    })
    return hit
  }

  function download(filename:string) {
    if(!last || renderer.getContext().isContextLost()) throw new Error('Arena belum siap')
    render(last)
    const link=document.createElement('a')
    link.download=filename+'.png'
    link.href=canvas.toDataURL('image/png')
    link.click()
  }

  return {render,download,ground,pick,destroy() {
    observer.disconnect()
    sun.shadow.dispose()
    clearResources(scene)
    renderer.dispose()
    renderer.forceContextLoss()
  }}
}
