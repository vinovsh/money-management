import React,{useMemo,useState} from 'react';
import {FlatList,Keyboard,Pressable,Text,View} from 'react-native';
import {C,s,Icon,Sheet,Field} from './ui';
import {currencies,currencyRegions,type CurrencyOption} from './currencies.cjs';
import {dateLocale,direction,t,localizedName} from './i18n';

function normalize(value:string){return value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}

function CurrencyRow({option}:{option:CurrencyOption}){
 return <>
  <Text importantForAccessibility="no" style={{fontSize:26}}>{option.flag}</Text>
  <View style={{flex:1,minWidth:0}}>
   <Text style={[s.text,{fontWeight:'700'}]}>{localizedName('currency',option.code,option.name)}</Text>
   <Text style={[s.muted,{marginTop:4}]}>{option.symbol} · {option.code}</Text>
  </View>
 </>;
}

type Props={value:string;onChange:(code:string)=>void;disabled?:boolean;label?:string;exclude?:string;compact?:boolean};
export function CurrencyPicker({value,onChange,disabled=false,label='Choose your currency',exclude,compact=false}:Props){
 const [open,setOpen]=useState(false);
 const [query,setQuery]=useState('');
 const selected=currencies.find(option=>option.code===value);
 const locale=dateLocale('en');
 const search=normalize(query.trim());
 const options=useMemo(()=>{
  if(!open)return [];
  const collator=new Intl.Collator(locale);
  return currencies.filter(option=>option.code!==exclude).map(option=>({
   option,name:localizedName('currency',option.code,option.name),
  })).sort((a,b)=>collator.compare(a.name,b.name)||a.option.code.localeCompare(b.option.code));
 },[open,exclude,locale]);
 const matches=options.filter(({option,name})=>!search||[
  option.code,option.symbol,option.name,name,
  ...[option.regionCode,...option.territories].flatMap(code=>[currencyRegions[code],localizedName('region',code,currencyRegions[code])]),
 ].some(value=>normalize(value).includes(search))).map(({option})=>option);
 const row={minHeight:66,padding:14,borderWidth:1,borderRadius:14,borderColor:C.line};
 return <>
  {!compact&&<Text style={s.label}>{t(label)}</Text>}
  <Pressable accessibilityRole="combobox" accessibilityLabel={selected?`${t(label)}, ${localizedName('currency',selected.code,selected.name)}, ${selected.code}`:t(label)} accessibilityState={{expanded:open,disabled}} disabled={disabled} onPress={()=>{Keyboard.dismiss();setQuery('');setOpen(true);}} style={[s.row,row,{backgroundColor:C.surface},compact&&{minHeight:52,paddingHorizontal:8,paddingVertical:6,gap:5}]}>
   {selected&&compact?<>
    <Text importantForAccessibility="no" style={{fontSize:19}}>{selected.flag}</Text>
    <View style={{flex:1,minWidth:0}}>
     <Text style={[s.text,{fontWeight:'800'}]}>{selected.code}</Text>
     <Text numberOfLines={1} style={[s.muted,{fontSize:11}]}>{localizedName('currency',selected.code,selected.name)}</Text>
    </View>
   </>:selected?<CurrencyRow option={selected}/>:<Text style={s.text}>{t('Select a currency')}</Text>}
   <View style={{transform:[{rotate:direction()==='rtl'?'-90deg':'90deg'}]}}><Icon name="next" size={compact?14:22} color={C.muted}/></View>
  </Pressable>
  <Sheet virtualized visible={open} title={t(label)} onClose={()=>setOpen(false)}>
   <Field label={t('Search currencies')} value={query} onChangeText={setQuery} placeholder={t('Country, currency name, code or symbol')}/>
   <FlatList data={matches} keyExtractor={option=>option.code}
    keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingBottom:20}}
    ListEmptyComponent={<Text style={s.muted}>{t('No currencies match your search.')}</Text>}
    renderItem={({item:option})=><Pressable accessibilityRole="radio" accessibilityLabel={`${localizedName('currency',option.code,option.name)}, ${option.code}`} accessibilityState={{checked:option.code===value}} onPress={()=>{Keyboard.dismiss();setOpen(false);if(option.code!==value)onChange(option.code);}} style={[s.row,{minHeight:60,paddingHorizontal:14,paddingVertical:8,borderBottomWidth:1,borderBottomColor:C.line,backgroundColor:option.code===value?C.tealLight:C.surface}]}>
     <CurrencyRow option={option}/>
     <View style={{width:20,height:20,borderRadius:10,borderWidth:2,borderColor:option.code===value?C.teal:C.muted,alignItems:'center',justifyContent:'center'}}>{option.code===value&&<View style={{width:10,height:10,borderRadius:5,backgroundColor:C.teal}}/>}</View>
    </Pressable>}/>
  </Sheet>
 </>;
}
