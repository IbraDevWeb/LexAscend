import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
const rows=[
  '##......',
  '##......',
  '##....##',
  '##...##.',
  '##..##..',
  '##.##...',
  '######..',
  '######..'
];
// Retain the existing SVG download kit and generate its matching PNG variants.
const rects=rows.flatMap((row,y)=>[...row].map((cell,x)=>cell==='#'?'<rect x="'+(16+x*8)+'" y="'+(16+y*8)+'" width="8" height="8" fill="'+'#F6F5F0'+'"/>':'')).join('');
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96"><rect width="96" height="96" fill="#273D99"/>'+rects+'</svg>\n';
writeFileSync('public/icon.svg',svg);
// PNG encoder, so regenerating the icons has no system dependency.
function chunk(type,data) {
  const name=Buffer.from(type), bytes=Buffer.concat([name,data]);
  let crc=0xffffffff;
  for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
  const len=Buffer.alloc(4), checksum=Buffer.alloc(4);len.writeUInt32BE(data.length);checksum.writeUInt32BE((crc^0xffffffff)>>>0);
  return Buffer.concat([len,bytes,checksum]);
}
for(const size of [192,512]){
  const raw=Buffer.alloc(size*(size*3+1));
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const gx=Math.floor((x*96/size-16)/8), gy=Math.floor((y*96/size-16)/8);
    const color=rows[gy]?.[gx]==='#'?[246,245,240]:[39,61,153];
    const off=y*(size*3+1)+1+x*3; raw.set(color,off);
  }
  const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=2;
  writeFileSync('public/icon-'+size+'.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
}
