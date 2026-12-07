import {loadLanguage,saveLanguage,setLanguage,direction,t,type Language} from './i18n';
import {useDialog,DialogProvider} from './Dialog';
import {Guide} from './Guide';
import {Templates,Recurring,Debts} from './Planning';
import * as Local from './local';
import {setMoneyLocale} from './domain.cjs';
import React,{useState,useEffect,useRef} from 'react';
import {View,Text,SafeAreaView,StatusBar,Pressable,ActivityIndicator,BackHandler,Platform,AppState,useColorScheme} from 'react-native';
import {AppContext} from './context';
import type {ExcelDraft} from './context';
import {C,s,applyTheme,Header,Icon,Sheet,Btn} from './ui';
import {TransactionForm} from './forms';
import {Home,Transactions,Statistics,Calendar,More,TopSpending,Accounts,Budgets,Goals,BackupScreen,Settings,Categories,Appearance,Onboarding} from './screens';
import * as Store from './store';
import type {Ledger,Transaction} from './models';
const tabs=[['Home','home'],['Transactions','list'],['Calendar','calendar'],['Statistics','chart'],['More','dots']];
export default function App(){return <DialogProvider><WalletwayApp/></DialogProvider>;}
function WalletwayApp(){const showDialog=useDialog();
 const systemTheme=useColorScheme();const [locked,setLocked]=useState(false);const ledgerRef=useRef<Ledger|null>(null);const initialized=useRef(false);const loading=useRef(false);
 const [language,setAppLanguage]=useState<Language>('en');
 const [excelDraft,setExcelDraft]=useState<ExcelDraft|null>(null);
 const [draggingCategory,setDraggingCategory]=useState(false);
 const [ledger,setLedger]=useState<Ledger|null>(null);const [error,setError]=useState('');const [busy,setBusy]=useState(false);const busyRef=useRef(false);const [tab,setTab]=useState('Home');const [subpage,setSubpage]=useState('');const [form,setForm]=useState(false);const [editing,setEditing]=useState<Transaction|undefined>();const [undo,setUndo]=useState<{transactionId:string;datasetId:string;currency:string}|null>(null);
 async function initialize(){if(loading.current)return;loading.current=true;setError('');try{if(!initialized.current)setAppLanguage(await loadLanguage());await Store.openStore();await Store.processRecurring();const loaded=await Store.loadLedger();setLedger(loaded);if(!initialized.current){setLocked(!!loaded.settings.appLock);initialized.current=true;}}catch(e){setError(e instanceof Error?t(e.message):'Could not open your data.');}finally{loading.current=false;}}
 useEffect(()=>{initialize();},[]);
 ledgerRef.current=ledger;
 useEffect(()=>{const listener=AppState.addEventListener('change',state=>{if(state==='background'&&ledgerRef.current?.settings.appLock){setLocked(true);setForm(false);}if(state==='active'&&!busyRef.current)initialize();});return()=>listener.remove();},[]);
 useEffect(()=>{if(ledger)Local.syncReminders(ledger).catch(()=>{});},[ledger]);
 useEffect(()=>{const subscription=BackHandler.addEventListener('hardwareBackPress',()=>{if(form){setForm(false);return true;}if(subpage){setSubpage('');return true;}if(tab!=='Home'){setTab('Home');return true;}return false;});return()=>subscription.remove();},[form,subpage,tab]);
 useEffect(()=>{if(!form)setDraggingCategory(false);},[form]);
 useEffect(()=>{if(!undo)return;const timer=setTimeout(()=>setUndo(null),12000);return()=>clearTimeout(timer);},[undo]);
 async function act(operation:()=>Promise<unknown>){if(busyRef.current)return false;busyRef.current=true;setBusy(true);try{await operation();const next=await Store.loadLedger();if(next.settings.datasetId!==ledgerRef.current?.settings.datasetId||next.settings.currency!==ledgerRef.current?.settings.currency){setUndo(null);if(next.settings.appLock)setLocked(true);}setLedger(next);return true;}catch(e){showDialog(t("Could not complete this action"),e instanceof Error?t(e.message):'Please try again. Your saved data has been kept.');return false;}finally{busyRef.current=false;setBusy(false);}}
 function changeLanguage(value:Language){
  if(value!==language)void act(async()=>{await saveLanguage(value);setAppLanguage(value);});
 }
 function add(){setDraggingCategory(false);setEditing(undefined);setForm(true);}
 function edit(transaction:Transaction){if((ledger?.settings.debts||[]).some(d=>transaction.id==='debt:'+d.id||d.payments.some(p=>p.id===transaction.id))){showDialog(t("Debt transfer"),t("Manage this record under More → Debts."));return;}setDraggingCategory(false);setEditing(transaction);setForm(true);}
 function page(name:string){if(tabs.some(([t])=>t===name)){setTab(name);setSubpage('');}else setSubpage(name);}
 const mode=ledger?.settings.theme==='system'?(systemTheme||'light'):ledger?.settings.theme;applyTheme(mode,ledger?.settings.primaryColor);setMoneyLocale(ledger?.settings.locale||'en-IN');
 setLanguage(language);
 const base={flex:1,backgroundColor:C.bg,direction:direction()} as const;
 if(error)return <SafeAreaView style={base}><View style={{padding:26,flex:1,justifyContent:'center'}}><Text style={s.heading}>{t("Your data needs attention")}</Text><Text style={[s.text,{lineHeight:24,marginVertical:18}]}>{error}</Text><Text style={[s.muted,{marginBottom:22}]}>{t("Walletway has not reset or erased your ledger.")}</Text><Btn title={t("Try again")} onPress={initialize}/></View></SafeAreaView>;
 if(!ledger)return <SafeAreaView style={[base,{alignItems:'center',justifyContent:'center'}]}><ActivityIndicator color={C.teal} size="large"/><Text style={[s.muted,{marginTop:18}]}>{t("Opening your money space…")}</Text></SafeAreaView>;
 if(locked)return <SafeAreaView style={[base,{justifyContent:'center',padding:28}]}><Text style={s.heading}>{t("Walletway is locked")}</Text><Text style={[s.muted,{marginVertical:18}]}>{t("Unlock with your phone’s screen lock.")}</Text><Btn title={t("Unlock Walletway")} onPress={async()=>{try{if(await Local.authenticate())setLocked(false);}catch(e){showDialog(t("Unlock unavailable"),e instanceof Error?t(e.message):'Try again.');}}}/></SafeAreaView>;
 const current=subpage||tab;
 const screen=({'Guide':Guide,'Home':Home,'Transactions':Transactions,'Calendar':Calendar,'Statistics':Statistics,'More':More,'Top spending categories':TopSpending,'Accounts':Accounts,'Budgets':Budgets,'Savings goals':Goals,'Backup & restore':BackupScreen,'Settings':Settings,'Categories':Categories,'Appearance':Appearance,'Templates':Templates,'Recurring entries':Recurring,'Debts':Debts} as Record<string,React.ComponentType>)[current]||Home;
 const Screen=screen;
 return <AppContext.Provider value={{ledger,busy,language,changeLanguage,act,add,edit,page,undo:transaction=>setUndo(transaction?{transactionId:transaction.id,datasetId:ledger.settings.datasetId,currency:ledger.settings.currency}:null),excelDraft,setExcelDraft}}><SafeAreaView style={base}><StatusBar backgroundColor={C.bg} barStyle={mode==='dark'?'light-content':'dark-content'}/>{ledger.settings.onboarding?<>
 <Header title={current==='Home'?'Walletway':t(current)} subtitle={current==='Home'?t('Money Management'):current==='Statistics'?t('A clearer view of your money'):undefined} onBack={subpage?()=>setSubpage(''):undefined} right={<Pressable accessibilityLabel={t("Add transaction")} onPress={add} style={[s.iconBox,{backgroundColor:C.teal}]}><Icon name="plus" color="white"/></Pressable>}/>
 <View style={{flex:1}}><Screen key={ledger.settings.datasetId}/></View>
 {undo&&undo.datasetId===ledger.settings.datasetId&&undo.currency===ledger.settings.currency&&<View style={[s.row,{backgroundColor:'#18243A',paddingHorizontal:20,paddingVertical:14}]}><Text style={{color:'white',fontSize:13}}>{t("Transaction deleted")}</Text><Pressable onPress={async()=>{const t=undo;if(await act(()=>Store.undoTransaction(t.transactionId,t)))setUndo(null);}} accessibilityRole="button" hitSlop={12}><Text style={{color:'#6FDDD2',fontWeight:'800'}}>{t("Undo")}</Text></Pressable></View>}
 <View style={{flexDirection:'row',backgroundColor:C.surface,borderTopWidth:1,borderTopColor:C.line,paddingTop:10,paddingBottom:Platform.OS==='android'?12:5}}>{tabs.map(([name,icon])=><Pressable key={name} accessibilityRole="tab" accessibilityState={{selected:tab===name&&!subpage}} accessibilityLabel={t(name)} onPress={()=>{setTab(name);setSubpage('');}} style={{flex:1,minHeight:48,alignItems:'center',justifyContent:'center',gap:6}}><Icon name={icon} color={tab===name&&!subpage?C.teal:C.muted}/><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.65} style={{fontSize:name==='Transactions'?9:10,fontWeight:tab===name?'700':'500',color:tab===name&&!subpage?C.teal:C.muted}}>{t(name)}</Text></Pressable>)}</View>
 <Sheet scrollEnabled={!draggingCategory} visible={form} title={editing?t("Edit transaction"):t("Add transaction")} onClose={()=>{if(!busy)setForm(false);}}>{form&&<TransactionForm onDrag={setDraggingCategory} key={editing?.id||'new'} existing={editing} onClose={()=>setForm(false)}/>}</Sheet>
 </>:<><Header title={t("Welcome")}/><Onboarding/></>}
 {busy&&<View accessibilityLabel={t("Working")} style={{position:'absolute',top:0,right:0,padding:8}}><ActivityIndicator size="small" color={C.teal}/></View>}
 </SafeAreaView></AppContext.Provider>;
}
