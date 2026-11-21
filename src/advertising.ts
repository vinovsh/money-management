import mobileAds,{AdsConsent} from 'react-native-google-mobile-ads';

let preparation:Promise<boolean>|undefined;

export function prepareAds(){
 if(!preparation){
  preparation=(async()=>{
   await AdsConsent.requestInfoUpdate();
   const result=await AdsConsent.loadAndShowConsentFormIfRequired();
   if(!result.canRequestAds)return false;
   await mobileAds().initialize();
   return true;
  })();
  preparation.catch(()=>{preparation=undefined;});
 }
 return preparation;
}

export async function privacyOptions(){
 await AdsConsent.showPrivacyOptionsForm();
 preparation=undefined;
}
