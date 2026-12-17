<script lang="ts">
  import { onMount, tick } from 'svelte'
  import { BookOpen, ChevronDown, Check, CloudCheck, Download, PanelsTopLeft, CircleHelp,
    MousePointer2, MoveUpRight, Eraser, Undo2, Redo2, Maximize, Minimize, Plus, Pencil,
    X, Eye, EyeOff, Trash2, ArrowUp, ArrowDown, Copy, Cable, CircleAlert, Cuboid, ClipboardPenLine } from '@lucide/svelte'
  import Arena from './arena/Arena.svelte'
  import Board from './Board.svelte'
  import Timeline from './Timeline.svelte'
  import Stages from './Stages.svelte'
  import { Session } from './session.svelte'
  import { clone, clamp, insertFrame, newPlay, duration, locate, type Tool, type Frame, type Play, pad } from './model'

  const session = new Session()
  const requested = new URLSearchParams(location.search)
  let chosen = $state(requested.get('play') || '')
  let arena = $state(requested.get('mode')==='arena')
  let arenaView = $state<Arena>()
  let tool = $state<Tool>('move')
  let routes = $state(true)
  let expanded = $state(false)
  let library = $state(false)
  let playing = $state(false)
  let time = $state(0)
  let speed = $state(1)
  let repeat = $state(false)
  let board = $state<Board>()!
  let popup = $state<HTMLDialogElement>()!
  let textField = $state<HTMLInputElement>()!
  let noteField = $state<HTMLTextAreaElement>()!
  let dialog = $state<'help'|'new'|'rename'|'step'|'note'|'remove'|'duplicate'|'drop'>('help')
  let draft = $state('')
  let note = $state('')
  let length = $state(2)
  let editingAt = $state(0)
  let dialogRevision = $state(0)
  const plays = $derived(session.book?.plays ?? [])
  const active = $derived(plays.find(p=>p.id===chosen) ?? plays[0])
  const frames = $derived(active?.frames ?? [])
  const total = $derived(duration(frames))
  const cursor = $derived(locate(frames,time))
  const index = $derived(cursor.index)
  const frame = $derived(frames[index])
  const editable = $derived(session.online && !session.saving && !playing)
  const locked = $derived(!editable || cursor.progress>0)
  const title = $derived(({help:'Cara menggunakan Fastbreak', new:'Skema baru', rename:'Ganti nama skema',
    step:'Sunting tahap', note:'Catatan pelatih',remove:'Hapus tahap?',duplicate:'Salin skema',drop:'Hapus skema?'})[dialog])

  onMount(()=>session.listen())

  $effect(()=>{
    if (!active) return
    const target = new URL(location.href)
    target.searchParams.set('play',active.id)
    if (arena) target.searchParams.set('mode','arena')
    else target.searchParams.delete('mode')
    history.replaceState(null,'',target)
  })

  $effect(()=>{
    if (time>total) time=total
  })

  $effect(()=>{
    if (!playing) return
    let last = performance.now()
    let handle: number
    function run(now:number) {
      const next = time + Math.max(0,now-last)/1000 * speed
      last = now
      if (next>=total) {
        if (repeat && total>0) time = next%total
        else {playing=false;time=total;return}
      } else time=next
      handle=requestAnimationFrame(run)
    }
    handle=requestAnimationFrame(run)
    return ()=>cancelAnimationFrame(handle)
  })

  function toggle() {
    if (!total) return
    if (time>=total) time=0
    playing=!playing
  }

  function openArena(value:boolean) {
    library=false
    arena=value
    expanded=false
  }

  function download() {
    const filename=active.title+' - '+pad(index+1)
    if (arena) arenaView?.download(filename)
    else void board.download(filename)
  }

  function applyPass(target:number) {
    if (!editable || cursor.progress>0 || !frames[index+1]) return
    const at=index+1
    void change(p=>p.frames[at].ball=target)
  }

  function go(i:number) {
    playing=false
    time=duration(frames,clamp(i,0,frames.length-1))
  }

  function select(id:string) {
    chosen=id
    go(0)
    tool='move'
    library=false
  }

  function change(action:(p:Play)=>void) {
    const id=active.id
    return session.change(list=>{
      const p=list.find(p=>p.id===id)
      if (p) action(p)
    })
  }

  function edit(action:(frame:Frame)=>void) {
    if (locked) return
    const at=index
    void change(p=>action(p.frames[at]))
  }

  async function add() {
    if (!editable || frames.length>=12) return
    const at=index
    if (await change(p=>insertFrame(p,at))) go(at+1)
  }

  function undo(redo=false) {
    if (!editable) return
    const at=index
    session.undo(redo)
    go(at)
  }

  async function show(mode:typeof dialog,i=index) {
    library=false
    playing=false
    dialog=mode
    editingAt=i
    dialogRevision=session.book?.revision ?? 0
    draft=mode==='step'?frames[i].name:mode==='new'?'':mode==='duplicate'?active.title.slice(0,39)+' (salin)':active.title
    length=frames[i].duration
    note=frames[i].note
    await tick()
    if (!popup.open) popup.showModal()
    if (mode==='note') noteField.focus()
    else if (['step','new','rename','duplicate'].includes(mode)) textField.select()
  }

  async function submit(event:SubmitEvent) {
    event.preventDefault()
    if (dialog==='help') {popup.close();return}
    if (!editable || session.book?.revision!==dialogRevision) return
    const name=draft.trim()
    const at=editingAt
    const mode=dialog
    if (!name && ['new','rename','step','duplicate'].includes(mode)) return
    let ok:boolean
    if (mode==='new' || mode==='duplicate') {
      const p = mode==='new'?newPlay(name):{...clone(active),id:crypto.randomUUID(),title:name}
      ok=await session.change(list=>list.push(p))
      if (ok) {
        select(p.id)
        if (mode==='new') openArena(false)
      }
    } else if (mode==='drop') {
      const id=active.id
      ok=await session.change(list=>list.splice(list.findIndex(p=>p.id===id),1))
      if (ok) select(plays[0].id)
    } else {
      ok=await change(p=>{
        if (mode==='rename') p.title=name
        if (mode==='remove') p.frames.splice(at,1)
        if (mode==='step') Object.assign(p.frames[at],{name,duration:length})
        if (mode==='note') p.frames[at].note=note.trim()
      })
      if (ok) go(mode==='remove'?Math.min(at,frames.length-1):index)
    }
    if (ok) popup.close()
  }

  async function reorder(delta:number) {
    if (session.book?.revision!==dialogRevision) return
    const from=editingAt
    if (await change(p=>{
      const [move]=p.frames.splice(from,1)
      p.frames.splice(from+delta,0,move)
    })) {go(from+delta);popup.close()}
  }

  function key(event:KeyboardEvent) {
    if (popup?.open || !active) return
    if (event.key==='Escape') {
      if (library) library=false
      else if (expanded) expanded=false
      else tool='move'
      return
    }
    if (event.key===' ' && !(event.target as HTMLElement).closest('input,button,textarea,select,a')) {
      event.preventDefault()
      toggle()
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase()==='z') {
      event.preventDefault()
      undo(event.shiftKey)
    }
  }

  function outside(e:PointerEvent) {
    if (!(e.target as Element).closest('.collection')) library=false
  }
