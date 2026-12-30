// Treat a phone whose browser renders a wide desktop viewport as a phone.
// No UA sniffing, no zoom lock. Only compensate an initial, clearly oversized
// layout viewport on a touch device. Preserve user pinch-to-zoom.
export const VIEWPORT_BREAKPOINTS=[360,365,380,480,520,540,560,620,640,660,760,767,768,780,850,899,900,1000,1024,1050,1100,1130,1180,1200,1280,1536];
export const COMPACT_MAX=899;
export function viewportPolicy({width,height,screenWidth,screenHeight,touch,initialScale=1}){
 const w=Number(width),h=Number(height),sw=Number(screenWidth),sh=Number(screenHeight);
 if(!(w>0&&h>0))return {width:0,height:0,zoom:1,compact:false,scaled:false,tokens:[]};
 // Some desktop-site configurations report a large screen size too. The
 // initial visual viewport scale is another indication, not a pinch listener.
 const smallScreen=sw>0&&sh>0&&Math.min(sw,sh)<=600;
 const initialLogical=initialScale>0&&initialScale<.8?w*initialScale:Infinity;
 const physicalWidth=w>h?Math.max(sw,sh):Math.min(sw,sh);
 const candidate=smallScreen?Math.min(physicalWidth,initialLogical):initialLogical;
 const scaled=!!touch&&candidate>=280&&candidate<=COMPACT_MAX&&(w/candidate>=1.25||(w>COMPACT_MAX&&w/candidate>=1.12));
 const logical=scaled?Math.round(candidate):w;
 const zoom=scaled?w/logical:1;
 return {width:logical,height:Math.round(h/zoom),zoom,scaled,compact:logical<=COMPACT_MAX,
  tokens:VIEWPORT_BREAKPOINTS.flatMap(n=>[...(logical<=n?['max-'+n]:[]),...(logical>=n?['min-'+n]:[])])};
}
export function widthQueryTokens(query){
 const parts=String(query).trim().split(/\s+and\s+/i);
 const matches=parts.map(p=>p.match(/^\(\s*(min|max)-width\s*:\s*(\d+)px\s*\)$/i));
 if(matches.some(m=>!m))return null;
 return matches.map(m=>m[1].toLowerCase()+'-'+Number(m[2]));
}

// Inputs are unscaled CSS layout dimensions relative to the positioned track.
// Clamp to its padding box, including the marker's 2px thickness.
export function tabMarkerGeometry({left,top,width,height,trackWidth,trackHeight}){
 if(![left,top,width,height,trackWidth,trackHeight].every(Number.isFinite)||
    width<=12||height<5||trackWidth<=0||trackHeight<5)return null;
 const x=Math.max(0,left+6),right=Math.min(trackWidth,left+width-6);
 const y=Math.min(trackHeight-2,top+height-2);
 if(right<=x||y<3)return null;
 return {x,y,width:right-x};
}
