<script lang="ts">
  import { between, clamp, closestLine, dist, position, route } from './model'
  import type { Frame, Mark, Point, Tool } from './model'
  import { courtPoint, exportBoard } from './geometry'
  import Surface from './Surface.svelte'

  let { frame, next, progress, tool, locked, routes, edit, warn }: {
    frame: Frame; next?: Frame; progress: number; tool: Tool; locked: boolean; routes: boolean
    edit: (action: (frame: Frame) => void) => void
    warn: (message:string) => void
  } = $props()

  let board: SVGSVGElement
  let drag = $state<{id: number; pointer: number; start: Point; current: Point; source: Frame}>()
  let stroke = $state<Mark>()
  const players = $derived(frame.positions.map((point, i): Point => {
    if (drag?.source === frame && drag.id === i && dist(drag.current,drag.start)>5) return drag.current
    if (!next || !progress) return point
    return position(point,next.positions[i],i,progress)
  }))
  const target = $derived(next?.ball ?? frame.ball)
  const passing = $derived(target !== frame.ball)
  const ball = $derived(between(players[frame.ball], players[target],clamp((progress-.12)*1.8,0,1)))
  const show = $derived(routes && !!next && !progress)
  const ballX = $derived(ball[0]+(ball[0]>950 ? -23 : 23))
  const ballY = $derived(ball[1]+(ball[1]<50 ? 23 : -22))

  export async function download(filename: string) {
    try {
      await exportBoard(board,filename)
    } catch {
      warn('Gambar gagal dibuat. Coba ekspor lagi.')
    }
  }

  function begin(e: PointerEvent) {
    if (locked || drag || e.button !== 0 || !e.isPrimary) return
    const start = courtPoint(board,e)
    if (tool === 'erase') {
      const hit = closestLine(start, frame.marks)
      if (hit !== -1) edit(f => f.marks.splice(hit,1))
      else warn('Ketuk garis buatanmu untuk menghapusnya. Jalur otomatis bisa disembunyikan dengan ikon mata.')
      return
    }
    let id = -1
    if (tool === 'move') {
      const radius = Math.min(55,Math.max(33,20*1000/board.getBoundingClientRect().width))
      id = players.findIndex(p => dist(start,p)<radius)
      if (id<0) return
    } else {
      if (frame.marks.length>=24) {warn('Batas 24 garis per tahap. Hapus satu garis dulu.');return}
      stroke = {kind:tool, from:start, to:start}
    }
    board.setPointerCapture(e.pointerId)
    drag = {id, pointer:e.pointerId, start, current:start, source:frame}
  }

  function move(e: PointerEvent) {
    if (!drag || drag.pointer!==e.pointerId) return
    drag.current = courtPoint(board,e,drag.id>=0)
    if (stroke) stroke.to = drag.current
  }

  function release(e: PointerEvent) {
    if (!drag || drag.pointer!==e.pointerId) return
    move(e)
    const {id, start, current, source} = drag
    const mark = stroke
    cancel()
    if (locked || source!==frame) return
    if (mark) {
      if (dist(start,current)>18) edit(f => f.marks.push(mark))
    } else if (dist(start,current)<6) edit(f => f.ball=id)
    else place(id,current)
  }

  function cancel() {
    drag = undefined
    stroke = undefined
  }

  function place(id:number, p:Point) {
    if (players.some((other,i) => i!==id && dist(other,p)<63)) {
      warn('Posisi terlalu dekat dengan pemain lain.')
      return
    }
    edit(f => f.positions[id]=p)
  }

  function keyboard(e:KeyboardEvent,i:number) {
    if (locked) return
    const step = e.shiftKey ? 25 : 8
    const offset: Record<string,Point> = {ArrowUp:[0,-step],ArrowDown:[0,step],ArrowLeft:[-step,0],ArrowRight:[step,0]}
    if (e.key==='Enter' || e.key===' ') {
      e.preventDefault()
      e.stopPropagation()
      edit(f => f.ball=i)
    } else if (offset[e.key]) {
      e.preventDefault()
      const [dx,dy] = offset[e.key]
      const [x,y] = players[i]
      place(i,[clamp(x+dx,36,964),clamp(y+dy,36,584)])
    }
  }

  function gestures(node:SVGSVGElement) {
    const controller = new AbortController()
    const options = {signal:controller.signal}
    node.addEventListener('pointerdown',begin, options)
    node.addEventListener('pointermove',move, options)
    node.addEventListener('pointerup',release, options)
    node.addEventListener('pointercancel',cancel, options)
    node.addEventListener('lostpointercapture',cancel,options)
    return {destroy:()=>controller.abort()}
  }