</script>

<svelte:window onkeydown={key} onpointerdown={outside}/>

{#if active}
  <header>
    <div class="nav">
      <div class="brand">
        <svg width="48" height="36" viewBox="0 0 52 40" fill="none" aria-hidden="true">
          <path d="M4 12H22L12 16H4ZM0 19H20L13 23H0ZM7 26H22L14 30H7Z" fill="#ff693d"/>
          <g transform="translate(31 20) rotate(32)">
            <circle r="18.5" fill="#ff693d"/>
            <path d="M0-18V18M-18 0H18M-13-13Q4 0-13 13M13-13Q-4 0 13 13" stroke="#19191d" stroke-width="2.2"/>
          </g>
        </svg>
        FASTBREAK
      </div>
      <span class="divider brand-rule"></span>
      <div class="collection">
        <button class="quiet" aria-label="Koleksi skema" aria-expanded={library} onclick={()=>library=!library}>
          <BookOpen size={18}/><span>Koleksi skema</span><ChevronDown size={15}/>
        </button>
        {#if library}
          <div class="menu">
            <h2>Koleksi skema</h2>
            <div class="list">
              {#each plays as p}
                <button class:chosen={p.id===active.id} onclick={()=>select(p.id)}>
                  <span>{p.title}</span>{#if p.id===active.id}<Check size={16}/>{/if}
                </button>
              {/each}
            </div>
            <hr/>
            <button onclick={()=>show('new')} disabled={!editable || plays.length>=24}><Plus size={17}/> Skema baru</button>
            <button onclick={()=>show('duplicate')} disabled={!editable || plays.length>=24}><Copy size={16}/> Salin skema ini</button>
            <button onclick={()=>show('drop')} disabled={!editable || plays.length<=1}><Trash2 size={16}/> Hapus skema ini</button>
          </div>
        {/if}
      </div>
      <div class="views" role="group" aria-label="Tampilan">
        <button aria-pressed={!arena} onclick={()=>openArena(false)}><ClipboardPenLine size={16}/>Papan</button>
        <button aria-pressed={arena} onclick={()=>openArena(true)}><Cuboid size={17}/>Arena 3D</button>
      </div>
      <div class="spacer"></div>
      <div class="status" class:disconnect={!session.online} aria-live="polite">
        {#if session.online}<CloudCheck size={18}/>{session.saving?'Menyimpan…':'Tersimpan'}{:else}<Cable size={17}/> Menghubungkan…{/if}
      </div>
      <button class="icon help" aria-label="Bantuan" title="Bantuan" onclick={()=>show('help')}><CircleHelp size={20}/></button>
      <span class="divider action-rule"></span>
      <a href={'/?play='+encodeURIComponent(active.id)} target="_blank" rel="noopener" class="secondary second"
        aria-label="Buka tab kedua" title="Buka skema yang sama di tab kedua"><PanelsTopLeft size={17}/><span>Tab kedua</span></a>
      <button class="primary download" aria-label="Ekspor PNG" title="Ekspor tahap ini sebagai PNG"
        onclick={download}><Download size={17} strokeWidth={2.4}/><span>Ekspor PNG</span></button>
    </div>
  </header>

  {#snippet playback()}
    <Timeline {frames} {index} time={Math.min(time,total)} {playing} bind:speed bind:repeat {toggle} {go}
      scrub={value=>{playing=false;time=value}}/>
  {/snippet}
  <main class:expanded>
    {#if arena}
      {#key active.id}
        <Arena bind:this={arenaView} name={active.title} {frames} {time} {playing} {speed} {go} bind:focus={expanded}
          {playback} warn={message=>session.message=message} toBoard={()=>openArena(false)}
          canWrite={editable} apply={applyPass}/>
      {/key}
    {:else}
    <section class="editor" aria-label="Papan strategi">
      <div class="toolbar">
        <button class="rename" disabled={!editable} onclick={()=>show('rename')} title="Ganti nama skema" aria-label="Ganti nama skema">
          <span class="play-name">{active.title}</span><Pencil size={16}/>
        </button>
        <div class="tools">
          <div class="modes">
            <button class="icon" aria-pressed={tool==='move'} aria-label="Pilih dan geser" title="Geser pemain atau ketuk untuk memberi bola" onclick={()=>tool='move'}>
              <MousePointer2 size={19} fill={tool==='move'?'currentColor':'none'}/>
            </button>
            <button class="icon" aria-pressed={tool==='arrow'} aria-label="Gambar panah" title="Gambar panah gerak" onclick={()=>tool='arrow'}><MoveUpRight size={21}/></button>
            <button class="icon" aria-pressed={tool==='pass'} aria-label="Gambar umpan" title="Gambar garis umpan" onclick={()=>tool='pass'}>
              <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M5 19L19 5" stroke-dasharray="2.4 4"/><path d="M10 5H19V14"/>
              </svg>
            </button>
            <button class="icon" aria-pressed={tool==='erase'} aria-label="Hapus garis" title="Hapus garis buatan sendiri" onclick={()=>tool='erase'}><Eraser size={18}/></button>
          </div>
          <span class="divider"></span>
          <button class="icon" aria-label="Urungkan" title="Urungkan (Ctrl+Z)" disabled={!editable || !session.history.length} onclick={()=>undo()}><Undo2 size={19}/></button>
          <button class="icon" aria-label="Ulangi suntingan" title="Ulangi suntingan (Ctrl+Shift+Z)" disabled={!editable || !session.future.length} onclick={()=>undo(true)}><Redo2 size={19}/></button>
          <span class="divider"></span>
          <button class="icon" aria-pressed={!routes} aria-label="Tampilkan atau sembunyikan jalur" title={routes?'Sembunyikan jalur otomatis':'Tampilkan jalur otomatis'} onclick={()=>routes=!routes}>
            {#if routes}<Eye size={19}/>{:else}<EyeOff size={19}/>{/if}
          </button>
          <button class="icon" aria-pressed={expanded} aria-label="Mode fokus" title="Mode fokus" onclick={()=>expanded=!expanded}>
            {#if expanded}<Minimize size={18}/>{:else}<Maximize size={18}/>{/if}
          </button>
        </div>
      </div>

      <Board bind:this={board} {frame} next={frames[index+1]} {tool} {locked} {routes} {edit}
        progress={cursor.progress} warn={message=>session.message=message}/>
      {@render playback()}
      <div class="foot">
        {#if !session.online}
          <span class="disconnect">Koneksi terputus. Penyuntingan aktif lagi setelah tersambung.</span>
        {:else if playing || cursor.progress>0}
          <button onclick={()=>go(index)}>{playing?'Jeda dan sunting tahap':'Kembali ke tahap'} {index+1}</button>
        {:else if tool==='move'}
          <span>Geser pemain untuk mengatur posisi. Ketuk pemain untuk memberi bola.</span>
        {:else if tool==='erase'}
          <span>Ketuk garis merah yang ingin dihapus.</span>
        {:else}
          <span>Tarik di lapangan untuk menggambar {tool==='pass'?'jalur umpan':'panah gerak'}.</span>
        {/if}
        <div class="legend">
          <span><svg width="28" height="14" aria-hidden="true"><path d="M1 7H25M20 2L25 7L20 12"/></svg>Gerak</span>
          <span><svg width="28" height="14" aria-hidden="true"><path d="M1 7H25" stroke-dasharray="3 4"/><path d="M20 2L25 7L20 12"/></svg>Umpan</span>
        </div>
      </div>
    </section>
    {#if !expanded}
      <Stages {frames} {index} enabled={editable} {go} {add} settings={i=>show('step',i)} notes={()=>show('note')}/>
    {/if}
    {/if}
  </main>

  {#if session.message}
    <div class="banner" role="alert"><CircleAlert size={19}/>{session.message}<button class="icon" aria-label="Tutup pesan" onclick={()=>session.message=''}><X size={16}/></button></div>
  {/if}

  <dialog bind:this={popup} aria-labelledby="dialog-title">
    <form onsubmit={submit}>
      <div class="row"><h2 id="dialog-title">{title}</h2><button type="button" class="icon" aria-label="Tutup" onclick={()=>popup.close()}><X size={20}/></button></div>
      {#if dialog==='help'}
        <div class="guide">
          <p><b>Arena 3D.</b> Pilih pertahanan, putar skema, lalu jeda saat bola di tangan pemain. Bandingkan ruang yang tersedia dan coba umpan atau tembakan. Hanya tombol “Pakai umpan” yang mengubah penerima di tahap berikutnya.</p>
          <p><b>Kamera pemain.</b> Pilih Pemain, lalu pilih nomor di sudut lapangan. Seret untuk melihat ke sekeliling. Gunakan Papan untuk menyunting posisi dan menambah tahap.</p>
          <p><b>Atur pemain.</b> Geser lingkaran bernomor. Ketuk pemain yang memegang bola. Dengan keyboard, gunakan Tab, tombol panah dan Enter.</p>
          <p><b>Susun gerakan.</b> Tekan + di Tahapan untuk menyalin posisi. Pindahkan pemain di tahap baru. Panah dan garis umpan akan muncul di tahap sebelumnya.</p>
          <p><b>Tandai lapangan.</b> Tarik dengan alat panah atau umpan untuk menambahkan garis merah. Penghapus hanya menghapus garis merah.</p>
          <p><b>Putar dengan Spasi.</b> Gunakan Ctrl+Z untuk membatalkan dan Ctrl+Shift+Z untuk mengulang suntingan.</p>
          <p><b>Tab kedua.</b> Posisi dan catatan tersinkron di komputer ini. Setiap tab bisa melihat tahap berbeda. Riwayat pembatalan dimulai ulang saat ada suntingan dari tab lain.</p>
          <details><summary>Kenapa Fastbreak?</summary>
            <p>Di X1 dan X2, basket jadi bahan eksplorasi visual. Di sini kamu bisa merancang gerakan di lapangan dan melihatnya berubah serentak di dua tab.</p>
            <p>Dari proyek yang terlihat, Go dan Svelte 5 jarang muncul. Coba ubah satu posisi, lalu telusuri bagaimana Go menyimpan revisi dan mengirimkannya ke Svelte lewat Server-Sent Events.</p>
          </details>
        </div>
      {:else if dialog==='note'}
        <label>{frames[editingAt]?.name}<textarea bind:this={noteField} bind:value={note} maxlength="500" rows="5" placeholder="Tulis instruksi untuk tahap ini"></textarea></label>
      {:else if dialog==='remove' || dialog==='drop'}
        <p>Hapus “{dialog==='remove'?frames[editingAt]?.name:active.title}”{dialog==='drop'?' beserta semua tahapnya':''}? Kamu bisa mengurungkannya dengan Ctrl+Z.</p>
      {:else}
        <label>{dialog==='step'?'Nama tahap':'Nama skema'}<input required maxlength="48" bind:this={textField} bind:value={draft} placeholder={dialog==='step'?'Nama tahap':'Contoh, Backdoor Cut'}/></label>
        {#if dialog==='step'}
          {#if editingAt<frames.length-1}
            <label>Durasi menuju tahap berikutnya
              <select bind:value={length}>
                {#each Array.from({length:16},(_,i)=>(i+1)/2) as d}<option value={d}>{String(d).replace('.',',')} detik</option>{/each}
              </select>
            </label>
          {/if}
          <div class="row">
            <div class="group">
              <button class="secondary" type="button" disabled={!editable || editingAt===0} onclick={()=>reorder(-1)}><ArrowUp size={15}/>Naik</button>
              <button class="secondary" type="button" disabled={!editable || editingAt===frames.length-1} onclick={()=>reorder(1)}><ArrowDown size={15}/>Turun</button>
            </div>
            <button type="button" class="danger-text icon" disabled={!editable || frames.length===1}
              onclick={()=>dialog='remove'} title="Hapus tahap" aria-label="Hapus tahap"><Trash2 size={17}/></button>
          </div>
        {/if}
      {/if}
      {#if dialog!=='help'}
        {#if session.book?.revision!==dialogRevision}<p role="alert">Tab lain telah menyimpan perubahan. Buka ulang formulir ini.</p>
        {:else if !session.online}<p role="alert">Menunggu server lokal tersambung kembali.</p>
        {:else if session.message}<p role="alert">{session.message}</p>{/if}
        <div class="actions">
          <button class="secondary" type="button" onclick={()=>popup.close()}>Batal</button>
          <button class="primary" class:danger={dialog==='remove'||dialog==='drop'} disabled={!editable || session.book?.revision!==dialogRevision || (dialog!=='note'&&!draft.trim())}>
            {dialog==='remove'||dialog==='drop'?'Hapus':dialog==='new'?'Buat skema':'Simpan'}
          </button>
        </div>
      {/if}
    </form>
  </dialog>
{:else}
  <div class="loading" role="status">{session.online?'Membuka skema…':'Menyambungkan ke server lokal…'}</div>
{/if}
