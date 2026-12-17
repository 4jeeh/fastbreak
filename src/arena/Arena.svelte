<script lang="ts">
  import { onMount, type Snippet } from 'svelte'
  import { Maximize, Minimize, ChevronDown, RotateCcw, Minus, Plus, Shield, Crosshair, Send, Orbit,
    Check, ArrowRight, Eye, EyeOff, ScanEye, Video, PanelTop, X } from '@lucide/svelte'
  import { clamp, pad, type Frame, type Point } from '../model.ts'
  import { sample, best, options, trialFor, trialLength, type Adjustments, type Attempt, type CameraMode, type Coverage } from './play.ts'
  import type { buildArena } from './renderer'
  import './arena.css'

  let { name, frames, time, playing, focus=$bindable(false), playback, go, speed, toBoard, warn, canWrite, apply }: {
    name:string; frames:Frame[]; time:number; playing:boolean; focus:boolean; playback:Snippet
    go:(index:number)=>void; speed:number; toBoard:()=>void; warn:(message:string)=>void
    canWrite:boolean; apply:(target:number)=>void
  } = $props()

  const cameras=[{id:'stand',name:'Tribun',Icon:PanelTop},{id:'sideline',name:'Tepi',Icon:Video},
    {id:'player',name:'Pemain',Icon:ScanEye}] as const
  let camera=$state<CameraMode>('stand')
  let pov=$state(0)
  let coverage=$state<Coverage>('zone')
  let adjustments=$state<Adjustments>({})
  let defender=$state(-1)
  let focused=$state(false)
  let zoom=$state(1)
  let angle=$state(0)
  let tilt=$state(0)
  let numbers=$state(true)
  let selection=$state<{id:number;holder:number;step:number}|null>(null)
  let canvas=$state<HTMLCanvasElement>()!
  let renderer=$state.raw<ReturnType<typeof buildArena>>()
  let error=$state('')
  let trial=$state<Attempt|null>(null)
  let attemptFrame=0
  const moment=$derived(sample(frames,time,coverage,adjustments))
  const choices=$derived(options(moment))
  const first=$derived(best(choices))
  const active=$derived(selection && selection.step===moment.step && selection.holder===moment.holder
    ? choices.find(c=>c.id===selection?.id)??first : first)
  const next=$derived(frames[moment.step+1])
  const inAir=$derived(moment.pass>0 && moment.pass<1)
  const busy=$derived(playing || !!trial || !!error || !renderer)
  const ready=$derived(!busy && !inAir)
  const message=$derived(trial?.kind==='shot'?'Tembakan latihan':trial?'Umpan ke pemain '+(trial.target+1):
    inAir?'Bola menuju pemain '+(moment.to+1):'Bola di pemain '+(moment.holder+1))
  const fmt=(distance:number)=>Number.isFinite(distance)?distance.toFixed(1).replace('.',',')+' m':'—'

  function reset(){
    zoom=1
    angle=0
    tilt=0
  }
  function choose(value:CameraMode) {
    camera=value
    defender=-1
    reset()
  }
  function pickReceiver(id:number) {
    selection={id,holder:moment.holder,step:moment.step}
  }
  function magnify(delta:number) { zoom=clamp(zoom+delta,.8,1.65) }
  function drag(node:HTMLCanvasElement) {
    let pointer:number|undefined
    let grab:{defender:number;dx:number;dz:number}|undefined
    let tapped=-1
    let start:Point=[0,0]
    let x=0,y=0
    const ctrl=new AbortController()
    const opts={signal:ctrl.signal}
    node.addEventListener('pointerdown',event=>{
      if (!event.isPrimary || event.button!==0) return
      pointer=event.pointerId
      defender=-1
      focused=false
      node.setPointerCapture(pointer)
      x=event.clientX
      y=event.clientY
      start=[x,y]
      tapped=ready && renderer ? renderer.pick(event) : -1
      if (tapped>=5 && renderer) {
        const p=renderer.ground(event)
        const [a,b]=moment.guard[tapped-5]
        if (p) grab={defender:tapped-5,dx:a-p[0],dz:b-p[1]}
      }
    },opts)
    node.addEventListener('pointermove',event=>{
      if (pointer!==event.pointerId) {
        if (pointer===undefined && ready && renderer) {
          const hover=renderer.pick(event)
          node.style.cursor=hover>=5?'move':hover>=0 && hover!==moment.holder?'pointer':'grab'
        }
        return
      }
      if (grab) {
        const at=renderer?.ground(event)
        if (at && ready) adjustments[grab.defender]=[at[0]+grab.dx,at[1]+grab.dz]
        return
      }
      const dx=event.clientX-x,dy=event.clientY-y
      angle-=dx*4.25/node.clientWidth
      const low=camera==='stand'?-.47:camera==='sideline'?-.19:-.78
      tilt=clamp(tilt+dy*1.6/node.clientHeight,low,camera==='stand'?.77:1.02)
      x=event.clientX
      y=event.clientY
    },opts)
    node.addEventListener('pointerup',e=>{
      if (e.pointerId===pointer && tapped>=0 && tapped<5 && tapped!==moment.holder &&
          Math.hypot(e.clientX-start[0],e.clientY-start[1])<5 && ready) pickReceiver(tapped)
    },opts)
    node.addEventListener('lostpointercapture',()=>{pointer=undefined;grab=undefined},opts)
    node.addEventListener('focus',()=>{focused=node.matches(':focus-visible')},opts)
    node.addEventListener('blur',()=>{focused=false;defender=-1},opts)
    node.addEventListener('keydown',e=>{
      focused=true
      if(ready && camera!=='player' && coverage!=='off' && /^[1-5]$/.test(e.key)) {
        defender=Number(e.key)-1
      } else if (defender>=0 && e.key==='Escape') {
        defender=-1
        e.stopPropagation()
      } else if (defender>=0 && ready && moment.guard[defender] && e.key.startsWith('Arrow')) {
        const [x,z]=moment.guard[defender]
        const d=e.shiftKey?.7:.2
        adjustments[defender]=[x+(e.key==='ArrowLeft'?-d:e.key==='ArrowRight'?d:0),
          z+(e.key==='ArrowUp'?-d:e.key==='ArrowDown'?d:0)]
      } else if(e.key==='ArrowLeft') angle-=.12
      else if(e.key==='ArrowRight') angle+=.12
      else if(e.key==='ArrowUp') tilt=Math.min(.77,tilt+.08)
      else if(e.key==='ArrowDown') tilt=Math.max(-.19,tilt-.08)
      else return
      e.preventDefault()
    },opts)
    node.addEventListener('webglcontextlost',event=>{
      event.preventDefault()
      error='Koneksi grafis terputus. Kembali ke papan atau buka ulang Arena.'
    },opts)
    return {destroy:()=>ctrl.abort()}
  }

  function cancelTrial() {
    cancelAnimationFrame(attemptFrame)
    trial=null
  }
  function test(shot=false) {
    if (!ready) return
    const box=canvas.getBoundingClientRect()
    if (box.top<0 || box.bottom>window.innerHeight) {
      canvas.scrollIntoView({block:'center',behavior:'instant'})
    }
    const current=trialFor(moment,active.id,shot)
    trial=current
    let last=performance.now()
    function animate(now:number) {
      current.elapsed+=Math.max(0,now-last)/1000*speed
      last=now
      if (current.elapsed>=trialLength(current)) {trial=null;return}
      trial={...current}
      attemptFrame=requestAnimationFrame(animate)
    }
    attemptFrame=requestAnimationFrame(animate)
  }

  onMount(()=>{
    let disposed=false
    async function setup(){
      try {
        const [lib]=await Promise.all([import('./renderer'),document.fonts.ready])
        if (!disposed) renderer=lib.buildArena(canvas)
      } catch (cause) {
        if (!disposed) error=cause instanceof Error && cause.message.includes('WebGL') ?
          'Arena memerlukan WebGL 2. Aktifkan akselerasi grafis di peramban, atau gunakan papan.' :
          'Arena gagal dimuat. Buka kembali tampilan ini atau lanjutkan di papan.'
      }
    }
    void setup()
    return ()=>{
      disposed=true
      cancelTrial()
      renderer?.destroy()
    }
  })

  $effect(()=>{
    time
    frames
    playing
    coverage
    cancelTrial()
  })

  $effect(()=>{
    if (renderer && !error) renderer.render({state:moment,frames,time,coverage,adjustments,defender,camera,pov,zoom,angle,tilt,numbers,
      trial,selected:ready?active.id:-1})
  })

  export function download(filename:string){
    if (!renderer || error) {warn('Tunggu sampai tampilan arena siap.');return}
    try {renderer.download(filename+' - Arena')}
    catch {warn('Gambar gagal disimpan. Buka ulang Arena untuk mencoba lagi.')}
  }
