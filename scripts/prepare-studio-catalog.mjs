import {fixedAudioCatalog} from '../src/data/audio-catalog.js';
import {STUDIO_REVISION,studioChunks} from '../src/services/kokoro-library-policy.js';
import {createHash} from 'node:crypto';
import {writeFile,rename} from 'node:fs/promises';
const rows=fixedAudioCatalog(),segments=[...new Set(rows.flatMap(r=>studioChunks(r.text)))];
const value={revision:STUDIO_REVISION,texts:rows.length,segments:segments.length,digest:createHash('sha256').update(JSON.stringify({revision:STUDIO_REVISION,segments})).digest('hex')};
const p='src/data/kokoro-offline-catalog.json';await writeFile(p+'.tmp',JSON.stringify(value));await rename(p+'.tmp',p);
console.log('Studio catalogue:',value.texts,'texts;',value.segments,'segments per voice');
