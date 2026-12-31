import {KOKORO_DEFAULTS,KOKORO_REVISION,splitKokoroText} from './kokoro-policy.js';
export const STUDIO_VOICES=Object.freeze(Object.values(KOKORO_DEFAULTS));
export const STUDIO_REVISION=KOKORO_REVISION+'-segments-150-mp3-48k-v1';
export const STUDIO_SEGMENT_LIMIT=150;
export const studioChunks=text=>splitKokoroText(text,STUDIO_SEGMENT_LIMIT);
export function bankPattern(voice){return STUDIO_VOICES.includes(voice)?new RegExp('^'+voice+'-[0-9a-f]{24}\\.mp3$'):null;}
export function validStudioEntry(entry,voice){
 return Array.isArray(entry)&&entry.length===3&&typeof entry[0]==='string'&&!!bankPattern(voice)?.test(entry[0])&&Number.isSafeInteger(entry[1])&&entry[1]>=0&&Number.isSafeInteger(entry[2])&&entry[2]>45&&entry[1]+entry[2]<=600000;
}
