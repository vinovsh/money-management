const {test}=require('node:test');const a=require('node:assert/strict');const p=require('../src/planning.cjs');const d=require('../src/domain.cjs');
function tx(date,amount,type='expense',extra={}){return {id:date+amount,type,amount,date,categoryId:'food',accountId:'cash',note:'',tags:'home',createdAt:date,updatedAt:date,deletedAt:null,...extra};}
test('monthly schedules preserve original day through short and leap months',()=>{a.equal(p.nextOccurrence('2026-01-31','monthly',31),'2026-02-28');a.equal(p.nextOccurrence('2026-02-28','monthly',31),'2026-03-31');a.equal(p.nextOccurrence('2024-02-29','yearly',29),'2025-02-28');a.equal(p.nextOccurrence('2025-02-28','yearly',29),'2026-02-28');a.equal(p.nextOccurrence('2026-12-31','daily'),'2027-01-01');});
test('large recurrence backlogs request review without an unbounded loop',()=>{const rule={enabled:true,nextDate:'2020-01-01',interval:'daily',anchorDay:1};const due=p.dueOccurrences(rule,'2026-10-10');a.equal(due.dates.length,31);a.equal(due.needsReview,true);a.deepEqual(p.dueOccurrences({...rule,enabled:false},'2026-10-10').dates,[]);a.equal(p.dueOccurrences({...rule,endDate:'2020-01-02'},'2026-10-10').dates.length,2);});
test('weekly budget boundaries respect the selected week start',()=>{a.deepEqual(p.budgetRange({period:'weekly'},'2026-10-11',1),{from:'2026-10-05',to:'2026-10-11'});a.deepEqual(p.budgetRange({period:'weekly'},'2026-10-11',0),{from:'2026-10-11',to:'2026-10-17'});});
test('rollover includes unused and overspent balance without double-counting refunds',()=>{const b={amount:10000,categoryId:'food',period:'monthly',rollover:true,startDate:'2026-08-01'};const txs=[tx('2026-08-01',5000),tx('2026-09-01',18000),tx('2026-09-03',2000,'refund'),tx('2026-10-01',3000)];const u=p.budgetUsage(b,txs,'2026-10-10');a.equal(u.limit,9000);a.equal(u.spent,3000);a.equal(u.remaining,6000);});
test('custom and tag budgets only include eligible records',()=>{const b={amount:10000,categoryId:'food',period:'custom',startDate:'2026-10-01',endDate:'2026-10-03',tag:'home'};const u=p.budgetUsage(b,[tx('2026-10-02',1000),tx('2026-10-02',4000,'expense',{tags:'work'}),tx('2026-10-04',5000)],'2026-10-10');a.equal(u.spent,1000);});
test('period comparisons use an equal prior day count across month and DST boundaries',()=>{a.deepEqual(p.previousRange('2026-03-01','2026-03-31'),{from:'2026-01-29',to:'2026-02-28'});a.equal(d.dayCount('2026-03-01','2026-03-31'),31);});
test('debt transfers preserve income and spending while changing cash and liability',()=>{const cash={id:'cash',opening:0};const liability={id:'debt',opening:0};const borrowed=tx('2026-10-01',10000,'transfer',{accountId:'debt',destinationId:'cash'});const repaid=tx('2026-10-02',2500,'transfer',{accountId:'cash',destinationId:'debt'});a.equal(d.accountBalance(cash,[borrowed,repaid]),7500);a.equal(d.accountBalance(liability,[borrowed,repaid]),-7500);a.equal(d.summary([borrowed,repaid]).net,0);});
test('backup validation includes planning and attachment references and rejects malformed input',()=>{const account={id:'cash',name:'Cash',opening:0,archived:false};const transaction=tx('2026-10-01',100);const snap={format:'moneywise-backup',version:1,data:{accounts:[account],categories:d.CATEGORY_SEEDS,transactions:[transaction],budgets:[],notes:[],goals:[],settings:{currency:'INR',name:'Friend',theme:'system',templates:[],recurring:[],debts:[],weekStart:0}},attachments:{[transaction.id]:'aGVsbG8='}};a.equal(d.validateSnapshot(snap),snap);a.throws(()=>d.validateSnapshot({...snap,attachments:{missing:'aGVsbG8='}}));a.throws(()=>d.validateSnapshot({...snap,data:{...snap.data,settings:{...snap.data.settings,recurring:[{id:'bad',nextDate:'2026-02-30'}]}}}));});

test('financial totals reject unsafe integer overflow instead of losing precision',()=>{a.throws(()=>d.summary([tx('2026-10-01',Number.MAX_SAFE_INTEGER),tx('2026-10-02',1)]));a.throws(()=>d.accountBalance({id:'cash',opening:Number.MAX_SAFE_INTEGER},[tx('2026-10-01',1,'income')]));});

test('Home order omits the removed card and accepts both current and legacy backups',()=>{
 const legacy=['recent','today','month','budget'];
 const current=['recent','month','budget'];
 a.deepEqual(p.homeCardOrder(),['month','budget','recent']);
 a.deepEqual(p.homeCardOrder(legacy),current);
 a.deepEqual(legacy,['recent','today','month','budget']);
 a.doesNotThrow(()=>p.validatePlanning({dashboardOrder:legacy},[],[]));
 a.doesNotThrow(()=>p.validatePlanning({dashboardOrder:current},[],[]));
 a.throws(()=>p.validatePlanning({dashboardOrder:['month','today','recent']},[],[]),/Invalid dashboard order/);
 a.throws(()=>p.validatePlanning({dashboardOrder:['month','month','budget','recent']},[],[]),/Invalid dashboard order/);
});
