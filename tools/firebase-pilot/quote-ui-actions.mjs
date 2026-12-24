// Existing regression cases explicitly accept the newly approved historical-data
// warning. Dedicated quote-lock cases exercise all three choices themselves.
export function applicationIdle(){
 const state=window.FC.applicationStartup.inspect();
 return state.transactionPending===false&&state.incomingPending===false;
}
export async function waitForApplicationIdle(page){
 await page.evaluate(()=>window.FC.applicationWrite.whenIdle());
 await page.waitForFunction(applicationIdle);
}
export async function saveQuoteDiscount(page,field,value){
 const launch=page.getByRole('button',{name:'Rabaty',exact:true});
 if(!await launch.isVisible())await page.locator('.quote-offer-accordion__trigger').click();
 await launch.click();
 const dialog=page.locator('.panel-box');
 await dialog.getByLabel(field,{exact:true}).fill(String(value));
 await dialog.getByRole('button',{name:'Zapisz',exact:true}).click();
 await page.waitForFunction(()=>window.FC.quoteOfferStore.settingsSettled());
 await dialog.waitFor({state:'hidden'});
}
export async function confirmQuoteSources(page){
 await page.waitForFunction(()=>{
  const visible=selector=>!!document.querySelector(selector)?.getClientRects().length;
  const button=document.querySelector('[data-action="wycena-generate"]');
  // The gesture is disabled before async settings/access preparation starts.
  // An idle source inspector alone cannot prove that no warning will appear.
  return visible('.quote-lock-warning')||visible('.info-box')||window.FC.wycenaTabShell._generateRuntime.inFlight===true
   ||button?.disabled===false&&!window.FC.roomQuoteAccess?.busy();
 });
 const panel=page.locator('.quote-lock-warning');if(await panel.isVisible())await panel.getByRole('button',{name:'Tak',exact:true}).click();
}
