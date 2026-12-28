const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('node:assert/strict');
const { APP_DEV_SMOKE_FILES } = require('./app-dev-smoke-lib/file-list');
const { SmokeStorage, makeStorage } = require('./app-dev-smoke-lib/smoke-storage');
const { makeMiniDocument } = require('./app-dev-smoke-lib/mini-document');

function createSandbox(){
  const sandbox = {
    console,
    setTimeout, clearTimeout,
    Date, Math, JSON,
    localStorage: makeStorage(),
    sessionStorage: makeStorage(),
    Storage: SmokeStorage,
    document: makeMiniDocument(),
    structuredClone: global.structuredClone || ((x)=> JSON.parse(JSON.stringify(x))),
    crypto: require('crypto').webcrypto,
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.FC = {};
  return sandbox;
}

function loadFiles(sandbox, files){
  vm.createContext(sandbox);
  files.forEach((file)=>{
    const code = fs.readFileSync(path.join(process.cwd(), file), 'utf8');
    vm.runInContext(code, sandbox, { filename:file });
  });
  return sandbox;
}

function printReport(report){
  const lines = [];
  lines.push(`${report.label}: ${report.passed}/${report.total} OK`);
  lines.push(`Błędy: ${report.failed}`);
  (report.groups || []).forEach((group)=>{
    lines.push('');
    lines.push(`[${group.name}] ${group.passed}/${group.total} OK`);
    (group.results || []).forEach((row)=>{
      lines.push(`- ${row.ok ? 'OK' : 'BŁĄD'}: ${row.name}`);
      if(row.explain) lines.push(`  Po co: ${row.explain}`);
      if(!row.ok && row.message) lines.push(`  Powód: ${row.message}`);
      if(!row.ok && row.details){
        try{ lines.push(`  Szczegóły: ${JSON.stringify(row.details, null, 2)}`); }
        catch(_){ lines.push(`  Szczegóły: ${String(row.details)}`); }
      }
    });
  });
  console.log(lines.join('\n'));
}

async function main(){
  const sandbox = createSandbox();
  loadFiles(sandbox, APP_DEV_SMOKE_FILES.concat([
    'js/testing/shared/harness.js',
    'js/testing/material/accessories-import-export-deep-tests.js',
  ]));
  const FC = sandbox.FC || {};
  if(!(FC.materialImportExportDeepTests && typeof FC.materialImportExportDeepTests.collectTests === 'function')){
    throw new Error('Brak FC.materialImportExportDeepTests.collectTests');
  }
  const tests = FC.materialImportExportDeepTests.collectTests();
  const report = await FC.testHarness.runSuite('Import/export okuć deep smoke', tests);
  printReport(report);
  if(report.failed) process.exitCode = 1;
  const review=FC.priceReview,store=FC.catalogStore;
  store.migrateLegacy();
  const date='2026-07-01',base={purchasePriceGross:10,priceUpdatedAt:date,priceStatus:'current'};
  assert.equal(review.priceStatus(base,'hardware','2026-09-29').code,'current');
  assert.equal(review.priceStatus(base,'hardware','2026-09-30').code,'stale');
  assert.equal(review.priceStatus({...base,priceStatus:'review'},'hardware','2026-07-02').code,'current');
  assert.equal(review.priceStatus({price:200,priceUpdatedAt:date},'hardware','2026-07-02').code,'noPrice');
  const hw=store.getAccessories().find(row=>row.catalogPriceGross>0),mat=store.getSheetMaterials()[0];
  const day=new Date().toISOString().slice(0,10);
  const input=(kind,item,gross,unit,supplier)=>({rodzaj:kind,id:item.id,dostawca_id:supplier,jednostka:unit,
    poprzednia_cena:gross,poprzednia_data:review.priceDate(item,kind),cena_dostawcy_brutto:gross+10,data_ceny:day});
  const items=[input('hardware',hw,hw.catalogPriceGross,hw.hardwareUnit,hw.supplierId),
    input('material',mat,mat.purchasePrice,mat.priceUnit,'')];
  const plan=review.buildReviewPlan(items);
  assert.equal(plan.errors.length,0);assert.equal(plan.changes.length,2);
  assert.equal(store.getSheetMaterials()[0].purchasePrice,mat.purchasePrice);
  assert.equal(plan.next.materials[0].markupPercent,mat.markupPercent);
  assert.equal(plan.next.accessories.find(row=>row.id===hw.id).markupPercent,hw.markupPercent);
  assert.equal(review.applyReview(items,plan.changes),2);
  assert.equal(store.getSheetMaterials()[0].purchasePrice,mat.purchasePrice+10);
  assert.ok(review.buildReviewPlan(items).errors.length>0,'An older workbook cannot overwrite more recent prices');
  const unknown=FC.hardwareCatalogImportExport.buildImportPlan({accessories:[{id:'missing-purchase-fixture',name:'Brak zakupu',manufacturer:'Blum',hardwareUnit:'szt.',hardwareCategory:'Inne',price:99}]},{mode:'merge'});
  assert.ok(unknown.errors.some(msg=>msg.includes('Brak ceny zakupu')));
  Object.assign(sandbox,{Blob,TextDecoder,TextEncoder,Response,DecompressionStream,ArrayBuffer,Uint8Array,DataView});
  const xml=(name,data)=>({name,data});
  const bytes=FC.xlsxLite._debug.zipStore([
    xml('xl/workbook.xml','<x:workbook xmlns:x="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><x:sheets><x:sheet name="Aktualizacja_cen" r:id="r1"/></x:sheets></x:workbook>'),
    xml('xl/_rels/workbook.xml.rels','<r:Relationships><r:Relationship Id="r1" Target="/xl/worksheets/sheet1.xml"/></r:Relationships>'),
    xml('xl/worksheets/sheet1.xml','<x:worksheet><x:sheetData><x:row r="1"><x:c r="A1" t="inlineStr"><x:is><x:t>id</x:t></x:is></x:c><x:c r="B1"/><x:c r="C1" t="inlineStr"><x:is><x:r><x:t>cena_</x:t></x:r><x:r><x:t>brutto</x:t></x:r></x:is></x:c></x:row><x:row r="2"><x:c r="A2" t="inlineStr"><x:is><x:t>test</x:t></x:is></x:c><x:c r="C2"><x:v>123.45</x:v></x:c></x:row></x:sheetData></x:worksheet>')
  ]);
  const workbook=await FC.xlsxLite.readWorkbook(new Blob([bytes]));
  assert.equal(workbook.Aktualizacja_cen[0][0],'id');
  assert.equal(workbook.Aktualizacja_cen[0][1],'');
  assert.equal(workbook.Aktualizacja_cen[0][2],'cena_brutto');
  assert.equal(workbook.Aktualizacja_cen[1][2],'123.45');
  const sheet={rodzaj:'katalog_materialow_v1',liczba:2,typ:'laminat',producent:'Synthetic',symbol:'S1',nazwa:'Synthetic white',
    dlugosc_mm:2800,szerokosc_mm:2070,grubosc_mm:18,jednostka:'sheet',zakup_brutto:12.3,vat:23,narzut:100,sloje:0,data_ceny:date,zrodlo:'Test'};
  const top={...sheet,typ:'blat',nazwa:'Synthetic HPL',symbol:'S2',dlugosc_mm:4100,szerokosc_mm:650,grubosc_mm:12,jednostka:'piece'};
  const grid=[Object.keys(sheet),Object.values(sheet),Object.values(top)];
  const book=await FC.xlsxLite.readWorkbook(FC.xlsxLite.makeWorkbookBlob({[review.SHEET]:{rows:grid}}));
  const rows=FC.hardwareCatalogImportParser.rowsToObjects(book[review.SHEET]);
  const batch=review.buildReviewPlan(rows);
  assert.equal(batch.errors.length,0);assert.equal(batch.changes.length,2);
  for(const bad of [[sheet],[sheet,sheet],[sheet,{...top,vat:0}],[sheet,{...top,zakup_brutto:''}],[sheet,{...top,typ:'unknown'}]]){
    assert.throws(()=>review.applyReview(bad,batch.changes));
  }
  assert.throws(()=>review.applyReview([sheet,{...top,narzut:90}],batch.changes));
  assert.equal(review.applyReview(rows,batch.changes),2);
  store.migrateLegacy();
  const added=store.getSheetMaterials().filter(row=>row.id.startsWith('matpack_'));
  assert.equal(added.length,2);assert.equal(added[1].thicknessMm,12);
  assert.ok(added.every(item=>item.price===24.6&&item.purchaseVat===23));
  assert.equal(review.buildReviewPlan(rows).changes.length,0);
  assert.equal(review.buildReviewPlan([sheet,{...top,zakup_brutto:99}]).errors.length,1);
  const manual={...added[0],id:'manual',name:'Manual',pricingMode:'manual',price:55,starterPrice:false,priceUserEditedAt:'2026-01-02T00:00:00Z'};
  store.savePriceList('materials',[...store.getSheetMaterials(),manual]);
  const fix={...sheet,rodzaj:'zakup_materialu_v1',liczba:1,id:manual.id,poprzednia_nazwa:manual.name,
    poprzednia_data:date,poprzednia_cena:12.3,poprzednia_edycja:manual.priceUserEditedAt,zakup_brutto:15};
  const correction=review.buildReviewPlan([fix]);assert.equal(correction.changes.length,1);
  for(const bad of [{id:'missing'},{poprzednia_cena:12},{poprzednia_edycja:''},{vat:0},{symbol:'S9'},{poprzednia_data:''}]){
    assert.throws(()=>review.applyReview([{...fix,...bad}],correction.changes));
  }
  assert.equal(review.applyReview([fix],correction.changes),1);
  const saved=store.getSheetMaterials().find(m=>m.id===manual.id);
  assert.equal(saved.price,55);assert.equal(saved.purchaseVat,23);assert.equal(saved.purchasePrice,15);
  assert.equal(store.getSheetMaterials().find(m=>m.id===added[0].id).purchasePrice,12.3);
  assert.equal(review.buildReviewPlan([fix]).changes.length,0);
  console.log('PASS 90-day boundary, positive purchase, price-only import, conflicting spreadsheet, and prefixed Office XLSX');
}

main().catch((error)=>{
  console.error(error && error.stack ? error.stack : error);
  process.exitCode = 1;
});
