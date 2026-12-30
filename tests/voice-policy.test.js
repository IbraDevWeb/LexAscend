import test from 'node:test';
import assert from 'node:assert/strict';
import {VOICE_PROFILES,voiceChoices,preferredVoice,buildTTSRequest,readTTSResponse,cloudRegion,studioRegion} from '../src/services/voice-policy.js';
import {selectRegionalVoice} from '../src/services/oral-learning.js';
import {GEMINI_TTS_MODEL} from '../src/config/settings.js';
test('Studio : cinq accents distincts, transcript exact et instructions structurées REST',()=>{
 const transcript='The firm asked for a glass of water.';
 const styles=[];
 for(const [region,p] of Object.entries(VOICE_PROFILES)){
  const request=buildTTSRequest(GEMINI_TTS_MODEL,transcript,p.voice,region);
  assert.equal(request.model,'gemini-3.8-flash-tts');
  assert.equal(request.input[0].content[0].text,transcript);
  assert.equal(request.input[0].content[0].annotations[0].type,'speech_metadata');
  assert.equal(request.generation_config.speech_config[0].voice,p.voice);
  assert.equal(request.response_format.type,'audio');
  styles.push(request.input[0].content[0].annotations[0].style);
  assert.equal(cloudRegion('gemini-'+region),region);
  assert.equal(studioRegion('studio-'+region),region);
 }
 assert.equal(new Set(styles).size,5);
 assert.equal(cloudRegion('gemini-FR'),null);
});
test('Voix : aucun accent matériel fictif, aucune sélection Flite automatique',()=>{
 const us={name:'US natural',lang:'en-US',localService:false},fr={name:'French',lang:'fr-FR'};
 let choices=voiceChoices([fr],false);
 assert.equal(preferredVoice(choices,'auto'),'');
 assert.equal(choices.filter(x=>x.group.startsWith('Voix')).length,0);
 assert.equal(choices.filter(x=>x.id.startsWith('gemini-')&&x.available).length,0);
 choices=voiceChoices([us,fr],true);
 assert.equal(preferredVoice(choices,'auto','US'),'gemini-US');
 assert.equal(preferredVoice(choices,'auto','UK'),'gemini-GB');
 assert.equal(preferredVoice(choices,'US'),'US');
 assert.equal(preferredVoice(choices,'IE'),'');
 assert.equal(preferredVoice(choices,'offline'),'offline');
 assert.equal(preferredVoice(voiceChoices([],false,{GB:true}),'auto'),'studio-GB');
 assert.equal(selectRegionalVoice([{name:'Basic',lang:'en-US',localService:true},us],'US'),us);
});
test('Studio : ne considère pas un flux manquant, partiel ou multiple comme réussi',()=>{
 const part={type:'audio',data:'AA==',mime_type:'audio/wav'};
 assert.deepEqual(readTTSResponse({status:'completed',steps:[{type:'model_output',content:[part]}]}),{data:'AA==',mimeType:'audio/wav'});
 assert.throws(()=>readTTSResponse({status:'failed',steps:[{type:'model_output',content:[part]}]}));
 assert.throws(()=>readTTSResponse({steps:[]}));
 assert.throws(()=>readTTSResponse({steps:[{type:'model_output',content:[part,part]}]}));
});
