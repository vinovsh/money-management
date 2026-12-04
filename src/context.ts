import type {Language} from './i18n';
import {createContext,useContext} from 'react';
import type {Ledger,Transaction,Snapshot} from './models';
export type ExcelDraft={ledgerId:string;currency:string;preview:Snapshot|null;status:string};
export type AppState={ledger:Ledger;busy:boolean;language:Language;changeLanguage:(value:Language)=>void;act:(operation:()=>Promise<unknown>)=>Promise<boolean>;add:()=>void;edit:(t:Transaction)=>void;page:(p:string)=>void;undo:(t:Transaction|null)=>void;excelDraft:ExcelDraft|null;setExcelDraft:(draft:ExcelDraft|null)=>void};
export const AppContext=createContext<AppState|null>(null);
export function useApp(){const c=useContext(AppContext);if(!c)throw new Error('App is still loading.');return c;}
