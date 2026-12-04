import {t} from './i18n';
import React,{useState} from 'react';
import {Pressable,Text,View} from 'react-native';
import {Page} from './screens';
import {Card,Icon,C,s} from './ui';

const topics=[
 {
  title:'Record a transaction', icon:'plus', summary:'Expenses, income, transfers and refunds',
  steps:[
   'Tap Add a transaction on Home or the + in the header. Choose Expense for money spent, Income for money received, Transfer between your accounts, or Refund for money returned.',
   'Enter the amount. Pick a category and payment account. For a transfer, choose the source and destination accounts. Transfers stay out of income and expense totals.',
   'Tap Date & time to change when it happened. Use Notes, tags and receipt to add details. Scroll down and tap Save.',
  ],
 },
 {
  title:'Find or edit an entry', icon:'list', summary:'Search, filters, adjustments and Undo',
  steps:[
   'Open Transactions. Search by note or tag, or narrow the list by entry type and account.',
   'Tap a transaction to edit it. Use Save changes to update it or Save as a new transaction to make a separate entry.',
   'Use Delete transaction to remove it. Tap Undo while it is visible to restore the entry.',
  ],
 },
 {
  title:'Manage accounts and categories', icon:'wallet', summary:'Opening balances, payment accounts and category order',
  steps:[
   'Open More → Accounts → Add account. Enter an opening balance for money already in the account. Record new money received as Income.',
   'Open More → Categories or tap the pencil beside Category in a transaction. Use the Expenses and Income tabs, then add, edit or delete a category.',
   'To remove an in-use category, first reassign or remove the entries, budgets, templates or recurring rules that use it. To reorder categories, hold and drag a tile in the transaction form.',
  ],
 },
 {
  title:'Review the calendar and reports', icon:'calendar', summary:'Monthly totals, daily entries, charts and exports',
  steps:[
   'Open Calendar and swipe or use the arrows to switch months. The grid shows days with recorded amounts. Tap a date for its transactions and daily note, or choose Daily for the selected day. Monthly lists daily balances alongside month totals. Yearly shows annual totals and a breakdown by month.',
   'Open Statistics to choose a period. Use the filter button for a custom date range, account, type, category, search or amount range.',
   'Review the charts or tap Export filtered PDF or Export filtered CSV to share the filtered report. Exported reports contain readable financial records.',
  ],
 },
 {
  title:'Plan budgets and savings', icon:'target', summary:'Spending limits, rollover and allocations',
  steps:[
   'Open More → Budgets → Create a budget. Choose a weekly, monthly or custom period and optionally limit it to a category or tag.',
   'For weekly or monthly budgets, enable rollover to carry unused amounts or overspending forward. To get budget alerts, enable them in Settings and allow phone notifications.',
   'Open More → Savings goals to set a target. Use Add or withdraw allocation to track progress. Allocations leave your account balances as they are.',
  ],
 },
 {
  title:'Set up templates and recurring entries', icon:'clock', summary:'Reuse details or schedule bills and income',
  steps:[
   'In a new transaction, use Save as reusable template to save reusable details. Tap a template in the transaction form and review the amount and date before saving.',
   'Open More → Recurring entries → Add recurring entry. Choose a template, start date, frequency and recording mode.',
   'In reminder-only mode, review each due entry and record or skip it. Automatic mode records due entries when you open Walletway. Large backlogs require review, and payments must be made separately.',
  ],
 },
 {
  title:'Track lending and borrowing', icon:'transfer', summary:'Loans, due dates and repayments',
  steps:[
   'Open More → Debts. Record whether you lent or borrowed money and choose the affected account and due date.',
   'Record repayments from Debts. Walletway tracks debt-linked movements as transfers, so the principal and repayments stay out of ordinary income and spending.',
  ],
 },
 {
  title:'Back up and recover', icon:'export', summary:'Export and restore a Walletway Excel workbook',
  steps:[
   'Open More → Backup & restore or Settings. Tap Export Excel backup and choose where to save the .xlsx file. Export each currency ledger separately.',
   'The Transactions sheet is for reading. Keep the Walletway Backup sheet unchanged so the workbook remains usable for restore. The workbook contains financial data and has no password protection.',
   'To restore, switch to the matching currency ledger, then tap Import Excel backup and pick the original workbook. Check the preview, tap Review replacement and confirm. Export the current ledger first if you want to keep a copy of its records.',
  ],
 },
 {
  title:'Change your settings', icon:'filter', summary:'Currency, appearance, reminders and privacy',
  steps:[
   'Open More → Settings → Separate currency ledgers to switch currency. Each ledger has its own records. The converter uses the latest published rate where available. Choose App language in Settings to change the interface language.',
   'Use Settings to change your name, number format, week start or Home card order. Open More → Appearance to change the theme or primary color. The eye button hides amounts on Home.',
   'In Settings, set the evening reminder and allow notifications. Enable App Lock to require your phone’s biometrics or screen lock when returning to Walletway.',
  ],
 },
 {
  title:'Find a missing transaction', icon:'search', summary:'Check the currency, date and active filters',
  steps:[
   'Check that you opened the same currency ledger used when saving the entry. Clear filters in Transactions or check the entry date in Calendar.',
   'If you need to reinstall or move to another phone, first export an Excel backup for each ledger you want to keep.',
  ],
 },
];

export function Guide(){
 const [expanded,setExpanded]=useState<string|null>(null);
 return <Page>
  <Text accessibilityRole="header" style={[s.heading,{marginBottom:8}]}>{t("Your Walletway guide")}</Text>
  <Text style={[s.muted,{lineHeight:21,marginBottom:18}]}>{t("Choose a topic for step-by-step help.")}</Text>
  {topics.map(topic=>{
   const open=expanded===topic.title;
   return <Card key={topic.title} style={{padding:0,borderColor:open?C.teal:C.line}}>
    <Pressable accessibilityRole="button" accessibilityState={{expanded:open}} accessibilityLabel={t(topic.title)} onPress={()=>setExpanded(open?null:topic.title)} style={[s.row,{padding:14,minHeight:64}]}>
     <View style={[s.iconBox,{backgroundColor:C.tealLight}]}><Icon name={topic.icon} color={C.teal} size={20}/></View>
     <View style={{flex:1}}>
      <Text style={[s.text,{fontWeight:'700'}]}>{t(topic.title)}</Text>
      <Text style={[s.muted,{lineHeight:18,marginTop:4}]}>{t(topic.summary)}</Text>
     </View>
     <View style={open?{transform:[{rotate:'90deg'}]}:undefined}><Icon name="next" color={C.muted} size={17}/></View>
    </Pressable>
    {open&&<View style={{borderTopWidth:1,borderColor:C.line,padding:14,gap:14}}>
     {topic.steps.map((step,index)=><View key={step} style={{flexDirection:'row',alignItems:'flex-start',gap:10}}>
      <Text style={[s.link,{minWidth:18}]}>{index+1}.</Text>
      <Text selectable style={[s.text,{flex:1,lineHeight:23}]}>{t(step)}</Text>
     </View>)}
    </View>}
   </Card>;
  })}
 </Page>;
}
