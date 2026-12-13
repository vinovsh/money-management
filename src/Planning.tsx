import {Converter} from './Converter';
import {CurrencyPicker} from './CurrencyPicker';
import {t as tr} from './i18n';
import {useDialog} from './Dialog';
import React,{useEffect,useRef,useState} from 'react';
import {AppState,Linking,View,Text,Switch,Pressable,Image} from 'react-native';
import {useApp} from './context';
import {Page} from './screens';
import {Card,Btn,Chip,Field,Section,Sheet,Empty,C,s} from './ui';
import {DateField} from './DateField';
import {ClockPicker} from './TimeField';
import {formatTime} from './time.cjs';
import {TransactionForm} from './forms';
import {today,moneyToMinor,signedMoneyToMinor,formatMoney,minorToInput,validDate} from './domain.cjs';
import {dueOccurrences,budgetUsage} from './planning.cjs';
import * as Store from './store';
import * as Local from './local';
import * as Backup from './backup';
import type {EntryTemplate,RecurringRule,Debt,Goal} from './models';
export function Templates(){const showDialog=useDialog();const {ledger,act}=useApp();const [selected,setSelected]=useState<EntryTemplate>();return <Page><Text style={[s.muted,{marginBottom:16}]}>{tr("Save a reusable template from the Add Transaction form. Tap one to start a new transaction.")}</Text>{!(ledger.settings.templates||[]).length&&<Empty title={tr("Your regular entries")} body={tr("Save a template for coffee, travel, salary or any entry you repeat.")}/>}{(ledger.settings.templates||[]).map(t=><Card key={t.id}><Text style={s.section}>{t.name}</Text><Text style={[s.muted,{marginVertical:12}]}>{t.type} · {formatMoney(t.amount,ledger.settings.currency)}</Text><Btn title={tr("Use template")} onPress={()=>setSelected(t)}/><Btn secondary title={tr("Delete template")} onPress={()=>showDialog('Delete template?','Saved transactions are kept.',[{text:'Cancel'},{text:'Delete',style:'destructive',onPress:()=>act(()=>Store.saveSettings({...ledger.settings,templates:(ledger.settings.templates||[]).filter(x=>x.id!==t.id)}))}])}/></Card>)}<Sheet visible={!!selected} title={tr("New transaction from template")} onClose={()=>setSelected(undefined)}>{selected&&<TransactionForm initialTemplate={selected} onDrag={()=>{}} onClose={()=>setSelected(undefined)}/>}</Sheet></Page>;}
export function Recurring(){const showDialog=useDialog();const {ledger,act,busy}=useApp();const [open,setOpen]=useState(false);const [template,setTemplate]=useState('');const [date,setDate]=useState(today());const [interval,setInterval]=useState<RecurringRule['interval']>('monthly');const [mode,setMode]=useState<RecurringRule['mode']>('reminder');const [end,setEnd]=useState('');const [endEnabled,setEndEnabled]=useState(false);const rules=ledger.settings.recurring||[];
 async function save(){await act(async()=>{const t=ledger.settings.templates?.find(t=>t.id===template);if(!t)throw new Error('Save and choose an entry template first.');if(!validDate(date)||(endEnabled&&(!validDate(end)||end<date)))throw new Error('Choose valid schedule dates.');await Store.saveRule({...t,id:Store.id(),nextDate:date,interval,mode,enabled:true,anchorDay:Number(date.slice(8)),...(endEnabled?{endDate:end}:{})},ledger);setOpen(false);});}
 return <Page><Btn title={tr("Add recurring entry")} icon="plus" onPress={()=>setOpen(true)}/><Text style={[s.muted,{marginVertical:12}]}>{tr("Reminder-only is the default. Automatic entries are recorded when you open the app. Backlogs over 30 occurrences require review.")}</Text>{!rules.length&&<Empty title={tr("Plan bills and income")} body={tr("Create a transaction template, then schedule it here.")}/>}{rules.map(r=>{const due=dueOccurrences(r);const ended=!!r.endDate&&r.nextDate>r.endDate;return <Card key={r.id}><View style={s.row}><Text style={[s.section,{flex:1}]}>{r.name}</Text><Switch value={r.enabled} onValueChange={enabled=>{act(()=>Store.saveRule({...r,enabled},ledger));}}/></View><Text style={[s.muted,{marginVertical:12}]}>{formatMoney(r.amount,ledger.settings.currency)} · {r.interval} · {r.mode}{ended?' · Finished':` · Next: ${r.nextDate}`}</Text>{due.dates.length>0&&<><Text style={[s.text,{marginBottom:10}]}>{due.needsReview?'Large backlog: review one occurrence at a time.':'Due for review: '+r.nextDate}</Text><Btn title={'Record '+r.nextDate} disabled={busy} onPress={()=>act(()=>Store.recordOccurrence(r,r.nextDate,ledger))}/><Btn secondary title={tr("Skip this occurrence")} disabled={busy} onPress={()=>act(()=>Store.recordOccurrence(r,r.nextDate,ledger,true))}/></>}<Btn secondary title={tr("Remove schedule")} onPress={()=>showDialog('Remove schedule?','Previously recorded entries stay in your ledger.',[{text:'Cancel'},{text:'Remove',style:'destructive',onPress:()=>act(()=>Store.saveSettings({...ledger.settings,recurring:rules.filter(x=>x.id!==r.id)}))}])}/></Card>;})}<Sheet visible={open} title={tr("Recurring entry")} onClose={()=>setOpen(false)}><Text style={s.label}>{tr("Entry template")}</Text><View style={{flexDirection:'row',flexWrap:'wrap'}}>{(ledger.settings.templates||[]).map(t=><Chip key={t.id} title={t.name} selected={template===t.id} onPress={()=>setTemplate(t.id)}/>)}</View>{!ledger.settings.templates?.length&&<Text style={[s.muted,{marginVertical:12}]}>{tr("Open Add Transaction and save a template first.")}</Text>}<DateField label={tr("First date")} value={date} onChangeText={setDate}/><Section title={tr("Repeat")}/><View style={{flexDirection:'row',flexWrap:'wrap'}}>{(['daily','weekly','monthly','yearly'] as const).map(i=><Chip key={i} title={i} selected={interval===i} onPress={()=>setInterval(i)}/>)}</View><Section title={tr("Entry mode")}/><Chip title={tr("Reminder only")} selected={mode==='reminder'} onPress={()=>setMode('reminder')}/><Chip title={tr("Automatic on app open")} selected={mode==='automatic'} onPress={()=>setMode('automatic')}/><View style={[s.row,{marginVertical:16}]}><Text style={s.text}>{tr("End date")}</Text><Switch value={endEnabled} onValueChange={v=>{setEndEnabled(v);if(!end)setEnd(date);}}/></View>{endEnabled&&<DateField label={tr("Last occurrence")} value={end} onChangeText={setEnd}/>}<Btn title={tr("Save schedule")} disabled={busy} onPress={save}/></Sheet></Page>;
}
export function Debts(){const {ledger,act,busy}=useApp();const [open,setOpen]=useState(false);const [name,setName]=useState('');const [amount,setAmount]=useState('');const [direction,setDirection]=useState<Debt['direction']>('lent');const [account,setAccount]=useState(ledger.accounts.find(a=>!a.archived&&a.type!=='Debt')?.id||'');const [date,setDate]=useState(today());const [due,setDue]=useState(today());const [repaying,setRepaying]=useState<Debt>();const [payment,setPayment]=useState('');const [paymentDate,setPaymentDate]=useState(today());
 return <Page><Btn title={tr("Record money lent or borrowed")} icon="plus" onPress={()=>setOpen(true)}/><Text style={[s.muted,{marginVertical:12}]}>{tr("Principal and repayments move between your payment account and a receivable or liability account. They do not count as income or spending.")}</Text>{!(ledger.settings.debts||[]).length&&<Empty title={tr("Keep track of repayments")} body={tr("Record who owes you, or whom you owe.")}/>}{(ledger.settings.debts||[]).map(d=>{const remaining=d.amount-d.payments.reduce((n,p)=>n+p.amount,0);return <Card key={d.id}><Text style={s.section}>{d.name}</Text><Text style={[s.muted,{marginVertical:10}]}>{d.direction==='lent'?'Owed to you':'You owe'} · Due {d.dueDate}</Text><Text style={[s.amount,{color:remaining&&d.dueDate<today()?C.red:C.ink}]}>{formatMoney(remaining,ledger.settings.currency)}</Text>{remaining>0&&<Btn title={tr("Record repayment")} onPress={()=>{setRepaying(d);setPayment('');setPaymentDate(today());}}/>}{d.payments.map(p=><Text key={p.id} style={[s.muted,{marginTop:6}]}>{p.date} · Repaid {formatMoney(p.amount,ledger.settings.currency)}</Text>)}</Card>;})}<Sheet visible={open} title={tr("New debt")} onClose={()=>setOpen(false)}><Field label={tr("Person or description")} value={name} onChangeText={setName} maxLength={80}/><Chip title={tr("I lent money")} selected={direction==='lent'} onPress={()=>setDirection('lent')}/><Chip title={tr("I borrowed money")} selected={direction==='borrowed'} onPress={()=>setDirection('borrowed')}/><Field label={tr("Principal")} value={amount} onChangeText={setAmount} keyboardType="decimal-pad"/><Section title={tr("Payment account")}/>{ledger.accounts.filter(a=>!a.archived&&a.type!=='Debt').map(a=><Chip key={a.id} title={a.name} selected={account===a.id} onPress={()=>setAccount(a.id)}/>)}<DateField label={tr("Transaction date")} value={date} onChangeText={setDate}/><DateField label={tr("Repayment due")} value={due} onChangeText={setDue}/><Btn title={tr("Save debt")} disabled={busy} onPress={()=>act(async()=>{const id=Store.id();await Store.saveDebt({id,name:name.trim(),direction,amount:moneyToMinor(amount,ledger.settings.currency),accountId:account,debtAccountId:'debt-account:'+id,date,dueDate:due,payments:[]},ledger);setOpen(false);setName('');setAmount('');})}/></Sheet><Sheet visible={!!repaying} title={tr("Record repayment")} onClose={()=>setRepaying(undefined)}><Field label={tr("Amount repaid")} value={payment} onChangeText={setPayment} keyboardType="decimal-pad"/><DateField label={tr("Repayment date")} value={paymentDate} onChangeText={setPaymentDate}/><Btn title={tr("Save repayment")} disabled={busy} onPress={()=>act(async()=>{if(repaying)await Store.repayDebt(repaying,moneyToMinor(payment,ledger.settings.currency),paymentDate,ledger);setRepaying(undefined);})}/></Sheet></Page>;
}
export function GoalAllocation({goal}:{goal:Goal}){const {ledger,act,busy}=useApp();const [open,setOpen]=useState(false);const [amount,setAmount]=useState('');return <><Btn secondary title={tr("Add or withdraw allocation")} onPress={()=>setOpen(true)}/>{(ledger.settings.goalContributions||[]).filter(c=>c.goalId===goal.id).slice(-5).reverse().map(c=><Text key={c.id} style={[s.muted,{marginTop:5}]}>{c.date} · {formatMoney(c.amount,ledger.settings.currency)}</Text>)}<Sheet visible={open} title={goal.name+' allocation'} onClose={()=>setOpen(false)}><Field label={tr("Allocation (negative to withdraw)")} value={amount} onChangeText={setAmount} keyboardType="numbers-and-punctuation"/><Text style={[s.muted,{marginBottom:16}]}>{tr("Allocations track your plan and do not change account balances.")}</Text><Btn title={tr("Save allocation")} disabled={busy} onPress={()=>act(async()=>{await Store.contributeGoal(goal,signedMoneyToMinor(amount,ledger.settings.currency),today(),ledger);setOpen(false);setAmount('');})}/></Sheet></>;}
export function Preferences(){
 const showDialog=useDialog();
 const {ledger,act,busy}=useApp();
 const settings=ledger.settings;
 const [clock,setClock]=useState(false);
 const [allowed,setAllowed]=useState<boolean|null>(null);
 const [testing,setTesting]=useState(false);
 const [notificationBusy,setNotificationBusy]=useState(false);
 const notificationRef=useRef(false);
 const save=(patch:Partial<typeof settings>)=>act(()=>Store.saveSettings({...settings,...patch}));

 useEffect(()=>{
  let active=true;
  const refresh=()=>{void Local.notificationsAllowed().then(value=>{if(active)setAllowed(value);}).catch(()=>{});};
  refresh();
  const subscription=AppState.addEventListener('change',state=>{if(state==='active')refresh();});
  return()=>{active=false;subscription.remove();};
 },[]);

 async function checkPermission(){
  const granted=await Local.requestNotifications();
  setAllowed(granted);
  return granted;
 }
 async function runNotificationAction(action:()=>Promise<void>){
  if(notificationRef.current)return;
  notificationRef.current=true;
  setNotificationBusy(true);
  try{await action();}
  catch(e){showDialog(tr('Could not complete this action'),e instanceof Error?tr(e.message):tr('Try again.'));}
  finally{notificationRef.current=false;setNotificationBusy(false);}
 }
 function toggleReminder(key:'eveningReminder'|'budgetAlerts',enabled:boolean){
  return runNotificationAction(async()=>{
   if(await save({[key]:enabled})&&enabled)await checkPermission();
  });
 }
 const notificationDisabled=busy||notificationBusy;
 const blocked=allowed===false&&(!!settings.eveningReminder||!!settings.budgetAlerts||testing);

 return <><Section title={tr('Reminders')}/><Card>
  <View style={s.row}>
   <Text style={[s.text,{flex:1}]}>{tr('Evening expense reminder')}</Text>
   <Switch accessibilityLabel={tr('Evening expense reminder')} trackColor={{true:C.teal}} disabled={notificationDisabled}
    value={!!settings.eveningReminder} onValueChange={enabled=>void toggleReminder('eveningReminder',enabled)}/>
  </View>
  <Pressable disabled={notificationDisabled} onPress={()=>setClock(true)} accessibilityRole="button" style={{paddingVertical:18}}>
   <Text style={s.text}>{tr('Reminder time ·')+' '+formatTime(settings.reminderTime||'20:00')}</Text>
  </Pressable>
  <Text style={[s.muted,{lineHeight:22}]}>{tr('Daily around this time, using your phone’s local notifications. Battery settings can delay delivery.')}</Text>
  <View style={[s.row,{marginTop:16}]}>
   <Text style={[s.text,{flex:1}]}>{tr('Budget threshold alerts')}</Text>
   <Switch accessibilityLabel={tr('Budget threshold alerts')} trackColor={{true:C.teal}} disabled={notificationDisabled}
    value={!!settings.budgetAlerts} onValueChange={enabled=>void toggleReminder('budgetAlerts',enabled)}/>
  </View>
  {blocked&&<View style={{marginTop:12}}>
   <Text accessibilityLiveRegion="polite" style={[s.muted,{marginBottom:8}]}>{tr('Notifications are disabled. Enable them in your phone’s app settings.')}</Text>
   <Btn secondary title={tr('Open settings')} onPress={()=>runNotificationAction(()=>Linking.openSettings())}/>
  </View>}
  <Btn secondary title={tr('Test notification')} disabled={notificationDisabled} onPress={()=>runNotificationAction(async()=>{
   setTesting(true);
   if(await checkPermission()){
    const delivered=await Local.sendTestNotification('Walletway',tr('Your local reminders are ready.'));
    if(!delivered)setAllowed(await Local.notificationsAllowed());
   }
  })}/>
 </Card><ClockPicker visible={clock} value={settings.reminderTime||'20:00'} onClose={()=>setClock(false)} onChange={value=>{save({reminderTime:value});setClock(false);}}/>
 <Section title={tr("Locale and calendar")}/><Card><Text style={s.label}>{tr("Number formatting")}</Text><View style={{flexDirection:'row',flexWrap:'wrap'}}>{[['en-IN','India'],['en-US','United States'],['en-GB','United Kingdom']].map(([locale,label])=><Chip key={locale} title={tr(label)} disabled={busy} selected={(settings.locale||'en-IN')===locale} onPress={()=>save({locale})}/>)}</View><Text style={s.label}>{tr("First day of week")}</Text><View style={{flexDirection:'row',flexWrap:'wrap'}}>{[[0,'Sunday'],[1,'Monday'],[6,'Saturday']].map(([day,label])=><Chip key={day} title={tr(String(label))} disabled={busy} selected={(settings.weekStart??1)===day} onPress={()=>save({weekStart:Number(day)})}/>)}</View></Card>
 <Section title={tr("Privacy and data")}/><Card><View style={s.row}><Text style={[s.text,{flex:1}]}>{tr("Lock app with biometrics or screen lock")}</Text><Switch disabled={busy} value={!!settings.appLock} onValueChange={async enabled=>{await act(async()=>{if(await Local.authenticate())await Store.saveSettings({...settings,appLock:enabled});});}}/></View><Text style={[s.muted,{marginTop:10,lineHeight:22}]}>{tr("Uses supported biometrics or your phone’s PIN, pattern or password when opening the app. This does not encrypt the live database.")}</Text><Btn secondary title={tr("Privacy policy")} onPress={()=>showDialog(tr("Walletway privacy"),'Financial records and receipts stay on your device. Local reminders use Android services. Exports contain your records and are shared only when you choose. Excel backups are not password protected. Test advertising receives no financial records. Uninstalling can delete local records. No analytics are added. Contact and store disclosures must be configured before public release.')}/><Btn danger title={tr("Delete this ledger’s data")} onPress={()=>showDialog(tr("Delete this ledger’s local records?"),tr("This permanently clears the selected ledger, templates, debts, goals and attached receipts. Other currency ledgers are kept. Export an Excel backup first."),[{text:'Cancel'},{text:'Delete everything',style:'destructive',onPress:()=>act(async()=>{await Local.clearReminders();await Store.deleteLocalData();})}])}/></Card></>;
}
export function RecoveryCopies(){const showDialog=useDialog();const {act}=useApp();const [copies,setCopies]=useState<{path:string;date:string}[]>([]);const [preview,setPreview]=useState<any>();return <Page><Text style={[s.muted,{marginBottom:16}]}>{tr("Safety copies are stored privately before a restore. They can recover the previous ledger on this phone.")}</Text><Btn title={tr("Find safety copies")} onPress={()=>act(async()=>setCopies(await Backup.safetyCopies()))}/>{copies.map(c=><Card key={c.path}><Text style={s.text}>{c.date}</Text><Btn secondary title={tr("Preview recovery")} onPress={()=>act(async()=>setPreview(await Backup.readSafetyCopy(c.path)))}/></Card>)}{preview&&<Card><Text style={s.section}>{tr("Recovery preview")}</Text><Text style={[s.muted,{marginVertical:12}]}>{preview.data.transactions.length} transactions · {preview.createdAt}</Text><Btn title={tr("Restore this copy")} onPress={()=>showDialog('Replace current records?','A new safety copy will preserve the current ledger first.',[{text:'Cancel'},{text:'Restore',onPress:()=>act(async()=>{await Backup.safetySnapshot();await Store.restore(preview);setPreview(undefined);})}])}/></Card>}</Page>;}

export function CurrencyLedgers(){
 const showDialog=useDialog();
 const {ledger,act,busy}=useApp();
 const currency=ledger.settings.currency;
 function switchCurrency(code:string){
  showDialog(tr('Switch currency ledger?'),tr('Open the {currency} ledger. Your current records are kept.',{currency:code}),[
   {text:'Cancel',style:'cancel'},
   {text:'Switch',onPress:()=>act(async()=>{
    await Store.switchLedger(code);
    await Local.clearReminders().catch(()=>{});
   })},
  ]);
 }
 return <>
  <Section title={tr("Separate currency ledgers")}/>
  <Card>
   <Text style={[s.muted,{marginBottom:14,lineHeight:22}]}>{tr('Each currency has its own records, balances and backups.')}</Text>
   <CurrencyPicker label={tr("Ledger currency")} value={currency} onChange={switchCurrency} disabled={busy}/>
  </Card>
  <Converter key={currency} currency={currency}/>
 </>;
}
