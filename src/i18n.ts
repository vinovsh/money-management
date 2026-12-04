import RNFS from 'react-native-fs';
import messages from './messages.json';

export type Language='en'|'ta'|'hi';
export const languages=[
 {code:'en',name:'English'},
 {code:'ta',name:'தமிழ்'},
 {code:'hi',name:'हिन्दी'},
] as const;

const preferencePath=RNFS.DocumentDirectoryPath+'/app-language.txt';
const catalog:Record<string,string[]>=messages;
let currentLanguage:Language='en';
const regionFormatters=new Map<Language,Intl.DisplayNames>();
function supported(value:string):value is Language{return value==='en'||value==='ta'||value==='hi';}
export async function loadLanguage():Promise<Language>{
 try{
  const value=(await RNFS.readFile(preferencePath,'utf8')).trim();
  return supported(value)?value:'en';
 }catch{return 'en';}
}
export async function saveLanguage(value:Language){
 const temp=preferencePath+'.tmp';
 await RNFS.writeFile(temp,value,'utf8');
 await RNFS.moveFile(temp,preferencePath);
}
export function setLanguage(value:Language){currentLanguage=value;}
export function t(message:string,values?:Record<string,string|number>){
 const text=currentLanguage==='en'?message:catalog[message]?.[currentLanguage==='ta'?0:1]||message;
 return values?text.replace(/\{(\w+)\}/g,(token,name)=>Object.prototype.hasOwnProperty.call(values,name)?String(values[name]):token):text;
}
export function dateLocale(fallback='en-IN'){
 return currentLanguage==='en'?fallback:currentLanguage==='ta'?'ta-IN':'hi-IN';
}
export function regionName(region:string,flag:string){
 if(currentLanguage==='en')return region;
 try{
  let formatter=regionFormatters.get(currentLanguage);
  if(!formatter){formatter=new Intl.DisplayNames([currentLanguage],{type:'region',fallback:'none'});regionFormatters.set(currentLanguage,formatter);}
  const code=Array.from(flag,letter=>String.fromCharCode(65+letter.codePointAt(0)!-0x1f1e6)).join('');
  return formatter.of(code)||t(region);
 }catch{return t(region);}
}
