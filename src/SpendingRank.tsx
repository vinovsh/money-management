import React,{useState} from 'react';
import {Pressable,Text,View} from 'react-native';
import {Card,Chip,C,Icon,s} from './ui';
import {DateField} from './DateField';
import {useApp} from './context';
import {categoryTotals,filterTransactions,formatMoney,monthBounds,today,validDate} from './domain.cjs';
import {t} from './i18n';
import type {Category,Transaction} from './models';

type Period='Today'|'This month'|'This year'|'Custom';
const periods:Period[]=['Today','This month','This year','Custom'];

function RankedCategories({transactions,categories,currency,limit,hidden=false}:{
 transactions:Transaction[];categories:Category[];currency:string;limit?:number;hidden?:boolean;
}){
 const byId=new Map(categories.map(category=>[category.id,category]));
 const ranked=categoryTotals(transactions).filter(row=>row.amount>0).slice(0,limit);
 return ranked.length?<>{ranked.map((row,index)=>{
  const category=byId.get(row.id);
  return <View key={row.id} style={[s.row,{paddingVertical:11,borderTopWidth:index===0?0:1,borderTopColor:C.line}]}>
   <View style={[s.iconBox,{backgroundColor:C.bg}]}><Icon name={category?.icon||'basket'} color={category?.color||C.teal} size={18}/></View>
   <Text style={[s.text,{flex:1}]}>{category?.name||t('Uncategorized')}</Text>
   <Text style={[s.text,{fontWeight:'700',maxWidth:'50%',textAlign:'right'}]}>{hidden?'••••':formatMoney(row.amount,currency)}</Text>
  </View>;
 })}</>:<Text style={s.muted}>{t('No spending in this period.')}</Text>;
}

export function HomeSpending({transactions}:{transactions:Transaction[]}){
 const {ledger,page}=useApp();
 return <Card>
  <View style={[s.row,{marginBottom:6}]}>
   <Text accessibilityRole="header" style={[s.section,{flex:1}]}>{t('Top spending categories')}</Text>
   <Pressable accessibilityRole="button" accessibilityLabel={t('Show all spending categories')} onPress={()=>page('Top spending categories')} hitSlop={8}>
    <Text style={s.link}>{t('Show all')}</Text>
   </Pressable>
  </View>
  <Text style={[s.muted,{marginBottom:8}]}>{t('This month')}</Text>
  <RankedCategories transactions={transactions} categories={ledger.categories} currency={ledger.settings.currency} limit={4} hidden={ledger.settings.hideBalances}/>
 </Card>;
}

export function SpendingReport(){
 const {ledger}=useApp();
 const current=today();
 const month=monthBounds(current);
 const [period,setPeriod]=useState<Period>('This month');
 const [custom,setCustom]=useState({from:month.from,to:current});
 const range=period==='Custom'?custom:{
  from:period==='Today'?current:period==='This year'?current.slice(0,4)+'-01-01':month.from,
  to:current,
 };
 const valid=validDate(range.from)&&validDate(range.to)&&range.from<=range.to;
 return <>
  <View style={{flexDirection:'row',flexWrap:'wrap',marginBottom:8}}>
   {periods.map(option=><Chip key={option} title={t(option)} selected={period===option} onPress={()=>setPeriod(option)}/>)}
  </View>
  {period==='Custom'&&<Card>
   <DateField label={t('From date')} value={custom.from} onChangeText={from=>setCustom(value=>({...value,from}))}/>
   <DateField label={t('To date')} value={custom.to} onChangeText={to=>setCustom(value=>({...value,to}))}/>
  </Card>}
  {valid?<><Text style={[s.muted,{marginBottom:12}]}>{range.from} — {range.to}</Text><Card>
   <RankedCategories transactions={filterTransactions(ledger.transactions,range)} categories={ledger.categories} currency={ledger.settings.currency}/>
  </Card></>:<Text style={[s.muted,{marginBottom:12}]}>{t('Check your filters')}</Text>}
 </>;
}
