<script lang="ts">
  import { Plus, NotebookPen, Ellipsis, Pencil, Flag } from '@lucide/svelte'
  import { pad, seconds, type Frame } from './model'
  import Preview from './Preview.svelte'

  let { frames,index,enabled,go,add,settings,notes }: {
    frames: Frame[];index:number; enabled:boolean; go:(i:number)=>void; add:()=>void; settings:(i:number)=>void; notes:()=>void
  } = $props()
</script>

<aside>
  <div class="stages">
    <div class="side-heading">
      <h2>Tahapan <span>{frames.length}</span></h2>
      <button class="icon add" aria-label="Tambah tahap" disabled={!enabled || frames.length>=12} onclick={add}
        title={frames.length>=12?'Maksimal 12 tahap':'Sisipkan setelah tahap terpilih'}><Plus size={21}/></button>
    </div>
    <ol>
      {#each frames as f,i}
        <li class:current={i===index}>
          <button class="select-stage" aria-current={i===index ? 'step':undefined} onclick={()=>go(i)} title={f.name}>
            <span class="number">{pad(i+1)}</span>
            <Preview frame={f}/>
            <span class="label"><strong>{f.name}</strong>
              <span>{#if i===frames.length-1}<Flag size={12}/> Akhir{:else}{seconds(f.duration)}{/if}</span>
            </span>
          </button>
          <button class="icon edit-stage" disabled={!enabled} title="Sunting tahap" aria-label={'Sunting tahap '+(i+1)}
            onclick={()=>settings(i)}><Ellipsis size={19}/></button>
        </li>
      {/each}
    </ol>
    {#if frames.length===1}<p class="hint">Tambah tahap, lalu geser pemain untuk membuat gerakan pertama.</p>{/if}
  </div>
  <section class="notes">
    <div class="side-heading">
      <h2><NotebookPen size={18}/> Catatan pelatih</h2>
      <button class="icon" title="Sunting catatan" aria-label="Sunting catatan" disabled={!enabled} onclick={notes}><Pencil size={16}/></button>
    </div>
    <button class="note-body" disabled={!enabled} onclick={notes}>{frames[index].note || 'Tulis catatan untuk tahap ini…'}</button>
  </section>
</aside>

<style>
  aside {display:flex;flex-direction:column;align-self:stretch;min-width:0}
  .side-heading,h2,h2 span,.select-stage,li,.label span {display:flex;align-items:center}
  .side-heading {justify-content:space-between;height:40px;margin-bottom:17px}
  h2 {margin:0;gap:10px;font-size:1.16rem;letter-spacing:-.02em;font-weight:700}
  h2 span {font-size:.8rem;height:23px;min-width:23px;justify-content:center;border-radius:6px;background:var(--hover);color:#d8d6dc}
  .add {border:1px solid #424146;background:var(--panel);color:var(--text)}
  ol {margin:0;padding:0;display:grid;gap:9px;list-style:none;max-height:min(49vh,550px);overflow-y:auto}
  li {background:var(--panel);border:1px solid var(--line);border-radius:9px;min-width:0}
  li:hover {background:var(--hover)}
  li.current {background:#34231f;border-color:var(--accent)}
  .select-stage {flex:1; padding:13px 0 13px 14px; gap:14px;justify-content:start;text-align:left;min-width:0}
  .select-stage:focus-visible {outline-offset:-3px}
  .number {font:italic 800 1.13rem 'Barlow Condensed',sans-serif;color:var(--muted);min-width:18px}
  .current .number {color:var(--accent)}
  .select-stage :global(svg) {width:clamp(62px,5.6vw,86px);height:auto;flex-shrink:0}
  .label {min-width:0;display:grid;gap:5px}
  .label strong {font-size:.94rem; font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .label span {color:var(--muted);font-size:.82rem;font-weight:500;gap:5px}
  .label span :global(svg) {width:12px}
  .edit-stage {width:31px;margin:0 6px 0 3px}
  .notes {margin-top:25px;border-top:1px solid var(--line);padding-top:19px}
  .notes .side-heading {margin-bottom:5px}
  .notes h2 {font-size:1rem;letter-spacing:-.01em}
  .notes h2 :global(svg) {color:var(--muted)}
  .note-body,.hint {text-align:left;display:block;font-size:.94rem;font-weight:450;line-height:1.6;white-space:pre-wrap;color:#c6c3c7;overflow-wrap:anywhere}
  .note-body:hover {color:var(--text)}
  @media(min-width:901px) and (max-height:775px){
    .select-stage {padding-block:9px}
    .notes {margin-top:19px;padding-top:14px}
    ol {max-height:45vh}
  }
  @media(max-width:1150px){
    .select-stage {gap:10px;padding-left:11px}
    .label strong {font-size:.88rem}
  }
  @media(max-width:900px){
    aside {margin-top:25px;border-top:1px solid var(--line);padding-top:17px}
    .select-stage :global(svg) {width:78px}
    .select-stage {padding-block:11px;gap:14px}
    .side-heading {margin-bottom:10px}
    .label strong {font-size:.96rem}
    ol {max-height:none}
  }
  @media(max-width:374px) {
    .select-stage {gap:9px}
    .select-stage :global(svg) {width:62px}
    .label strong {font-size:.88rem}
  }
</style>
