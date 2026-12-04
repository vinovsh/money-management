const {minorDigits}=require('./currencies.cjs');
const {decimalInput,moneyToMinor,validDate}=require('./domain.cjs');

function validateRate(value,from,to){
 if(!value||value.base!==from||value.quote!==to||!validDate(value.date)||
    typeof value.rate!=='number'||!Number.isFinite(value.rate)||value.rate<=0)return null;
 return {base:from,quote:to,date:value.date,rate:value.rate};
}

function convertAmount(amount,from,to,rate){
 const decimal=decimalInput(rate);
 const parts=/^(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i.exec(decimal);
 if(!parts||decimal.length>40)return null;
 const [,whole,fraction='',exponent='0']=parts;
 const power=Number(exponent)-fraction.length+minorDigits(to)-minorDigits(from);
 if(!Number.isInteger(power)||Math.abs(power)>340||!(whole+fraction)||Number(decimal)<=0)return null;
 try{
  const units=BigInt(moneyToMinor(amount,from));
  const numerator=units*BigInt(whole+fraction)*BigInt(10)**BigInt(Math.max(0,power));
  const denominator=BigInt(10)**BigInt(Math.max(0,-power));
  const rounded=Number((numerator+denominator/BigInt(2))/denominator);
  return Number.isSafeInteger(rounded)?rounded:null;
 }catch{return null;}
}
module.exports={validateRate,convertAmount};
