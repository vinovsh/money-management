import {signedMoneyToMinor} from './domain.cjs';
import {LanguageSettings} from './LanguageSettings';
import {t as tr,dateLocale} from './i18n';
import {CategoryList} from './Categories';
import {useDialog} from './Dialog';
import {Preferences,GoalAllocation,CurrencyLedgers} from './Planning';
import {PeriodInsights} from './Insights';
import {homeCardOrder,budgetUsage,previousRange,addDays,dueOccurrences} from './planning.cjs';
import * as Local from './local';
import {prepareAds} from './advertising';
import {formatTime} from './time.cjs';
import {MonthGrid,CalendarTotals} from './MonthGrid';
import {CurrencyPicker} from './CurrencyPicker';
import {DateField} from './DateField';
import React,{useState,useEffect,useMemo} from 'react';
import {View,Text,Pressable,ScrollView,FlatList,useWindowDimensions,type GestureResponderEvent} from 'react-native';
import {BannerAd,BannerAdSize,TestIds} from 'react-native-google-mobile-ads';
import {useApp} from './context';
import {Card,Btn,Chip,Field,Section,Icon,Empty,Sheet,Progress,C,s,PRIMARY_COLORS} from './ui';
import {TransactionForm,AccountForm,BudgetForm,GoalForm} from './forms';
import {Trend,Comparison} from './charts';
import {CategoryPie} from './CategoryPie';
import {HomeSpending,SpendingReport} from './SpendingRank';
import {formatMoney,summary,filterTransactions,monthBounds,today,dayCount,accountBalance,validDate,safeAdd} from './domain.cjs';
import * as Store from './store';
import * as Backup from './backup';
import {ExcelBackup} from './ExcelBackup';
import type {Transaction,Account,Budget,Goal,Filter,Category} from './models';
export function Page({children,onTouchStart}:{children:React.ReactNode;onTouchStart?:(event:GestureResponderEvent)=>void}){return <ScrollView onTouchStart={onTouchStart} keyboardShouldPersistTaps="handled" contentContainerStyle={{paddingHorizontal:20,paddingBottom:32}}>{children}</ScrollView>;}
export function TransactionRow({item,hideAmount=false}:{item:Transaction;hideAmount?:boolean}){
 const {ledger,edit}=useApp();
 const category=ledger.categories.find(entry=>entry.id===item.categoryId);
 const account=ledger.accounts.find(entry=>entry.id===item.accountId);
 const destination=ledger.accounts.find(entry=>entry.id===item.destinationId);
 const positive=item.type==='income'||item.type==='refund';
 const transfer=item.type==='transfer';
 const amount=formatMoney(item.amount,ledger.settings.currency);
 const title=transfer?`${account?.name||'Account'} → ${destination?.name||'Account'}`:category?.name||'Uncategorized';
 const label=[title,hideAmount?'Amount hidden':amount,item.date,'Edit transaction.'].join(', ');
 return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={()=>edit(item)} style={[s.row,{paddingVertical:13,borderBottomWidth:1,borderBottomColor:C.line}]}>
  <View style={[s.iconBox,{backgroundColor:transfer?C.tealLight:positive?C.greenLight:C.redLight}]}>
   <Icon name={category?.icon||(transfer?'transfer':'wallet')} color={transfer?C.teal:positive?C.green:C.red}/>
  </View>
  <View style={{flex:1,minWidth:0}}>
   <Text style={[s.text,{fontWeight:'700'}]} numberOfLines={1}>{title}</Text>
   <Text style={[s.muted,{fontSize:11,marginTop:5}]} numberOfLines={2}>{item.date}{item.time?' · '+formatTime(item.time):''} · {item.note||account?.name}{item.type==='refund'?' · Refund':''}</Text>
  </View>
  <Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{maxWidth:'45%',fontSize:14,fontWeight:'700',fontVariant:['tabular-nums'],color:transfer?C.muted:positive?C.green:C.red}}>
   {hideAmount?'••••':(transfer?'':positive?'+':'−')+amount}
  </Text>
 </Pressable>;
}

function FooterBanner(){
 const {ledger}=useApp();
 const {width}=useWindowDimensions();
 const enabled=ledger.settings.adsEnabled!==false&&width>=320;
 const [ready,setReady]=useState(false);
 const [loaded,setLoaded]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const [failed,setFailed]=useState(false);
 useEffect(()=>{
  if(!enabled)return;
  let active=true;
  prepareAds().then(ok=>{if(active)setReady(ok);}).catch(()=>{if(active)setFailed(true);});
  return()=>{active=false;};
 },[attempt,enabled]);
 useEffect(()=>{
  if(!failed||attempt>=3||!enabled)return;
  const timer=setTimeout(()=>{setFailed(false);setAttempt(value=>value+1);},30000);
  return()=>clearTimeout(timer);
 },[failed,attempt,enabled]);
 if(!enabled||!ready||failed)return null;
 return <View style={{alignItems:'center',marginHorizontal:-20,marginVertical:loaded?16:0,height:loaded?undefined:0,overflow:'hidden'}}>
  <BannerAd key={attempt} unitId={TestIds.BANNER} size={BannerAdSize.BANNER}
   requestOptions={{requestNonPersonalizedAdsOnly:true}} onAdLoaded={()=>setLoaded(true)}
   onAdFailedToLoad={()=>{setLoaded(false);setFailed(true);}}/>
 </View>;
}

