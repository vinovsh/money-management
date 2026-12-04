export type ReferenceRate={base:string;quote:string;date:string;rate:number};
export function validateRate(value:unknown,from:string,to:string):ReferenceRate|null;
export function convertAmount(amount:string,from:string,to:string,rate:number|string):number|null;
