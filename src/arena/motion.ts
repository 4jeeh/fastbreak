import { Vector3 } from 'three'
import { clamp, dist, type Frame, type Point } from '../model.ts'
import { afterBasket, arcHeight, mix, pathSamples, releaseTime, rim, sample, smooth, type Adjustments, type Attempt, type Coverage, type PlayState } from './play.ts'
import { grip, type Pose } from './players.ts'

function face(origin:Point,target:Point) {
  return Math.atan2(target[0]-origin[0],target[1]-origin[1])
}

function turn(a:number,b:number,portion:number) {
  return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*smooth(portion)
}

export function action(frames:Frame[],s:PlayState,coverage:Coverage,t:number,trial:Attempt|null,adjustments:Adjustments) {
  const previous=sample(frames,t-.035,coverage,adjustments)
  const next=sample(frames,t+.035,coverage,adjustments)
  const aiming=trial?.kind==='shot'
  const elapsed=trial?.elapsed??0
  const age=elapsed-releaseTime
  const phase=trial?clamp(age/trial.flight,0,1):s.pass
  const source=trial?s.holder:s.from
  const recipient=trial?trial.target:s.to
  const holding=source===recipient && !aiming
  const lead=trial?smooth(elapsed/.21):1
  const release=trial?smooth((elapsed-.18)/.2):0
  const jump=aiming ? Math.max(0,.35*(1-((elapsed-.405)/.293)**2)):0
  const poses=[...s.attack,...s.guard].map((foot,id):Pose=>{
    const g=id>=5
    const a=g?previous.guard[id-5]:previous.attack[id]
    const b=g?next.guard[id-5]:next.attack[id]
    const speed=trial?0:clamp(dist(a,b)/.29,0,1)
    const handler=source===id
    const receiving=id===recipient && !aiming
    let target:Point=g?(coverage==='man'?s.attack[id-5]:s.ball):s.ball
    if (!g && speed>.34 && !handler && !receiving) target=[foot[0]+b[0]-a[0],foot[1]+b[1]-a[1]]
    if (handler) target=aiming||holding?rim:s.attack[recipient]
    else if (receiving) target=s.attack[source]
    let angle=face(foot,target)
    if (receiving && !holding) {
      const pivot=trial?(age-trial.flight)/.36:(s.progress-.68)/.28
      angle=turn(angle,face(foot,rim),pivot)
    } else if (handler && !trial && s.step>0) {
      angle=turn(face(foot,rim),angle,s.progress/.12)
    }
    const raise=aiming&&handler ? smooth(elapsed/.28)*(1-smooth((elapsed-.57)/.34)):0
    const out=handler?1-smooth(phase*3):0
    const ready=receiving?smooth((phase-.55)*2.8):0
    const finish=aiming?1-smooth((elapsed-.59)/.32):1
    return {foot,angle,speed,beat:t*11+id*1.65,
      catchBall:aiming&&handler?finish:Math.max(out,ready,holding&&handler?1:0),
      reach:handler&&!aiming&&!holding?lead*(1-smooth(phase*3))*.47:0,
      raise,jump:handler?jump:0,push:aiming&&handler?release*finish:0}
  })
  const ball=grip(poses[source])
  const trace:Vector3[]=[]
  function flight(origin:Vector3,end:Vector3,seconds:number) {
    const segments=trial?pathSamples:1
    for (let i=1;i<=segments;i++) {
      const u=phase*i/segments
      const center=new Vector3().lerpVectors(origin,end,u)
      center.y=arcHeight(origin.y,end.y,u,seconds)
      if (trial) trace.push(center)
      if (i===segments) ball.copy(center)
    }
  }
  let net=0
  if (trial && aiming && age>=0) {
    const body=poses[source]
    const launch=grip({...body,raise:1,push:1,jump:.35})
    const end=new Vector3(rim[0],3.05,rim[1])
    flight(launch,end,trial.flight)
    const after=age-trial.flight
    if (after>0) {
      ball.y=afterBasket(trial.flight,after,launch.y)
      ball.z+=after*.65
      net=Math.sin(clamp(after/.34,0,1)*Math.PI)
    }
  } else if (!holding && !aiming) {
    const catchAt=grip(poses[recipient])
    flight(ball.clone(),catchAt,Math.min(.72,trial?.flight??frames[s.step].duration/1.8))
  } else if (!trial && holding) {
    const dribble=smooth(poses[source].speed*1.5)
    ball.y=mix(ball.y,.125+1.05*(1-(2*((t*1.75)%1)-1)**2),dribble)
    ball.x+=Math.cos(poses[source].angle)*.32*dribble
    ball.z-=Math.sin(poses[source].angle)*.32*dribble
  }
  return {poses,ball,net,trace}
}
