export type CurrencyOption={
 code:string; digits:number; name:string; flag:string; region:string;
 regionCode:string; territories:string[]; symbol:string;
};
export const currencies:ReadonlyArray<CurrencyOption>;
export function isSupportedCurrency(code:unknown):code is string;
export function minorDigits(code:string):number;
export const currencyRegions:Readonly<Record<string,string>>;
