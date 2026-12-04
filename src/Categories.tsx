import {t} from './i18n';
import React,{useState} from 'react';
import {Pressable,Text,View} from 'react-native';
import {CategoryForm} from './CategoryForm';
import {useApp} from './context';
import {useDialog} from './Dialog';
import type {Category} from './models';
import * as Store from './store';
import {Btn,Card,Chip,Icon,Sheet,C,s} from './ui';

export function CategoryList({initialType='expense'}:{initialType?:Category['type']}){
 const {ledger,act,busy}=useApp();
 const showDialog=useDialog();
 const [type,setType]=useState(initialType);
 const [open,setOpen]=useState(false);
 const [editing,setEditing]=useState<Category>();
 function remove(category:Category){
  if(Store.categoryInUse(category.id,ledger)){
   showDialog(t("Category in use"),t("Reassign or remove the records that use this category before deleting it."));
   return;
  }
  showDialog(t("Delete category?"),`Remove ${category.name} from this ledger?`,[
   {text:'Cancel',style:'cancel'},
   {text:'Delete',style:'destructive',onPress:()=>{void act(()=>Store.deleteCategory(category.id));}},
  ]);
 }
 return <>
  <View style={{flexDirection:'row'}}>
   <Chip title={t("Expenses")} selected={type==='expense'} onPress={()=>setType('expense')}/>
   <Chip title={t("Income")} selected={type==='income'} onPress={()=>setType('income')}/>
  </View>
  <Btn title={t("Add category")} icon="plus" disabled={busy} onPress={()=>{setEditing(undefined);setOpen(true);}}/>
  {ledger.categories.filter(category=>category.type===type).map(category=><Card key={category.id} style={{paddingVertical:4}}>
   <View style={s.row}>
    <Icon name={category.icon} color={category.color}/>
    <Text style={[s.text,{flex:1}]}>{category.name}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${category.name}`} disabled={busy} onPress={()=>{setEditing(category);setOpen(true);}} style={{minWidth:44,minHeight:48,alignItems:'center',justifyContent:'center'}}>
     <Icon name="edit" color={C.teal}/>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel={`Delete ${category.name}`} disabled={busy} onPress={()=>remove(category)} style={{minWidth:44,minHeight:48,alignItems:'center',justifyContent:'center'}}>
     <Icon name="trash" color={C.red}/>
    </Pressable>
   </View>
  </Card>)}
  <Sheet visible={open} title={editing?t("Edit category"):t("Add category")} onClose={()=>setOpen(false)}>
   <CategoryForm key={editing?.id||type} existing={editing} type={type} onClose={()=>setOpen(false)}/>
  </Sheet>
 </>;
}
