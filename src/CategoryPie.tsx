import React,{useMemo,useState} from 'react';
import {Pressable,Text,View} from 'react-native';
import Svg,{Circle,Path,Rect} from 'react-native-svg';
import {categoryTotals,formatMoney,type summary} from './domain.cjs';
import {dateLocale,t} from './i18n';
import {C,Card,s} from './ui';
import type {Category,Transaction} from './models';

const colors=['#F47082','#F79952','#F4C84E','#A9C84A','#5EC99D','#42C4C6','#63A9F0','#9A8DE8','#D081D9','#DD779F','#C99667','#75A5AD'];
const canvas={width:320,height:274,x:160,y:137,radius:86};
const fullTurn=2*Math.PI;

function point(angle:number,radius:number){
 return {x:canvas.x+Math.cos(angle)*radius,y:canvas.y+Math.sin(angle)*radius};
}

function sector(start:number,end:number){
 const a=point(start,canvas.radius),b=point(end,canvas.radius);
 return `M ${canvas.x} ${canvas.y} L ${a.x} ${a.y} A ${canvas.radius} ${canvas.radius} 0 ${end-start>Math.PI?1:0} 1 ${b.x} ${b.y} Z`;
}

type Props={
 transactions:Transaction[];
 categories:Category[];
 currency:string;
 totals:ReturnType<typeof summary>;
 selectedId:string|null;
 setSelectedId:React.Dispatch<React.SetStateAction<string|null>>;
};

