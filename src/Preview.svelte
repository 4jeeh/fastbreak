<script lang="ts">
  import type { Frame } from './model'
  let { frame }: {frame: Frame} = $props()
</script>
<svg width="84" height="52" viewBox="0 0 1000 620" aria-hidden="true">
  <rect width="1000" height="620" rx="55" fill="#e8b680"/>
  <g stroke="#fff5db" stroke-width="16" fill="none">
    <path d="M48 40H952V580H48Z M107 40V150a393 340 0 0 0 786 0V40"/>
    <path d="M349 40V298H651V40Z" fill="#d89964"/>
    <circle cx="500" cy="290" r="106"/>
    <path d="M445 86H555M420 580a80 80 0 0 1 160 0"/>
  </g>
  {#each frame.positions as point,i}
    <circle cx={point[0]} cy={point[1]} r="39" fill={i===frame.ball?'#f5451c':'#222022'} stroke="#fff8ee" stroke-width="8"/>
  {/each}
</svg>
