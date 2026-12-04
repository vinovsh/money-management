import React,{useState} from 'react';
import {Keyboard,Pressable,Text,View} from 'react-native';
import {C,s,Icon,Sheet} from './ui';

const options=[
 {code:'INR',flag:'🇮🇳',region:'India',symbol:'₹'},
 {code:'USD',flag:'🇺🇸',region:'United States',symbol:'$'},
 {code:'EUR',flag:'🇪🇺',region:'Euro area',symbol:'€'},
 {code:'GBP',flag:'🇬🇧',region:'United Kingdom',symbol:'£'},
 {code:'AUD',flag:'🇦🇺',region:'Australia',symbol:'A$'},
 {code:'CAD',flag:'🇨🇦',region:'Canada',symbol:'C$'},
] as const;

export type CurrencyCode=typeof options[number]['code'];

function CurrencyRow({option}:{option:typeof options[number]}){
 return <>
  <Text importantForAccessibility="no" style={{fontSize:26}}>{option.flag}</Text>
  <View style={{flex:1,minWidth:0}}>
   <Text style={[s.text,{fontWeight:'700'}]}>{option.region}</Text>
   <Text style={[s.muted,{marginTop:4}]}>{option.symbol} {option.code}</Text>
  </View>
 </>;
}

export function CurrencyPicker({value,onChange,disabled}:{value:CurrencyCode;onChange:(code:CurrencyCode)=>void;disabled:boolean}){
 const [open,setOpen]=useState(false);
 const selected=options.find(option=>option.code===value)||options[0];
 const row={minHeight:66,padding:14,borderWidth:1,borderRadius:14,borderColor:C.line};
 return <>
  <Text style={s.label}>Choose your currency</Text>
  <Pressable accessibilityRole="combobox" accessibilityLabel={`Choose your currency, ${selected.region}, ${selected.code}`} accessibilityState={{expanded:open,disabled}} disabled={disabled} onPress={()=>{Keyboard.dismiss();setOpen(true);}} style={[s.row,row,{backgroundColor:C.surface}]}>
   <CurrencyRow option={selected}/>
   <View style={{transform:[{rotate:'90deg'}]}}><Icon name="next" color={C.muted}/></View>
  </Pressable>
  <Sheet visible={open} title="Choose your currency" onClose={()=>setOpen(false)}>
   {options.map(option=><Pressable key={option.code} accessibilityRole="radio" accessibilityLabel={`${option.region}, ${option.code}`} accessibilityState={{checked:option.code===value}} onPress={()=>{onChange(option.code);setOpen(false);}} style={[s.row,row,{marginBottom:10,backgroundColor:option.code===value?C.tealLight:C.surface}]}>
    <CurrencyRow option={option}/>
    {option.code===value&&<Icon name="check" color={C.teal}/>}
   </Pressable>)}
  </Sheet>
 </>;
}
