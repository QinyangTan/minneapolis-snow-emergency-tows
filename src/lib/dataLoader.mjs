import {MAIN_FILES,DATA_FILES,validateBundle,DataLoadError} from './dataContract.mjs';
async function hash(bytes){return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(x=>x.toString(16).padStart(2,'0')).join('');}
/** @param {string} base @param {{files?:string[],signal?:AbortSignal,timeoutMs?:number,fetcher?:typeof fetch}} options */
export async function loadDataset(base,{files=MAIN_FILES,signal,timeoutMs=15000,fetcher=fetch}={}){
 const controller=new AbortController();let expired=false;const abort=()=>controller.abort();signal?.addEventListener('abort',abort,{once:true});if(signal?.aborted)abort();
 const timer=setTimeout(()=>{expired=true;abort();},timeoutMs);
 async function read(file){try{const response=await fetcher(`${base}/data/${file}`,{signal:controller.signal,cache:'no-store'});if(!response.ok)throw new DataLoadError(response.status===404?'missing':'http',file,`HTTP ${response.status}`);const bytes=new Uint8Array(await response.arrayBuffer());let value;try{value=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{throw new DataLoadError('invalid',file,'Invalid JSON');}return {bytes,value};}catch(e){if(e instanceof DataLoadError)throw e;throw new DataLoadError(expired?'timeout':signal?.aborted?'cancelled':'network',file,'Download failed');}}
 try{
  const manifest=(await read('dataset-manifest.json')).value;
  if(manifest?.schemaVersion!==1||!manifest.files)throw new DataLoadError('incompatible','dataset-manifest.json','Invalid manifest');
  for(const f of DATA_FILES){const e=manifest.files[f];if(!e||!/^[a-f0-9]{64}$/.test(e.sha256)||!Number.isSafeInteger(e.bytes)||e.bytes<1)throw new DataLoadError('invalid','dataset-manifest.json','Missing manifest entry');}
  if(await hash(new TextEncoder().encode(DATA_FILES.map(f=>`${f}:${manifest.files[f].sha256}`).join('\n')))!==manifest.release)throw new DataLoadError('incompatible','dataset-manifest.json','Invalid release');
  const entries=await Promise.all(files.map(async f=>{const {bytes,value}=await read(f);const expected=manifest.files[f];if(!expected||bytes.length!==expected.bytes||await hash(bytes)!==expected.sha256)throw new DataLoadError('incompatible',f,'File fingerprint differs');return [f,value];}));
  const data=Object.fromEntries(entries);try{validateBundle(data);}catch(e){if(e instanceof DataLoadError)throw e;throw new DataLoadError('invalid','dataset','Incomplete data structure');}
  if(controller.signal.aborted)throw new DataLoadError(expired?'timeout':'cancelled','dataset','Cancelled');
  return {data,manifest};
 }catch(e){abort();throw e;}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}
}
export function dataErrorMessage(e){const labels={missing:'A required data file is missing.',invalid:'Data is damaged or contains invalid values.',incompatible:'Data files do not match the same verified release.',network:'Download failed. Check your connection.',timeout:'Data download timed out.',cancelled:'Data request cancelled.',http:'The server could not provide the data.'};return `${labels[e?.kind]||'Data could not be verified. Use HTTPS or localhost.'} (${e?.file||'dataset'})`;}
