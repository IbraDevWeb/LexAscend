// Memory and persistent audio have different lifetimes. Store Blobs (not
// object URLs) here; the player owns and revokes each playback URL.
export class AudioBlobCache {
 constructor({maxEntries=36,maxBytes=24*1024*1024}={}){
  this.entries=new Map();this.bytes=0;this.maxEntries=maxEntries;this.maxBytes=maxBytes;
 }
 get(key){
  const blob=this.entries.get(key);
  if(blob){this.entries.delete(key);this.entries.set(key,blob);}
  return blob??null;
 }
 set(key,blob){
  if(!(blob instanceof Blob)||blob.size<=0)return;
  const old=this.entries.get(key);
  if(old){this.bytes-=old.size;this.entries.delete(key);}
  if(blob.size>this.maxBytes||this.maxEntries<=0)return;
  this.entries.set(key,blob);this.bytes+=blob.size;
  while(this.entries.size>this.maxEntries||this.bytes>this.maxBytes){
   const first=this.entries.keys().next().value;
   this.bytes-=this.entries.get(first).size;this.entries.delete(first);
  }
 }
 get size(){return this.entries.size;}
}
