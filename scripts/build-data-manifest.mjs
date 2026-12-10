import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {DATA_FILES,validateBundle} from '../src/lib/dataContract.mjs';
const root=new URL('../static/data/',import.meta.url);
const data={},files={};
for(const file of DATA_FILES){const bytes=await readFile(new URL(file,root));data[file]=JSON.parse(bytes.toString('utf8'));files[file]={sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.length};}
validateBundle(data);
const release=createHash('sha256').update(DATA_FILES.map(file=>`${file}:${files[file].sha256}`).join('\n')).digest('hex');
await writeFile(new URL('dataset-manifest.json',root),JSON.stringify({schemaVersion:1,release,files},null,2)+'\n');
console.log(`Validated dataset release ${release.slice(0,12)} (${DATA_FILES.length} files).`);
