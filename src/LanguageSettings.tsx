import React from 'react';
import {Text,View} from 'react-native';
import {useApp} from './context';
import {languages,t} from './i18n';
import {Card,Chip,Section,s} from './ui';

export function LanguageSettings(){
 const {language,changeLanguage,busy}=useApp();
 return <>
  <Section title={t('App language')}/>
  <Card>
   <Text style={[s.muted,{marginBottom:12}]}>{t('Choose the language used throughout Walletway.')}</Text>
   <View accessibilityRole="radiogroup" style={{flexDirection:'row',flexWrap:'wrap'}}>
    {languages.map(option=><Chip key={option.code} title={option.name} selected={language===option.code} disabled={busy} onPress={()=>changeLanguage(option.code)}/>)}
   </View>
  </Card>
 </>;
}
