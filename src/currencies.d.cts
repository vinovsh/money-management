export type CurrencyOption={code:string;flag:string;region:string;symbol:string};
export const currencies:ReadonlyArray<CurrencyOption>;
export function isSupportedCurrency(code:unknown):code is string;
