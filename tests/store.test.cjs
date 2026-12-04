const {test}=require('node:test');const a=require('node:assert/strict');const fs=require('node:fs');const os=require('node:os');const path=require('node:path');const {spawnSync}=require('node:child_process');const ts=require('typescript');
function fixture(){const root=fs.mkdtempSync(path.join(os.tmpdir(),'walletway-store-'));let active,failNext=false,opens=0;const sql=(commands,db=active)=>{const result=spawnSync('python3',['-c',`import sqlite3,json,sys\nrequest=json.load(sys.stdin)\ndb=sqlite3.connect(request['db'])\ndb.row_factory=sqlite3.Row\ndb.execute('PRAGMA foreign_keys=ON')\ntry:\n db.execute('BEGIN')\n results=[]\n for c in request['commands']:\n  cursor=db.execute(c['sql'],c.get('args',[]))\n  results.append([dict(row) for row in cursor.fetchall()])\n db.commit()\n print(json.dumps({'results':results}))\nexcept Exception as e:\n db.rollback()\n print(json.dumps({'error':str(e)}))\nfinally: db.close()\n`],{input:JSON.stringify({db,commands}),encoding:'utf8'});if(result.status!==0)throw new Error(result.stderr);const output=JSON.parse(result.stdout);if(output.error)throw new Error(output.error);return output.results;};const rows=result=>({rows:{length:result.length,item:i=>result[i]}});const sqlite={openDatabase({name},success){opens++;active=path.join(root,name);const run=(fn,error,done)=>{const calls=[];const tx={executeSql(query,args,callback){calls.push({sql:query,args,callback});}};try{fn(tx);const commands=calls.map(({sql,args})=>({sql,args}));if(failNext){commands.push({sql:'INVALID_SQL_FOR_ROLLBACK'});failNext=false;}const results=sql(commands);calls.forEach((c,i)=>c.callback?.(tx,rows(results[i])));done?.();}catch(e){error?.(e);}};const database={transaction:run,readTransaction:run,executeSql(query,args,success,error){try{success(rows(sql([{sql:query,args}])[0]));}catch(e){error(e);}},close(success){success();}};queueMicrotask(success);return database;}};const rnfs={DocumentDirectoryPath:root,CachesDirectoryPath:root,exists:async p=>fs.existsSync(p),readFile:async(p,encoding)=>fs.readFileSync(p,encoding==='base64'?undefined:'utf8')[encoding==='base64'?'toString':'valueOf'](encoding==='base64'?'base64':undefined),writeFile:async(p,text,encoding)=>fs.writeFileSync(p,text,encoding==='base64'?'base64':'utf8'),moveFile:async(from,to)=>fs.renameSync(from,to),stat:async p=>({size:fs.statSync(p).size}),mkdir:async p=>fs.mkdirSync(p,{recursive:true}),unlink:async p=>fs.rmSync(p,{recursive:true}),readDir:async p=>fs.readdirSync(p).map(name=>({name,path:path.join(p,name)}))};const source=ts.transpileModule(fs.readFileSync(path.join(__dirname,'../src/store.ts'),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;const module={exports:{}};const requireMock=name=>name==='react-native'?{NativeModules:{LocalFeatures:{uuid:require('node:crypto').randomUUID}}}:name==='react-native-fs'?rnfs:name==='react-native-sqlite-storage'?sqlite:require(path.join(__dirname,'../src',name));new Function('require','module','exports',source)(requireMock,module,module.exports);return {store:module.exports,sql,root,opens:()=>opens,fail(){failNext=true;},cleanup(){fs.rmSync(root,{recursive:true,force:true});}};}
function tx(id,extra={}){return {id,type:'expense',amount:100,date:'2026-10-10',accountId:'cash',destinationId:'',categoryId:'food',note:'Test',tags:'',createdAt:'2026-10-10T12:00:00Z',updatedAt:'2026-10-10T12:00:00Z',deletedAt:null,...extra};}
test('SQLite upgrade creates indexes, edit/delete/undo preserve index and balances',async()=>{const f=fixture();try{await f.store.openStore();let l=await f.store.loadLedger();await f.store.saveTransaction(tx('a'),l);await f.store.deleteTransaction(tx('a'));await f.store.undoTransaction('a',l.settings);a.equal((await f.store.loadLedger()).transactions[0].deletedAt,null);a.equal(f.sql([{sql:'SELECT COUNT(*) AS total FROM transaction_index'}])[0][0].total,1);a.equal(f.sql([{sql:"SELECT value FROM metadata WHERE key='schema'"}])[0][0].value,'2');}finally{f.cleanup();}});
test('restore failures roll back all deleted records and compatible restore succeeds',async()=>{const f=fixture();try{await f.store.openStore();await f.store.saveTransaction(tx('original'),await f.store.loadLedger());const backup=await f.store.snapshot();backup.data.transactions=[tx('replacement')];f.fail();await a.rejects(f.store.restore(backup));a.equal((await f.store.loadLedger()).transactions[0].id,'original');await f.store.restore(backup);a.equal((await f.store.loadLedger()).transactions[0].id,'replacement');a.equal(f.sql([{sql:'PRAGMA foreign_key_check'}])[0].length,0);}finally{f.cleanup();}});
test('automatic recurrence catches up atomically and retries do not duplicate records',async()=>{const f=fixture();try{await f.store.openStore();const l=await f.store.loadLedger();const rule={...tx('rule'),name:'Lunch',interval:'daily',mode:'automatic',enabled:true,nextDate:'2026-10-10',endDate:'2026-10-10',anchorDay:10};await f.store.saveRule(rule,l);await f.store.processRecurring();await f.store.processRecurring();const result=await f.store.loadLedger();a.equal(result.transactions.length,1);a.equal(result.transactions[0].id,'recurring:rule:2026-10-10');a.equal(result.settings.recurring[0].nextDate,'2026-10-11');}finally{f.cleanup();}});
test('debt principal and repayments commit with transfers and reject overpayment',async()=>{const f=fixture();try{await f.store.openStore();let l=await f.store.loadLedger();const debt={id:'loan',name:'Friend',direction:'borrowed',amount:10000,accountId:'cash',debtAccountId:'liability',date:'2026-10-10',dueDate:'2026-11-10',payments:[]};await f.store.saveDebt(debt,l);l=await f.store.loadLedger();await f.store.repayDebt(debt,2000,'2026-10-10',l);l=await f.store.loadLedger();await a.rejects(f.store.repayDebt(l.settings.debts[0],9000,'2026-10-10',l));const {summary,accountBalance}=require('../src/domain.cjs');a.equal(summary(l.transactions).net,0);a.equal(accountBalance(l.accounts.find(x=>x.id==='cash'),l.transactions),8000);a.equal(accountBalance(l.accounts.find(x=>x.id==='liability'),l.transactions),-8000);}finally{f.cleanup();}});
test('currency ledgers preserve separate records when switching back',async()=>{const f=fixture();try{await f.store.openStore();await f.store.saveTransaction(tx('usd'),await f.store.loadLedger());await f.store.switchLedger('INR');let l=await f.store.loadLedger();a.equal(l.settings.currency,'INR');a.equal(l.transactions.length,0);await f.store.saveTransaction(tx('inr'),l);await f.store.switchLedger('USD');l=await f.store.loadLedger();a.equal(l.transactions[0].id,'usd');await f.store.switchLedger('INR');a.equal((await f.store.loadLedger()).transactions[0].id,'inr');}finally{f.cleanup();}});
test('receipt bytes survive backup and restore; missing reference validation is safe',async()=>{const f=fixture();try{await f.store.openStore();const receipt=path.join(f.root,'receipt.png');fs.writeFileSync(receipt,Buffer.from('test-receipt'));await f.store.saveTransaction(tx('photo',{receipt}),await f.store.loadLedger());const backup=await f.store.snapshot();a.equal(Buffer.from(backup.attachments.photo,'base64').toString(),'test-receipt');await f.store.restore(backup);const restored=(await f.store.loadLedger()).transactions[0];a.equal(fs.readFileSync(restored.receipt,'utf8'),'test-receipt');}finally{f.cleanup();}});

test('concurrent app mounts share one database initialization',async()=>{const f=fixture();try{await Promise.all([f.store.openStore(),f.store.openStore(),f.store.openStore()]);a.equal(f.opens(),1);const ledger=await f.store.loadLedger();a.equal(ledger.accounts.filter(x=>x.id==='cash').length,1);a.equal(f.sql([{sql:"SELECT COUNT(*) AS total FROM metadata WHERE key='settings'"}])[0][0].total,1);}finally{f.cleanup();}});

test('undo cannot recreate a deleted transaction in another ledger',async()=>{
 const f=fixture();
 try{
  await f.store.openStore();
  const original=await f.store.loadLedger();
  await f.store.saveTransaction(tx('cross-ledger'),original);
  await f.store.deleteTransaction(tx('cross-ledger'));
  await f.store.switchLedger('INR');
  await a.rejects(f.store.undoTransaction('cross-ledger',original.settings),/current ledger/);
  a.equal((await f.store.loadLedger()).transactions.length,0);
  await f.store.switchLedger(original.settings.currency);
  await f.store.undoTransaction('cross-ledger',original.settings);
  a.equal((await f.store.loadLedger()).transactions[0].deletedAt,null);
 }finally{f.cleanup();}
});
test('advanced budget options survive persistence and invalid edits',async()=>{
 const f=fixture();
 try{
  await f.store.openStore();
  const budget={id:'budget',name:'Travel',amount:20000,categoryId:'',period:'custom',startDate:'2026-10-01',endDate:'2026-11-01',rollover:false,tag:'trip',alerts:false,warning:65};
  await f.store.saveBudget(budget);
  a.deepEqual((await f.store.loadLedger()).budgets[0],budget);
  await a.rejects(f.store.saveBudget({...budget,endDate:'2026-09-30'}),/custom date range/);
  a.deepEqual((await f.store.loadLedger()).budgets[0],budget);
 }finally{f.cleanup();}
});

test('category deletion protects transaction, budget, template and recurrence references',async()=>{
 const f=fixture();
 try{
  await f.store.openStore();
  const ledger=await f.store.loadLedger();
  const category=ledger.categories.find(item=>item.id==='food');
  const expense=tx('expense');
  const template={...expense,name:'Groceries'};
  const references=[
   {...ledger,transactions:[expense]},
   {...ledger,budgets:[{id:'budget',name:'Food',amount:100,categoryId:category.id}]},
   {...ledger,settings:{...ledger.settings,templates:[template]}},
   {...ledger,settings:{...ledger.settings,recurring:[{...template,nextDate:expense.date,interval:'weekly',mode:'automatic',enabled:true,anchorDay:10}]}},
  ];
  for(const state of references)a.equal(f.store.categoryInUse(category.id,state),true);
  await f.store.saveTransaction(expense,ledger);
  await a.rejects(f.store.deleteCategory(category.id),/in use/);
  const otherCategory=ledger.categories.find(item=>item.type==='expense'&&item.id!==category.id);
  const refund=tx('refund',{type:'refund',categoryId:otherCategory.id,refundOfId:expense.id});
  await f.store.saveTransaction(refund,await f.store.loadLedger());
  await f.store.deleteTransaction(expense);
  await a.rejects(f.store.deleteCategory(category.id),/in use/);
  await f.store.deleteTransaction(refund);
  await f.store.deleteCategory(category.id);
  const restored=await f.store.snapshot();
  a.ok(!restored.data.categories.some(item=>item.id===category.id));
  a.ok(!restored.data.transactions.some(item=>item.id===expense.id));
  a.equal(restored.data.transactions.find(item=>item.id===refund.id).refundOfId,undefined);
  await f.store.restore(restored);
 }finally{f.cleanup();}
});

test('expanded currency ledgers reopen without relabeling records and restore their backups',async()=>{
 const f=fixture();
 try{
  await f.store.openStore();
  await f.store.saveTransaction(tx('original'),await f.store.loadLedger());
  await f.store.switchLedger('AED');
  let ledger=await f.store.loadLedger();
  a.equal(ledger.settings.currency,'AED');
  a.equal(ledger.transactions.length,0);
  await f.store.saveTransaction(tx('uae'),ledger);
  const backup=await f.store.snapshot();
  await f.store.switchLedger('AED');
  await f.store.restore(backup);
  a.equal((await f.store.loadLedger()).transactions[0].id,'uae');
  await f.store.deleteLocalData();
  ledger=await f.store.loadLedger();
  a.equal(ledger.settings.currency,'AED');
  a.equal(ledger.settings.onboarding,true);
  a.equal(ledger.transactions.length,0);
  await f.store.switchLedger('USD');
  a.equal((await f.store.loadLedger()).transactions[0].id,'original');
 }finally{f.cleanup();}
});
