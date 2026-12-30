// Display preference is local to the device, independent of earned themes.
export const APPEARANCE_KEY='lexascend_appearance_v1';
export const APPEARANCE_OPTIONS=['light','dark','system'];
export const EDITION_COLORS={
 oxford:'#f6f5f0',lincoln:'#f4f0e8',slate:'#f1f3f6',goldseal:'#f9f6ee',
 night:'#161917','edition-night':'#17191e'
};
export const isAppearancePreference=value=>APPEARANCE_OPTIONS.includes(value);
export function resolveAppearance(selected,preference,systemDark=false){
 const theme=Object.hasOwn(EDITION_COLORS,selected)&&selected!=='edition-night'?selected:'oxford';
 // Respect the original nocturnal collection theme when migrating an old profile.
 const mode=isAppearancePreference(preference)?preference:theme==='night'?'dark':'system';
 const dark=mode==='dark'||(mode==='system'&&systemDark);
 const effective=dark?(theme==='night'?'night':'edition-night'):(theme==='night'?'oxford':theme);
 return {mode,dark,theme:effective,color:EDITION_COLORS[effective]};
}
