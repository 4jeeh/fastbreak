import { between, clamp, dist, locate, position, type Frame, type Point } from '../model.ts'

export type Coverage = 'zone' | 'man' | 'off'
export type CameraMode = 'stand' | 'sideline' | 'player'
export type Adjustments = Partial<Record<number,Point>>
export type Reading = {
  id: number
  clearance: number
  space: number
  status: 'Terbuka' | 'Dijaga' | 'Terhalang'
  score: number
}

export type PlayState = {
  attack: Point[]
  guard: Point[]
  ball: Point
  holder: number
  from: number
  to: number
  pass: number
  step: number
  progress: number
}

export const rim: Point = [0,1.57]
export const court = ([x,y]:Point):Point => [(x-500)*15/926,(y-27)*11.8/567]
export const mix = (a:number,b:number,u:number) => a+(b-a)*u
export const smooth = (u:number) => {
  const t = clamp(u,0,1)
  return t*t*(3-2*t)
}

// Stagger the high pair to pressure one wing and leave a weak side.
const zone: Point[] = [[-1.32,6.4],[2.7,7.5],[-4.55,2.4],[0,2.7],[4.5,1.6]]

function protect(p: Point):Point {
  const d=dist(p,rim)
  if (d<.1) return [p[0],p[1]+1.14]
  return between(p,rim,Math.min(.7,1.48/d))
}

// Move the defense as a unit toward the ball. Keep a visible gap around each player.
function defend(attack: Point[],ball:Point,coverage:Coverage,adjustments:Adjustments):Point[] {
  if (coverage==='off') return []
  const defenders = coverage==='zone'
    ? zone.map(([x,z]):Point=>[x+ball[0]*.22,z+(ball[1]-5)*.18])
    : attack.map(protect)
  defenders.forEach((p,i)=>{
    const pinned=adjustments[i]
    if (pinned) {
      p[0]=clamp(pinned[0],-7.45,7.45)
      p[1]=clamp(pinned[1],.15,11.7)
    }
    const others = [...attack,...defenders.slice(0,i)]
    for (let count=0;count<4;count++) {
      for (const other of others) {
        const d=dist(p,other)
        if (d>=.98) continue
        if (d<.001) p[0]+=i%2===0 ? 1 : -1
        else {
          p[0]+=(p[0]-other[0])*(.98-d)/d
          p[1]+=(p[1]-other[1])*(.98-d)/d
        }
        p[0]=clamp(p[0],-7.45,7.45)
        p[1]=clamp(p[1],.15,11.7)
      }
    }
  })
  return defenders
}

export function sample(frames:Frame[], time:number, coverage:Coverage,adjustments:Adjustments={}):PlayState {
  const {index, progress}=locate(frames,time)
  const a=frames[index], b=frames[index+1]??a
  const attack=a.positions.map((p,i)=>court(position(p,b.positions[i],i,progress)))
  const pass=b.ball===a.ball?0:clamp((progress-.12)*1.8,0,1)
  const ball=between(attack[a.ball],attack[b.ball],pass)
  const guard=defend(attack,ball,coverage,adjustments)
  return { attack,guard,ball,from:a.ball,to:b.ball,pass,holder:pass<.5?a.ball:b.ball,step:index,progress }
}

export function lineDistance(a:Point,b:Point,p:Point) {
  const [dx,dz]=[b[0]-a[0],b[1]-a[1]]
  const along=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)
  return dist(p,between(a,b,clamp(along,0,1)))
}

// A geometric comparison of the frozen positions. It does not predict a pass completion.
export function options(state:PlayState):Reading[] {
  const {attack,guard,holder}=state
  return attack.flatMap((p,id):Reading[]=>{
    if (id===holder) return []
    const space=Math.min(...guard.map(g=>dist(g,p)))
    const clearance=Math.min(...guard.map(g=>lineDistance(attack[holder],p,g)))
    const status=clearance<.85?'Terhalang':space<1.65?'Dijaga':'Terbuka'
    const score=(status==='Terbuka'?20:status==='Dijaga'?10:0)+Math.min(4,space)+Math.min(4,clearance)-dist(p,rim)*.08
    return [{id,space,clearance,status,score}]
  })
}

export function best(choices:Reading[]) {
  return choices.reduce((a,b)=>a.score>=b.score?a:b)
}

export type Attempt = {kind:'pass'|'shot'; target:number; elapsed:number; flight:number}
export const releaseTime=.38
export const pathSamples=28
export const trialLength=(trial:Attempt)=> releaseTime+trial.flight+(trial.kind==='shot'?1.25:.72)
export function trialFor(state:PlayState,target:number,shot:boolean):Attempt {
  const distance=dist(state.attack[state.holder],shot?rim:state.attack[target])
  return {kind:shot?'shot':'pass', target, elapsed:0,
    flight:shot?clamp(.78+distance*.062,.85,1.65):clamp(distance/9,.42,1.3)}
}

export function arcHeight(start:number,end:number,u:number,seconds:number) {
  return mix(start,end,u)+4.905*seconds*seconds*u*(1-u)
}

export function afterBasket(flight:number, elapsed:number,releaseHeight:number) {
  const initial = 3.05-.122
  const speed = 4.905*flight-(3.05-releaseHeight)/flight
  const hitSpeed=Math.sqrt(speed*speed+19.62*initial)
  const impact=(hitSpeed-speed)/9.81
  if (elapsed<impact) return 3.05-speed*elapsed-4.905*elapsed*elapsed
  const t=elapsed-impact
  return Math.max(.122, .122 + hitSpeed*.61*t-4.905*t*t)
}
