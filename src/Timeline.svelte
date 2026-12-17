<script lang="ts">
  import { Pause, Play as PlayIcon, Repeat, SkipBack, SkipForward, ChevronDown } from '@lucide/svelte'
  import { clock, duration, type Frame } from './model'
  let {frames, index, time, playing, speed=$bindable(1), repeat=$bindable(false), toggle, go, scrub}: {
    frames:Frame[]; index:number; time:number; playing:boolean; speed:number; repeat:boolean
    toggle:()=>void; go:(i:number)=>void; scrub:(t:number)=>void
  } = $props()
  const total = $derived(duration(frames))
  const pos = $derived(total ? time/total*100 : 0)
</script>

<div class="timeline">
  <div class="transport">
    <button class="icon" disabled={!time} title="Tahap sebelumnya" aria-label="Tahap sebelumnya"
      onclick={()=>go(Math.max(0, time > duration(frames,index) ? index : index-1))}><SkipBack size={18} fill="currentColor"/></button>
    <button class="start" disabled={!total} onclick={toggle} title={playing?'Jeda':'Putar skema (Spasi)'} aria-label={playing?'Jeda':'Putar skema'}>
      {#if playing}<Pause size={20} fill="currentColor"/>{:else}<PlayIcon size={20} fill="currentColor"/>{/if}
    </button>
    <button class="icon" disabled={index===frames.length-1} title="Tahap berikutnya" aria-label="Tahap berikutnya"
      onclick={()=>go(index+1)}><SkipForward size={18} fill="currentColor"/></button>
  </div>
  <div class="seek">
    <div class="rail">
      <div class="progress" style:width={pos+'%'}></div>
      {#each frames.slice(1,-1) as _,i}
        <span class="tick" style:left={duration(frames,i+1)/total*100+'%'}></span>
      {/each}
      <span class="knob" style:left={pos+'%'}></span>
    </div>
    <input type="range" aria-label="Posisi putar" min="0" max={total} step=".01" value={time}
      disabled={!total} oninput={e=>scrub(e.currentTarget.valueAsNumber)}/>
  </div>
  <span class="clock">{clock(time)} <span>/ &nbsp;{clock(total)}</span></span>
  <div class="options">
    <label class="speed" title="Kecepatan">
      <span>{String(speed).replace('.',',')}×</span><ChevronDown size={15}/>
      <select aria-label="Kecepatan putar" bind:value={speed}>
        {#each [.5,1,1.5,2] as rate}<option value={rate}>{String(rate).replace('.',',')}×</option>{/each}
      </select>
    </label>
    <button class="icon" aria-label="Ulangi" title="Ulangi" aria-pressed={repeat} onclick={()=>repeat=!repeat}>
      <Repeat size={19}/>
    </button>
  </div>
</div>

<style>
  .timeline,.transport,.speed,.options {display:flex;align-items:center}
  .timeline {gap:21px;padding:17px 1px 0; font-variant-numeric:tabular-nums}
  .transport,.options {gap:8px}
  .start {height:44px;width:44px;border-radius:50%;color:var(--ink);background:var(--accent)}
  .start:hover:not(:disabled) {background:var(--hot)}
  .start :global(.lucide-play) {margin-left:3px}
  .seek {flex:1;min-width:56px;position:relative;height:34px;display:flex;align-items:center}
  .rail {height:5px;position:relative;border-radius:3px;background:#47464e;width:100%}
  .progress {height:100%;background:var(--accent);border-radius:inherit}
  .tick,.knob {position:absolute;top:50%;transform:translate(-50%,-50%)}
  .tick {width:3px;height:10px;background:var(--ink)}
  .knob {width:13px;height:13px;border-radius:50%;background:var(--accent)}
  .seek input,.speed select {position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}
  .seek:focus-within .knob,.speed:focus-within {outline:2px solid var(--text);outline-offset:3px}
  .clock {white-space:nowrap;font-size:.86rem;font-weight:650}
  .clock span {margin-left:4px;color:var(--muted);font-weight:500}
  .speed {gap:5px;position:relative;font-weight:650;justify-content:center;padding:0 6px;min-width:52px;height:35px;border-radius:6px}
  .speed:hover {background:var(--hover)}
  @media(max-width:1050px) {
    .timeline {gap:14px} .options,.transport {gap:3px}
  }
  @media(max-width:640px) {
    .timeline {display:grid;grid-template-columns:1fr auto 1fr;gap:2px 4px;padding:3px 0 0}
    .seek {grid-column:1/-1;grid-row:1;margin:0 6px}
    .transport {grid-column:2;grid-row:2}
    .clock {grid-column:1;grid-row:2;font-size:.78rem}
    .options {justify-self:end;gap:0}
    .speed {padding:0;min-width:42px}
    .clock span {margin-left:0}
  }
  @media(max-width:370px){.clock span{display:block}.transport {gap:0}}
</style>
