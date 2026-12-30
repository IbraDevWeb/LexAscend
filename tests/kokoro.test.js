import {test} from 'node:test';
import assert from 'node:assert/strict';
import { KOKORO_VOICES,kokoroMode,kokoroVoiceFor,kokoroRegion,splitKokoroText,samplesToWav,readAudioPreferences } from '../src/services/kokoro-policy.js';
import { voiceChoices,preferredVoice } from '../src/services/voice-policy.js';
test('Kokoro: 28 voix anglaises, groupes UK et US sans accents fictifs',()=>{
 assert.equal(KOKORO_VOICES.length,28);assert.equal(KOKORO_VOICES.filter(v=>v.region==='GB').length,8);assert.equal(KOKORO_VOICES.filter(v=>v.region==='US').length,20);
 assert.equal(kokoroMode('kokoro-bf_emma'),'bf_emma');assert.equal(kokoroMode('kokoro-IE'),null);assert.equal(kokoroRegion('af_heart'),'US');assert.throws(()=>kokoroVoiceFor('af_heart','GB'));assert.throws(()=>kokoroVoiceFor(null,'IE'));
 assert.equal(preferredVoice(voiceChoices([],false,{},true),'auto','UK'),'kokoro-bf_emma');assert.equal(preferredVoice(voiceChoices([],false,{},true),'auto','US'),'kokoro-af_heart');assert.equal(preferredVoice(voiceChoices([],true,{},true),'gemini-IE'),'gemini-IE');
});
test('Kokoro: passages longs découpés sans supprimer de caractères',()=>{
 const s='The court considered the evidence. The claim was dismissed, with costs. '.repeat(60).trim();const parts=splitKokoroText(s);assert(parts.every(x=>x.length<=180));assert.equal(parts.join(' '),s);const word='a'.repeat(500);assert.equal(splitKokoroText(word).join(''),word);
});
test('Kokoro: WAV mono PCM 24 kHz avec toutes les parties ; refuse silence et NaN',async()=>{
 const b=samplesToWav([Float32Array.from([0,.5,-.5]),Float32Array.from([1,-1])]);assert.equal(b.type,'audio/wav');const a=new DataView(await b.arrayBuffer());assert.equal(a.getUint32(24,true),24000);assert.equal(a.getUint32(40,true),10);assert.equal(a.getInt16(50,true),32767);assert.throws(()=>samplesToWav([Float32Array.of(0)]));assert.throws(()=>samplesToWav([Float32Array.of(NaN)]));
});
