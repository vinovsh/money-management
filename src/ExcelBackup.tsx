import {t} from './i18n';
import {useDialog} from './Dialog';
import React from 'react';
import {Text} from 'react-native';
import {useApp} from './context';
import {Btn,Card,s} from './ui';
import * as Backup from './backup';
import * as Store from './store';

export function ExcelBackup(){const showDialog=useDialog();
 const {ledger,act,undo,busy,excelDraft,setExcelDraft}=useApp();
 const {currency,datasetId:ledgerId}=ledger.settings;
 const draft=excelDraft?.ledgerId===ledgerId&&excelDraft.currency===currency?excelDraft:null;
 const preview=draft?.preview??null;
 const status=draft?.status??'';
 async function save(){
  setExcelDraft(null);
  await act(async()=>{
   if(await Backup.exportExcel())setExcelDraft({ledgerId,currency,preview:null,status:t('Excel backup saved.')});
  });
 }
 async function pick(){
  setExcelDraft(null);
  await act(async()=>{
   const file=await Backup.importExcel();
   if(!file)return;
   if(file.data.settings.currency!==currency)throw new Error('Open the '+file.data.settings.currency+' ledger in Settings before importing this backup.');
   setExcelDraft({ledgerId,currency,preview:file,status:''});
  });
 }
 function confirm(){
  if(!preview)return;
  const selected=preview;
  showDialog(t('Replace {currency} ledger?',{currency}), t("Import replaces the records in this ledger with the records from the workbook."),[
   {text:'Cancel',style:'cancel'},
   {text:'Replace ledger',style:'destructive',onPress:async()=>{
    if(await act(async()=>{
     const current=await Store.loadLedger();
     if(current.settings.currency!==currency||current.settings.datasetId!==ledgerId)throw new Error('The active ledger changed. Open the workbook again.');
     await Backup.safetySnapshot();
     await Store.restore(selected);
    })){undo(null);setExcelDraft(null);showDialog(t("Import complete"),t('{currency} ledger restored.',{currency}));}
   }},
  ]);
 }
 return <Card>
  <Text accessibilityRole="header" style={s.section}>{t("Excel backup")}</Text>
  <Text style={[s.muted,{marginVertical:12,lineHeight:22}]}>{t('Save or restore the {currency} ledger as a Walletway .xlsx file. This file contains financial data and has no password protection.',{currency})}</Text>
  <Btn title={t("Export Excel backup")} icon="export" disabled={busy} onPress={save}/>
  <Btn title={t("Import Excel backup")} secondary disabled={busy} onPress={pick}/>
  {busy&&<Text accessibilityLiveRegion="polite" style={s.muted}>{t("Working…")}</Text>}
  {status!==''&&<Text accessibilityLiveRegion="polite" style={s.muted}>{status}</Text>}
  {preview&&<Card>
   <Text accessibilityRole="header" style={s.section}>{t("Import preview")}</Text>
   <Text style={[s.text,{marginVertical:12,lineHeight:23}]}>{currency} ledger · {preview.data.transactions.filter(t=>!t.deletedAt).length} transactions · {preview.data.accounts.length}{" "+t("accounts")}{'\n'}{t("Saved")+" "}{new Date(preview.createdAt).toLocaleString()}</Text>
   <Btn title={t("Review replacement")} danger disabled={busy} onPress={confirm}/>
   <Btn title={t("Cancel import")} secondary disabled={busy} onPress={()=>setExcelDraft(null)}/>
  </Card>}
 </Card>;
}