export function Home(){
 const {ledger,add,page,act}=useApp();const hidden=!!ledger.settings.hideBalances;const currency=ledger.settings.currency;const bounds=monthBounds();const monthTx=filterTransactions(ledger.transactions,{from:bounds.from,to:today()});const totals=summary(monthTx);const balance=ledger.accounts.reduce((sum,a)=>safeAdd(sum,accountBalance(a,ledger.transactions)),0);const budget=ledger.budgets.find(b=>!b.categoryId);const budgetProgress=budget?budgetUsage(budget,ledger.transactions,today(),ledger.settings.weekStart):null;const money=(value:number)=>hidden?'••••':formatMoney(value,currency);const recent=filterTransactions(ledger.transactions,{}).slice(0,4);
 return <Page><Text style={[s.heading,{marginTop:6,marginBottom:16}]}>{tr("Hi,")+" "}{ledger.settings.name}</Text>
 <Card style={{backgroundColor:C.teal,borderColor:C.teal,padding:22}}><View style={s.row}><Text style={{color:'#D5EFEF',fontSize:14}}>{tr("Total balance")}</Text><Pressable accessibilityLabel={hidden?tr("Show balances"):tr("Hide balances")} onPress={()=>act(()=>Store.saveSettings({...ledger.settings,hideBalances:!hidden}))} hitSlop={12}><Icon name="eye" color="white"/></Pressable></View><Text adjustsFontSizeToFit minimumFontScale={0.65} numberOfLines={1} style={{fontSize:36,fontWeight:'800',color:'white',marginTop:15,fontVariant:['tabular-nums']}}>{money(balance)}</Text><Text style={{color:'#D5EFEF',fontSize:12,marginTop:12}}>Across {ledger.accounts.length} account{ledger.accounts.length!==1?'s':''}</Text></Card>
 <Btn title={tr("Add a transaction")} icon="plus" onPress={add}/>
 {homeCardOrder(ledger.settings.dashboardOrder).map(key=>({month:<React.Fragment key="month"><View style={[s.row,{alignItems:'stretch'}]}>{[{title:'Income',value:totals.income,color:C.green,icon:'up'},{title:'Expenses',value:totals.spending,color:C.red,icon:'arrowDown'}].map(r=><Card key={r.title} style={{flex:1,padding:14}}><View style={[s.row,{justifyContent:'flex-start',gap:8}]}><Icon name={r.icon} color={r.color} size={18}/><Text style={s.muted}>{tr(r.title)}</Text></View><Text adjustsFontSizeToFit minimumFontScale={0.7} numberOfLines={1} style={[s.amount,{fontSize:18,marginTop:10,fontVariant:['tabular-nums']}]}>{money(r.value)}</Text><Text style={[s.muted,{fontSize:10,marginTop:5}]}>{tr("This month so far")}</Text></Card>)}</View>
</React.Fragment>,budget:<React.Fragment key="budget">{budget&&budgetProgress?<Pressable onPress={()=>page('Budgets')}><Card><View style={s.row}><Text style={s.section}>{budget.name}</Text><Icon name="next" size={18} color={C.muted}/></View><Text style={[s.muted,{marginTop:10}]}>{money(budgetProgress.spent)} of {money(budgetProgress.limit)}</Text><Progress value={budgetProgress.ratio} color={budgetProgress.spent>budgetProgress.limit?C.red:C.teal}/><Text style={[s.muted,{marginTop:9,color:budgetProgress.spent>budgetProgress.limit?C.red:C.muted}]}>{budgetProgress.spent>budgetProgress.limit?'Over budget by ':'Remaining: '}{money(Math.abs(budgetProgress.limit-budgetProgress.spent))}</Text></Card></Pressable>:<Pressable onPress={()=>page('Budgets')}><Card style={{backgroundColor:C.tealLight}}><View style={s.row}><View style={{flex:1}}><Text style={s.section}>{tr("Give your money a plan")}</Text><Text style={[s.muted,{marginTop:6}]}>{tr("Set your first monthly budget.")}</Text></View><Icon name="target" color={C.teal}/></View></Card></Pressable>}
</React.Fragment>,recent:<React.Fragment key="recent"><Section title={tr("Recent transactions")} action={tr("See all")} onPress={()=>page('Transactions')}/>{recent.length?<Card style={{paddingVertical:2}}>{recent.map(t=><TransactionRow key={t.id} item={t} hideAmount={hidden}/>)}</Card>:<Empty title={tr("A fresh start")} body={tr("Add your first expense or income. Your charts and calendar will grow with you.")}/>}
 <HomeSpending transactions={monthTx}/>
</React.Fragment>})[key])}
 <FooterBanner/>
 </Page>;
}
export function Transactions(){
 const {ledger,add}=useApp();const [search,setSearch]=useState('');const [type,setType]=useState('');const [account,setAccount]=useState('');const [limit,setLimit]=useState(60);const list=filterTransactions(ledger.transactions,{search,type,accountId:account});const total=summary(list);
 return <FlatList data={list.slice(0,limit)} keyExtractor={t=>t.id} contentContainerStyle={{paddingHorizontal:20,paddingBottom:24}} keyboardShouldPersistTaps="handled" ListHeaderComponent={<><Field label={tr("Search notes or tags")} value={search} onChangeText={v=>{setSearch(v);setLimit(60);}} placeholder={tr("Groceries, holiday, work…")}/><ScrollView horizontal showsHorizontalScrollIndicator={false}>{['','expense','income','transfer','refund'].map(t=><Chip key={t} title={t?t[0].toUpperCase()+t.slice(1):tr("All")} selected={type===t} onPress={()=>{setType(t);setLimit(60);}}/>)}</ScrollView><ScrollView horizontal showsHorizontalScrollIndicator={false}><Chip title={tr("All accounts")} selected={!account} onPress={()=>setAccount('')}/>{ledger.accounts.map(a=><Chip key={a.id} title={a.name} selected={account===a.id} onPress={()=>setAccount(a.id)}/>)}</ScrollView><View style={[s.row,{marginVertical:16}]}><Text style={s.muted}>{list.length}{" "+tr("transactions")}</Text><Text style={s.muted}>{tr("Net:")+" "}{formatMoney(total.net,ledger.settings.currency)}</Text></View></>} renderItem={({item})=><TransactionRow item={item}/>} ListEmptyComponent={<Empty title={ledger.transactions.some(t=>!t.deletedAt)?'No matches':tr("No transactions yet")} body={tr("Add a transaction or adjust your search and filters.")} action={tr("Add transaction")} onPress={add}/>} ListFooterComponent={<>{list.length>limit&&<View style={{marginTop:16}}><Btn secondary title={tr("Load more")} onPress={()=>setLimit(limit+60)}/></View>}{list.length>0&&<FooterBanner/>}</>}/>;
}
export function Statistics(){const showDialog=useDialog();
 const {ledger,act}=useApp();const [selectedSlice,setSelectedSlice]=useState<string|null>(null);const [preset,setPreset]=useState('Month');const bounds=monthBounds();const [filter,setFilter]=useState<Filter>({from:bounds.from,to:today()});const [advanced,setAdvanced]=useState(false);const [min,setMin]=useState('');const [max,setMax]=useState('');
 const from=filter.from||bounds.from,to=filter.to||today();const valid=validDate(from)&&validDate(to)&&from<=to&&dayCount(from,to)<=3660;const parse=(value:string)=>{if(!value.trim())return undefined;try{return signedMoneyToMinor(value,ledger.settings.currency);}catch{return NaN;}};const minValue=parse(min),maxValue=parse(max);const amountsValid=(minValue===undefined||Number.isFinite(minValue)&&minValue>=0)&&(maxValue===undefined||Number.isFinite(maxValue)&&maxValue>=0)&&(minValue===undefined||maxValue===undefined||minValue<=maxValue);
 const list=valid&&amountsValid?filterTransactions(ledger.transactions,{...filter,min:minValue,max:maxValue}):[];const totals=summary(list);const currency=ledger.settings.currency;
 function choose(p:string){setPreset(p);let range={from:today(),to:today()};if(p==='Week'){const offset=(new Date().getDay()-(ledger.settings.weekStart??1)+7)%7;range={from:addDays(today(),-offset),to:today()};}if(p==='Month')range={from:bounds.from,to:today()};if(p==='Last month'){const [y,m]=today().split('-').map(Number);range=monthBounds(today(new Date(y,m-2,1)));}if(p==='Year')range={from:today().slice(0,4)+'-01-01',to:today()};setFilter({...filter,...range});}
 return <Page onTouchStart={selectedSlice===null?undefined:()=>setSelectedSlice(null)}><View style={s.row}><ScrollView horizontal showsHorizontalScrollIndicator={false}>{['Today','Week','Month','Last month','Year'].map(p=><Chip key={p} title={p} selected={preset===p} onPress={()=>choose(p)}/>)}</ScrollView><Pressable accessibilityLabel={tr("Show report filters")} onPress={()=>setAdvanced(!advanced)} style={[s.iconBox,{backgroundColor:C.surface}]}><Icon name="filter" color={C.teal}/></Pressable></View>
 {advanced&&<Card><DateField label={tr("From date")} value={from} onChangeText={v=>{setPreset('Custom');setFilter({...filter,from:v});}}/><DateField label={tr("To date")} value={to} onChangeText={v=>{setPreset('Custom');setFilter({...filter,to:v});}}/><Text style={s.label}>{tr("Account")}</Text><ScrollView horizontal><Chip title={tr("All")} selected={!filter.accountId} onPress={()=>setFilter({...filter,accountId:''})}/>{ledger.accounts.map(a=><Chip key={a.id} title={a.name} selected={filter.accountId===a.id} onPress={()=>setFilter({...filter,accountId:a.id})}/>)}</ScrollView><Text style={s.label}>{tr("Type")}</Text><ScrollView horizontal>{['','expense','income','refund','transfer'].map(t=><Chip key={t} title={t||'All'} selected={(filter.type||'')===t} onPress={()=>setFilter({...filter,type:t})}/>)}</ScrollView><Text style={s.label}>{tr("Category")}</Text><ScrollView horizontal><Chip title={tr("All")} selected={!filter.categoryId} onPress={()=>setFilter({...filter,categoryId:''})}/>{ledger.categories.map(c=><Chip key={c.id} title={c.name} selected={filter.categoryId===c.id} onPress={()=>setFilter({...filter,categoryId:c.id})}/>)}</ScrollView><Field label={tr("Note or tag search")} value={filter.search||''} onChangeText={v=>setFilter({...filter,search:v})}/><View style={s.row}><View style={{flex:1}}><Field label={tr("Minimum amount")} value={min} onChangeText={setMin} keyboardType="decimal-pad"/></View><View style={{flex:1}}><Field label={tr("Maximum amount")} value={max} onChangeText={setMax} keyboardType="decimal-pad"/></View></View><Btn title={tr("Clear filters")} secondary onPress={()=>{setFilter({from:bounds.from,to:today()});setPreset('Month');setMin('');setMax('');}}/></Card>}
 {!valid||!amountsValid?<Empty title={tr("Check your filters")} body={tr("Use valid dates in order, a range of ten years or less, and valid minimum/maximum amounts.")}/>:<><Text style={[s.muted,{marginVertical:12}]}>{from} — {to} · {list.length} matching records</Text><CategoryPie transactions={list} categories={ledger.categories} currency={currency} totals={totals} selectedId={selectedSlice} setSelectedId={setSelectedSlice}/><Card><Text style={s.muted}>{tr("Net expenses")}</Text><Text style={[s.heading,{fontSize:32,marginTop:8}]}>{formatMoney(totals.spending,currency)}</Text><View style={[s.row,{marginTop:18}]}><View><Text style={s.muted}>{tr("Daily average")}</Text><Text style={[s.text,{fontWeight:'700',marginTop:5}]}>{formatMoney(Math.round(totals.spending/dayCount(from,to)),currency)}</Text></View><View><Text style={s.muted}>{tr("Savings rate")}</Text><Text style={[s.text,{fontWeight:'700',marginTop:5}]}>{totals.income>0?`${Math.round(totals.net/totals.income*100)}%`:'Not available'}</Text></View></View></Card><Trend transactions={list} from={from} to={to} currency={currency}/><Comparison transactions={list} currency={currency}/><PeriodInsights transactions={ledger.transactions} filter={{...filter,from,to,min:minValue,max:maxValue}} currency={currency}/><Btn title={tr("Export filtered PDF")} icon="export" secondary onPress={()=>showDialog('Export unencrypted PDF?','The report contains financial records.',[{text:'Cancel'},{text:'Export',onPress:()=>act(()=>Local.pdfReport(ledger,list,from,to))}])}/><Btn title={tr("Export filtered CSV")} icon="export" secondary onPress={()=>showDialog('Export unencrypted CSV?','This report contains financial data. Save or share it only somewhere you trust.',[{text:'Cancel',style:'cancel'},{text:'Export',onPress:()=>act(()=>Backup.exportCSV({...ledger,transactions:list}))}])}/><Section title={tr("Matching transactions")}/>{list.slice(0,20).map(t=><TransactionRow key={t.id} item={t}/>)}{list.length>20&&<Text style={[s.muted,{marginTop:12}]}>{tr("Showing the first 20. Export the filtered report for the complete list.")}</Text>}<FooterBanner/></>}
 </Page>;
}
const calendarTabs=['Daily','Calendar','Monthly','Yearly'] as const;
type CalendarTab=typeof calendarTabs[number];