export function CategoryPie({transactions,categories,currency,totals,selectedId,setSelectedId}:Props){
 const [mode,setMode]=useState<'income'|'expense'>('expense');
 const [width,setWidth]=useState(0);
 const rows=useMemo(()=>categoryTotals(transactions,mode).filter(row=>row.amount!==0),[transactions,mode]);
 const byId=useMemo(()=>new Map(categories.map(category=>[category.id,category])),[categories]);
 const positiveTotal=rows.reduce((total,row)=>total+Math.max(0,row.amount),0);
 const names=(id:string)=>{const category=byId.get(id);return category?.name||t('Uncategorized');};
 const locale=dateLocale();
 const percentFormat=useMemo(()=>new Intl.NumberFormat(locale,{style:'percent',maximumFractionDigits:1}),[locale]);
 const share=(fraction:number)=>fraction>0&&fraction<.001?'<'+percentFormat.format(.001):percentFormat.format(fraction);
 let angle=-Math.PI/2;
 const slices=rows.filter(row=>row.amount>0).map((row,index)=>{
  const fraction=row.amount/positiveTotal;
  const start=angle;
  angle+=fraction*fullTurn;
  return {...row,fraction,start,end:angle,middle:(start+angle)/2,color:colors[index%colors.length]};
 });
 const sliceById=new Map(slices.map(slice=>[slice.id,slice]));
 const selected=rows.find(row=>row.id===selectedId);
 const activeSlice=selected?sliceById.get(selected.id):undefined;
 const focus=activeSlice&&slices.length>1?point(activeSlice.middle,canvas.radius):{x:canvas.x,y:canvas.y};
 const tooltipX=Math.max(2,Math.min(62,focus.x/canvas.width*100-18));
 const tooltipY=Math.max(2,Math.min(63,focus.y/canvas.height*100-23));
 const totalByMode={income:totals.income,expense:totals.spending};

 // Show a few outside labels for quick reading. Every category remains in the selectable list.
 const labels=[-1,1].flatMap(side=>{
  const group=slices.filter(slice=>slice.fraction>=.025&&(Math.cos(slice.middle)<0?-1:1)===side)
   .slice(0,3).map(slice=>({slice,edge:point(slice.middle,canvas.radius+1),ideal:point(slice.middle,canvas.radius+25).y}))
   .sort((a,b)=>a.ideal-b.ideal);
  let previous=22;
  return group.map(({slice,edge,ideal},index)=>{
   const y=Math.max(previous,Math.min(canvas.height-28-(group.length-1-index)*32,ideal));
   previous=y+32;
   return {slice,edge,y,side};
  });
 });
 function select(id:string){setSelectedId(current=>current===id?null:id);}

 return <Card style={{padding:0,overflow:'hidden'}}>
  <View style={{flexDirection:'row'}} accessibilityRole="tablist">
   {(['income','expense'] as const).map(type=>{
    const label=t(type==='income'?'Income':'Expenses');
    const active=type===mode;
    const accent=type==='income'?C.green:C.red;
    return <Pressable key={type} testID={`statistics-${type}-tab`} accessibilityRole="tab" accessibilityLabel={label}
     accessibilityState={{selected:active}} accessibilityValue={{text:formatMoney(totalByMode[type],currency)}}
     onPress={()=>{if(!active){setMode(type);setSelectedId(null);}}}
     style={{flex:1,minWidth:0,paddingHorizontal:8,paddingVertical:14,alignItems:'center',borderBottomWidth:3,borderBottomColor:active?accent:C.line}}>
     <Text style={[s.text,{fontWeight:'700',color:active?accent:C.muted,textAlign:'center'}]}>{label}</Text>
     <Text numberOfLines={1} adjustsFontSizeToFit style={[s.amount,{fontSize:16,marginTop:3,textAlign:'center',width:'100%'}]}>{formatMoney(totalByMode[type],currency)}</Text>
    </Pressable>;
   })}
  </View>
  {(slices.length>0||selected)&&<View testID="statistics-pie" collapsable={false} onTouchStart={event=>event.stopPropagation()}
   onLayout={event=>setWidth(event.nativeEvent.layout.width)}
   style={{width:'100%',maxWidth:420,alignSelf:'center',position:'relative',height:(width||280)*canvas.height/canvas.width,marginVertical:8,direction:'ltr'}}>
   <Svg width="100%" height="100%" viewBox={`0 0 ${canvas.width} ${canvas.height}`}>
    <Rect width={canvas.width} height={canvas.height} fill="transparent" onPress={()=>setSelectedId(null)}/>
    {labels.map(({slice,edge,y,side})=><Path key={slice.id} pointerEvents="none"
     d={`M ${edge.x} ${edge.y} Q ${canvas.x+side*100} ${y} ${canvas.x+side*92} ${y}`}
     fill="none" stroke={slice.color} strokeWidth={1.25}/>)}
    {slices.map(slice=>{
     const active=slice.id===activeSlice?.id;
     const opacity=activeSlice&&!active ? 0.77 : 1;
     return slices.length===1
      ?<Circle key={slice.id} cx={canvas.x} cy={canvas.y} r={canvas.radius} fill={slice.color} onPress={()=>select(slice.id)}/>
      :<Path key={slice.id} d={sector(slice.start,slice.end)} fill={slice.color} stroke={C.surface} strokeWidth={.9}
        opacity={opacity} translateX={active?Math.cos(slice.middle)*5:0} translateY={active?Math.sin(slice.middle)*5:0}
        onPress={()=>select(slice.id)}/>;
    })}
   </Svg>
   {labels.map(({slice,y,side})=><View key={slice.id} pointerEvents="none" importantForAccessibility="no-hide-descendants"
    style={{position:'absolute',left:side<0?'2%':'79.5%',width:'18.5%',top:`${(y-10)/canvas.height*100}%`}}>
    <Text numberOfLines={1} style={[s.text,{fontSize:11,fontWeight:'700',textAlign:side<0?'right':'left'}]}>{names(slice.id)}</Text>
    <Text numberOfLines={1} style={[s.muted,{fontSize:11,textAlign:side<0?'right':'left'}]}>{share(slice.fraction)}</Text>
   </View>)}
   {selected&&<View testID="statistics-pie-details" accessibilityLiveRegion="polite" pointerEvents="none"
    style={{position:'absolute',left:`${tooltipX}%`,top:`${tooltipY}%`,width:'36%',paddingVertical:5,paddingHorizontal:6,backgroundColor:C.surface,borderColor:activeSlice?.color||C.line,borderWidth:1,borderRadius:7,elevation:3}}>
    <Text numberOfLines={2} style={[s.text,{fontSize:11,fontWeight:'700'}]}>{names(selected.id)}</Text>
    <Text style={[s.amount,{fontSize:12}]}>{formatMoney(selected.amount,currency)}</Text>
    {activeSlice&&<Text style={[s.muted,{fontSize:10}]}>{share(activeSlice.fraction)}</Text>}
   </View>}
  </View>}
  {rows.length===0&&<Text style={[s.muted,{padding:24,textAlign:'center'}]}>{t('No matching transactions')}</Text>}
  {rows.map(row=>{
   const slice=sliceById.get(row.id);
   const amount=formatMoney(row.amount,currency);
   const percentage=slice?share(slice.fraction):'—';
   const name=names(row.id);
   const active=selected?.id===row.id;
   return <View key={row.id} accessible accessibilityLabel={`${name}, ${amount}${slice?', '+percentage:''}`}
    accessibilityState={{selected:active}}
    style={[s.row,{minHeight:52,paddingVertical:10,paddingHorizontal:12,borderTopWidth:1,borderTopColor:C.line,backgroundColor:active?C.tealLight:C.surface}]}>
    <View style={{minWidth:46,paddingHorizontal:5,paddingVertical:5,borderRadius:8,backgroundColor:slice?.color||C.bg}}>
     <Text style={{fontSize:12,fontWeight:'700',textAlign:'center',color:slice?'#172132':C.muted}}>{percentage}</Text>
    </View>
    <Text style={[s.text,{flex:1,fontSize:14}]}>{name}</Text>
    <Text style={[s.text,{maxWidth:'48%',fontSize:14,fontWeight:'700',textAlign:'right',fontVariant:['tabular-nums']}]}>{amount}</Text>
   </View>;
  })}
  {rows.some(row=>row.amount<0)&&<Text style={[s.muted,{padding:12}]}>{t('The pie shows categories with positive net expenses. Refunds are included in the amounts below.')}</Text>}
 </Card>;
}
