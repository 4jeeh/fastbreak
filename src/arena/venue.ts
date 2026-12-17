import {
  BoxGeometry, Color, CylinderGeometry, DirectionalLight, Fog, Group, HemisphereLight,
  InstancedMesh, LineBasicMaterial, LineSegments, Matrix4, Mesh, MeshBasicMaterial,
  MeshLambertMaterial, MeshPhongMaterial, PlaneGeometry, Scene, TorusGeometry,
  Vector3, BufferGeometry, type Material
} from 'three'
import { led, maple, paint, randomSource, word } from './art'
import { rim } from './play'

const beam=(color:string)=>new MeshLambertMaterial({color})
const sign=(color:string)=>new MeshBasicMaterial({color})

function box(parent:Group|Scene,mat:Material,x:number,y:number,z:number,w:number,h:number,d:number) {
  const part=new Mesh(new BoxGeometry(w,h,d),mat)
  part.position.set(x,y,z)
  parent.add(part)
  return part
}

function basket(scene:Scene) {
  const iron=beam('#171923'), white=sign('#fff9e8'), orange=beam('#ff5123')
  const pole=box(scene,iron,0,1.71,-.75,.48,3.4,.47)
  pole.castShadow=true
  box(scene,iron,0,3.45,.23,.23,.23,2.18)
  box(scene,orange,0,1,-.78,.6,2,.61)
  const boardZ=rim[1]-.37
  const glass=new MeshPhongMaterial({color:'#bad9ee',transparent:true,opacity:.27,depthWrite:false})
  box(scene,glass,0,3.48,boardZ,1.94,1.22,.034)
  for (const s of [-1,1]) {
    box(scene,white,0,3.48+s*.61,boardZ,1.99,.04,.062)
    box(scene,white,s*.975,3.48,boardZ,.04,1.22,.062)
    box(scene,white,0,3.29+s*.214,boardZ+.042,.632,.03,.018)
    box(scene,white,s*.301,3.29,boardZ+.042,.03,.43,.018)
  }
  box(scene,iron,0,2.85,boardZ,2,.081,.09)
  box(scene,orange,0,3.036,boardZ+.07,.15,.04,.17)
  const hoop=new Mesh(new TorusGeometry(.236,.021,9,48),orange)
  hoop.rotation.x=Math.PI/2
  hoop.position.set(0,3.05,rim[1])
  scene.add(hoop)
  const net=new Group()
  net.position.copy(hoop.position)
  const points:Vector3[]=[]
  for (let i=0;i<14;i++) {
    const p=(j:number,k:number)=>{
      const u=(j+(k%2)*.5)*Math.PI/7
      const r=.231-.013*k
      return new Vector3(Math.sin(u)*r,-k*.065,Math.cos(u)*r)
    }
    for(let j=0;j<6;j++) points.push(p(i,j),p(i,j+1),p(i,j+1),p(i+(j%2?-1:1),j))
  }
  net.add(new LineSegments(new BufferGeometry().setFromPoints(points),new LineBasicMaterial({color:'#fffff5'})))
  scene.add(net)
  box(scene,iron,0,4.39,boardZ-.02,.8,.54,.077)
  const digits=new MeshBasicMaterial({map:paint(192,128,c=>{
    c.fillStyle='#0a0b10'
    c.fillRect(0,0,192,128)
    word(c,'X3',96,64,109,'#ff6338')
  })})
  box(scene,digits,0,4.39,boardZ+.023,.73,.48,.01)
  return net
}

function stands(scene:Scene) {
  const wall=beam('#20212a')
  const ad=new MeshBasicMaterial({map:led()})
  const stripe=sign('#ff6331')
  const random=randomSource(24)
  const chairCount=4*12*50
  const chairs=new InstancedMesh(new BoxGeometry(.51,.48,.37),beam('#ffffff'),chairCount)
  const transform=new Matrix4()
  const rafters=new Group()
  scene.add(rafters)
  const banks:Group[]=[]
  let n=0
  for (let side=0;side<4;side++) {
    const angle=side*Math.PI/2
    const bank=new Group()
    bank.position.set(-Math.sin(angle)*10.7,0,7-Math.cos(angle)*(side===0?10.7:12.8))
    bank.rotation.y=angle
    banks.push(bank)
    scene.add(bank)
    const roof=new Group()
    roof.position.copy(bank.position)
    roof.rotation.copy(bank.rotation)
    rafters.add(roof)
    box(bank,wall,0,.4,0,32,.89,.22)
    box(bank,stripe,0,.86,0,32,.03,.23)
    for(let k=-1;k<=1;k++) {
      box(bank,ad,k*10.5,.45,.122,10.5,.71,.026)
    }
    for (let row=0;row<12;row++) {
      const top=1.03+row*.43, z=-.75-row*.757
      box(bank,wall,0,top-.39,z,38,.78,.765)
      for(let k=-25;k<25;k++) {
        if (k%9===0) continue
        const pos=new Vector3(k*.67+.32,top+.152,z).applyAxisAngle(new Vector3(0,1,0),angle).add(bank.position)
        transform.makeRotationY(angle).setPosition(pos)
        chairs.setMatrixAt(n,transform)
        const tint=random()
        chairs.setColorAt(n,new Color(tint>.952?'#a94c34':tint>.6?'#44455a':'#303345'))
        n++
      }
    }
    box(bank,stripe,0,6.17,-9.6,37,.085,.26)
    box(bank,wall,0,7.9,-10,39,3.45,.7)
    box(roof,wall,0,9.52,-7,38,.14,6)
    box(bank,stripe,0,6.48,-9.6,37,.027,.26)
    const lamp=sign('#fff4d9')
    for(let k=-3;k<=3;k++) {
      box(bank,lamp,k*5,8,-9.6,3.25,.12,.12)
      box(bank,lamp,k*5,8.23,-9.6,3.25,.095,.12)
      box(roof,wall,k*5,9.5,-2,.21,.27,19)
      box(roof,lamp,k*5,9.33,-2,3.5,.042,.38)
    }
  }
  chairs.count=n
  scene.add(chairs)
  return (eye:Vector3,inside:boolean)=>{
    // The arena is a cutaway when the camera leaves the court.
    rafters.visible=inside
    for(const bank of banks) {
      bank.visible=inside || bank.worldToLocal(eye.clone()).z>0
    }
    chairs.visible=inside || eye.y>=6.8
  }
}

export function venue(scene:Scene) {
  scene.background=new Color('#151720')
  scene.fog=new Fog('#151720',21,43)
  const floor=new Mesh(new PlaneGeometry(20,20),new MeshPhongMaterial({
    map:maple(), specular:'#302c2a', shininess:41
  }))
  floor.position.z=8
  floor.rotation.x=-Math.PI/2
  floor.receiveShadow=true
  scene.add(floor)
  const out=new Mesh(new CylinderGeometry(40,40,.054,40),beam('#161822'))
  out.position.y=-.033
  scene.add(out)
  const ambient=new HemisphereLight('#fffaff','#e0c4b8',1.7)
  const sun=new DirectionalLight('#fff6e8',2.15)
  sun.position.set(5,15,9)
  sun.target.position.set(0,0,5)
  sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-10,top:10,near:.1,far:38})
  sun.shadow.normalBias=.018
  sun.shadow.bias=-.0003
  sun.shadow.radius=3
  sun.shadow.intensity=.55
  const back=new DirectionalLight('#d2e5ff',1.04)
  back.position.set(-6,7,-10)
  scene.add(ambient,sun,sun.target,back)
  return {net:basket(scene),sun,cutaway:stands(scene)}
}
