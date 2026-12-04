import React,{useState} from 'react';
import {FlatList,Keyboard,Pressable,Text,View} from 'react-native';
import {C,s,Icon,Sheet,Field} from './ui';
import {currencies,currencyRegions,type CurrencyOption} from './currencies.cjs';
import {direction,t,localizedName} from './i18n';

function normalize(value:string){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}

function CurrencyRow({option}:{option:CurrencyOption}){
 return <>
  <Text importantForAccessibility="no" style={{fontSize:26}}>{option.flag}</Text>
  <View style={{flex:1,minWidth:0}}>
   <Text style={[s.text,{fontWeight:'700'}]}>{localizedName('region',option.regionCode,option.region)}</Text>
   <Text style={[s.muted,{marginTop:4}]}>{option.symbol} · {option.code} · {localizedName('currency',option.code,option.name)}</Text>
  </View>
 </>;
}

type Props={value:string;onChange:(code:string)=>void;disabled?:boolean;label?:string;exclude?:string};
export function CurrencyPicker({value,onChange,disabled=false,label='Choose your currency',exclude}:Props){
 const [open,setOpen]=useState(false);
 const [query,setQuery]=useState('');
 const selected=currencies.find(option=>option.code===value);
 const search=normalize(query.trim());
 const matches=currencies.filter(option=>option.code!==exclude&&(!search||[
  option.code,option.symbol,option.name,localizedName('currency',option.code,option.name),
  ...[option.regionCode,...option.territories].flatMap(code=>[currencyRegions[code],localizedName('region',code,currencyRegions[code])]),
 ].some(value=>normalize(value).includes(search))));
 const row={minHeight:66,padding:14,borderWidth:1,borderRadius:14,borderColor:C.line};
 return <>
  <Text style={s.label}>{t(label)}</Text>
  <Pressable accessibilityRole="combobox" accessibilityLabel={selected?`${t(label)}, ${localizedName('region',selected.regionCode,selected.region)}, ${selected.code}`:t(label)} accessibilityState={{expanded:open,disabled}} disabled={disabled} onPress={()=>{Keyboard.dismiss();setQuery('');setOpen(true);}} style={[s.row,row,{backgroundColor:C.surface}]}>
   {selected?<CurrencyRow option={selected}/>:<Text style={s.text}>{t('Select a currency')}</Text>}
   <View style={{transform:[{rotate:direction()==='rtl'?'-90deg':'90deg'}]}}><Icon name="next" color={C.muted}/></View>
  </Pressable>
  <Sheet virtualized visible={open} title={t(label)} onClose={()=>setOpen(false)}>
   <Field label={t('Search currencies')} value={query} onChangeText={setQuery} placeholder={t('Country, currency name, code or symbol')}/>
   <FlatList data={matches} keyExtractor={option=>option.code}
    keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom:40}}
    ListEmptyComponent={<Text style={s.muted}>{t('No currencies match your search.')}</Text>}
    renderItem={({item:option})=><Pressable accessibilityRole="radio" accessibilityLabel={`${localizedName('region',option.regionCode,option.region)}, ${option.code}`} accessibilityState={{checked:option.code===value}} onPress={()=>{Keyboard.dismiss();setOpen(false);if(option.code!==value)onChange(option.code);}} style={[s.row,row,{marginBottom:10,backgroundColor:option.code===value?C.tealLight:C.surface}]}>
     <CurrencyRow option={option}/>
     {option.code===value&&<Icon name="check" color={C.teal}/>}
    </Pressable>}/>
  </Sheet>
 </>;
}