</script>

<svg bind:this={board} use:gestures class="board" class:locked class:drawing={tool !== 'move'}
  viewBox="0 0 1000 620" role="group" aria-label="Lapangan basket">
  <defs>
    <marker id="tip" viewBox="0 0 18 18" markerWidth="21" markerHeight="21" refX="15" refY="9"
      orient="auto" markerUnits="userSpaceOnUse" overflow="visible">
      <path d="M2 2L15 9L2 16" stroke="#262329" stroke-linejoin="round" stroke-linecap="round" stroke-width="4" fill="none"/>
    </marker>
    <marker id="ink" viewBox="0 0 18 18" markerWidth="21" markerHeight="21" refX="15" refY="9"
      orient="auto" markerUnits="userSpaceOnUse" overflow="visible">
      <path d="M2 2L15 9L2 16" stroke="#9e2a11" stroke-linejoin="round" stroke-linecap="round" stroke-width="4" fill="none"/>
    </marker>
  </defs>
  <Surface/>
  {#if show && next}
    <g fill="none" stroke="#262329" stroke-width="4.5" stroke-linecap="round" marker-end="url(#tip)">
      {#each players as p,i}
        <path d={route(p,next.positions[i],i)}/>
      {/each}
      {#if passing}
        <path d={route(players[frame.ball],next.positions[target],0,true)} stroke-dasharray="10 12"/>
      {/if}
    </g>
  {/if}
  <g fill="none" stroke="#9e2a11" stroke-width="5" stroke-linecap="round" marker-end="url(#ink)">
    {#each stroke ? [...frame.marks,stroke] : frame.marks as line}
      <path d={'M'+line.from+'L'+line.to} stroke-dasharray={line.kind==='pass'?'9 11':'none'}/>
    {/each}
  </g>
  {#each players as p,i}
    <g role="button" aria-label={'Pemain '+(i+1)} aria-pressed={frame.ball===i} class="player"
      aria-disabled={locked} tabindex={locked ? -1 : 0} transform={'translate('+p+')'} onkeydown={e=>keyboard(e,i)}
      onclick={e=>{if (e.detail===0 && !locked) edit(f=>f.ball=i)}}>
      <circle cy="4" r="31" fill="#50240e" opacity=".22"/>
      <circle class="piece" r="30" fill="#1c1c21" stroke="#fff8eb" stroke-width="3.5"/>
      <text fill="#fffdf9" font-family="Arial,sans-serif" font-size="30" font-weight="700" text-anchor="middle" y="10">{i+1}</text>
    </g>
  {/each}
  <g transform={'translate('+ballX+' '+ballY+') rotate('+(25+progress*360)+')'} stroke="#261f20"
    stroke-width="2.4" fill="none" pointer-events="none">
    <circle r="15" fill="#ff642c" stroke="#fff8eb" stroke-width="5"/>
    <circle r="15" fill="#ff642c"/>
    <path d="M-15 0h30M0 -15V15M-10 -11Q3 0 -10 11M10 -11Q-3 0 10 11"/>
  </g>
</svg>

<style>
  .board { width:100%; height:auto; display:block; touch-action:none; user-select:none; border-radius:9px; }
  .player { outline:none; cursor:grab }
  .player:active { cursor:grabbing }
  .drawing, .drawing .player {cursor:crosshair}
  .locked, .locked .player {cursor:default;touch-action:auto}
  .player:focus-visible .piece, .board:not(.locked,.drawing) .player:hover .piece {stroke:#ff5b23;stroke-width:6px}
</style>
