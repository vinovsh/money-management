import React,{useEffect,useState} from 'react';
import {Image,Platform,Text,View,useWindowDimensions} from 'react-native';
import {BannerAd,BannerAdSize,NativeAd,NativeAdView,NativeAsset,NativeAssetType,NativeMediaAspectRatio,NativeMediaView,TestIds} from 'react-native-google-mobile-ads';
import {prepareAds} from './advertising';
import {useApp} from './context';
import {t} from './i18n';
import {C,s} from './ui';

const bannerIds={
 transactions:'ca-app-pub-7585485659684572/7949393658',
 statistics:'ca-app-pub-7585485659684572/6913186145',
 spendingReport:'ca-app-pub-7585485659684572/7103602887',
};
const homeNativeId='ca-app-pub-7585485659684572/1332401456';
const testAds=__DEV__||(Platform.OS==='android'&&/generic|emulator|sdk_gphone|ranchu|goldfish/i.test(
 Platform.constants.Fingerprint+' '+Platform.constants.Model,
));
const requestOptions={requestNonPersonalizedAdsOnly:true};

function useAdsReady(enabled:boolean,attempt=0){
 const [ready,setReady]=useState(false);
 useEffect(()=>{
  if(!enabled)return;
  let active=true;
  prepareAds().then(allowed=>{if(active)setReady(allowed);}).catch(()=>{if(active)setReady(false);});
  return()=>{active=false;};
 },[enabled,attempt]);
 return enabled&&ready;
}

export function FooterBanner({placement}:{placement:keyof typeof bannerIds}){
 const {ledger}=useApp();
 const {width}=useWindowDimensions();
 const enabled=ledger.settings.adsEnabled!==false&&width>=320;
 const [loaded,setLoaded]=useState(false);
 const [attempt,setAttempt]=useState(0);
 const [failed,setFailed]=useState(false);
 const ready=useAdsReady(enabled,attempt);
 useEffect(()=>{
  if(!failed||attempt>=3||!enabled)return;
  const timer=setTimeout(()=>{setFailed(false);setAttempt(value=>value+1);},30000);
  return()=>clearTimeout(timer);
 },[failed,attempt,enabled]);
 if(!ready||failed)return null;
 return <View style={{alignItems:'center',marginHorizontal:-20,marginVertical:loaded?16:0,height:loaded?undefined:0,overflow:'hidden'}}>
  <BannerAd key={attempt} unitId={testAds?TestIds.BANNER:bannerIds[placement]} size={BannerAdSize.BANNER}
   requestOptions={requestOptions} onAdLoaded={()=>setLoaded(true)}
   onAdFailedToLoad={()=>{setLoaded(false);setFailed(true);}}/>
 </View>;
}

export function HomeNativeAd(){
 const {ledger}=useApp();
 const ready=useAdsReady(ledger.settings.adsEnabled!==false);
 const [ad,setAd]=useState<NativeAd>();
 useEffect(()=>{
  if(!ready)return;
  let active=true;
  let loaded:NativeAd|undefined;
  NativeAd.createForAdRequest(testAds?TestIds.NATIVE:homeNativeId,{
   ...requestOptions,aspectRatio:NativeMediaAspectRatio.LANDSCAPE,startVideoMuted:true,
  }).then(result=>{
   if(!active){result.destroy();return;}
   loaded=result;
   setAd(result);
  }).catch(()=>{});
  return()=>{active=false;loaded?.destroy();setAd(undefined);};
 },[ready]);

 if(!ready||!ad)return null;
 return <NativeAdView nativeAd={ad} style={[s.card,{marginTop:10,padding:14,backgroundColor:C.surface}]}>
  <View style={{alignSelf:'flex-start',paddingHorizontal:7,paddingVertical:3,borderWidth:1,borderColor:C.line,borderRadius:5,marginBottom:10}}>
   <Text style={s.muted}>{t('Ad')}</Text>
  </View>
  {ad.mediaContent&&<NativeMediaView resizeMode="contain" style={{width:'100%',aspectRatio:1.9,minHeight:120,backgroundColor:C.bg,borderRadius:10,overflow:'hidden'}}/>}
  <View style={[s.row,{justifyContent:'flex-start',marginTop:10}]}>
   {ad.icon?.url&&<NativeAsset assetType={NativeAssetType.ICON}><Image source={{uri:ad.icon.url}} style={{width:38,height:38,borderRadius:8}}/></NativeAsset>}
   <View style={{flex:1,minWidth:0}}>
    <NativeAsset assetType={NativeAssetType.HEADLINE}><Text style={s.section}>{ad.headline}</Text></NativeAsset>
    {ad.advertiser&&<NativeAsset assetType={NativeAssetType.ADVERTISER}><Text style={s.muted}>{ad.advertiser}</Text></NativeAsset>}
   </View>
  </View>
  {ad.body&&<NativeAsset assetType={NativeAssetType.BODY}><Text style={[s.muted,{marginTop:8}]}>{ad.body}</Text></NativeAsset>}
  {ad.callToAction&&<NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
   <View style={[s.button,{marginTop:12,marginBottom:0}]}><Text style={s.buttonText}>{ad.callToAction}</Text></View>
  </NativeAsset>}
 </NativeAdView>;
}
