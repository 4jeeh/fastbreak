export type Point = [number, number]
export type Mark = { from: Point; to: Point; kind: 'arrow' | 'pass' }
export type Tool = 'move' | 'erase' | Mark['kind']
export type Frame = {
  name: string
  note: string
  duration: number
  ball: number
  positions: Point[]
  marks: Mark[]
}
export type Play = { id: string; title: string; frames: Frame[] }
export type Book = { revision: number; plays: Play[] }

export const clone = <T>(source: T): T => JSON.parse(JSON.stringify(source))
export const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(n, min))
export const dist = (a: Point, b: Point) => Math.hypot(b[0]-a[0], b[1]-a[1])
export const seconds = (n: number) => String(n).replace('.', ',') + ' dtk'
export const pad = (n: number) => n.toString().padStart(2,'0')
export const clock = (n: number) => pad(Math.floor(n/60))+':'+pad(Math.floor(n%60))

export function newPlay(title: string): Play {
  const start: Frame = {name: 'Formasi awal', note: '', ball: 0, duration: 2, marks: [],
    positions: [[500,505],[139,152],[861,152],[324,310],[676,310]]}
  return {id: crypto.randomUUID(), title, frames: [start]}
}

export function insertFrame(play: Play, index: number) {
  const next = clone(play.frames[index])
  next.name = 'Tahap ' + (index + 2)
  next.marks = []
  next.note = ''
  play.frames.splice(index+1, 0, next)
}

export const duration = (frames: Frame[], end = frames.length - 1) =>
  frames.slice(0,end).reduce((sum, frame) => sum + frame.duration, 0)

export function locate(frames: Frame[], time: number) {
  let remaining = Math.max(0,time)
  for (let i=0; i < frames.length-1; i++) {
    if (remaining < frames[i].duration) return {index:i, progress:remaining / frames[i].duration}
    remaining -= frames[i].duration
  }
  return {index: frames.length-1, progress: 0}
}

export function between(a: Point,b: Point,t: number): Point {
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]
}

function control(a: Point, b: Point, sign: number): Point {
  const [x,y] = between(a,b,.5)
  const k = Math.min(.23, 60/Math.max(1,dist(a,b))) * sign
  return [clamp(x-(b[1]-a[1])*k,36,964),clamp(y+(b[0]-a[0])*k,36,584)]
}

const arc = (a: Point,b: Point,c: Point,t:number) => between(between(a,c,t),between(c,b,t),t)

export function position(a: Point, b: Point, i: number, t: number): Point {
  return arc(a,b,control(a,b,i%2 ? -1 : 1),t*t*(3-2*t))
}

export function route(a: Point, b: Point, i: number, pass = false) {
  const delta = dist(a,b)
  if (delta < (pass ? 98 : 78)) return ''
  const c = pass ? between(a,b,.5) : control(a,b,i%2 ? -1 : 1)
  const start = 38/delta
  const end = 1-(pass?47:10)/delta
  const mid = between(between(a,c,start),between(c,b,start),end)
  return 'M'+arc(a,b,c,start)+' Q'+mid+' '+arc(a,b,c,end)
}

export function closestLine(point: Point, marks: Mark[]) {
  let hit = -1
  let best = 28
  marks.forEach(({from,to}, i) => {
    const dx = to[0]-from[0], dy = to[1]-from[1]
    const u = ((point[0]-from[0])*dx + (point[1]-from[1])*dy) / (dx*dx+dy*dy || 1)
    const distance = dist(point, between(from,to,clamp(u,0,1)))
    if (distance < best) {best = distance; hit = i}
  })
  return hit
}
