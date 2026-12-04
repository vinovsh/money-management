import React,{useEffect,useState} from 'react';
import {Text,View} from 'react-native';
import RNFS from 'react-native-fs';
import {CurrencyPicker} from './CurrencyPicker';
import {useDialog} from './Dialog';
import {formatMoney} from './domain.cjs';
import {convertAmount,validateRate,type ReferenceRate} from './exchange.cjs';
import {t} from './i18n';
import {Btn,C,Card,Field,Section,s} from './ui';

type SavedConversion={
 from:string; to:string; amount:string; result:number; rate:string|number;
 rateDate?:string; savedAt:string;
};
const path=RNFS.DocumentDirectoryPath+'/conversion-history.json';
const endpoint='https://api.frankfurter.dev/v2/rate/';
const historyLimit=30;
const rateCache=new Map<string,ReferenceRate>();

export function Converter({currency}:{currency:string}){
 const showDialog=useDialog();
 const [from,setFrom]=useState(currency);
 const [to,setTo]=useState(currency==='USD'?'EUR':'USD');
 const [amount,setAmount]=useState('');
 const [manual,setManual]=useState(false);
 const [manualRate,setManualRate]=useState('');
 const [request,setRequest]=useState(0);
 const [status,setStatus]=useState<{key:string;request:number;error?:string;rate?:ReferenceRate}>();
 const [history,setHistory]=useState<SavedConversion[]>([]);
 const [showHistory,setShowHistory]=useState(false);
 const [saving,setSaving]=useState(false);
 const key=from+'/'+to;
 const current=status?.key===key&&status.request===request?status:undefined;
 const published=current?.rate??rateCache.get(key);
 const rate=manual?manualRate:published?.rate;
 const result=rate===undefined?null:convertAmount(amount,from,to,rate);

 useEffect(()=>{
  let active=true;
  RNFS.readFile(path,'utf8').then(value=>{
   const parsed=JSON.parse(value);
   if(active&&Array.isArray(parsed))setHistory(parsed.slice(0,historyLimit));
  }).catch(()=>{});
  return()=>{active=false;};
 },[]);

 useEffect(()=>{
  let active=true;
  const controller=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),10000);
  async function refresh(){
   try{
    const response=await fetch(endpoint+key,{signal:controller.signal});
    if(response.status===404||response.status===422){
     if(active)setStatus({key,request,error:'No published rate for this currency pair.'});
     return;
    }
    if(!response.ok)throw new Error('Rate request failed');
    const rate=validateRate(await response.json(),from,to);
    if(!rate)throw new Error('Invalid reference rate');
    if(active){
     rateCache.set(key,rate);
     setStatus({key,request,rate});
    }
   }catch{
    if(active)setStatus({key,request,error:'Unable to refresh rates. Check your connection and try again.'});
   }finally{clearTimeout(timeout);}
  }
  void refresh();
  return()=>{active=false;clearTimeout(timeout);controller.abort();};
 },[key,from,to,request]);

 function resetManual(){setManual(false);setManualRate('');}
 async function save(){
  if(rate===undefined||result===null||saving)return;
  setSaving(true);
  try{
   const next=[{from,to,amount,result,rate,rateDate:manual?undefined:published?.date,savedAt:new Date().toISOString()},...history].slice(0,historyLimit);
   await RNFS.writeFile(path+'.tmp',JSON.stringify(next),'utf8');
   await RNFS.moveFile(path+'.tmp',path);
   setHistory(next);
   showDialog(t('Conversion saved'),t('You can find this estimate in saved conversions.'));
  }catch{showDialog(t('Unable to save conversion'),t('Try again.'));}
  finally{setSaving(false);}
 }

 return <>
  <Section title={t('Conversion estimate')}/>
  <Card>
   <Field label={t('Amount in {currency}',{currency:from})} value={amount} onChangeText={setAmount} keyboardType="decimal-pad"/>
   <CurrencyPicker label="From currency" value={from} onChange={value=>{setFrom(value);resetManual();}} exclude={to}/>
   <Btn secondary title={t('Swap currencies')} onPress={()=>{setFrom(to);setTo(from);resetManual();}}/>
   <CurrencyPicker label="Target currency" value={to} onChange={value=>{setTo(value);resetManual();}} exclude={from}/>
  </Card>
  <Card>
   <Text style={s.muted}>{t('Converted amount · {currency}',{currency:to})}</Text>
   <Text accessibilityLiveRegion="polite" style={[s.amount,{marginTop:8,color:C.teal}]}>{result===null?'—':formatMoney(result,to)}</Text>
  </Card>
  <Card>
   {!current&&<Text accessibilityLiveRegion="polite" style={s.muted}>{t('Checking for the latest rate…')}</Text>}
   {current?.error&&<Text accessibilityLiveRegion="polite" style={[s.muted,{marginBottom:10}]}>{t(current.error)}</Text>}
   {!manual&&published&&<>
    <Text style={s.section}>{t('1 {currency} = {rate} {target}',{currency:from,rate:published.rate,target:to})}</Text>
    <Text style={[s.muted,{marginTop:8}]}>{t(current?.rate?'Daily reference rate':'Last fetched rate')}</Text>
    <Text style={[s.muted,{marginTop:8}]}>{t('Rate date: {date} · Frankfurter',{date:published.date})}</Text>
    <Text style={[s.muted,{marginTop:8,lineHeight:21}]}>{t('Latest published reference rates may be from an earlier business day. Banks and exchange services may apply different rates and fees.')}</Text>
   </>}
   {manual&&<Field label={t('Manual rate · 1 {currency} in {target}',{currency:from,target:to})} value={manualRate} onChangeText={setManualRate} keyboardType="decimal-pad"/>}
   {(manual||current?.error)&&<Btn secondary title={t(manual?'Use published rate':'Enter rate manually')} onPress={()=>setManual(!manual)}/>}
   <Btn title={t('Refresh rates')} disabled={!current} onPress={()=>{resetManual();setRequest(request+1);}}/>
   <Btn secondary title={t('Save conversion')} disabled={result===null||saving} onPress={save}/>
   <Btn secondary title={t('About the rate source')} onPress={()=>showDialog(t('About the rate source'),t('Frankfurter provides daily reference rates from central banks and official institutions. Publication schedules and currency coverage vary. This calculator saves estimates separately from your ledger.'))}/>
   <Btn secondary title={t(showHistory?'Hide saved conversions':'Saved conversions')} onPress={()=>setShowHistory(!showHistory)}/>
  </Card>
  {showHistory&&<Card>
   {!history.length&&<Text style={s.muted}>{t('No saved conversions yet.')}</Text>}
   {history.map(item=><View key={item.savedAt} style={{marginBottom:12}}>
    <Text style={s.text}>{item.amount} {item.from} → {formatMoney(item.result,item.to)}</Text>
    <Text style={s.muted}>{item.rateDate?item.rateDate+' · Frankfurter':t('Manual rate')} · {t('Rate: {rate}',{rate:item.rate})}</Text>
   </View>)}
  </Card>}
 </>;
}
