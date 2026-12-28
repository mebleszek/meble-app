#!/usr/bin/env node
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const root=path.resolve(__dirname,'..'),clone=v=>JSON.parse(JSON.stringify(v));
function runtime(){
 const rows=new Map(),calls=[];const storage={getItem:k=>rows.get(k)??null,setItem:(k,v)=>{calls.push(['set',k]);rows.set(k,String(v));},removeItem:k=>{calls.push(['remove',k]);rows.delete(k);}};
 const s={console,TextEncoder,TextDecoder,Uint8Array,crypto:webcrypto,localStorage:storage,FC:{},setTimeout,clearTimeout};s.window=s;vm.createContext(s);
 const load=file=>vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),s,{filename:file});
 for(const file of ['js/app/shared/constants.js','js/app/shared/storage.js','js/app/cabinet/studio-furniture.js','js/app/project/project-export-contract.js','js/app/cloud/global-data-contract.js','js/app/cloud/firebase-global-transport.js'])load(file);
 return {s,FC:s.FC,rows,calls,storage,load};
}
function model(){return {
 materials:[{id:'m1',name:'Synthetic white',materialType:'laminat',price:280,priceUnit:'sheet',hasGrain:false},{id:'e1',name:'PCV standard',materialType:'obrzeże',price:3,priceUnit:'mb'},{id:'e2',name:'PCV front',materialType:'obrzeże',price:5,priceUnit:'mb'}],
 manufacturers:['Synthetic maker'],categories:['Synthetic hinges'],suppliers:[{id:'s1',name:'Synthetic supplier',defaultDiscountPercent:5,active:true}],
 types:[{id:'t1',name:'Synthetic type',allowedCategories:['Synthetic hinges'],active:true}],
 technicalParams:[{id:'p1',category:'Synthetic hinges',key:'softClose',label:'Synthetic soft close',fieldType:'boolean',compareMode:'equal',options:[],active:true}],
 hardware:[{id:'h1',name:'Synthetic hinge',manufacturer:'Synthetic maker',hardwareCategory:'Synthetic hinges',hardwareUnit:'szt.',price:20,supplierId:'s1',technicalParams:{softClose:{value:true}},supplierPrices:[{supplierId:'s1',catalogPriceNet:10,catalogPriceGross:12.3,enteredPriceType:'net',priceDate:'2026-10-17',priceStatus:'current',useForQuote:true}],bundleItems:[]}],
 hardwareSettings:{defaultSupplierId:'s1',defaultVatRate:23,defaultMarkupPercent:20,defaultQuoteBase:'catalogGross',defaultPricingMode:'markup'},
 labor:[{id:'rate',name:'Synthetic workshop',category:'Stawki godzinowe',price:150,rateKey:'workshop',isHourlyRate:true},{id:'assembly',name:'Synthetic assembly',price:0,rateType:'workshop',pricingMode:'time',timeBlockHours:1}],workshopServices:[{id:'cut',name:'Synthetic cut',price:25}],
 stock:[{id:'sh1',material:'Korpus: laminat • Synthetic white',width:2800,height:2070,qty:3}],
 programDefaults:{version:2,general:{finishStandard:'',blendStandard:''},zones:{lower:{bodyColor:'Synthetic white'},middle:{},upper:{}},hardware:{drawerPreference:{kind:'system',systemKey:'test-system'}},
  studioFurniture:[{id:'desk',name:'Biurko synchronizacji',category:'Biurka',parts:[{id:'desk-top',name:'Blat',x:0,y:0,z:0,a:1200,b:600,thickness:18,
   plane:'xy',materialId:'m1',grain:'vertical',edges:{w1:true,w2:false,h1:false,h2:false}}],connections:[],operations:[],noWork:true}]},
 company:{company:{displayName:'Synthetic company',legalName:'Synthetic company',ownerName:'Synthetic owner',nip:'0000000000',regon:'000000000',addressLine:'Synthetic street',postalCode:'00-000',city:'Synthetic city',country:'Synthetic country',phone:'000000000',email:'synthetic@example.invalid',website:'example.invalid',notes:''},transport:{provider:'openrouteservice',profile:'driving-car',billingMode:'round_trip',roundingKm:1,minimumBillableKm:0,attribution:'synthetic'},meta:{updatedAt:'2026-10-17T00:00:00.000Z'}},
 businessCosts:{rows:[{id:'cost1',name:'Synthetic rent',amountNet:'1000',vatRate:23,billingPeriod:'monthly',active:true}],meta:{updatedAt:'2026-10-17T00:00:00.000Z'}}
};}
const tests=[],test=(n,f)=>tests.push([n,f]),code=c=>e=>e.code===c;
test('December client upgrade reads old and upgraded catalog revisions without discarding purchases',async()=>{
 const r=runtime(),c=r.FC.globalDataContract,legacy=model(),newer=clone(legacy);
 Object.assign(newer.materials[0],{purchasePrice:200,purchaseVat:23,purchaseEstimated:false,priceUpdatedAt:'2026-12-23'});
 newer.labor[1].workStage='assembly';
 const before=JSON.stringify(legacy),after=JSON.stringify(newer);
 for(const catalog of [legacy,newer]){
  const packed=await c.pack('synthetic-owner',catalog);
  const decoded=await c.unpack('synthetic-owner',packed.directory,packed.records);
  c.validateBundle(decoded.model);
  assert.deepEqual(clone(decoded.model),catalog);
 }
 assert.equal(JSON.stringify(legacy),before);assert.equal(JSON.stringify(newer),after);
 const invalid=clone(newer);invalid.materials[0].privateFutureField='unknown';
 assert.throws(()=>c.validateBundle(invalid),code('GLOBAL_UNKNOWN_FIELD'));
 assert.deepEqual(r.calls,[]);
});
test('All 14 domains roundtrip exactly; stable identities, order, references and hashes survive',async()=>{
 const r=runtime(),c=r.FC.globalDataContract,m=model();
 m.businessCosts.jobs=[{id:'job-led',investorId:'buyer',rooms:['r1'],sales:[],days:[],purchases:[
  {name:'LED',kind:'material',plan:60,actual:'',vat:23,deduction:100,quantity:6,unit:'mb',catalogId:'profile',
    stockSuggestion:{order:4,packs:2,packMm:2000,cutsMm:[1100,1100,1100]},
    stockLots:[{id:'old',quantity:1.1,economic:0,estimated:false}]}
 ]}];
 m.businessCosts.rows.push({id:'cost2',name:'Synthetic electricity budget',amountGrossBudget:'210'});
 r.load('js/app/cabinet/studio-furniture-parametric.js');
 const desk=m.programDefaults.studioFurniture[0],interior=r.FC.studioParametric.defaultInterior(2,2);
 interior.first.shelves=1;interior.fixedMm=400;
 const recipe={kind:'bookcase',width:1200,height:2100,depth:350,thickness:18,materialId:'m1',bays:2,shelves:2,fronts:0,gap:0,pedestal:0,back:'none',interior};
 let index=0;
 const parts=r.FC.studioFurniture.generate(recipe,()=> 'bookcase-'+(++index));
 m.programDefaults.studioFurniture.push(clone({...desk,id:'bookcase',category:'Regały',recipe,parts,
  groups:[{id:'sample-unit',name:'Podzespół',partIds:[parts[0].id]}]}));
 const before=JSON.stringify(m),p=await c.pack('synthetic-owner',m);
 const out=await c.unpack('synthetic-owner',p.directory,p.records);assert.deepEqual(clone(out.model),m);assert.equal(JSON.stringify(m),before);assert.equal((await c.pack('synthetic-owner',clone(m))).directoryHash,p.directoryHash);
 const other=await c.pack('synthetic-other',m);assert.notEqual(other.directoryHash,p.directoryHash);assert.deepEqual(r.calls,[]);
});
test('A small catalog edit changes only one immutable record; order is explicit, not identity',async()=>{
 const r=runtime(),c=r.FC.globalDataContract,m=model(),a=await c.pack('synthetic-owner',m);m.materials[0].price=290;const b=await c.pack('synthetic-owner',m);
 assert.equal(b.records.filter(v=>!a.records.some(w=>w.hash===v.hash)).length,1);assert.equal(b.directory.materials[0].id,a.directory.materials[0].id);
 m.materials.reverse();const d=await c.pack('synthetic-owner',m);assert.notEqual(d.directoryHash,b.directoryHash);assert.deepEqual(d.records.map(r=>r.hash).sort(),b.records.map(r=>r.hash).sort());
});
test('RAW capture preserves five aliases; divergence refuses; known ORS credential never enters payload',async()=>{
 const r=runtime(),c=r.FC.globalDataContract,m=model();for(const [d,v]of Object.entries(m))r.rows.set(c.sources[d][0],JSON.stringify(d==='stock'?{sheets:v}:v));
 const company=clone(m.company);company.transport.apiKey='SYNTHETIC-CREDENTIAL-DO-NOT-TRANSFER';r.rows.set(c.sources.company[0],JSON.stringify(company));
 for(const d of ['suppliers','categories','types','technicalParams','hardwareSettings']){r.rows.set(c.sources[d][1],r.rows.get(c.sources[d][0]));r.rows.delete(c.sources[d][0]);}
 const before=[...r.rows],x=c.capture(r.storage,Object.keys(m));assert.deepEqual(clone(x.model),m);x.assertUnchanged();const p=await c.pack('synthetic-owner',x.model);assert.ok(!JSON.stringify(p).includes(company.transport.apiKey));assert.deepEqual([...r.rows],before);assert.deepEqual(r.calls,[]);
 r.rows.set(c.sources.categories[0],'[]');assert.throws(()=>c.capture(r.storage,Object.keys(m)),code('GLOBAL_ALIAS_CONFLICT'));
});
test('Unknown nested business data, secret fields, unresolved ownership and malformed values refuse',async()=>{
 const r=runtime(),c=r.FC.globalDataContract;
 for(const change of [m=>m.hardware[0].token='secret',m=>m.hardware[0].supplierPrices[0].apiKey='secret',m=>m.company.transport.apiKey='secret',m=>m.programDefaults.hardware.secret='secret',m=>m.materials[0].price=NaN,m=>m.stock[0].qty=-1,m=>m.materials.push(m.materials[0]),m=>m.hardware[0].technicalParams.unknown={value:'bad'},m=>m.businessCosts.rows[0].unknown='secret']){
  const m=model();change(m);assert.throws(()=>c.validate(m),e=>/^GLOBAL_/.test(e.code));
 }
 for(const d of ['fc_edge_v1','grain','drafts','backups','serviceOrders'])assert.throws(()=>c.capture(r.storage,[d]),code('GLOBAL_DOMAIN_UNSUPPORTED'));
 assert.throws(()=>c.validate({company:{...model().company,company:{displayName:'ya29.synthetic-token'}}}),code('GLOBAL_SECRET_FORBIDDEN'));
});
test('Missing dependencies, bundle cycles, duplicate parameter keys and invalid ranges refuse',()=>{
 const c=runtime().FC.globalDataContract;
 for(const change of [m=>m.suppliers=[],m=>delete m.categories,m=>m.hardware[0].bundleItems=[{itemId:'h1',qty:1}],m=>m.technicalParams.push({...m.technicalParams[0],id:'other'}),m=>m.hardware[0].technicalParams.softClose={value:'true'}]){const m=model();change(m);assert.throws(()=>c.validate(m),e=>/^GLOBAL_/.test(e.code));}
});
test('RAW missing/corrupt/failing storage and source changes never trigger any write',()=>{
 const r=runtime(),c=r.FC.globalDataContract;assert.throws(()=>c.capture(r.storage,['materials']),code('GLOBAL_SOURCE_MISSING'));r.rows.set('fc_sheet_materials_v1','{');assert.throws(()=>c.capture(r.storage,['materials']),code('GLOBAL_STORAGE_INVALID'));
 r.rows.set('fc_sheet_materials_v1',JSON.stringify(model().materials));const x=c.capture(r.storage,['materials']);r.rows.set('fc_sheet_materials_v1','[]');assert.throws(()=>x.assertUnchanged(),code('GLOBAL_SOURCE_CHANGED'));
 assert.throws(()=>c.capture({getItem(){throw Error('private value');}},['materials']),code('GLOBAL_STORAGE_UNAVAILABLE'));assert.deepEqual(r.calls,[]);
});
test('Corrupt/missing/extra/foreign record, swapped reference and oversize refuse',async()=>{
 const c=runtime().FC.globalDataContract,p=await c.pack('synthetic-owner',model());
 for(const change of [x=>x.records.pop(),x=>x.records[0].json+=' ',x=>x.records[0].ownerUid='foreign',x=>x.directory.materials[0].id='foreign',x=>x.records.push(x.records[0])]){const x=clone(p);change(x);await assert.rejects(c.unpack('synthetic-owner',x.directory,x.records),e=>/^GLOBAL_/.test(e.code));}
 const m=model();m.materials[0].note='ł'.repeat(65536);await assert.rejects(c.pack('synthetic-owner',m),code('GLOBAL_RECORD_TOO_LARGE'));
});
test('Native catalog/settings writers produce lossless supported records, without exporter normalization',async()=>{
 const r=runtime();for(const file of ['pricing/labor-catalog-definitions','pricing/labor-catalog','catalog/hardware-technical-params','catalog/hardware-catalog','catalog/hardware-support-catalog','catalog/hardware-lift-catalog','catalog/hardware-cargo-catalog','catalog/hardware-catalog-seed-data','catalog/hardware-catalog-seeds','catalog/catalog-domain','catalog/catalog-migration','catalog/catalog-storage-policy','catalog/catalog-store','settings/program-defaults-store','settings/business-costs-store','settings/company-profile-store','material/magazyn'])r.load('js/app/'+file+'.js');
 const FC=r.FC,c=FC.globalDataContract;
 FC.catalogStore.savePriceList('materials',model().materials);FC.programDefaults.write(model().programDefaults);FC.companyProfile.write(model().company);FC.businessCosts.write(model().businessCosts);FC.magazyn.upsertSheet(model().stock[0]);
 const domains=Object.keys(c.sources),before=[...r.rows],n=r.calls.length;
 const captured=c.capture(r.storage,domains),packed=await c.pack('synthetic-owner',captured.model),restored=await c.unpack('synthetic-owner',packed.directory,packed.records);
 assert.deepEqual(clone(restored.model),clone(captured.model));captured.assertUnchanged();assert.deepEqual([...r.rows],before);assert.equal(r.calls.length,n);
});
test('Active edit session blocks RAW capture; native historical mirrors are not independent authorities',()=>{
 const r=runtime(),c=r.FC.globalDataContract,m=model();r.rows.set('fc_sheet_materials_v1',JSON.stringify(m.materials));r.rows.set('fc_materials_v1','[]');
 assert.throws(()=>c.capture(r.storage,['materials']),code('GLOBAL_ALIAS_CONFLICT'));r.rows.delete('fc_sheet_materials_v1');r.rows.set('fc_materials_v1',JSON.stringify(m.materials));
 assert.deepEqual(clone(c.capture(r.storage,['materials']).model.materials),m.materials);
 r.rows.set('fc_edit_session_v1','{}');assert.throws(()=>c.capture(r.storage,['materials']),code('GLOBAL_EDIT_SESSION_ACTIVE'));assert.deepEqual(r.calls,[]);
});
test('Documented global defaults v1 is preserved exactly without migrating or losing legacy preferences',async()=>{
 const c=runtime().FC.globalDataContract,m=model();m.programDefaults={version:1,materials:{bodyColor:'Synthetic white',frontMaterial:'laminat',frontColor:'Synthetic white',backMaterial:'HDF'},hardware:{hingesManufacturer:'Synthetic maker',drawerSystemManufacturer:'Synthetic maker',liftManufacturer:'',slidingSystemManufacturer:'',cargoManufacturer:'',accessoriesManufacturer:''}};
 const p=await c.pack('synthetic-owner',m);assert.deepEqual(clone((await c.unpack('synthetic-owner',p.directory,p.records)).model),m);
});
test('Private sheets share bounded records, preserve old hashes and round-trip above 1024 logical items',async()=>{
 const c=runtime().FC.globalDataContract,m=model(),uid='synthetic-owner';
 const legacy=await c.pack(uid,m),base=m.materials.length;
 const label=i=>({id:'matpack_'+i,name:'Synthetic '+i,materialType:'laminat',price:1,priceUnit:'sheet'});
 for(let i=0;i<1207;i++)m.materials.push(label(i));
 const packed=await c.pack(uid,m);
 assert.equal(packed.records.length,legacy.records.length+25);
 assert.deepEqual(packed.directory.materials.slice(0,base),legacy.directory.materials);
 assert.deepEqual(clone((await c.unpack(uid,packed.directory,packed.records)).model),m);
 m.materials[base+99].price=2;
 const update=await c.pack(uid,m);
 assert.equal(update.records.filter((row,i)=>row.hash!==packed.records[i].hash).length,1);
 const chunks=await c.pack(uid,{materials:[0,1,2].map(i=>({...label(i),note:'ą'.repeat(34000)}))});
 assert.equal(chunks.records.length,3);
 await assert.rejects(c.unpack(uid,packed.directory,packed.records.slice(1)),code('GLOBAL_RECORD_MISSING'));
 await assert.rejects(c.pack(uid,{materials:[label(1),label(1)]}),code('GLOBAL_DUPLICATE_ID'));
});
test('Record count, directory size and total bytes have independent fail-closed limits without trimming',async()=>{
 const c=runtime().FC.globalDataContract;
 for(const [count,note,longId]of [[1025,'',false],[400,'',true],[520,'x'.repeat(65500),false]]){
  const m=model();m.materials=Array.from({length:count},(_,i)=>({id:'m'+i+(longId?'z'.repeat(240):''),name:'Synthetic '+i,materialType:'laminat',price:1,priceUnit:'sheet',note}));
  await assert.rejects(c.pack('synthetic-owner',m),code('GLOBAL_SIZE_LIMIT'));assert.equal(m.materials.length,count);
 }
});
test('Valid recomputed hashes cannot legitimize a missing business dependency or an unknown nested field',async()=>{
 const c=runtime().FC.globalDataContract;
 for(const bad of [v=>v.supplierId='missing',v=>v.unknownBusinessField='synthetic']){
  const p=await c.pack('synthetic-owner',model()),ref=p.directory.hardware[0],r=p.records.find(r=>r.hash===ref.hash),envelope=JSON.parse(r.json);bad(envelope.value);
  r.json=c.canonical(envelope);r.byteLength=new TextEncoder().encode(r.json).length;r.hash=await c.sha(new TextEncoder().encode(r.json));ref.hash=r.hash;
  await assert.rejects(c.unpack('synthetic-owner',p.directory,p.records),e=>['GLOBAL_REFERENCE_MISSING','GLOBAL_UNKNOWN_FIELD'].includes(e.code));
 }
});
test('Large catalog staging keeps the first checkpoint, bounds Rules calls and resumes the same revision',async()=>{
 const r=runtime(),c=r.FC.globalDataContract,m=model();
 for(let i=0;i<24;i++)m.materials.push({...m.materials[0],id:'bounded-'+i});
 const packed=await c.pack('synthetic-owner',m);
 for(const lanes of [1,2])for(const interrupt of [false,true]){
  const records=new Map();let active=0,peak=0,calls=0,maxWrites=0,fail=interrupt,failed=false,startsAfterFailure=0,forks=0;
  const snapshot=async ref=>({exists:()=>records.has(ref.path),data:()=>records.get(ref.path),metadata:{fromCache:false,hasPendingWrites:false}});
  const f={doc:(_db,...parts)=>({path:parts.join('/')}),getDocFromServer:snapshot,serverTimestamp:()=>({toMillis:()=>1}),async runTransaction(_db,operation){
   const writes=[],tx={get:snapshot,set:(ref,value)=>writes.push([ref.path,value])};
   const result=await operation(tx);
   if(writes.some(([key])=>key.includes('/globalRecords/'))){
    const call=++calls;if(failed)startsAfterFailure++;active++;peak=Math.max(peak,active);maxWrites=Math.max(maxWrites,writes.length);
    try{await new Promise(resolve=>setTimeout(resolve,1));if(fail&&call===2){failed=true;throw Object.assign(Error('synthetic staging failure'),{code:'unavailable'});}}
    finally{active--;}
   }
   for(const [key,value]of writes)records.set(key,value);return result;
  }};
  const stage={firestore:f,db:{},session:{identity:()=>({uid:'synthetic-owner',epoch:1})},assertAccess(){}};
  const transport=r.FC.firebaseGlobalTransport.fromConnection({firestore:f,db:{},session:{identity:()=>({uid:'synthetic-owner',epoch:1})},assertAccess(){},
   ...(lanes===2?{createGlobalStagingConnection:async()=>{if(!forks++)assert.equal(calls,1,'The first three-record transaction must finish before opening another SDK queue');return stage;}}:{})});
  const prepared=await transport.prepare({model:m,expectedHead:null});assert.equal(prepared.ok,true,JSON.stringify(prepared));
  let result=await transport.publish(prepared.handle);
  assert.equal(peak,lanes,'One transaction per independent SDK queue, at most two queues');
  assert.equal(maxWrites,4,'At most four writes: five worst-case access calls each fit the20-call Rules budget');
  assert.equal(active,0,'All started transactions must settle before success or failure returns');
  if(interrupt){
   assert.equal(result.ok,false);assert.equal(result.phase,'staging');assert.ok(calls>=2&&calls<=1+lanes,'Only the checkpoint and already-started wave may run');assert.equal(startsAfterFailure,0,'A failure must stop scheduling new transactions');
   assert.equal((await transport.readHead()).head,null);
   assert.equal([...records.keys()].some(key=>key.includes('/globalRevisions/')),false,'No partial revision or head may be published');
   for(const [key,value]of records)assert.deepEqual(value,packed.records.find(row=>key.endsWith('/'+row.hash)),'Only complete approved immutable records survive a failed wave');
   fail=false;failed=false;result=await transport.publish(prepared.handle);
  }
  assert.equal(result.ok,true,JSON.stringify(result));
  assert.deepEqual(clone((await transport.read()).model),m);
  assert.equal([...records.keys()].filter(key=>key.includes('/globalRecords/')).length,packed.records.length,'Resume reuses every staged hash without duplicates');
  assert.equal([...records.keys()].filter(key=>key.includes('/globalRevisions/')).length,1,'Exactly one revision is published');
  transport.close();
 }
});

test('New boundaries remain absent from normal script manifests and do not initialize SDK',()=>{
 for(const name of ['index.html','js/main-login.js','tools/index-load-groups.js']){const content=fs.readFileSync(path.join(root,name),'utf8');assert.ok(!content.includes('firebase-global-transport.js'));assert.ok(!content.includes('global-data-contract.js'));assert.ok(!content.includes('cloud-data-session.js'));}
 const r=runtime();assert.deepEqual(r.calls,[]);assert.throws(()=>r.FC.firebaseGlobalTransport.fromConnection({}),/GLOBAL_DEPENDENCY_UNAVAILABLE/);
});
async function main(){for(const [name,fn]of tests){await fn();console.log('PASS '+name);}console.log('CLOUD-3 global contracts: '+tests.length+'/'+tests.length+' PASS');}
if(require.main===module)main().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={runtime,model};
