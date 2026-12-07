import {t} from './i18n';
import React,{useState} from 'react';
import {View,Text,Pressable} from 'react-native';
import {Field,Btn,Chip,Icon,C,s,PRIMARY_COLORS,Sheet,EXTRA_ICONS} from './ui';
import {useApp} from './context';
import * as Store from './store';
import type {Category} from './models';

const quickIcons=['basket','cup','car','bag','heart','star','work','gift','wallet','home','target'];
const palette=[
 '#991B1B','#C2413B','#EE6352','#F39A86','#F5B5BB',
 '#A34D12','#D97706','#F6A146','#EAB308','#FDE68A',
 '#587027','#6E9E38','#9ABD54','#147C50','#4ADE80',
 '#0F766E','#07858C','#21B7B2','#0891B2','#7DD3FC',
 '#1D4ED8','#315ACB','#6693E9','#4338CA','#A5B4FC',
 '#7543BA','#9F67CE','#D8B4FE','#B53063','#F472B6',
 '#6B493A','#B78972','#475569','#94A3B8','#222B3D',
];
const options={flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:16} as const;

export function CategoryForm({existing,type='expense',fixedType=false,onClose}:{existing?:Category;type?:'expense'|'income';fixedType?:boolean;onClose:(id?:string)=>void}){
 const {ledger,act,busy}=useApp();
 const [picker,setPicker]=useState<'icon'|'color'|null>(null);
 const [name,setName]=useState(existing?.name||'');
 const [kind,setKind]=useState(existing?.type||type);
 const [icon,setIcon]=useState(existing?.icon||'basket');
 const [color,setColor]=useState(existing?.color||C.teal);

 function iconButton(name:string,expanded=false){
  return <Pressable key={name} accessibilityRole="button" accessibilityLabel={t(name)} accessibilityState={{selected:icon===name}}
   onPress={()=>{setIcon(name);setPicker(null);}}
   style={[s.input,{minWidth:45,padding:10,alignItems:'center',borderColor:icon===name?C.teal:C.line},expanded&&{width:'30%'}]}>
   <Icon name={name} color={color}/>{expanded&&<Text style={[s.muted,{fontSize:11,marginTop:6,textAlign:'center'}]}>{t(name)}</Text>}
  </Pressable>;
 }
 function colorButton(value:string){
  const rgb=value.slice(1).match(/../g)?.map(part=>parseInt(part,16))||[0,0,0];
  const bright=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>155;
  return <Pressable key={value} accessibilityRole="button" accessibilityLabel={t('Color')+' '+value}
   accessibilityState={{selected:color===value}} onPress={()=>{setColor(value);setPicker(null);}}
   style={{width:44,height:44,borderRadius:22,backgroundColor:value,alignItems:'center',justifyContent:'center'}}>
   {color===value&&<Icon name="check" color={bright?'#172132':'white'}/>}
  </Pressable>;
 }

 return <>
  <Field label={t('Category name')} value={name} onChangeText={setName} maxLength={40} placeholder={t('e.g. Pets or subscriptions')}/>
  <Text style={s.label}>{t('Category type')}</Text>
  <View style={{flexDirection:'row'}}>{(['expense','income'] as const).map(option=><Chip key={option} title={t(option==='expense'?'Expense':'Income')} selected={kind===option} disabled={!!existing||fixedType} onPress={()=>setKind(option)}/>)}</View>
  {existing&&<Text style={[s.muted,{marginBottom:16}]}>{t('The type stays the same to preserve existing transactions.')}</Text>}
  <Text style={s.label}>{t('Icon')}</Text>
  <View style={[s.row,{justifyContent:'flex-start',marginBottom:12}]}><Icon name={icon} color={color}/><Text style={s.muted}>{t(icon)}</Text></View>
  <View style={options}>
   {quickIcons.map(name=>iconButton(name))}
   <Pressable accessibilityRole="button" accessibilityLabel={t('More category icons')} onPress={()=>setPicker('icon')} style={[s.input,{minWidth:45,padding:10,alignItems:'center'}]}><Icon name="dots" color={C.muted}/></Pressable>
  </View>
  <Text style={s.label}>{t('Color')}</Text>
  <View style={options}>
   {Array.from(new Set([...PRIMARY_COLORS,color])).map(colorButton)}
   <Pressable accessibilityRole="button" accessibilityLabel={t('More category colors')} onPress={()=>setPicker('color')} style={[s.iconBox,{width:44,height:44,borderRadius:22,backgroundColor:C.surface,borderWidth:1,borderColor:C.line}]}><Icon name="dots" color={C.muted}/></Pressable>
  </View>
  <Btn title={t(existing?'Save category':'Add category')} disabled={busy} onPress={async()=>{
   const id=existing?.id||Store.id();
   if(await act(()=>Store.saveCategory({id,name,icon,color,type:kind},ledger)))onClose(id);
  }}/>
  <Sheet visible={picker!==null} title={t(picker==='icon'?'More category icons':'More category colors')} onClose={()=>setPicker(null)}>
   <View style={options}>{picker==='icon'?[...EXTRA_ICONS,'dots'].map(name=>iconButton(name,true)):palette.map(colorButton)}</View>
  </Sheet>
 </>;
}
