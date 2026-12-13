import React,{useRef,useState} from 'react';
import {Image,SafeAreaView,ScrollView,StatusBar,Text,View,useWindowDimensions} from 'react-native';
import Svg,{Circle,Defs,LinearGradient,Path,RadialGradient,Rect,Stop} from 'react-native-svg';
import {direction,t} from './i18n';
import {Btn,s} from './ui';

function LockIllustration({size,dark}:{size:number;dark:boolean}){
 return <View accessible={false} importantForAccessibility="no-hide-descendants">
  <Svg width={size} height={size} viewBox="0 0 320 320">
   <Defs>
    <RadialGradient id="halo" cx="50%" cy="52%" r="49%">
     <Stop offset="0%" stopColor="#5AB3FF" stopOpacity={dark ? 0.44 : 0.36}/>
     <Stop offset="100%" stopColor="#5AB3FF" stopOpacity={0}/>
    </RadialGradient>
    <LinearGradient id="edge" x1="0%" y1="0%" x2="84%" y2="100%">
     <Stop offset="0%" stopColor="#76CBFF"/><Stop offset="57%" stopColor="#287FF2"/><Stop offset="100%" stopColor="#0B4AD0"/>
    </LinearGradient>
    <LinearGradient id="shield" x1="0%" y1="0%" x2="100%" y2="100%">
     <Stop offset="0%" stopColor="#3DA9FA"/><Stop offset="58%" stopColor="#1E66E9"/><Stop offset="100%" stopColor="#0A3EB2"/>
    </LinearGradient>
    <LinearGradient id="padlock" x1="0%" y1="0%" x2="89%" y2="100%">
     <Stop offset="0%" stopColor="#FAFDFF"/><Stop offset="100%" stopColor="#A8CFFF"/>
    </LinearGradient>
   </Defs>
   <Circle cx={160} cy={160} r={156} fill="url(#halo)"/>
   <Circle cx={160} cy={160} r={151} fill="none" stroke="#87BFFF" strokeOpacity={dark ? 0.32 : 0.38}/>
   <Circle cx={160} cy={160} r={126} fill="none" stroke="#77B6FC" strokeOpacity={dark ? 0.46 : 0.54}/>
   <Path d="M160 65c9 0 24 17 66 26 10 2 16 9 16 19v25c0 54-31 95-73 119a17 17 0 0 1-18 0c-42-24-73-65-73-119v-25c0-10 6-17 16-19 42-9 57-26 66-26Z" fill="url(#edge)"/>
   <Path d="M160 74c9 0 24 16 64 25 7 2 10 5 10 12v24c0 50-28 87-68 111a11 11 0 0 1-12 0c-40-24-68-61-68-111v-24c0-7 3-10 10-12 40-9 55-25 64-25Z" fill="url(#shield)"/>
   <Path d="M140 151v-14a20 20 0 0 1 40 0v14" fill="none" stroke="url(#padlock)" strokeWidth={8}/>
   <Rect x={126} y={147} width={68} height={51} rx={10} fill="url(#padlock)"/>
   <Path d="M160 162a7 7 0 0 0-3 13l-1 8a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2l-1-8a7 7 0 0 0-3-13Z" fill="#1556B9"/>
  </Svg>
 </View>;
}

export function LockScreen({dark,onUnlock}:{dark:boolean;onUnlock:()=>Promise<void>}){
 const {width,height}=useWindowDimensions();
 const [checking,setChecking]=useState(false);
 const pending=useRef(false);
 const bg=dark?'#101B2D':'#EFF6FF';
 const ink=dark?'#E9F2FF':'#102148';
 const secondary=dark?'#B6C7E0':'#425675';
 const heroSize=Math.min(320,Math.max(120,width-48),Math.max(154,height*.43));

 async function unlock(){
  if(pending.current)return;
  pending.current=true;
  setChecking(true);
  try{await onUnlock();}
  finally{pending.current=false;setChecking(false);}
 }

 return <SafeAreaView style={{flex:1,backgroundColor:bg,direction:direction()}}>
  <StatusBar backgroundColor={bg} barStyle={dark?'light-content':'dark-content'}/>
  <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={{position:'absolute',top:0,bottom:0,left:0,right:0,overflow:'hidden'}}>
   <View style={{position:'absolute',width:520,height:520,borderRadius:260,top:-205,end:-270,backgroundColor:dark?'#172C47':'#E0EEFF'}}/>
   <View style={{position:'absolute',width:620,height:400,borderRadius:300,bottom:-298,start:-173,backgroundColor:dark?'#172C47':'#E1EFFF',transform:[{rotate:'-24deg'}]}}/>
  </View>
  <ScrollView bounces={false} contentContainerStyle={{flexGrow:1,paddingHorizontal:24,paddingVertical:22}}>
   <View style={{width:'100%',maxWidth:460,alignSelf:'center',flex:1}}>
    <View style={[s.row,{justifyContent:'flex-start',gap:12}]}>
     <Image source={require('../assets/moneywise-logo.png')} style={{width:47,height:47,borderRadius:12}}/>
     <View style={{flex:1}}>
      <Text style={{color:ink,fontSize:23,fontWeight:'800'}}>Walletway</Text>
      <Text style={{color:secondary,fontSize:14}}>{t('Expense Tracker')}</Text>
     </View>
    </View>
    <View style={{flexGrow:1,justifyContent:'center',alignItems:'center',paddingVertical:20,gap:12}}>
     <LockIllustration size={heroSize} dark={dark}/>
     <Text accessibilityRole="header" style={{color:ink,textAlign:'center',fontSize:30,fontWeight:'800'}}>{t('Walletway is locked')}</Text>
     <Text style={{color:secondary,textAlign:'center',fontSize:16,lineHeight:23,maxWidth:290}}>{t('Unlock with your phone’s screen lock.')}</Text>
    </View>
    <View style={{paddingTop:4,paddingBottom:22}}>
     <Btn title={t('Unlock Walletway')} icon="lock" disabled={checking} onPress={()=>void unlock()}/>
     <Text style={{color:secondary,textAlign:'center',fontSize:13,lineHeight:19,marginTop:3}}>{t('Biometrics or device PIN, pattern, or password')}</Text>
    </View>
   </View>
  </ScrollView>
 </SafeAreaView>;
}
