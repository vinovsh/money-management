import React,{useEffect,useState} from 'react';
import {Keyboard,Pressable,Text,TextInput,View} from 'react-native';
import RNFS from 'react-native-fs';
import {CurrencyPicker} from './CurrencyPicker';
import {useDialog} from './Dialog';
import {formatMoney} from './domain.cjs';
import {convertAmount,validateRate,type ReferenceRate} from './exchange.cjs';
import {dateLocale,t} from './i18n';
import {Btn,C,Card,Field,Icon,Section,s} from './ui';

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

 const rateDate=published&&new Date(published.date+'T00:00:00Z').toLocaleDateString(dateLocale(),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
 const rateDescription=t('Latest published reference rates may be from an earlier business day. Banks and exchange services may apply different rates and fees.');
 const refreshRates=()=>{Keyboard.dismiss();resetManual();setRequest(value=>value+1);};
 function showRateSource(){
  showDialog(t('About the rate source'),t('Frankfurter provides daily reference rates from central banks and official institutions. Publication schedules and currency coverage vary. This calculator saves estimates separately from your ledger.')+'\n\n'+rateDescription);
 }
 const line={flex:1,height:1,backgroundColor:C.line};
 const amountColumn={flex:1,minWidth:0};
 const pickerColumn={width:'45%' as const};
 const actionStyle={flex:1,minHeight:46,flexDirection:'row' as const,justifyContent:'center' as const,alignItems:'center' as const,gap:7,paddingHorizontal:8,paddingVertical:9,borderWidth:1,borderColor:C.line,borderRadius:12};
 const canSave=result!==null&&!saving;

 return <>
  <Section title={t('Conversion estimate')}/>
  <Card style={{padding:16}}>
   <View style={s.row}>
    <View style={amountColumn}>
     <Text style={s.muted}>{t('You enter')}</Text>
     <TextInput accessibilityLabel={t('Amount in {currency}',{currency:from})} value={amount} onChangeText={setAmount}
      keyboardType="decimal-pad" placeholder="0" placeholderTextColor={C.muted} maxLength={36}
      style={{color:C.ink,fontSize:32,fontWeight:'800',fontVariant:['tabular-nums'],padding:0,minHeight:48}}/>
    </View>
    <View style={pickerColumn}><CurrencyPicker compact label="From currency" value={from} onChange={value=>{setFrom(value);resetManual();}} exclude={to}/></View>
   </View>
   <View style={[s.row,{marginVertical:12,gap:9}]}>
    <View style={line}/>
    <Pressable accessibilityRole="button" accessibilityLabel={t('Swap currencies')}
     style={({pressed})=>[{width:44,height:44,borderRadius:22,backgroundColor:C.teal,alignItems:'center',justifyContent:'center'},pressed&&{opacity:.72}]}
     onPress={()=>{Keyboard.dismiss();setFrom(to);setTo(from);resetManual();}}>
     <Icon name="swapVertical" color="white"/>
    </Pressable>
    <View style={line}/>
   </View>
   <View style={s.row}>
    <View style={amountColumn}>
     <Text style={s.muted}>{t('Converted amount')}</Text>
     <Text accessibilityLiveRegion="polite" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.45}
      style={[s.amount,{fontSize:34,color:C.accentText,marginTop:5,fontVariant:['tabular-nums']}]}>
      {result===null?'—':formatMoney(result,to)}
     </Text>
    </View>
    <View style={pickerColumn}><CurrencyPicker compact label="Target currency" value={to} onChange={value=>{setTo(value);resetManual();}} exclude={from}/></View>
   </View>
  </Card>
  <Card style={{padding:12}}>
   <View style={s.row}>
    <View style={{flex:1}} accessibilityLiveRegion="polite">
     {manual?<Text style={s.section}>{t('Manual rate')}</Text>:published?<>
      <Text style={s.section}>{t('1 {currency} = {rate} {target}',{currency:from,rate:published.rate,target:to})}</Text>
      <Text style={[s.muted,{marginTop:4}]}>{rateDate+' · Frankfurter'}</Text>
      {current?.error&&<Text style={[s.muted,{marginTop:4}]}>{t('Last fetched rate')}</Text>}
     </>:<Text style={s.muted}>{t(current?.error||'Checking for the latest rate…')}</Text>}
     {published&&current?.error&&!manual&&<Text style={[s.muted,{marginTop:4}]}>{t(current.error)}</Text>}
    </View>
    <Pressable accessibilityRole="button" accessibilityLabel={t('Refresh rates')} accessibilityState={{disabled:!current}}
     disabled={!current} onPress={refreshRates}
     style={({pressed})=>[s.iconBox,{width:44,height:44,backgroundColor:C.bg,opacity:!current||pressed ? .55 : 1}]}>
     <Icon name="refresh" size={20} color={C.accentText}/>
    </Pressable>
   </View>
   {manual&&<View style={{marginTop:12}}><Field label={t('Manual rate · 1 {currency} in {target}',{currency:from,target:to})} value={manualRate} onChangeText={setManualRate} keyboardType="decimal-pad"/></View>}
   {(manual||current?.error)&&<View style={{marginTop:10}}><Btn secondary title={t(manual?'Use published rate':'Enter rate manually')} onPress={()=>setManual(!manual)}/></View>}
  </Card>
  <View style={[s.row,{alignItems:'stretch'}]}>
   <Pressable accessibilityRole="button" accessibilityState={{disabled:!canSave}} disabled={!canSave} onPress={save}
    style={({pressed})=>[actionStyle,(!canSave||pressed)&&{opacity:.5}]}>
    <Icon name="bookmark" size={18}/><Text style={[s.text,{fontSize:13,flexShrink:1,textAlign:'center'}]}>{t('Save conversion')}</Text>
   </Pressable>
   <Pressable accessibilityRole="button" accessibilityLabel={t('Rate source')} onPress={showRateSource}
    style={({pressed})=>[actionStyle,pressed&&{opacity:.65}]}>
    <Icon name="external" size={18}/><Text style={[s.text,{fontSize:13,flexShrink:1,textAlign:'center'}]}>{t('Rate source')}</Text>
   </Pressable>
  </View>
  <Pressable accessibilityRole="button" accessibilityState={{expanded:showHistory}} onPress={()=>setShowHistory(!showHistory)}
   style={[s.row,{minHeight:48,paddingHorizontal:4,marginVertical:4}]}>
   <Text style={[s.text,{fontSize:13,color:C.accentText,flex:1}]}>{t(showHistory?'Hide saved conversions':'Saved conversions')}</Text>
   <View style={{transform:[{rotate:showHistory?'-90deg':'90deg'}]}}><Icon name="next" size={16} color={C.accentText}/></View>
  </Pressable>
  {showHistory&&<Card>
   {!history.length&&<Text style={s.muted}>{t('No saved conversions yet.')}</Text>}
   {history.map(item=><View key={item.savedAt} style={{marginBottom:12}}>
    <Text style={s.text}>{item.amount} {item.from} → {formatMoney(item.result,item.to)}</Text>
    <Text style={s.muted}>{item.rateDate?item.rateDate+' · Frankfurter':t('Manual rate')} · {t('Rate: {rate}',{rate:item.rate})}</Text>
   </View>)}
  </Card>}
 </>;
}
