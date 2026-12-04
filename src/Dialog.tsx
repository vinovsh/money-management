import {direction,t} from './i18n';
import React,{createContext,useContext,useState} from 'react';
import {Keyboard,Modal,ScrollView,Text,View} from 'react-native';
import {Btn,C,s} from './ui';

type Action={text:string;style?:'cancel'|'destructive'|'default';onPress?:()=>void};
type Prompt={title:string;message?:string;actions:Action[]};
type ShowDialog=(title:string,message?:string,actions?:Action[])=>void;
const DialogContext=createContext<ShowDialog>(()=>{throw new Error('Dialog provider is missing.');});

export function useDialog(){return useContext(DialogContext);}

export function DialogProvider({children}:{children:React.ReactNode}){
 const [prompt,setPrompt]=useState<Prompt|null>(null);
 const show:ShowDialog=(title,message,actions=[{text:'OK'}])=>{
  Keyboard.dismiss();
  setPrompt({title,message,actions});
 };
 function choose(action?:Action){
  setPrompt(null);
  action?.onPress?.();
 }
 return <DialogContext.Provider value={show}>{children}{prompt&&(
  <Modal transparent animationType="none" onRequestClose={()=>choose(prompt.actions.find(action=>action.style==='cancel'))}>
   <View style={{flex:1,backgroundColor:'#0008',justifyContent:'center',alignItems:'center',padding:24,direction:direction()}}>
    <View accessibilityViewIsModal style={{width:'100%',maxWidth:420,maxHeight:'90%',padding:20,borderRadius:24,backgroundColor:C.surface,borderWidth:1,borderColor:C.line}}>
     <ScrollView bounces={false}>
      <Text accessibilityRole="header" style={s.heading}>{t(prompt.title)}</Text>
      {prompt.message&&<Text style={[s.text,{marginTop:12,lineHeight:23}]}>{t(prompt.message)}</Text>}
      <View style={{marginTop:12}}>
       {prompt.actions.map(action=><Btn key={action.text} title={t(action.text)} secondary={action.style==='cancel'} danger={action.style==='destructive'} onPress={()=>choose(action)}/>)}
      </View>
     </ScrollView>
    </View>
   </View>
  </Modal>
 )}</DialogContext.Provider>;
}
