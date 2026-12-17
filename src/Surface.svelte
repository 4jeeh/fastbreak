<script lang="ts">
  import { hardwood } from './geometry'
  const boards = hardwood()
</script>

<rect width="1000" height="620" fill="#edbb80"/>
<g>{@html boards}</g>
<path d="M0 0H1000V620H0Z M37 27V594H963V27Z" fill="#ad5e32" fill-opacity=".28" fill-rule="evenodd"/>
<rect x="349" y="27" width="302" height="271" fill="#c66835" opacity=".31"/>
<g fill="none" stroke="#fff7e6" stroke-width="4.5">
  <path d="M37 27H963V594H37Z"/>
  <path d="M104 27V146 A397 348 0 0 0 896 146 V27"/>
  <path d="M349 27V298H651V27"/>
  <path d="M393 298a107 107 0 0 0 214 0"/>
  <path d="M393 298a107 107 0 0 1 214 0" stroke-dasharray="14 12" stroke-width="3.6"/>
  <path d="M424 103v9a76 76 0 0 0 152 0v-9"/>
  <path d="M402 594a98 98 0 0 1 196 0"/>
  <path d="M37 464h23m880 0h23M37 203h13m900 0h13"/>
  {#each [110,167,215,263] as y}
    <path d={'M336 '+y+'h13m302 0h13'} stroke-width={y === 110 ? 8 : 4}/>
  {/each}
</g>
<g stroke-linecap="round">
  <path d="M450 80h100" stroke="#6b3a26" stroke-opacity=".33" stroke-width="12"/>
  <path d="M450 75h100" stroke="#332c29" stroke-width="10"/>
  <path d="M454 74h92" stroke="#fff8ef" stroke-width="4"/>
  <path d="M500 81v9" stroke="#a53b1d" stroke-width="10"/>
  <circle cx="500" cy="103" r="15" fill="none" stroke="#a94724" stroke-width="7"/>
  <circle cx="500" cy="102" r="15" fill="none" stroke="#ff6128" stroke-width="4"/>
</g>
