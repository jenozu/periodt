export const THEMES=['rose','midnight','sage'];
export const THEME_KEY='periodt-lab-theme';
export const normalizeTheme=value=>THEMES.includes(value)?value:'rose';
export function readTheme(storage){try{return normalizeTheme(storage.getItem(THEME_KEY));}catch{return 'rose';}}
export function writeTheme(storage,value){const theme=normalizeTheme(value);try{storage.setItem(THEME_KEY,theme);}catch{/* preference is nonessential */}return theme;}
