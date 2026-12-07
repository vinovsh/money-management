import {t} from './i18n';
import React from 'react';
import {View,Text} from 'react-native';
import Svg,{Circle,Path,Line} from 'react-native-svg';
import {C,s,Card,Progress} from './ui';
import {formatMoney,dayCount,summary} from './domain.cjs';
import type {Transaction} from './models';
export function Trend({transactions,from,to,currency}:{transactions:Transaction[];from:string;to:string;currency:string}){
 const count=dayCount(from,to);const stride=count>60?Math.ceil(count/30):1;
 const bins:number[]=Array(Math.ceil(count/stride)).fill(0);const base=Date.parse(from+'T00:00:00Z');
 for(const t of transactions){if(t.type==='expense'||t.type==='refund'){const day=Math.round((Date.parse(t.date+'T00:00:00Z')-base)/86400000);const index=Math.floor(day/stride);if(index>=0&&index<bins.length)bins[index]+=(t.type==='refund'?-1:1)*t.amount;}}
 const max=Math.max(100,...bins),min=Math.min(0,...bins);const height=120;
 const path=bins.map((v,i)=>`${i===0?'M':'L'}${12+(bins.length>1?i/(bins.length-1)*276:138)},${12+height-(v-min)/(max-min)*height}`).join(' ');
 return <Card><View style={s.row}><Text style={s.section}>{t("Spending trend")}</Text><Text style={s.muted}>{stride>1?`${stride}-day totals`:'Daily totals'}</Text></View><Text style={[s.muted,{marginTop:12}]}>{formatMoney(max,currency)}</Text><Svg width="100%" height={160} viewBox="0 0 300 160">{[12,72,132].map(y=><Line key={y} x1={10} x2={290} y1={y} y2={y} stroke={C.line}/>)}<Path d={path} fill="none" stroke={C.red} strokeWidth={2.5} strokeLinejoin="round"/>{bins.length===1&&<Circle cx={150} cy={12+height-(bins[0]-min)/(max-min)*height} r={4} fill={C.red}/>}</Svg><View style={s.row}><Text style={s.muted}>{from}</Text><Text style={s.muted}>{to}</Text></View><Text style={[s.muted,{marginTop:10}]} accessibilityRole="text">Highest {stride>1?'period':'day'}: {formatMoney(Math.max(0,...bins),currency)} · refunds reduce totals</Text></Card>;
}
export function Comparison({transactions,currency}:{transactions:Transaction[];currency:string}){
 const totals=summary(transactions);const max=Math.max(totals.income,Math.abs(totals.spending),1);
 return <Card><Text style={[s.section,{marginBottom:18}]}>{t("Income vs. expenses")}</Text>{[{name:'Income',value:totals.income,color:C.green},{name:'Net spending',value:totals.spending,color:C.red}].map(r=><View key={r.name} style={{marginBottom:15}}><View style={s.row}><Text style={s.text}>{r.name}</Text><Text style={s.amount}>{formatMoney(r.value,currency)}</Text></View><Progress value={Math.abs(r.value)/max} color={r.color}/></View>)}</Card>;
}
