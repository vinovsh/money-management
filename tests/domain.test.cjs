const {test}=require('node:test');const a=require('node:assert/strict');const d=require('../src/domain.cjs');
const accounts=[{id:'cash',name:'Cash',opening:10000,archived:false},{id:'bank',name:'Bank',opening:0,archived:false}];
function tx(type,amount,extra={}){return {id:Math.random().toString(),type,amount,date:'2026-10-07',accountId:'cash',destinationId:'',categoryId:type==='income'?'salary':'food',note:'',tags:'',createdAt:'2026-10-07T12:00:00Z',updatedAt:'2026-10-07T12:00:00Z',deletedAt:null,...extra};}
test('decimal parsing stays exact and rejects ambiguous or unsafe input',()=>{a.equal(d.moneyToMinor('0.29'),29);a.equal(d.moneyToMinor('48.50'),4850);a.equal(d.moneyToMinor('12.3'),1230);for(const s of ['0','-1','1.001','1e4','NaN','1,234','99999999999999'])a.throws(()=>d.moneyToMinor(s));a.equal(d.signedMoneyToMinor('-10.25'),-1025);});
test('refunds reduce spending; transfers never inflate income or expenses',()=>{const list=[tx('expense',4850),tx('income',100000),tx('refund',850),tx('transfer',2000,{destinationId:'bank'})];a.deepEqual(d.summary(list),{expenses:4850,refunds:850,spending:4000,income:100000,net:96000});a.equal(d.accountBalance(accounts[0],list),104000);a.equal(d.accountBalance(accounts[1],list),2000);});
test('Statistics separates income categories from net expense categories',()=>{
 const records=[
  tx('expense',6000),tx('expense',2000,{categoryId:'transport'}),
  tx('refund',1000),tx('refund',3000,{categoryId:'transport'}),
  tx('income',14000),tx('income',6000,{categoryId:'gift'}),
  tx('income',500,{deletedAt:'now'}),tx('transfer',4000),
 ];
 a.deepEqual(d.categoryTotals(records,'income'),[{id:'salary',amount:14000},{id:'gift',amount:6000}]);
 a.deepEqual(d.categoryTotals(records),[{id:'food',amount:5000},{id:'transport',amount:-1000}]);
});
test('calendar dates and leap years are validated',()=>{a.equal(d.validDate('2024-02-29'),true);a.equal(d.validDate('2026-02-29'),false);a.equal(d.validDate('2026-13-01'),false);a.equal(d.validDate('2026-10-7'),false);a.equal(d.dayCount('2026-10-01','2026-10-07'),7);a.deepEqual(d.monthBounds('2024-02-02'),{from:'2024-02-01',to:'2024-02-29'});});
test('filters match date, account including transfer destination, and notes',()=>{const list=[tx('expense',100,{note:'Weekly groceries'}),tx('expense',200,{date:'2026-09-01'}),tx('transfer',300,{destinationId:'bank'}),tx('expense',400,{deletedAt:'now'})];a.equal(d.filterTransactions(list,{from:'2026-10-01',to:'2026-10-31',search:'groceries'}).length,1);a.equal(d.filterTransactions(list,{accountId:'bank'}).length,1);a.equal(d.filterTransactions(list,{}).length,3);});
test('same-account transfers and wrong category types are rejected',()=>{a.throws(()=>d.validateTransaction(tx('transfer',100,{destinationId:'cash'}),accounts,d.CATEGORY_SEEDS));a.throws(()=>d.validateTransaction(tx('expense',100,{categoryId:'salary'}),accounts,d.CATEGORY_SEEDS));d.validateTransaction(tx('transfer',100,{destinationId:'bank'}),accounts,d.CATEGORY_SEEDS);});
test('deleted transactions are absent from balances and category totals',()=>{const list=[tx('expense',100),tx('refund',200),tx('income',900),tx('expense',9999,{deletedAt:'now'})];a.equal(d.categoryTotals(list)[0].amount,-100);a.equal(d.accountBalance(accounts[0],list),11000);});
function snap(){return {format:'moneywise-backup',version:1,data:{accounts,categories:d.CATEGORY_SEEDS,transactions:[tx('expense',100)],budgets:[],notes:[],goals:[],settings:{currency:'USD',name:'Friend'}}};}
test('restore validation rejects duplicate IDs, invalid references and newer formats',()=>{a.ok(d.validateSnapshot(snap()));const s=snap();s.data.transactions.push({...s.data.transactions[0]});a.throws(()=>d.validateSnapshot(s));const b=snap();b.data.transactions[0].accountId='missing';a.throws(()=>d.validateSnapshot(b));const c=snap();c.version=99;a.throws(()=>d.validateSnapshot(c));});

