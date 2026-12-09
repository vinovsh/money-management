import {direction,t} from './i18n';
import React,{useState,useEffect} from 'react';
import {View,Text,Pressable,TextInput,StyleSheet,ScrollView,Modal,KeyboardAvoidingView,Platform,Keyboard,Image} from 'react-native';
import Svg,{Path,Circle,Rect,Line} from 'react-native-svg';
export const C={bg:'#F5F7F8',surface:'#FFFFFF',ink:'#18243A',muted:'#59677B',line:'#E8EDF0',teal:'#315ACB',accentText:'#315ACB',tealLight:'#EDF2FF',red:'#B83E2A',redLight:'#FFF0ED',green:'#167451',greenLight:'#EBF8F0',purple:'#9685D5',amber:'#E8B342'};
export const EXTRA_ICONS=['plane','train','bike','fuel','phone','wifi','school','book','music','game','pet','baby','doctor','fitness','restaurant','grocery','rent','electric','water','insurance','tax','investment','salary','subscription','bus','taxi','hotel','luggage','tools','shirt','shoe','scissors','camera','computer','movie','medicine','pill','flower','leaf','pizza','bread','cake','donation','bank','coins','trophy','parcel','umbrella']
const paths:Record<string,string>={
 swapVertical:'M8 20V4M4 8l4-4 4 4M16 4v16m-4-4 4 4 4-4',
 refresh:'M20 10a8 8 0 0 0-13-4L4 9m0-5v5h5m-5 5a8 8 0 0 0 13 4l3-3m0 5v-5h-5',
 bookmark:'M6 3h12v18l-6-4-6 4z',
 external:'M13 4h7v7m0-7-9 9m8 0v7H4V5h7',
 bus:'M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v12H4zM4 11h16M7 15h1M16 15h1M6 18v3M18 18v3',
 taxi:'M4 11l3-6h10l3 6v7H4zM4 11h16M8 14h1M15 14h1M6 18v3M18 18v3M10 5V2h4v3',
 hotel:'M3 20V5M3 15h18v5M3 17h18M6 15V9h4v6M10 11h7a4 4 0 0 1 4 4',
 luggage:'M5 5h14v15H5zM9 5V2h6v3M9 8v9M15 8v9M8 20v2M16 20v2',
 tools:'M14 6l4-4 4 4-4 4h-4L6 21l-3-3L14 7zM3 4l4 4M6 3l4 4M15 16l4 4 2-2-4-4',
 shirt:'M8 4l4 3 4-3 6 4-3 5-3-2v10H8V11l-3 2-3-5z',
 shoe:'M3 17h18v3H3zM4 17V9l5 1 4 4h5l3 3M10 12l2-2M12 14l2-2',
 scissors:'M10 9l11 11M10 15L21 4M10 9a3 3 0 1 0-6 0 3 3 0 0 0 6 0zM10 15a3 3 0 1 0-6 0 3 3 0 0 0 6 0z',
 camera:'M3 7h5l2-3h4l2 3h5v13H3zM12 10a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
 computer:'M3 4h18v13H3zM12 17v4M8 21h8',
 movie:'M3 7h18v13H3zM3 7l17-4 1 4M6 6l3 3M12 4l3 3M3 11h18',
 medicine:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 pill:'M5 19a5 5 0 0 1 0-7l7-7a5 5 0 0 1 7 7l-7 7a5 5 0 0 1-7 0zM8 9l7 7',
 flower:'M12 21v-8M12 17c-1-3-4-4-7-4 0 3 3 5 7 5M12 17c1-3 4-4 7-4 0 3-3 5-7 5M12 13C2 10 7 2 12 7c5-5 10 3 0 6',
 leaf:'M4 20l11-11M6 18C2 6 15 4 21 3c-1 8-3 19-15 15z',
 pizza:'M3 5c6-4 12-4 18 0l-9 16zM5 8c5-2 9-2 14 0M10 10h.1M14 11h.1M12 15h.1',
 bread:'M4 9a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10H4zM9 8l2 3M13 8l2 3',
 cake:'M4 12h16v8H4zM8 12V8M12 12V6M16 12V8M4 15c3 0 3 2 6 2s3-2 6-2 4 2 4 2',
 donation:'M12 12L6 6a3 3 0 0 1 6-2 3 3 0 0 1 6 2zM3 17h5l3-2h4l2 2h3l2-2M3 20h17l2-2',
 bank:'M3 8l9-5 9 5zM5 10v8M10 10v8M14 10v8M19 10v8M3 20h18',
 coins:'M3 8c0-4 12-4 12 0S3 12 3 8v7c0 4 12 4 12 0V8M15 11c8 0 8 5 0 5M21 14v4c-1 2-4 3-7 2',
 trophy:'M7 3h10v7a5 5 0 0 1-10 0zM7 5H3v3a4 4 0 0 0 4 4M17 5h4v3a4 4 0 0 1-4 4M12 15v5M8 21h8',
 parcel:'M3 7l9-4 9 4v10l-9 4-9-4zM3 7l9 4 9-4M12 11v10M7 5l10 4',
 umbrella:'M2 12a10 10 0 0 1 20 0zM12 12v7a2 2 0 0 0 4 0M12 2v2',
 edit:'M4 16v4h4L21 7l-4-4L4 16zM14 6l4 4',
 clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18M12 7v5l4 2',
 plane:'M2 12l8-2V3l2-1 2 8 8 2v2l-8 1v5l-2 2-2-2v-5l-8-1z',
 train:'M5 3h14v15H5zM5 10h14M9 3v7M15 3v7M8 14h1M15 14h1M8 18l-3 4M16 18l3 4',
 bike:'M6 14a4 4 0 1 0 0 8 4 4 0 0 0 0-8M18 14a4 4 0 1 0 0 8 4 4 0 0 0 0-8M6 18l5-9 7 9M11 9H6M14 5h3l1 13M11 9l3 9H6',
 fuel:'M4 3h9v18H4zM4 9h9M13 10h3v7h3V8l-3-3M2 21h13',
 phone:'M7 2h10v20H7zM10 18h4',wifi:'M2 7c6-6 14-6 20 0M6 11c4-4 8-4 12 0M10 15c1-1 3-1 4 0M12 19h.01',
 school:'M2 8l10-5 10 5-10 5zM6 10v7c4 4 8 4 12 0v-7M22 8v9',book:'M12 5C8 2 4 2 2 4v16c4-2 7-1 10 1 3-2 6-3 10-1V4c-2-2-6-2-10 1v16',
 music:'M10 17V4l10-2v13M10 7l10-2M10 17c0 5-8 5-8 1s8-5 8-1M20 15c0 5-8 5-8 1s8-5 8-1',game:'M6 7h12l4 12-4 2-4-5h-4l-4 5-4-2zM5 12h6M8 9v6M16 11h.1M19 14h.1',
 pet:'M8 13c-7 4-5 10 4 7 9 3 11-3 4-7-2-3-6-3-8 0M4 5a2 3 0 1 0 0 6 2 3 0 0 0 0-6M10 2a2 3 0 1 0 0 6 2 3 0 0 0 0-6M16 2a2 3 0 1 0 0 6 2 3 0 0 0 0-6M21 6a2 3 0 1 0 0 6 2 3 0 0 0 0-6',
 baby:'M3 12a9 9 0 1 0 18 0 9 9 0 0 0-18 0M8 10h.1M16 10h.1M8 15c2 3 6 3 8 0M12 3c-3 3 0 5 2 3',doctor:'M4 6h16v15H4zM8 6V3h8v3M12 10v7M9 13h6',fitness:'M2 8v8M5 6v12M5 12h14M19 6v12M22 8v8',
 restaurant:'M4 2v7h6V2M7 2v20M18 22V2c-5 3-5 10 0 10',grocery:'M2 3h3l3 13h11l3-10H6M9 21h.1M18 21h.1',rent:'M3 10l9-7 9 7v11H3zM9 21v-8h6v8',electric:'M14 2L4 14h7l-1 8 10-12h-7z',water:'M12 2C8 8 4 11 4 15a8 8 0 0 0 16 0c0-4-4-7-8-13',insurance:'M12 2l9 4v7c0 5-9 9-9 9s-9-4-9-9V6zM8 12l3 3 5-6',tax:'M5 2h14v20l-3-2-4 2-4-2-3 2zM8 7h8M8 12h8M8 16h4',investment:'M3 21V3M3 21h18M6 16l5-5 4 3 6-9M16 5h5v5',salary:'M3 7h18v14H3zM8 7V3h8v4M3 12h18M10 12v3h4v-3',subscription:'M4 7h15l-4-4M20 17H5l4 4M20 7v5M4 17v-5',

 home:'M3 10L12 3l9 7v11h-6v-7H9v7H3z',
 list:'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1',
 calendar:'M4 5h16v16H4zM4 9h16M8 3v4M16 3v4M8 13h2M14 13h2M8 17h2',
 chart:'M4 21V12h4v9M10 21V6h4v15M16 21V3h4v18',
 wallet:'M3 6h17v15H3zM3 6l14-3v3M14 11h7v6h-7z',
 basket:'M3 8h18l-2 12H5zM8 8l4-6 4 6M9 12v4M15 12v4',
 cup:'M4 4h12v12a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM16 6h3a3 3 0 0 1 0 6h-3',
 car:'M3 10l3-6h12l3 6v9H3zM3 10h18M7 14h1M16 14h1M6 19v2M18 19v2',
 bag:'M4 8h16v13H4zM8 8V6a4 4 0 0 1 8 0v2',
 heart:'M12 21L3 12C-2 5 7 0 12 6c5-6 14-1 9 6z',
 star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
 dots:'M4 12h1M11 12h1M18 12h1',
 work:'M3 7h18v14H3zM8 7V3h8v4M3 12h18M10 12v3h4v-3',
 gift:'M3 8h18v5H3zM5 13v8h14v-8M12 8v13M12 8C0 9 6-4 12 8c6-12 12 1 0 0',
 plus:'M12 4v16M4 12h16',
 back:'M15 5l-7 7 7 7',
 next:'M9 5l7 7-7 7',
 down:'M5 9l7 7 7-7',
 up:'M12 20V4M5 11l7-7 7 7',
 arrowDown:'M12 4v16M5 13l7 7 7-7',
 transfer:'M3 7h17l-4-4M21 17H4l4 4',
 cloud:'M7 18H5a4 4 0 0 1 0-8 7 7 0 0 1 14-1 4.5 4.5 0 0 1 0 9h-2',
 shield:'M12 2l9 4v7c0 5-9 9-9 9s-9-4-9-9V6zM7 12l3 3 7-7',
 check:'M4 12l5 5L20 6',
 close:'M5 5l14 14M19 5L5 19',
 filter:'M3 5h18M6 12h12M9 19h6',
 search:'M16 16l6 6M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 note:'M5 3h10l4 4v14H5zM15 3v5h4M8 12h8M8 16h6',
 lock:'M5 10h14v12H5zM8 10V6a4 4 0 0 1 8 0v4M12 15v3',
 target:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18',
 trash:'M4 6h16M9 3h6M6 6l1 15h10l1-15M10 10v7M14 10v7',
 eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
 export:'M12 16V2M7 7l5-5 5 5M4 13v8h16v-8',
};
export function Icon({name,size=22,color=C.ink}:{name:string;size?:number;color?:string}){return <Svg width={size} height={size} viewBox="0 0 24 24" accessibilityElementsHidden style={(name==='back'||name==='next')&&direction()==='rtl'?{transform:[{scaleX:-1}]}:undefined}><Path d={paths[name]||paths.dots} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"/></Svg>;}
export function Card({children,style}:{children:React.ReactNode;style?:any}){return <View style={[s.card,style]}>{children}</View>;}
export function Btn({title,onPress,secondary=false,danger=false,disabled=false,icon}:{title:string;onPress:()=>void;secondary?:boolean;danger?:boolean;disabled?:boolean;icon?:string}){return <Pressable accessibilityRole="button" accessibilityState={{disabled}} disabled={disabled} onPress={onPress} style={({pressed})=>[s.button,secondary&&s.secondary,danger&&{backgroundColor:C.redLight},(disabled||pressed)&&{opacity:.55}]}>{icon&&<Icon name={icon} color={secondary?C.teal:danger?C.red:'white'}/>}<Text style={[s.buttonText,secondary&&{color:C.teal},danger&&{color:C.red}]}>{title}</Text></Pressable>;}
export function Chip({title,selected,onPress,disabled=false}:{title:string;selected?:boolean;onPress:()=>void;disabled?:boolean}){return <Pressable accessibilityRole="button" accessibilityState={{selected:!!selected,disabled}} disabled={disabled} onPress={onPress} style={[s.chip,disabled&&{opacity:.55},selected&&{backgroundColor:C.teal,borderColor:C.teal}]}><Text style={[s.chipText,selected&&{color:'white'}]}>{title}</Text></Pressable>;}
export function Field({label,value,onChangeText,placeholder,keyboardType='default',multiline=false,secureTextEntry=false,maxLength=2000}:{label:string;value:string;onChangeText:(v:string)=>void;placeholder?:string;keyboardType?:any;multiline?:boolean;secureTextEntry?:boolean;maxLength?:number}){return <View style={{marginBottom:14}}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} style={[s.input,multiline&&{minHeight:92,textAlignVertical:'top'}]} value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={C.muted} keyboardType={keyboardType} multiline={multiline} secureTextEntry={secureTextEntry} maxLength={maxLength} autoCapitalize={secureTextEntry?'none':'sentences'}/></View>;}
export function Section({title,action,actionLabel,onPress}:{title:string;action?:string;actionLabel?:string;onPress?:()=>void}){
 return <View style={[s.row,{marginTop:22,marginBottom:12}]}>
  <Text accessibilityRole="header" style={[s.section,{flex:1}]}>{title}</Text>
  {action&&<Pressable accessibilityRole="button" accessibilityLabel={actionLabel} onPress={onPress} hitSlop={12}><Text style={s.link}>{action}</Text></Pressable>}
 </View>;
}
export function Header({title,subtitle,onBack,right}:{title:string;subtitle?:string;onBack?:()=>void;right?:React.ReactNode}){return <View style={[s.row,{paddingHorizontal:20,paddingTop:14,paddingBottom:16}]}>{onBack&&<Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={t("Back")} style={{width:44,minHeight:44,alignItems:'center',justifyContent:'center'}}><Icon name="back"/></Pressable>}<View style={{flex:1,marginStart:onBack?12:0}}><View style={{flexDirection:'row',alignItems:'center',gap:10}}>{(title==='Walletway'||title===t('Welcome'))&&<Image source={require('../assets/moneywise-logo.png')} style={{width:38,height:38,borderRadius:10}}/>}<Text accessibilityRole="header" style={[s.heading,{flexShrink:1}]}>{title}</Text></View>{subtitle&&<Text style={[s.muted,{marginTop:5}]}>{subtitle}</Text>}</View>{right}</View>;}
export function Empty({icon='wallet',title,body,action,onPress}:{icon?:string;title:string;body:string;action?:string;onPress?:()=>void}){return <Card style={{alignItems:'center',paddingVertical:30}}><View style={[s.iconBox,{backgroundColor:C.tealLight,width:60,height:60,marginBottom:14}]}><Icon name={icon} size={30} color={C.teal}/></View><Text style={[s.section,{textAlign:'center'}]}>{title}</Text><Text style={[s.muted,{textAlign:'center',lineHeight:22,marginTop:8,marginBottom:action?18:0}]}>{body}</Text>{action&&onPress&&<Btn title={action} onPress={onPress}/>}</Card>;}
export function Sheet({visible,title,onClose,children,scrollEnabled=true,virtualized=false}:{visible:boolean;title:string;onClose:()=>void;children:React.ReactNode;scrollEnabled?:boolean;virtualized?:boolean}){
 const [presented,setPresented]=useState(false);
 useEffect(()=>{if(!visible)setPresented(false);},[visible]);
 if(!visible)return null;
 return <Modal visible animationType="slide" presentationStyle="fullScreen" hardwareAccelerated onShow={()=>setPresented(true)} onRequestClose={onClose}><KeyboardAvoidingView enabled={Platform.OS==='ios'} style={{flex:1,minHeight:0,backgroundColor:C.bg,direction:direction()}} behavior={Platform.OS==='ios'?'padding':undefined}><View style={{height:Platform.OS==='ios'?48:20}}/><Header title={title} right={<Pressable accessibilityLabel={t("Close")} onPress={onClose} hitSlop={15}><Icon name="close"/></Pressable>}/>{virtualized?<View style={{flex:1,minHeight:0,paddingHorizontal:20}}>{presented?children:null}</View>:<ScrollView style={{flex:1,minHeight:0}} scrollEnabled={scrollEnabled} nestedScrollEnabled removeClippedSubviews={false} keyboardDismissMode="on-drag" keyboardShouldPersistTaps="handled" contentContainerStyle={{flexGrow:1,padding:20,paddingTop:0,paddingBottom:40}}>{presented?children:null}</ScrollView>}</KeyboardAvoidingView></Modal>;
}

