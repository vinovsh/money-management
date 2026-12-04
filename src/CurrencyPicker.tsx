import React,{useState} from 'react';
import {Keyboard,Pressable,Text,View} from 'react-native';
import {C,s,Icon,Sheet,Field} from './ui';
import {currencies,type CurrencyOption} from './currencies.cjs';
import {t,regionName} from './i18n';

function CurrencyRow({option}:{option:CurrencyOption}){
 return <>
  <Text importantForAccessibility="no" style={{fontSize:26}}>{option.flag}</Text>
  <View style={{flex:1,minWidth:0}}>
   <Text style={[s.text,{fontWeight:'700'}]}>{regionName(option.region,option.flag)}</Text>
   <Text style={[s.muted,{marginTop:4}]}>{option.symbol} {option.code}</Text>
  </View>
 </>;
}

type Props={value:string;onChange:(code:string)=>void;disabled?:boolean;label?:string;exclude?:string};
export function CurrencyPicker({value,onChange,disabled=false,label='Choose your currency',exclude}:Props){
 const [open,setOpen]=useState(false);
 const [query,setQuery]=useState('');
 const selected=currencies.find(option=>option.code===value);
 const search=query.trim().toLocaleLowerCase();
 const matches=currencies.filter(option=>option.code!==exclude&&
  [option.region,regionName(option.region,option.flag),option.code,option.symbol].some(value=>value.toLocaleLowerCase().includes(search)));
 const row={minHeight:66,padding:14,borderWidth:1,borderRadius:14,borderColor:C.line};
 return <>
  <Text style={s.label}>{t(label)}</Text>
  <Pressable accessibilityRole="combobox" accessibilityLabel={selected?`${t(label)}, ${regionName(selected.region,selected.flag)}, ${selected.code}`:t(label)} accessibilityState={{expanded:open,disabled}} disabled={disabled} onPress={()=>{Keyboard.dismiss();setQuery('');setOpen(true);}} style={[s.row,row,{backgroundColor:C.surface}]}>
   {selected?<CurrencyRow option={selected}/>:<Text style={s.text}>{t('Select a currency')}</Text>}
   <View style={{transform:[{rotate:'90deg'}]}}><Icon name="next" color={C.muted}/></View>
  </Pressable>
  <Sheet visible={open} title={t(label)} onClose={()=>setOpen(false)}>
   <Field label={t('Search currencies')} value={query} onChangeText={setQuery} placeholder={t('Country, currency code or symbol')}/>
   {matches.length===0&&<Text style={s.muted}>{t('No currencies match your search.')}</Text>}
   {matches.map(option=><Pressable key={option.code} accessibilityRole="radio" accessibilityLabel={`${regionName(option.region,option.flag)}, ${option.code}`} accessibilityState={{checked:option.code===value}} onPress={()=>{Keyboard.dismiss();setOpen(false);if(option.code!==value)onChange(option.code);}} style={[s.row,row,{marginBottom:10,backgroundColor:option.code===value?C.tealLight:C.surface}]}>
    <CurrencyRow option={option}/>
    {option.code===value&&<Icon name="check" color={C.teal}/>}
   </Pressable>)}
  </Sheet>
 </>;
}
