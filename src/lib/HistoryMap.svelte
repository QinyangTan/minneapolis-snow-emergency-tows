<script lang="ts">
 import {geoMercator,geoPath} from 'd3-geo';
 export let geography:any; export let values:Record<string,number|null>;export let maximum=1;export let selected='';export let label='';export let onselect:(name:string)=>void=()=>{};
 $: projection=geoMercator().fitExtent([[12,12],[408,418]],geography);
 $: path=geoPath(projection);
 function fill(v:number|null|undefined){if(v==null)return '#b7c0c8';const t=Math.min(1,Math.max(0,v/maximum));return `rgb(${Math.round(231-210*t)},${Math.round(241-157*t)},${Math.round(247-119*t)})`;}
 function key(e:KeyboardEvent,name:string){if(e.key==='Enter'||e.key===' '){e.preventDefault();onselect(name);}}
</script>
<svg viewBox="0 0 420 430" role="group" aria-label={label}>
 {#each geography.features as f}{@const name=f.properties.name}{@const value=values[name]}<path d={path(f)??''} fill={fill(value)} stroke={selected===name?'#a8343e':'white'} stroke-width={selected===name?2.5:.6} role="button" tabindex="0" aria-label={`${name}: ${value==null?'Unavailable':value.toFixed(1)}. Select neighborhood.`} data-value={value??'missing'} on:click={()=>onselect(name)} on:keydown={e=>key(e,name)}><title>{name}: {value==null?'Unavailable':value.toFixed(1)}</title></path>{/each}
</svg>
<style>svg{display:block;width:100%;max-height:500px}path{transition:fill .35s ease;cursor:pointer}path:focus-visible{outline:none;stroke:#a8343e;stroke-width:3}@media(prefers-reduced-motion:reduce){path{transition:none}}</style>
