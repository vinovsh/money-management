// Current tender, minor units and territories from SIX ISO 4217 (2026-09-17)
// and Unicode CLDR 48 currencyData (Unicode License v3).
const catalog=require('./currency-catalog.json');
const currencyRegions=require('./currency-regions.json');
const currencies=Object.entries(catalog).map(([code,[digits,name,regionCode,symbol,...territories]])=>{
 const flag=String.fromCodePoint(...Array.from(regionCode,letter=>0x1f1e6+letter.charCodeAt(0)-65));
 const region=currencyRegions[regionCode];
 return {code,digits,name,flag,region,regionCode,territories,symbol};
});
function isSupportedCurrency(code){return typeof code==='string'&&Object.prototype.hasOwnProperty.call(catalog,code);}
function minorDigits(code){return isSupportedCurrency(code)?catalog[code][0]:2;}
module.exports={currencies,isSupportedCurrency,minorDigits,currencyRegions};
