import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=new URL('../',import.meta.url);
const receipt=JSON.parse(readFileSync(new URL('config/data-release.json',root),'utf8'));
for(const [kind,files] of Object.entries({inputs:receipt.inputs,generators:receipt.generators,outputs:receipt.outputs})){
 for(const [file,expected] of Object.entries(files)){
  const path=new URL(file,root);
  if(!existsSync(path))throw Error(`Missing ${kind}: ${file}. Run the offline data pipeline.`);
  const actual=createHash('sha256').update(readFileSync(path,'utf8').replace(/\r\n/g,'\n')).digest('hex');
  if(actual!==expected)throw Error(`Stale ${kind}: ${file}. Review inputs and run python scripts/data_pipeline.py build.`);
 }
}
console.log('PASS: locked sources, generators and main/3D outputs match the verified data release.');