function PeriodHeading({label,unit,onNavigate}:{label:string;unit:string;onNavigate:(step:number)=>void}){
 return <View style={[s.row,{marginBottom:10}]}>
  <Pressable accessibilityRole="button" accessibilityLabel={tr(`Previous ${unit}`)} onPress={()=>onNavigate(-1)} style={{padding:12}}><Icon name="back"/></Pressable>
  <Text accessibilityRole="header" style={[s.section,{flex:1,textAlign:'center'}]}>{label}</Text>
  <Pressable accessibilityRole="button" accessibilityLabel={tr(`Next ${unit}`)} onPress={()=>onNavigate(1)} style={{padding:12}}><Icon name="next"/></Pressable>
 </View>;
}

export function Calendar(){
 const {ledger,act,add}=useApp();
 const [selected,setSelected]=useState(today);
 const [tab,setTab]=useState<CalendarTab>('Calendar');
 const [note,setNote]=useState('');
 const day=new Date(selected+'T12:00:00');
 const year=day.getFullYear();
 const month=new Date(year,day.getMonth(),1);
 const currency=ledger.settings.currency;
 const locale=dateLocale(ledger.settings.locale);
 const journal=ledger.notes.find(item=>item.date===selected);
 useEffect(()=>{setNote(journal?.body||'');},[selected,journal?.body]);
 const monthLabel=month.toLocaleDateString(locale,{month:'long',year:'numeric'});
 const dayLabel=day.toLocaleDateString(locale,{weekday:'long',month:'short',day:'numeric'});
 const yearTx=useMemo(()=>filterTransactions(ledger.transactions,{from:`${year}-01-01`,to:`${year}-12-31`}),[ledger.transactions,year]);
 const {from,to}=monthBounds(selected);
 const monthTx=yearTx.filter(item=>item.date>=from&&item.date<=to);
 const dayTx=monthTx.filter(item=>item.date===selected);
 const scheduled=tab==='Daily'||tab==='Calendar'
  ?(ledger.settings.recurring||[]).filter(rule=>dueOccurrences(rule,selected,1000).dates.includes(selected))
  :[];
 function navigate(step:number,unit:'day'|'month'|'year'){
  const next=new Date(day);
  if(unit==='day')next.setDate(next.getDate()+step);
  else {
   next.setDate(1);
   next.setMonth(next.getMonth()+step*(unit==='year'?12:1));
   const lastDay=new Date(next.getFullYear(),next.getMonth()+1,0).getDate();
   next.setDate(Math.min(day.getDate(),lastDay));
  }
  if(next.getFullYear()>=1900&&next.getFullYear()<=2200)setSelected(today(next));
 }
 function openPeriod(date:string,next:CalendarTab){setSelected(date);setTab(next);}
 const showDetails=tab==='Daily'||tab==='Calendar';
 return <Page>
  <View accessibilityRole="tablist" style={{flexDirection:'row',borderBottomWidth:1,borderColor:C.line,marginBottom:12}}>
   {calendarTabs.map(item=><Pressable key={item} accessibilityRole="tab" accessibilityState={{selected:tab===item}} accessibilityLabel={`Show ${item.toLowerCase()} view`} onPress={()=>setTab(item)} style={{flex:1,minHeight:46,justifyContent:'center',alignItems:'center',borderBottomWidth:3,borderColor:tab===item?C.teal:'transparent'}}>
    <Text numberOfLines={1} adjustsFontSizeToFit style={{fontSize:13,fontWeight:tab===item?'800':'600',color:tab===item?C.teal:C.muted}}>{tr(item)}</Text>
   </Pressable>)}
  </View>
  {tab==='Calendar'&&<View style={{marginHorizontal:-20,marginBottom:12}}>
   <MonthGrid month={month} selected={selected} transactions={monthTx} currency={currency} weekStart={ledger.settings.weekStart??1} onNavigate={step=>navigate(step,'month')} onSelect={setSelected}/>
   <Pressable accessibilityRole="button" onPress={()=>setSelected(today())} style={{alignSelf:'flex-end',padding:14}}><Text style={s.link}>{tr("Today")}</Text></Pressable>
  </View>}
  {tab==='Daily'&&<PeriodHeading label={dayLabel} unit="day" onNavigate={step=>navigate(step,'day')}/>}
  {tab==='Monthly'&&<>
   <PeriodHeading label={monthLabel} unit="month" onNavigate={step=>navigate(step,'month')}/>
   <CalendarTotals totals={summary(monthTx)} currency={currency} showZero/>
   <Section title={tr("Days in this month")}/>
   {Array.from({length:Number(to.slice(-2))},(_,i)=>`${from.slice(0,-2)}${String(i+1).padStart(2,'0')}`).map(date=>{
    const entries=monthTx.filter(item=>item.date===date);
    return <Pressable key={date} accessibilityRole="button" onPress={()=>openPeriod(date,'Daily')} style={[s.row,{minHeight:50,paddingHorizontal:12,borderBottomWidth:1,borderColor:C.line}]}>
     <Text style={s.text}>{new Date(date+'T12:00:00').toLocaleDateString(locale,{weekday:'short',day:'numeric',month:'short'})}</Text>
     {entries.length>0&&<Text style={s.muted}>{formatMoney(summary(entries).net,currency)}</Text>}
     <Icon name="next" size={16} color={C.muted}/>
    </Pressable>;
   })}
  </>}
  {tab==='Yearly'&&<>
   <PeriodHeading label={String(year)} unit="year" onNavigate={step=>navigate(step,'year')}/>
   <CalendarTotals totals={summary(yearTx)} currency={currency} showZero/>
   <Section title={tr("Monthly breakdown")}/>
   {Array.from({length:12},(_,index)=>{
    const date=new Date(year,index,1);
    const prefix=today(date).slice(0,7);
    const entries=yearTx.filter(item=>item.date.startsWith(prefix));
    return <Pressable key={prefix} accessibilityRole="button" onPress={()=>openPeriod(today(date),'Monthly')}>
     <Card style={{padding:12}}>
      <View style={[s.row,{marginBottom:8}]}><Text style={s.section}>{date.toLocaleDateString(locale,{month:'long'})}</Text><Icon name="next" size={16} color={C.muted}/></View>
      <CalendarTotals totals={summary(entries)} currency={currency} showZero/>
     </Card>
    </Pressable>;
   })}
  </>}
  {showDetails&&<>
   {tab==='Calendar'&&<Section title={dayLabel}/>}
   {dayTx.length>0&&<CalendarTotals totals={summary(dayTx)} currency={currency}/>}
   {dayTx.length?<Card style={{paddingVertical:2,marginTop:10}}>{dayTx.map(item=><TransactionRow key={item.id} item={item}/>)}</Card>:<Empty icon="calendar" title={tr("No activity on this day")} body={tr("Your daily transactions will appear here.")} action={tr("Add transaction")} onPress={add}/>}
   {scheduled.length>0&&<Section title={tr("Scheduled items")}/>}
   {scheduled.map(rule=><Card key={rule.id}><Text style={s.text}>{rule.name} · {formatMoney(rule.amount,currency)}</Text><Text style={[s.muted,{marginTop:6}]}>{rule.mode==='reminder'?tr("Reminder only"):tr("Automatic on app open")}</Text></Card>)}
   <Section title={tr("Daily money journal")}/>
   <Field label={tr("Your note for this day")} value={note} onChangeText={setNote} multiline placeholder={tr("A small win, a spending reminder, a plan…")}/>
   <Btn title={tr("Save daily note")} secondary onPress={()=>act(()=>Store.saveNote({id:journal?.id||selected,date:selected,body:note.trim()}))}/>
  </>}
 </Page>;
}
export function Accounts(){const {ledger}=useApp();const [editing,setEditing]=useState<Account|undefined>();const [open,setOpen]=useState(false);return <Page><Btn title={tr("Add account")} icon="plus" onPress={()=>{setEditing(undefined);setOpen(true);}}/>{ledger.accounts.map(a=><Pressable key={a.id} onPress={()=>{setEditing(a);setOpen(true);}}><Card><View style={s.row}><View style={[s.iconBox,{backgroundColor:C.tealLight}]}><Icon name="wallet" color={C.teal}/></View><View style={{flex:1}}><Text style={s.section}>{a.name}</Text><Text style={[s.muted,{marginTop:5}]}>{a.type}{a.archived?' · Archived':''}</Text></View><Text style={s.amount}>{formatMoney(accountBalance(a,ledger.transactions),ledger.settings.currency)}</Text></View></Card></Pressable>)}<Sheet visible={open} title={editing?tr("Edit account"):tr("New account")} onClose={()=>setOpen(false)}><AccountForm key={editing?.id||'new'} existing={editing} onClose={()=>setOpen(false)}/></Sheet></Page>;}
export function Budgets(){
 const {ledger}=useApp();const [editing,setEditing]=useState<Budget|undefined>();const [open,setOpen]=useState(false);const list=filterTransactions(ledger.transactions,monthBounds());
 return <Page><Text style={[s.muted,{marginBottom:16}]}>Budget periods · {new Date().toLocaleDateString('en-US',{month:'long',year:'numeric'})}</Text><Btn title={tr("Create a budget")} icon="plus" onPress={()=>{setEditing(undefined);setOpen(true);}}/>{!ledger.budgets.length&&<Empty icon="target" title={tr("Make room for what matters")} body={tr("Set an overall monthly limit or plan a category like groceries.")}/>}{ledger.budgets.map(b=>{const usage=budgetUsage(b,ledger.transactions,today(),ledger.settings.weekStart);const amount=usage.spent;const limit=usage.limit;return <Pressable key={b.id} onPress={()=>{setEditing(b);setOpen(true);}}><Card><View style={s.row}><Text style={s.section}>{b.name}</Text><Text style={{color:amount>limit?C.red:C.teal,fontWeight:'700'}}>{Math.round(usage.ratio*100)}%</Text></View><Text style={[s.muted,{marginTop:8}]}>{usage.from} — {usage.to}{b.tag?' · #'+b.tag:''}{b.rollover?' · Rollover':''}</Text><Text style={[s.muted,{marginTop:10}]}>{formatMoney(amount,ledger.settings.currency)} of {formatMoney(limit,ledger.settings.currency)}</Text><Progress value={usage.ratio} color={amount>limit?C.red:C.teal}/><Text style={[s.muted,{marginTop:12,color:amount>limit?C.red:C.muted}]}>{amount>limit?'Over budget: ':'Remaining: '}{formatMoney(Math.abs(limit-amount),ledger.settings.currency)}</Text></Card></Pressable>;})}<Sheet visible={open} title={editing?'Edit budget':'New budget'} onClose={()=>setOpen(false)}><BudgetForm key={editing?.id||'new'} existing={editing} onClose={()=>setOpen(false)}/></Sheet></Page>;
}
export function Goals(){const {ledger}=useApp();const [editing,setEditing]=useState<Goal|undefined>();const [open,setOpen]=useState(false);return <Page><Btn title={tr("Add a savings goal")} icon="plus" onPress={()=>{setEditing(undefined);setOpen(true);}}/>{!ledger.goals.length&&<Empty icon="target" title={tr("Dream it. Plan it.")} body={tr("Track what you’ve allocated for an emergency fund, a trip, or something you love.")}/>}{ledger.goals.map(g=><Card key={g.id}><View style={s.row}><Text style={s.section}>{g.name}</Text>{g.saved>=g.target&&<Icon name="check" color={C.green}/>}</View><Text style={[s.muted,{marginTop:12}]}>{formatMoney(g.saved,ledger.settings.currency)} of {formatMoney(g.target,ledger.settings.currency)}</Text><Progress value={g.saved/g.target}/><Text style={[s.link,{marginTop:12}]}>{g.saved>=g.target?'Goal reached!':`${Math.round(g.saved/g.target*100)}% saved`}</Text><Btn secondary title={tr("Edit goal")} onPress={()=>{setEditing(g);setOpen(true);}}/><GoalAllocation goal={g}/></Card>)}<Sheet visible={open} title={editing?tr("Edit goal"):'New savings goal'} onClose={()=>setOpen(false)}><GoalForm key={editing?.id||'new'} existing={editing} onClose={()=>setOpen(false)}/></Sheet></Page>;}
export function BackupScreen(){return <Page><ExcelBackup/></Page>;}
export function TopSpending(){return <Page><SpendingReport/><FooterBanner/></Page>;}
export function More(){const {ledger,page}=useApp();const rows=[['Guide','list','Learn Walletway step by step'],['Templates','list','Reusable entries for everyday spending'],['Recurring entries','clock','Bills, salary and scheduled reminders'],['Debts','transfer','Money lent, borrowed and repayments'],['Appearance','filter','Theme and primary color'],['Categories','basket','Add and edit expense and income categories'],['Accounts','wallet','Cash, bank, cards and transfers'],['Budgets','target','Plan your monthly spending'],['Top spending categories','chart','See spending by category and date'],['Savings goals','star','Make progress toward your goals'],['Backup & restore','cloud','Export and import Excel backups'],['Settings','filter','Profile, currency and privacy']];return <Page><Card style={{backgroundColor:C.tealLight}}><View style={s.row}><View style={[s.iconBox,{backgroundColor:C.teal}]}><Text style={{color:'white',fontWeight:'800',fontSize:18}}>{ledger.settings.name.slice(0,1).toUpperCase()}</Text></View><View style={{flex:1}}><Text style={s.section}>{ledger.settings.name}</Text><Text style={[s.muted,{marginTop:5}]}>{tr("Your personal money space")}</Text></View></View></Card>{rows.map(([title,icon,desc])=><Pressable key={title} onPress={()=>page(title)}><Card><View style={s.row}><Icon name={icon} color={C.teal}/><View style={{flex:1,marginLeft:8}}><Text style={[s.text,{fontWeight:'700'}]}>{tr(title)}</Text><Text style={[s.muted,{marginTop:6}]}>{tr(desc)}</Text></View><Icon name="next" size={18} color={C.muted}/></View></Card></Pressable>)}<Text style={[s.muted,{textAlign:'center',marginTop:16}]}>{tr("Walletway 0.8.10")}</Text></Page>;}
const homeCardLabels:Record<string,string>={month:'Monthly income & expenses',budget:'Budget overview',recent:'Recent transactions'};
export function Settings(){const showDialog=useDialog();const {ledger,act,busy}=useApp();const [name,setName]=useState(ledger.settings.name);return <Page><Section title={tr("Profile")}/><Card>
 <Field label={tr("Your name")} value={name} onChangeText={setName} maxLength={60}/>
 <Text style={[s.muted,{marginBottom:12}]}>{tr("Active ledger ·")+" "}{ledger.settings.currency}</Text>
 <Btn title={tr("Save name")} disabled={busy||name.trim()===ledger.settings.name} onPress={()=>act(async()=>{if(!name.trim())throw new Error('Enter your name.');await Store.saveSettings({...ledger.settings,name:name.trim()});})}/>
 </Card><Section title={tr("Home card order")}/><Card>{homeCardOrder(ledger.settings.dashboardOrder).map((key,i,order)=><View key={key} style={[s.row,{marginBottom:8}]}><Text style={[s.text,{flex:1}]}>{tr(homeCardLabels[key])}</Text><Pressable accessibilityRole="button" accessibilityLabel={'Move '+homeCardLabels[key]+' up'} accessibilityState={{disabled:busy||i===0}} disabled={busy||i===0} onPress={()=>{const next=[...order];[next[i-1],next[i]]=[next[i],next[i-1]];act(()=>Store.saveSettings({...ledger.settings,dashboardOrder:next}));}} style={{padding:14}}><Icon name="up" color={i===0?C.line:C.teal}/></Pressable><Pressable accessibilityRole="button" accessibilityLabel={'Move '+homeCardLabels[key]+' down'} accessibilityState={{disabled:busy||i===order.length-1}} disabled={busy||i===order.length-1} onPress={()=>{const next=[...order];[next[i+1],next[i]]=[next[i],next[i+1]];act(()=>Store.saveSettings({...ledger.settings,dashboardOrder:next}));}} style={{padding:14}}><Icon name="arrowDown" color={i===order.length-1?C.line:C.teal}/></Pressable></View>)}</Card><LanguageSettings/><CurrencyLedgers/><ExcelBackup/><Preferences/><Section title={tr("Your privacy")}/><Card><Text style={[s.text,{lineHeight:25}]}>{tr("Financial records stay in the local SQLite database. Excel backups are saved to the location you choose and are not encrypted. Ads in this build are test ads and receive no financial records.")}</Text><View style={s.divider}/><Text style={[s.muted,{lineHeight:22}]}>{tr("Uninstalling or losing your phone can remove local data. Save an Excel backup for each ledger you want to keep. The local database itself is not encrypted in this build.")}</Text></Card><Btn title={tr("Export all transactions as CSV")} secondary icon="export" onPress={()=>showDialog('Export unencrypted CSV?',tr("The exported file contains your financial data."),[{text:'Cancel',style:'cancel'},{text:'Export',onPress:()=>act(()=>Backup.exportCSV(ledger))}])}/></Page>;}
