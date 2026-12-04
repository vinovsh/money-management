import {t,dateLocale} from './i18n';
import React,{useMemo,useRef,useState} from 'react';
import {View,Text,Pressable,Animated,PanResponder,AccessibilityInfo} from 'react-native';
import {C,s,Icon} from './ui';
import {summary,formatMoney,formatCalendarAmount,calendarDayAmounts,monthBounds,today} from './domain.cjs';
import type {Transaction} from './models';
type Props={month:Date;selected:string;transactions:Transaction[];currency:string;weekStart?:number;onNavigate:(step:number)=>void;onSelect:(date:string)=>void};
function amountColor(label:string){return label==='Income'?C.teal:label==='Expenses'?C.red:C.ink;}

export function CalendarTotals({totals,currency,showZero=false}:{totals:ReturnType<typeof summary>;currency:string;showZero?:boolean}){
 const values=[['Income',totals.income],['Expenses',totals.spending],['Net',totals.net]] as const;
 return <View style={{flexDirection:'row',paddingVertical:10,backgroundColor:C.surface,borderTopWidth:1,borderColor:C.line}}>
  {values.map(([label,amount])=><View key={label} style={{flex:1,alignItems:'center',paddingHorizontal:4,minHeight:44}}>
   <Text style={s.muted}>{t(label)}</Text>
   {(showZero||amount!==0)&&<Text numberOfLines={1} adjustsFontSizeToFit style={{color:amountColor(label),fontSize:14,fontWeight:'700',marginTop:4}}>{formatMoney(amount,currency)}</Text>}
  </View>)}
 </View>;
}

export function MonthGrid(props:Props){
 const offset=useRef(new Animated.Value(0)).current;const [width,setWidth]=useState(300);const state=useRef({props,width});state.current={props,width};const animating=useRef(false);const reducedMotion=useRef(false);React.useEffect(()=>{AccessibilityInfo.isReduceMotionEnabled().then(value=>{reducedMotion.current=value;});const sub=AccessibilityInfo.addEventListener('reduceMotionChanged',value=>{reducedMotion.current=value;});return()=>sub.remove();},[]);
 function navigate(step:number){if(animating.current)return;if(reducedMotion.current){offset.setValue(0);state.current.props.onNavigate(step);return;}animating.current=true;const w=state.current.width;Animated.timing(offset,{toValue:-step*w,duration:150,useNativeDriver:true}).start(({finished})=>{if(!finished){offset.setValue(0);animating.current=false;return;}state.current.props.onNavigate(step);offset.setValue(step*w);Animated.timing(offset,{toValue:0,duration:180,useNativeDriver:true}).start(()=>{animating.current=false;});});}
 const responder=useRef(PanResponder.create({onMoveShouldSetPanResponder:(_,g)=>!animating.current&&Math.abs(g.dx)>14&&Math.abs(g.dx)>Math.abs(g.dy)*1.5,onPanResponderMove:(_,g)=>offset.setValue(Math.max(-state.current.width,Math.min(state.current.width,g.dx))),onPanResponderRelease:(_,g)=>{if(Math.abs(g.dx)>45||Math.abs(g.vx)>0.5)navigate(g.dx<0?1:-1);else Animated.spring(offset,{toValue:0,useNativeDriver:true}).start();},onPanResponderTerminate:()=>Animated.spring(offset,{toValue:0,useNativeDriver:true}).start()})).current;
 const {month,transactions,currency}=props;
 const monthStart=today(month);
 const {from,to}=monthBounds(monthStart);
 const first=(month.getDay()-(props.weekStart??1)+7)%7;
 const count=Number(to.slice(-2));
 const byDate=useMemo(()=>{
  const days=new Map<string,Transaction[]>();
  for(const item of transactions){
   if(item.deletedAt||item.date<from||item.date>to)continue;
   const entries=days.get(item.date);
   if(entries)entries.push(item);
   else days.set(item.date,[item]);
  }
  return days;
 },[from,to,transactions]);
 const totals=summary([...byDate.values()].flat());
 const weekdays=Array.from({length:7},(_,index)=>new Date(2024,0,7+index).toLocaleDateString(dateLocale(),{weekday:'short'}));
 const currentDate=today();
 return <>
  <View style={[s.row,{marginBottom:10}]}>
   <Pressable accessibilityRole="button" accessibilityLabel={t("Previous month")} onPress={()=>navigate(-1)} style={{padding:12}}><Icon name="back"/></Pressable>
   <Text style={s.section}>{month.toLocaleDateString(dateLocale(),{month:'long',year:'numeric'})}</Text>
   <Pressable accessibilityRole="button" accessibilityLabel={t("Next month")} onPress={()=>navigate(1)} style={{padding:12}}><Icon name="next"/></Pressable>
  </View>
  <CalendarTotals totals={totals} currency={currency}/>
  <View style={{overflow:'hidden',borderLeftWidth:1,borderTopWidth:1,borderColor:C.line}} onLayout={event=>setWidth(event.nativeEvent.layout.width)} {...responder.panHandlers}>
   <Animated.View style={{transform:[{translateX:offset}]}}>
    <View style={{flexDirection:'row',backgroundColor:C.surface}}>
     {Array.from({length:7},(_,i)=>{
      const index=(i+(props.weekStart??1))%7;
      return <Text key={index} numberOfLines={1} adjustsFontSizeToFit style={[s.muted,{flex:1,textAlign:'center',paddingVertical:7,color:index===0?C.red:index===6?C.teal:C.muted}]}>{weekdays[index]}</Text>;
     })}
    </View>
    <View style={{flexDirection:'row',flexWrap:'wrap'}}>
     {Array.from({length:Math.ceil((first+count)/7)*7},(_,index)=>{
      const day=index-first+1;
      const cell={width:'14.2857%' as const,minHeight:92,borderRightWidth:1,borderTopWidth:1,borderColor:C.line};
      if(day<1||day>count)return <View key={index} style={[cell,{backgroundColor:C.bg}]}/>;
      const date=from.slice(0,-2)+String(day).padStart(2,'0');
      const selected=props.selected===date;
      const visible=calendarDayAmounts(summary(byDate.get(date)||[]));
      const label=[date,...visible.map(([label,amount])=>t(label)+' '+formatMoney(amount,currency))].join('. ');
      return <Pressable key={date} accessibilityRole="button" accessibilityLabel={label} accessibilityState={{selected}} onPress={()=>props.onSelect(date)} style={[cell,{backgroundColor:selected?C.tealLight:C.surface}]}>
       <Text style={{color:selected||date===currentDate?C.teal:C.ink,fontWeight:'700',fontSize:12,paddingHorizontal:4,paddingTop:3}}>{day}</Text>
       {visible.length>0&&<View style={{paddingHorizontal:1,paddingTop:6,gap:4}}>
        {visible.map(([label,amount])=><Text key={label} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.3} style={{color:amountColor(label),fontWeight:'600',fontVariant:['tabular-nums'],fontSize:10,textAlign:'right'}}>{formatCalendarAmount(amount,currency)}</Text>)}
       </View>}
      </Pressable>;
     })}
    </View>
   </Animated.View>
   <View style={{height:1,backgroundColor:C.line}}/>
  </View>
 </>;
}
