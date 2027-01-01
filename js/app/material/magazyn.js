/* magazyn.js — magazyn płyt (MVP)
   - Przechowuje typy płyt (materiał + format) i ilości
   - Dane w localStorage pod STORAGE_KEYS.sheets
   - UI renderowane w #magazynRoot
*/

(function(){
  'use strict';
  window.FC = window.FC || {};
  const FC = window.FC;
  const categories=Object.freeze({
    sheet:'Płyty i HDF',worktop:'Blaty',led:'Profile i taśmy LED',strip:'Drążki, cokoły i listwy',
    edging:'PCV',hardware:'Okucia i akcesoria',other:'Pozostałe materiały',
  });
  const dimensional=kind=>kind==='sheet'||kind==='worktop';
  const lengthStock=kind=>['led','strip','edging'].includes(kind);

  function catalogRows(type){
    const sheets=FC.catalogSelectors?.getSheetMaterials?.()||[];
    const hardware=FC.catalogSelectors?.getAccessories?.()||[];
    const pool=type==='hardware'||type==='led'?hardware:type==='other'||type==='strip'?[...sheets,...hardware]:sheets;
    return pool.filter(item=>item.status!=='inactive'&&item.status!=='archived'&&
      (type==='sheet'?['laminat','hdf'].includes(item.materialType):type==='worktop'?item.materialType==='blat':
      type==='edging'?item.materialType==='obrzeże':type==='led'?/led/i.test(item.hardwareCategory||''):true));
  }

  function sk(){
    return (FC.constants && FC.constants.STORAGE_KEYS) ? FC.constants.STORAGE_KEYS : (typeof STORAGE_KEYS !== 'undefined' ? STORAGE_KEYS : {});
  }

  function getAll(){
    try{
      const key = sk().sheets;
      const data = (FC.storage && FC.storage.getJSON) ? FC.storage.getJSON(key, { sheets: [] }) : { sheets: [] };
      if(!data || !Array.isArray(data.sheets)) return { sheets: [] };
      return data;
    }catch(_){
      return { sheets: [] };
    }
  }

  function saveAll(data){
    try{
      const key = sk().sheets;
      if(!FC.storage?.setJSON)return false;
      return FC.storage.setJSON(key, data)!==false;
    }catch(_){return false;}
  }

  function uid(){
    return 'sh_' + Math.random().toString(36).slice(2,9) + Date.now().toString(36);
  }

  function upsertSheet(entry){
    const data = getAll();
    const e = entry || {};
    const id = e.id || uid();
    const old=data.sheets.find(row=>row.id===id);
    const stockType=e.stockType||old?.stockType;
    if(stockType&&!Object.hasOwn(categories,stockType))return false;
    const origin=e.origin??old?.origin;
    if(origin&&!['unknown','warehouse','charged'].includes(origin))return false;
    const net=e.unitEconomic??old?.unitEconomic;
    if(net!=null&&net!==''&&(net<0||!Number.isFinite(Number(net))))return false;
    const norm = {
      id,
      material: String(e.material||'').trim(),
      width: Math.round(Number(e.width)||0),
      height: Math.round(Number(e.height)||0),
      qty: Math.round(Number(e.qty)||0),
      ...(stockType?{stockType}:{}),...(origin?{origin}:{}),
      ...(net!=null&&net!==''?{unitEconomic:Number(net)}:{}),
      ...(Number(e.thicknessMm)>0?{thicknessMm:Number(e.thicknessMm)}:old?.thicknessMm?{thicknessMm:old.thicknessMm}:{}),
    };
    if(!norm.material||!(norm.width>0 && norm.height>0))return false;
    if(norm.qty < 0) norm.qty = 0;
    const idx = data.sheets.findIndex(s=>String(s.id)===String(id));
    if(idx>=0) data.sheets[idx] = norm;
    else data.sheets.unshift(norm);
    return saveAll(data);
  }

  function removeSheet(id){
    const data = getAll();
    data.sheets = data.sheets.filter(s=>String(s.id)!==String(id));
    return saveAll(data);
  }

  function findForMaterial(material){
    const m = String(material||'').trim();
    const data = getAll();
    const catalog=FC.catalogSelectors,owner=catalog?.findSheetMaterial(m);
    return data.sheets.filter(s=>(!s.stockType||dimensional(s.stockType))&&
      (owner?catalog.findSheetMaterial(s.material)?.id===owner.id:String(s.material||'').trim()===m));
  }

  function addSheetStock(material, width, height, qtyDelta){
    const mat = String(material || '').trim();
    const w = Math.round(Number(width) || 0);
    const h = Math.round(Number(height) || 0);
    const delta = Math.max(1, Math.round(Number(qtyDelta) || 0));
    if(!(mat && w > 0 && h > 0 && delta > 0)) return false;
    const rows = findForMaterial(mat);
    const exact = rows.find(row=>!row.stockType&&!row.origin&&Math.round(Number(row.width)||0)===w&&Math.round(Number(row.height)||0)===h);
    if(exact){
      return upsertSheet({ id: exact.id, material: mat, width: w, height: h, qty: Math.max(0, Math.round(Number(exact.qty) || 0)) + delta });
    }
    return upsertSheet({ material: mat, width: w, height: h, qty: delta });
  }

  function planLengths({catalogId,kind,required,purchaseLength,rows=getAll().sheets}){
    if(!lengthStock(kind)||!Array.isArray(required)||required.some(length=>!Number.isInteger(length)||length<=0)||
      !Number.isInteger(purchaseLength)||purchaseLength<=0)throw Error('Podaj długości odcinków i długość jednostki zakupowej w milimetrach.');
    const pieces=[];
    for(const row of rows.filter(r=>r.stockType===kind&&r.material===catalogId)){
      const usable=Math.min(row.qty,required.length);
      for(let index=0;index<usable;index++)pieces.push({id:row.id,length:row.width,left:row.width,cuts:[]});
    }
    const missing=[];
    for(const length of required.slice().sort((a,b)=>b-a)){
      let fit=pieces.filter(slot=>slot.left>=length).sort((a,b)=>a.left-b.left)[0];
      if(!fit){
        if(length>purchaseLength){missing.push(length);continue;}
        fit={id:null,length:purchaseLength,left:purchaseLength,cuts:[]};pieces.push(fit);
      }
      fit.left-=length;fit.cuts.push(length);
    }
    const used=pieces.filter(piece=>piece.cuts.length);
    const count=used.filter(piece=>!piece.id).length;
    return {used,missing,count,purchaseLength:count*purchaseLength,remnants:used.map(piece=>piece.left).filter(Boolean)};
  }

  // Measure remaining demand from the original cuts, never from live inventory.
  // A confirmed piece replaces a commercial pack only if the physical cuts fit.
  function remainingLengthOrder(purchase,lots=purchase.stockLots||[]){
    const suggestion=purchase.stockSuggestion;
    if(!suggestion?.cutsMm?.length||!lots.length)return null;
    if(purchase.catalogId==='hw_realization_strip'&&suggestion.keepRemnants!==undefined){
      // Only confirmed tape remnants may be joined voluntarily. Never
      // make the same substitution automatically for a profile or plinth.
      const need=suggestion.cutsMm.reduce((sum,n)=>sum+n,0);
      const issued=lots.reduce((sum,p)=>sum+Math.round(p.quantity*1000),0);
      if(issued>need)throw Error('Zużycie taśmy przekracza wymaganą długość.');
      return Math.ceil((need-issued)/suggestion.packMm)*suggestion.packMm/1000;
    }
    const kind=purchase.catalogId==='hw_realization_kitchen_seal'?'strip':'led';
    const rows=lots.map((lot,i)=>({id:'lot-'+i,stockType:kind,material:purchase.catalogId,
      qty:1,width:Math.round(lot.quantity*1000)}));
    const plan=planLengths({catalogId:purchase.catalogId,kind,required:suggestion.cutsMm,purchaseLength:suggestion.packMm,rows});
    if(plan.missing.length||plan.used.filter(piece=>piece.id).length!==lots.length)
      throw Error('Odcinek nie pasuje do pozostałych cięć. Sprawdź długość w metrach.');
    if(suggestion.keepRemnants!==undefined&&plan.used.some(piece=>piece.id&&piece.left))
      throw Error('Wpisz dokładną zużytą długość odcinka. Pozostałość zostanie w magazynie.');
    return plan.purchaseLength/1000;
  }
  function prepareUse(row,purchase,asked){
    const type=row.stockType||'sheet',count=Number(asked);
    if(!row.qty||!(count>0)||!Number.isFinite(count)||row.material!==purchase.catalogId)
      throw Error('Sprawdź pozycję zapasu i ilość do rozliczenia.');
    const length=lengthStock(type);
    if(length?purchase.unit!=='mb':type==='sheet'?!['ark.','m²'].includes(purchase.unit):!['szt.','kpl.'].includes(purchase.unit))
      throw Error('Jednostka zapasu i planu zakupu musi być zgodna.');
    const mm=length?Math.round(count*1000):0;
    if(length?(mm<=0||mm>row.width||Math.abs(mm-count*1000)>1e-6):(!Number.isInteger(count)||count>row.qty))
      throw Error('Potrzebna jest odpowiednia liczba sztuk lub jeden wystarczająco długi odcinek.');
    const amount=length?mm/row.width:count;
    const format=type==='sheet'&&FC.catalogSelectors?.materialFormat?.({materialId:row.material});
    const fraction=type==='sheet'?(purchase.unit==='m²'?row.width*row.height/1e6:
      format?Math.min(1,row.width*row.height/(format.width*format.height)):1):1;
    const quantity=count*fraction;
    const already=[...(purchase.importedLots||[]),...(purchase.stockLots||[])].reduce((sum,lot)=>sum+lot.quantity,0);
    const rest=remainingLengthOrder(purchase,[...(purchase.stockLots||[]),{quantity}]);
    if(rest!==null&&(purchase.importedLots||[]).reduce((sum,lot)=>sum+lot.quantity,0)>rest+1e-8)
      throw Error('Faktura pokrywa już ten zakup. Sprawdź przypisanie pozostałych odcinków.');
    if(already+quantity>purchase.quantity+1e-8&&(rest===null||purchase.stockSuggestion?.keepRemnants===undefined))
      throw Error('Zużycie przekracza pozostałą ilość planowanego zakupu.');
    const estimated=row.origin!=='charged'&&(row.origin!=='warehouse'||!Number.isFinite(row.unitEconomic));
    const finance=FC.companyFinance;
    const economic=finance.value(purchase.planEconomic)??finance.purchase(purchase.plan,purchase.vat,purchase.deduction)??finance.value(purchase.plan);
    if(estimated&&economic===null)throw Error('Podaj koszt zakupu lub potwierdź pochodzenie zapasu.');
    const unitCost=row.origin==='charged'?0:estimated?economic*quantity/purchase.quantity:row.unitEconomic*amount;
    return {snapshot:{...row},items:length?1:count,remaining:length?row.width-mm:0,
      lot:{id:row.id,quantity,economic:unitCost,estimated}};
  }

  function prepareReceipt(invoice,row,{kind,material,width,height},deduction){
    const {quantity,gross}=FC.businessCosts.invoiceRemainder(row);
    if(!(quantity>0))throw Error('Ta pozycja nie ma ilości pozostałej do przyjęcia.');
    const item=catalogRows(kind).find(entry=>entry.id===material);
    if(!item)throw Error('Wybierz pozycję z cennika odpowiadającą zakupowi.');
    const w=dimensional(kind)||lengthStock(kind)?Number(width):1;
    const h=dimensional(kind)?Number(height):1;
    if(![w,h].every(mm=>Number.isSafeInteger(mm)&&mm>0&&mm<=100_000))throw Error('Podaj prawidłowe wymiary zapasu w mm.');
    const unit=row.unit.replace(/\.$/,'').toLowerCase();
    const perUnit=unit==='mb'&&lengthStock(kind)?w/1000:
      unit==='m²'&&dimensional(kind)?w*h/1e6:
      ['szt','kpl','ark'].includes(unit)?1:0;
    const count=Math.round(quantity/perUnit);
    if(!Number.isSafeInteger(count)||count<=0||Math.abs(quantity-count*perUnit)>1e-8)
      throw Error('Pozostała ilość faktury musi odpowiadać całym sztukom, arkuszom lub odcinkom podanego wymiaru.');
    const economic=FC.companyFinance.purchase(gross,row.vat,deduction);
    if(economic===null)throw Error('Ustaw firmowy procent odliczenia VAT albo wpisz odliczenie dla tej partii.');
    const id=uid();
    const receipt={stockId:id,quantity,gross,economic,date:invoice.date};
    const stock={id,material,width:w,height:h,qty:count,stockType:kind,origin:'warehouse',unitEconomic:economic/count,
      ...(Number(item.thicknessMm)>0?{thicknessMm:Number(item.thicknessMm)}:{})};
    return {receipt,stock};
  }

  function applyUsage(pending,receipts=[]){
    const data=getAll();
    for(const stock of receipts){
      if(data.sheets.some(row=>row.id===stock.id))throw Error('Ta partia znajduje się już w magazynie.');
      data.sheets.unshift({...stock});
    }
    for(const entry of pending){
      const current=data.sheets.find(row=>row.id===entry.snapshot.id);
      if(!current||JSON.stringify(current)!==JSON.stringify(entry.snapshot))throw Error('Zapas zmienił się podczas pracy. Otwórz ponownie rozliczenie.');
      current.qty-=entry.items;
      if(entry.remaining){
        const unitEconomic=current.unitEconomic;
        data.sheets.push({...current,id:uid(),qty:1,width:entry.remaining,
          ...(unitEconomic==null?{}:{unitEconomic:unitEconomic*entry.remaining/current.width})});
      }
    }
    if(!saveAll(data))throw Error('Nie potwierdzono rozchodu magazynu.');
  }

  function sortByAreaDesc(list){
    return (Array.isArray(list) ? list.slice() : []).sort((a,b)=>{
      const aa = (Number(a && a.width)||0) * (Number(a && a.height)||0);
      const bb = (Number(b && b.width)||0) * (Number(b && b.height)||0);
      if(bb !== aa) return bb - aa;
      if((Number(b && b.width)||0) !== (Number(a && a.width)||0)) return (Number(b && b.width)||0) - (Number(a && a.width)||0);
      return (Number(b && b.height)||0) - (Number(a && a.height)||0);
    });
  }

  function getPreferredFormat(material){
    const rows = sortByAreaDesc(findForMaterial(material));
    return rows[0] || null;
  }

  function findHalfSheetsForMaterial(material, fullWidth, fullHeight){
    const rows = findForMaterial(material).filter(s => (Number(s && s.qty)||0) > 0);
    const fw = Math.max(1, Math.round(Number(fullWidth)||0));
    const fh = Math.max(1, Math.round(Number(fullHeight)||0));
    if(!(fw > 0 && fh > 0)) return [];

    // Half sheet on the shop floor means the long side stays full length
    // and only the short side is cut roughly in half (e.g. 2800x1030).
    const fullLong = Math.max(fw, fh);
    const fullShort = Math.min(fw, fh);
    const halfShort = Math.max(1, Math.floor(fullShort / 20) * 10);
    const toleranceMm = 10;

    return rows.filter(row => {
      const w = Math.round(Number(row && row.width)||0);
      const h = Math.round(Number(row && row.height)||0);
      const rowLong = Math.max(w, h);
      const rowShort = Math.min(w, h);
      const keepsLength = rowLong === fullLong;
      const looksLikeHalf = Math.abs(rowShort - halfShort) <= toleranceMm;
      // Orientation matters: a real half sheet is treated as full-length x half-width,
      // not as the same rectangle rotated the other way around.
      const orientedLikeLengthHalf = (fw >= fh) ? (w >= h) : (h >= w);
      return keepsLength && looksLikeHalf && orientedLikeLengthHalf;
    });
  }

  function h(tag, attrs, children){
    const el = document.createElement(tag);
    if(attrs){
      for(const k in attrs){
        if(k==='class') el.className = attrs[k];
        else if(k==='html') el.innerHTML = attrs[k];
        else if(k==='text') el.textContent = attrs[k];
        else el.setAttribute(k, attrs[k]);
      }
    }
    (children||[]).forEach(ch=> el.appendChild(ch));
    return el;
  }

  function render(){
    const root = document.getElementById('magazynRoot');
    if(!root) return;

    const data = getAll();

    root.innerHTML = '';
    const card = h('div', { class:'card' });
    card.appendChild(h('h3', { style:'margin:0', text:'Magazyn materiałów' }));

    // add form
    const form = h('div', { class:'mag-stock-form', style:'margin-top:12px' });
    const topRow = h('div', { class:'mag-stock-form__top' });
    const select=(label,id,items)=>h('label',{class:'mag-stock-field'},[
      h('span',{text:label}),h('select',{id},items.map(([value,name])=>h('option',{value,text:name}))),
    ]);
    const kind=select('Rodzaj zapasu','magKind',Object.entries(categories));
    const material=select('Pozycja z cennika','magMat',[]);
    topRow.append(kind,material);
    form.appendChild(topRow);

    const bottomRow = h('div', { class:'mag-stock-form__bottom' });
    bottomRow.appendChild(h('div', { class:'mag-stock-field mag-stock-field--dim' }, [
      h('label', { text:'Długość (mm)' }),
      h('input', { id:'magW', type:'number', placeholder:'2800' })
    ]));
    bottomRow.appendChild(h('div', { class:'mag-stock-field mag-stock-field--dim' }, [
      h('label', { text:'Szerokość (mm)' }),
      h('input', { id:'magH', type:'number', placeholder:'2070' })
    ]));
    bottomRow.appendChild(h('div', { class:'mag-stock-field mag-stock-field--qty' }, [
      h('label', { text:'Liczba jednostek' }),
      h('input', { id:'magQty', type:'number', placeholder:'1', value:'1', min:'1' })
    ]));
    const origin=select('Pochodzenie','magOrigin',[
      ['unknown','Nieustalone / szacunek'],['warehouse','Zakup na magazyn'],['charged','Rozliczono w poprzednim zleceniu'],
    ]);
    const cost=h('label',{class:'mag-stock-field'},[h('span',{text:'Koszt po VAT za zapisaną jednostkę (zł)'}),
      h('input',{id:'magCost',type:'number',min:'0',step:'0.01'})]);
    bottomRow.append(origin,cost);
    const typeInput=kind.querySelector('select'), materialInput=material.querySelector('select');
    const width=bottomRow.querySelector('#magW'),height=bottomRow.querySelector('#magH');
    const sheetList=()=>FC.catalogSelectors?.getSheetMaterials?.()||[];
    const hardwareList=()=>FC.catalogSelectors?.getAccessories?.()||[];
    const find=()=>[...sheetList(),...hardwareList()].find(item=>item.id===materialInput.value);
    function updateDimensions(){
      const selected=find();
      if(dimensional(typeInput.value)){
        width.value=selected?.sheetWidthMm||'';height.value=selected?.sheetHeightMm||'';
      }else if(lengthStock(typeInput.value)){
        width.value=FC.lengthPlanner?.packMm(selected)||Number(selected?.technicalParams?.purchase_segment_mm?.from)||'';
      }
    }
    function updateCatalog(){
      const type=typeInput.value;
      const rows=catalogRows(type);
      materialInput.replaceChildren(h('option',{value:'',text:'— wybierz —'}),...rows.map(item=>h('option',{value:item.id,text:[item.symbol,item.name].filter(Boolean).join(' · ')})));
      width.parentElement.hidden=!dimensional(type)&&!lengthStock(type);height.parentElement.hidden=!dimensional(type);
      updateDimensions();
    }
    typeInput.addEventListener('change',updateCatalog);materialInput.addEventListener('change',updateDimensions);updateCatalog();

    const btnRow = h('div', { class:'mag-stock-form__actions' });
    const addBtn = h('button', { class:'btn-success', type:'button' });
    addBtn.textContent = 'Dodaj do magazynu';
    addBtn.addEventListener('click', () => {
      const selected=find(), stockType=typeInput.value, source=origin.querySelector('select').value;
      const w=dimensional(stockType)||lengthStock(stockType)?Number(width.value):1;
      const hh=dimensional(stockType)?Number(height.value):1,qty=Number(bottomRow.querySelector('#magQty').value);
      const unitEconomic=cost.querySelector('input').value;
      if(!selected||!Number.isInteger(w)||w<=0||!Number.isInteger(hh)||hh<=0||!Number.isInteger(qty)||qty<1||
        source==='warehouse'&&unitEconomic==='')return FC.infoBox?.open({title:'Uzupełnij zapas',message:'Wybierz pozycję, podaj wymiary, liczbę jednostek i koszt zakupu na magazyn.',okOnly:true});
      const perform=()=>{if(!upsertSheet({material:selected.id,width:w,height:hh,qty,stockType,origin:source,
        unitEconomic,thicknessMm:selected.thicknessMm}))throw Error('Nie potwierdzono zapisu magazynu.');
       const done=()=>{const qtyEl=document.getElementById('magQty');if(qtyEl)qtyEl.value='1';render();};if(FC.applicationWrite)FC.applicationWrite.afterCommit(done);else done();};
      if(FC.applicationWrite)void FC.applicationWrite.globals(perform).catch(()=>{render();FC.infoBox?.open({title:'Nie zapisano magazynu',message:'Zachowano poprzednie dane. Nie potwierdzono trwałego zapisu.',okOnly:true});});else perform();
    });
    btnRow.appendChild(addBtn);
    bottomRow.appendChild(btnRow);
    form.appendChild(bottomRow);

    card.appendChild(form);
    const findName=id=>[...sheetList(),...hardwareList()].find(item=>item.id===id)?.name||id;
    const lengthForm=h('details',{class:'mag-stock-plan'},[
      h('summary',{text:'Sprawdź zakup odcinków'}),
      h('label',{},[h('span',{text:'Potrzebne długości w mm, oddzielone spacjami'}),h('input',{id:'magRequested',inputmode:'numeric'})]),
      h('label',{},[h('span',{text:'Długość kupowanego odcinka w mm'}),h('input',{id:'magPurchased',type:'number',min:'1',step:'1'})]),
    ]);
    const planButton=h('button',{class:'btn btn-primary',type:'button',text:'Porównaj z zapasem'}),output=h('output');
    const resetLength=()=>{
      const selected=find();
      const length=FC.lengthPlanner?.packMm(selected)||Number(selected?.technicalParams?.purchase_segment_mm?.from);
      lengthForm.querySelector('#magPurchased').value=lengthStock(typeInput.value)&&length>0?length:'';
      output.textContent='';
    };
    materialInput.addEventListener('change',resetLength);
    typeInput.addEventListener('change',resetLength);
    planButton.addEventListener('click',()=>{
      try{
        if(!find())throw Error('Wybierz pozycję z cennika i typ odcinka.');
        const required=lengthForm.querySelector('#magRequested').value.trim().split(/\s+/).map(Number);
        const plan=planLengths({catalogId:materialInput.value,kind:typeInput.value,required,purchaseLength:Number(lengthForm.querySelector('#magPurchased').value)});
        output.textContent='Zakup '+plan.count+' szt. / '+plan.purchaseLength/1000+' m · pozostałości '+(plan.remnants.join(' / ')||'0')+' mm'+
          (plan.missing.length?' · brak odpowiedniej długości dla '+plan.missing.join(' / ')+' mm':'');
      }catch(error){output.textContent=error.message;}
    });
    lengthForm.append(planButton,output);card.appendChild(lengthForm);

    card.appendChild(h('div', { class:'hr' }));

    if(!data.sheets.length){
      card.appendChild(h('div', { class:'muted', text:'Brak zapisanych zapasów.' }));
      root.appendChild(card);
      return;
    }

    // list
    const list = h('div', { style:'display:flex;flex-direction:column;gap:10px' });
    data.sheets.forEach(s=>{
      const row = h('div', { class:'card', style:'margin:0' });
      const type=s.stockType||'sheet';
      const size=dimensional(type)?s.width+' × '+s.height+' mm'+(s.thicknessMm?' · '+s.thicknessMm+' mm grubości':''):
        lengthStock(type)?s.width+' mm na odcinek':'';
      row.appendChild(h('div', { style:'font-weight:900', text:findName(s.material) }));
      row.appendChild(h('div', { class:'muted xs', text:[categories[type],size,'ilość '+s.qty,
        ({charged:'Rozliczony',warehouse:'Zakup na magazyn'})[s.origin]||'Koszt niepotwierdzony'].filter(Boolean).join(' · ') }));
      const actions = h('div', { style:'display:flex;gap:8px;justify-content:flex-end;margin-top:8px' });
      const del = h('button', { class:'btn-danger', type:'button' });
      del.textContent = 'Usuń';
      del.addEventListener('click', async () => {
        let ok = true;
        if(FC.confirmBox && typeof FC.confirmBox.ask === 'function'){
          ok = await FC.confirmBox.ask({
            title:'Usunąć format z magazynu?',
            message:'Ta pozycja zostanie usunięta z magazynu płyt.',
            confirmText:'✓ TAK',
            cancelText:'✕ NIE',
            confirmTone:'success',
            cancelTone:'danger',
            dismissOnOverlay:false,
          });
        }else{
          ok = confirm('Usunąć z magazynu?');
        }
        if(!ok) return;
        const perform=()=>{if(!removeSheet(s.id))throw Error('Nie potwierdzono usunięcia.');};
        try{
          if(FC.applicationWrite)await FC.applicationWrite.globals(perform);else perform();
          render();
        }catch(error){FC.infoBox?.open({title:'Nie zapisano magazynu',message:error.message,okOnly:true});}
      });
      actions.appendChild(del);
      row.appendChild(actions);
      list.appendChild(row);
    });
    card.appendChild(list);
    root.appendChild(card);
  }

  FC.magazyn = {
    categories,catalogRows,planLengths,remainingLengthOrder,lengthStock,dimensional,prepareUse,prepareReceipt,applyUsage,
    getAll,
    saveAll,
    upsertSheet,
    removeSheet,
    findForMaterial,
    addSheetStock,
    getPreferredFormat,
    findHalfSheetsForMaterial,
    render,
  };
})();