export function Progress({value,color=C.teal}:{value:number;color?:string}){return <View style={s.progress}><View style={{height:8,borderRadius:8,width:`${Math.max(0,Math.min(1,value))*100}%`,backgroundColor:color}}/></View>;}
function createStyles(){return StyleSheet.create({
 row:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
 card:{backgroundColor:C.surface,borderRadius:20,padding:18,borderWidth:1,borderColor:C.line,marginBottom:12},
 heading:{fontSize:25,fontWeight:'800',color:C.ink,letterSpacing:-.6},section:{fontSize:17,fontWeight:'700',color:C.ink},
 text:{fontSize:15,color:C.ink},muted:{fontSize:13,color:C.muted},link:{fontSize:13,fontWeight:'700',color:C.teal},
 button:{backgroundColor:C.teal,borderRadius:14,minHeight:52,paddingHorizontal:18,paddingVertical:14,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:10,marginBottom:10},
 buttonText:{flexShrink:1,textAlign:'center',color:'white',fontWeight:'700',fontSize:15},secondary:{backgroundColor:C.surface,borderWidth:1,borderColor:C.line},
 label:{fontSize:13,fontWeight:'600',color:C.muted,marginBottom:8},input:{borderWidth:1,borderColor:C.line,backgroundColor:C.surface,borderRadius:14,padding:14,fontSize:16,color:C.ink,minHeight:50},
 chip:{paddingHorizontal:15,paddingVertical:11,borderRadius:12,borderWidth:1,borderColor:C.line,backgroundColor:C.surface,marginRight:8,marginBottom:8,minHeight:48,justifyContent:'center'},chipText:{fontSize:13,fontWeight:'600',color:C.muted},
 iconBox:{width:42,height:42,borderRadius:14,alignItems:'center',justifyContent:'center'},
 progress:{height:8,borderRadius:8,backgroundColor:C.line,overflow:'hidden',marginTop:12},
 divider:{height:1,backgroundColor:C.line,marginVertical:12},
 amount:{fontSize:19,fontWeight:'800',color:C.ink},
});}
export let s=createStyles();
const light={...C};
export const PRIMARY_COLORS=['#315ACB','#07858C','#7543BA','#B53063','#A34D12'];
let themeKey='';
export function applyTheme(mode:string='light',primary:string=PRIMARY_COLORS[0]){
 const dark=mode==='dark';const accent=PRIMARY_COLORS.includes(primary)?primary:PRIMARY_COLORS[0];
 const key=mode+accent;if(key===themeKey)return;themeKey=key;
 Object.assign(C,light,dark?{bg:'#101820',surface:'#1C2834',ink:'#F0F4F8',muted:'#AEBCCD',line:'#364554',red:'#FF9B89',redLight:'#522B28',green:'#6DDBAB',greenLight:'#153A30'}:{}, {teal:accent,accentText:dark?'#76C9FF':accent,tealLight:dark?accent+'40':accent+'18'});
 s=createStyles();
}