</script>

<section class="arena-view editor" aria-label="Arena 3D">
  <div class="toolbar">
    <h1 class="play-name" title={name}>{name}</h1>
    <div class="tools">
      <div class="modes" role="group" aria-label="Sudut kamera">
        {#each cameras as item}
          <button class="camera" aria-label={'Kamera '+item.name} aria-pressed={camera===item.id} onclick={()=>choose(item.id)}>
            <item.Icon size={16}/>{item.name}
          </button>
        {/each}
      </div>
      <span class="divider"></span>
      <button class="icon" title="Nomor pemain" aria-label="Nomor pemain" aria-pressed={!numbers} onclick={()=>numbers=!numbers}>
        {#if numbers}<Eye size={19}/>{:else}<EyeOff size={19}/>{/if}
      </button>
      <button class="icon" title="Mode fokus" aria-label="Mode fokus" aria-pressed={focus} onclick={()=>focus=!focus}>
        {#if focus}<Minimize size={18}/>{:else}<Maximize size={18}/>{/if}
      </button>
    </div>
  </div>
  <div class="court" class:loaded={!!renderer && !error}>
    <canvas bind:this={canvas} use:drag tabindex="0"
      aria-label="Lapangan 3D. Gunakan tombol panah untuk memutar kamera. Tekan 1 sampai 5 untuk memilih bek, panah untuk memindahkan, Esc untuk kembali."></canvas>
    {#if error}
      <div class="splash" role="alert"><p>{error}</p><button class="primary" onclick={toBoard}>Buka papan</button></div>
    {:else if !renderer}
      <div class="splash" role="status">Menyiapkan lapangan…</div>
    {:else}
      <div class="stage-ui">
        <label class="step">
          <b>{pad(moment.step+1)}</b><span>{frames[moment.step].name}</span><ChevronDown size={15}/>
          <select aria-label="Lihat tahap" value={moment.step} onchange={e=>{cancelTrial();go(+e.currentTarget.value)}}>
            {#each frames as frame,i}<option value={i}>{pad(i+1)} · {frame.name}</option>{/each}
          </select>
        </label>
        {#if camera==='player'}
          <label class="eye">
            POV {pov+1}<ChevronDown size={14}/>
            <select aria-label="Sudut pandang pemain" bind:value={pov} onchange={reset}>
              {#each moment.attack as _,i}<option value={i}>Pemain {i+1}</option>{/each}
            </select>
          </label>
        {/if}
      </div>
      <div class="lens">
        {#if trial}<button aria-label="Hentikan simulasi" title="Hentikan simulasi" onclick={cancelTrial}><X size={17}/></button>{/if}
        <button type="button" aria-label="Perkecil" title="Perkecil" onclick={()=>magnify(-.1)} disabled={zoom<=.8}><Minus size={17}/></button>
        <button type="button" aria-label="Perbesar" title="Perbesar" onclick={()=>magnify(.1)} disabled={zoom>=1.65}><Plus size={17}/></button>
        <button type="button" aria-label="Atur ulang kamera" title="Atur ulang kamera" onclick={reset}><RotateCcw size={16}/></button>
      </div>
    {/if}
  </div>
  {@render playback()}
  <div class="foot">
    <span aria-live="polite"><Orbit size={17}/>
      {#if focused && ready && camera!=='player' && coverage!=='off'}
        {defender>=0?'Bek '+(defender+1)+' dipilih. Geser dengan panah. Esc untuk kamera.':'Tekan 1–5 untuk memilih bek atau tombol panah untuk memutar kamera.'}
      {:else if camera!=='player' && coverage!=='off' && ready}
        Geser bek jingga atau seret lapangan untuk memutar kamera.
      {:else}
        Seret lapangan untuk memutar kamera.
      {/if}
    </span>
    <div class="legend">
      <span><i></i>Penyerang</span>
      {#if coverage!=='off'}<span><i class="red"></i>Bek</span>{/if}
    </div>
  </div>
</section>

{#if !focus}
  <aside class="scouting">
    <div class="side-heading"><h2>Uji strategi</h2>
      {#if Object.keys(adjustments).length}
        <button class="reset-guard" onclick={()=>{adjustments={};cancelTrial()}}><RotateCcw size={15}/>Atur ulang bek</button>
      {:else}
        <span class="match">{coverage==='off'?'5 vs 0':'5 vs 5'}</span>
      {/if}
    </div>
    <label class="defense">
      <Shield size={18}/><span>{coverage==='zone'?'Zona 2–3':coverage==='man'?'Satu lawan satu':'Tanpa lawan'}</span><ChevronDown size={17}/>
      <select aria-label="Pertahanan" bind:value={coverage} onchange={()=>{selection=null;adjustments={}}}>
        <option value="zone">Zona 2–3</option>
        <option value="man">Satu lawan satu</option>
        <option value="off">Tanpa lawan</option>
      </select>
    </label>
    <div class="read-title">
      <strong>{message}</strong>
      <span title="Jarak penerima ke bek terdekat">Ruang</span>
    </div>
    <div class="roster">
      {#each choices as choice (choice.id)}
        <button class="receiver" class:recommended={choice.status==='Terbuka'} class:tight={choice.status==='Terhalang'}
          aria-pressed={active.id===choice.id} aria-label={'Pilih pemain '+(choice.id+1)}
          aria-describedby={'read-'+choice.id+' space-'+choice.id}
          disabled={!ready} onclick={()=>pickReceiver(choice.id)}>
          <b>{choice.id+1}</b>
          <span id={'read-'+choice.id}>{coverage==='off'?'Bebas':choice.status}</span>
          <span id={'space-'+choice.id} class="space">{fmt(choice.space)}</span>
        </button>
      {/each}
    </div>
    <p class="explain">
      {#if playing || inAir}
        Jeda saat bola di tangan pemain untuk menguji pilihan lain.
      {:else if trial}
        {trial.kind==='shot'?'Contoh lintasan tembakan ke ring.':'Simulasi umpan ke pemain '+(trial.target+1)+'.'} Skema tetap sama.
      {:else if coverage==='off'}
        Aktifkan pertahanan untuk melihat ruang penerima dan jalur umpan.
      {:else}
        Bek terdekat berjarak <b>{fmt(active.clearance)}</b> dari jalur umpan ke pemain&nbsp;{active.id+1}.
      {/if}
    </p>
    <div class="try">
      <button class="primary" onclick={()=>test()} disabled={!ready}><Send size={16}/>Uji umpan</button>
      <button class="secondary" onclick={()=>test(true)} disabled={!ready}><Crosshair size={17}/>Tembak</button>
    </div>
    {#if next && ready && moment.progress===0}
      {#if next.ball===active.id}
        <div class="same"><Check size={15}/> Sesuai umpan di tahap {moment.step+2}</div>
      {:else}
        <button class="use-pass" disabled={!canWrite} onclick={()=>apply(active.id)}>
          Pakai umpan ini di tahap {moment.step+2}<ArrowRight size={15}/>
        </button>
      {/if}
    {:else if trial}
      <button class="use-pass" onclick={cancelTrial}>Akhiri uji coba</button>
    {/if}
    <details class="reading">
      <summary>Bagaimana ruang dihitung?</summary>
      <p>Ruang adalah jarak penerima ke bek terdekat. Jalur dianggap terhalang jika bek berjarak kurang dari 0,85 m dari garis umpan. Penerima yang jaraknya kurang dari 1,65 m dari bek dianggap dijaga.</p>
      <p>Posisi bek dan ukuran lapangan merupakan perkiraan latihan. Tembakan memperlihatkan lintasan masuk, tanpa menghitung peluang keberhasilan.</p>
      <p>Geser bek untuk menahannya di area tertentu selama latihan. Ganti pertahanan atau tekan Atur ulang bek untuk mengembalikan formasi. Pindah ke papan juga menghapus penyesuaian ini.</p>
    </details>
  </aside>
{/if}
