<script lang="ts">
  import { onMount } from 'svelte';
  import { motionZone, createMotionGate } from './cameraMotion.mjs';
  export let selectedDay = 0;
  export let onselect: (day: number) => void = () => {};
  let video: HTMLVideoElement;
  let active = false, pending = false, candidate = 0, progress = 0;
  let status = 'Camera is off. Buttons work without a camera.';
  let stream: MediaStream | null = null;
  let timer: ReturnType<typeof setInterval> | undefined;
  let generation = 0;

  function stop(message = 'Camera is off. Buttons work without a camera.') {
    generation++;
    if (timer) clearInterval(timer);
    timer = undefined;
    stream?.getTracks().forEach(track => track.stop());
    stream = null;
    if (video) video.srcObject = null;
    active = pending = false;
    candidate = progress = 0;
    status = message;
  }
  async function start() {
    stop();
    const request = generation;
    if (!navigator.mediaDevices?.getUserMedia) {
      status = 'Camera unavailable. Use HTTPS or localhost, or use the day buttons.'; return;
    }
    pending = true;
    status = 'Allow camera access in your browser, or cancel below.';
    try {
      const acquired = await navigator.mediaDevices.getUserMedia({audio: false, video: {facingMode: 'user', width: {ideal: 640}, height: {ideal: 480}}});
      if (request !== generation) { acquired.getTracks().forEach(track => track.stop()); return; }
      stream = acquired;
      stream.getVideoTracks().forEach(track => track.addEventListener('ended', () => stop('Camera disconnected. Use the buttons or enable it again.'), {once: true}));
      video.srcObject = stream;
      await video.play();
      if (request !== generation) return;
      const canvas = document.createElement('canvas');
      canvas.width = 180; canvas.height = 135;
      const ctx = canvas.getContext('2d', {willReadFrequently: true});
      if (!ctx) throw new Error('CanvasUnavailable');
      let previous: Uint8ClampedArray | undefined;
      const gate = createMotionGate();
      const readyAt = performance.now() + 1200;
      active = true; pending = false;
      status = 'Keep the camera steady. Wave inside one day zone for about one second.';
      timer = setInterval(() => {
        if (video.readyState < 2) return;
        try {
          // Match the mirrored preview: screen-left means Day 1.
          ctx.setTransform(-1, 0, 0, 1, canvas.width, 0);
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const frame = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          candidate = performance.now() >= readyAt ? motionZone(frame, previous, canvas.width, canvas.height) : 0;
          previous = frame;
          const result = gate(candidate, performance.now());
          progress = result.progress;
          if (result.day) {
            onselect(result.day);
            status = `Day ${result.day} selected by camera. Pause briefly before the next wave.`;
          }
        } catch { stop('Camera frames could not be read. Use the day buttons.'); }
      }, 80);
    } catch (error) {
      if (request !== generation) return;
      const name = error instanceof Error ? error.name : '';
      stop(name === 'NotAllowedError' ? 'Camera permission was denied. Allow access in your browser and try again, or use the day buttons.' : name === 'NotFoundError' ? 'No camera found. Use the day buttons.' : 'Camera could not start. It may be in use by another app. Use the buttons or try again.');
    }
  }
  onMount(() => {
    const hide = () => { if (document.hidden) stop('Camera stopped because the page is hidden. Enable it again when ready.'); };
    const leave = () => stop();
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', leave);
    return () => { stop(); document.removeEventListener('visibilitychange', hide); window.removeEventListener('pagehide', leave); };
  });
</script>

<section class="camera-control" aria-labelledby="camera-title">
  <div class="instructions">
    <h3 id="camera-title">Wave to compare rule days</h3>
    <p>Enable your camera, then wave in one of the three labeled zones for about one second. This changes the dashboard day and its linked map. Keep your body and background still; this detects motion, not finger counts.</p>
    <p class="privacy">Video stays in this browser. No recording, uploads or microphone. Camera stops when you leave this tab.</p>
    <div class="actions">
      {#if active || pending}<button type="button" onclick={() => stop()}>{pending ? 'Cancel camera' : 'Stop camera'}</button>
      {:else}<button type="button" onclick={start}>Enable camera</button>{/if}
      {#each [0, 1, 2, 3] as day}<button type="button" aria-label={day ? `Camera alternative: Day ${day}` : 'Camera alternative: All days'} aria-pressed={selectedDay === day} onclick={() => onselect(day)}>{day ? `Day ${day}` : 'All days'}</button>{/each}
    </div>
    <p role="status">{status}</p>
  </div>
  <div class="preview" class:off={!active}>
    <video bind:this={video} muted playsinline aria-label="Mirrored local camera preview"></video>
    <div class="zones" aria-hidden="true">{#each [1,2,3] as day}<div class:detecting={candidate === day} class:selected={selectedDay === day}><span>Day {day}</span><i style:width={`${candidate === day ? progress * 100 : 0}%`}></i></div>{/each}</div>
    {#if !active}<span class="off-label">{pending ? 'Waiting for camera…' : 'Camera off'}</span>{/if}
  </div>
</section>
<style>
  .camera-control{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:24px;padding:20px;margin:16px 0;background:#f1f6fa;border:1px solid #bdcedd;border-radius:10px;color:#173449}
  h3{margin:0 0 8px;font-size:19px}p{font-size:14px;line-height:1.6;margin:8px 0}.privacy{color:#445e73;font-size:12px}.actions{display:flex;flex-wrap:wrap;gap:7px}button{background:white;border:1px solid #819bb1;border-radius:5px;padding:9px;color:#173449;cursor:pointer}button[aria-pressed=true]{background:#174b75;color:white}button:focus-visible{outline:3px solid #a8343e;outline-offset:3px}
  .preview{position:relative;aspect-ratio:4/3;align-self:center;background:#10263a;border-radius:8px;overflow:hidden}video{width:100%;height:100%;object-fit:fill;transform:scaleX(-1)}.zones{position:absolute;inset:15% 0;display:grid;grid-template-columns:repeat(3,1fr)}.zones>div{position:relative;border:1px dashed white;text-align:center}.zones span{display:inline-block;background:#10263a;color:white;padding:5px;font-size:13px}.zones .selected span{background:#a8343e}.zones .detecting{background:#ffffff33;border:3px solid #fff}.zones i{position:absolute;bottom:0;left:0;height:7px;background:#fff}.off .zones>div{border-color:#9bb1c4}.off-label{position:absolute;top:50%;left:0;right:0;text-align:center;color:white;background:#10263a;padding:8px}
  @media(max-width:760px){.camera-control{grid-template-columns:1fr}.preview{width:min(100%,360px);justify-self:center}}
</style>