test('custom categories and appearance survive backup validation',()=>{
 const s=snap();s.data.categories.push({id:'pets',name:'Pets',type:'expense',icon:'heart',color:'#7543BA'});
 s.data.transactions[0].categoryId='pets';s.data.settings.theme='dark';s.data.settings.primaryColor='#7543BA';
 a.equal(d.validateSnapshot(s),s);a.equal(s.data.transactions[0].categoryId,'pets');
 s.data.settings.theme='unknown';a.throws(()=>d.validateSnapshot(s));s.data.settings.theme='light';
 s.data.settings.primaryColor='invalid';a.throws(()=>d.validateSnapshot(s));
});

test('transaction time validates and legacy transactions stay compatible',()=>{const t=tx('expense',100);d.validateTransaction(t,accounts,d.CATEGORY_SEEDS);for(const time of ['00:00','23:59','09:30'])d.validateTransaction({...t,time},accounts,d.CATEGORY_SEEDS);for(const time of ['24:00','12:60','9:30',123])a.throws(()=>d.validateTransaction({...t,time},accounts,d.CATEGORY_SEEDS));});
test('category reorder preserves IDs and rejects incomplete or mixed orders',()=>{const cs=[{id:'a',type:'expense'},{id:'b',type:'expense'},{id:'c',type:'income'}];const ordered=d.reorderCategories(cs,['b','a']);a.equal(ordered.find(c=>c.id==='b').order,0);a.equal(ordered.find(c=>c.id==='a').order,1);a.equal(ordered.find(c=>c.id==='c'),cs[2]);for(const ids of [['a'],['a','a'],['b','c'],['x']])a.throws(()=>d.reorderCategories(cs,ids));});

test('calendar amounts keep full digits and leave zero-value cells empty',()=>{
 d.setMoneyLocale('en-IN');
 try{
  a.equal(d.formatCalendarAmount(123456789),'12,34,567.89');
  a.equal(d.formatCalendarAmount(-1),'-0.01');
  a.equal(d.formatCalendarAmount(Number.MAX_SAFE_INTEGER),'9,00,71,99,25,47,409.91');
  a.deepEqual(d.calendarDayAmounts(d.summary([])),[]);
  a.deepEqual(d.calendarDayAmounts(d.summary([tx('transfer',1000)])),[]);
  a.deepEqual(d.calendarDayAmounts(d.summary([tx('expense',100000)])),[['Expenses',100000],['Net',-100000]]);
 }finally{d.setMoneyLocale('en-IN');}
});

test('currency precision preserves legacy cents and handles zero and three decimal places',()=>{
 const {currencies,isSupportedCurrency,minorDigits}=require('../src/currencies.cjs');
 const legacy='INR USD EUR GBP AUD BDT BRL CAD CNY CZK DKK EGP HKD ILS KES LKR MXN MYR NPR NZD NGN NOK PHP PLN QAR SAR SGD ZAR SEK CHF TWD THB TRY AED'.split(' ');
 a.equal(new Set(currencies.map(option=>option.code)).size,currencies.length);
 for(const code of legacy)a.equal(minorDigits(code),2,code);
 for(const {code} of currencies)a.ok(isSupportedCurrency(code));
 a.equal(isSupportedCurrency('XXX'),false);
 a.equal(d.moneyToMinor('123','JPY'),123);
 a.throws(()=>d.moneyToMinor('123.1','JPY'));
 a.equal(d.moneyToMinor('١٢٫٣٤٥','KWD'),12345);
 a.equal(d.signedMoneyToMinor('-0,001','KWD'),-1);
 a.equal(d.minorToInput(-1,'KWD'),'-0.001');
 a.equal(d.formatCalendarAmount(1234,'KWD'),'1.234');
 a.equal(d.formatCalendarAmount(1234,'JPY'),'1,234');
});

test('converter validates pair and rounds exactly to the target minor unit',()=>{
 const {convertAmount,validateRate}=require('../src/exchange.cjs');
 const row={base:'USD',quote:'JPY',rate:150.5,date:'2026-12-04'};
 a.deepEqual(validateRate(row,'USD','JPY'),row);
 a.equal(validateRate(row,'JPY','USD'),null);
 a.equal(validateRate({...row,rate:0},'USD','JPY'),null);
 a.equal(validateRate({...row,date:'2026-02-30'},'USD','JPY'),null);
 a.equal(convertAmount('1.00','USD','JPY',150.5),151);
 a.equal(convertAmount('10','JPY','KWD',0.01235),124);
 a.equal(convertAmount('0.01','USD','KWD','5e-2'),1);
 a.equal(convertAmount('0.01','USD','KWD','0.04999999999999'),0);
 a.equal(convertAmount('1.001','USD','JPY',150),null);
 a.equal(convertAmount('999999999999','USD','KWD',2000000),null);
});
