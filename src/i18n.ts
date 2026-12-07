import RNFS from 'react-native-fs';
import messages from './messages.json';
import globalMessages from './global-messages.json';
import currencyNames from './currency-localized-names.json';

export const languages=[
 {code:'en',name:'English'},
 {code:'es',name:'Español'},
 {code:'fr',name:'Français'},
 {code:'pt-BR',name:'Português (Brasil)'},
 {code:'de',name:'Deutsch'},
 {code:'ar',name:'العربية'},
 {code:'id',name:'Bahasa Indonesia'},
 {code:'ja',name:'日本語'},
 {code:'zh-CN',name:'简体中文'},
 {code:'ta',name:'தமிழ்'},
 {code:'hi',name:'हिन्दी'},
] as const;
export type Language=typeof languages[number]['code'];

const preferencePath=RNFS.DocumentDirectoryPath+'/app-language.txt';
const legacy:Record<string,string[]>=messages;
const global:Record<string,string[]>=globalMessages;
let currentLanguage:Language='en';
const localizedCurrencyNames:Record<string,Record<string,Record<string,string>>>=currencyNames;
function supported(value:string):value is Language{return languages.some(language=>language.code===value);}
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
export function direction(){return currentLanguage==='ar'?'rtl':'ltr';}
export function t(message:string,values?:Record<string,string|number>){
 const index=languages.findIndex(language=>language.code===currentLanguage);
 const translation=index===0?message:index>=9?(global[message]?.[index-1]||legacy[message]?.[index-9]):global[message]?.[index-1];
 const text=translation||message;
 return values?text.replace(/\{(\w+)\}/g,(token,name)=>Object.prototype.hasOwnProperty.call(values,name)?String(values[name]):token):text;
}
export function dateLocale(fallback='en-IN'){
 return currentLanguage==='en'?fallback:currentLanguage;
}
export function localizedName(type:'region'|'currency',code:string,fallback:string){
 if(currentLanguage==='en'&&type==='region')return fallback;
 return localizedCurrencyNames[currentLanguage]?.[type]?.[code]||t(fallback);
}