export function Onboarding(){
 const {ledger,act,busy}=useApp();
 const [name,setName]=useState('');
 const [currency,setCurrency]=useState('INR');
 return <Page>
  <View style={{paddingTop:16,paddingBottom:24}}>
   <Text accessibilityRole="header" style={[s.heading,{fontSize:30}]}>{tr("Meet Walletway")}</Text>
   <Text style={[s.muted,{fontSize:16,lineHeight:24,marginTop:8}]}>{tr("Track income, expenses, and account balances.")}</Text>
  </View>
  <Card>
   <Field label={tr("What should we call you?")} value={name} onChangeText={setName} placeholder={tr("Your name (optional)")} maxLength={60}/>
   <CurrencyPicker value={currency} onChange={setCurrency} disabled={busy}/>
  </Card>
  <Btn title={tr("Let’s get started")} disabled={busy} onPress={()=>act(()=>Store.saveSettings({...ledger.settings,name:name.trim()||'Friend',currency,onboarding:true,locale:'en-IN',eveningReminder:false,reminderTime:'20:00'}))}/>
  <Text style={[s.muted,{textAlign:'center',lineHeight:20}]}>{tr("You can manage accounts and reminders later from More.")}</Text>
 </Page>;
}

export function Categories(){return <Page><CategoryList/></Page>;}

export function Appearance(){const {ledger,act,busy}=useApp();return <Page><Section title={tr("Appearance")}/><Card><Text style={s.label}>{tr("Theme")}</Text><View style={{flexDirection:'row'}}>{(['light','dark','system'] as const).map(theme=><Chip key={theme} title={theme==='light'?tr("Light"):theme==='dark'?tr("Dark"):tr("System")} selected={(ledger.settings.theme||'light')===theme} onPress={()=>act(()=>Store.saveSettings({...ledger.settings,theme}))}/>)}</View><Text style={[s.label,{marginTop:16}]}>{tr("Primary color")}</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:12}}>{PRIMARY_COLORS.map(color=><Pressable key={color} accessibilityRole="button" accessibilityLabel={`Primary color ${color}`} accessibilityState={{selected:(ledger.settings.primaryColor||PRIMARY_COLORS[0])===color}} disabled={busy} onPress={()=>act(()=>Store.saveSettings({...ledger.settings,primaryColor:color}))} style={{width:48,height:48,borderRadius:24,backgroundColor:color,alignItems:'center',justifyContent:'center'}}>{(ledger.settings.primaryColor||PRIMARY_COLORS[0])===color&&<Icon name="check" color="white"/>}</Pressable>)}</View></Card></Page>;}
