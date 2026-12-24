import {copy,equal,fail} from './local-first-values.mjs';

// Owner23.11.2026: append missing approved pricing entries after updating.
// Preserve private settings; only exact prior factory defaults may be revised.
const labor=new Set(['labor_channel_install','labor_channel_workshop','labor_handle_layout','labor_handle_install','pdf_tipon_drill','pdf_tipon_insert','pdf_tipon_plate',
 'pdf_lift_other_prepare','pdf_lift_other_mount','pdf_lift_hki_prepare','pdf_lift_hki_mill_partial','pdf_lift_hki_mill_full','pdf_lift_arms',
 'pdf_lift_stabilizer_cut','pdf_lift_stabilizer_mount','pdf_lift_other_pack','pdf_lift_other_rehang','pdf_lift_other_gap_adjust',
 'pdf_cargo_auto_runner','pdf_cargo_auto_catch','pdf_cargo_auto_fit','pdf_cargo_auto_tall_prepare','pdf_cargo_auto_tall_mount']);
const hardware=id=>/^hw_realization_(?:glue|supply|switch|front_switch|integrated_switch|strip|profile)$/.test(id)||/^hw_(?:intago|gral)_runner_\d+$/.test(id)||/^hw_(?:intar|gral|wior)_drawer_\d+$/.test(id)||/^hw_gral_drawer_\d+_[nhkm]\d+$/.test(id)||/^hw_bivert_(?:drawer|runner)_\d+$/.test(id)||/^hw_bimeb_pb_3d0shx18_\d+_h$/.test(id)
 ||/^hw_gtv_(?:ua_hexa_\d+(?:_\d+)?_20m|uz_819\d{3}_20)$/.test(id)
 ||/^hw_realization_kitchen_(?:nerka|magic_corner|rack|rack2|cutlery|sorter|seal|servo|switch|dimmer|mill|junior|hpl)$/.test(id)
 ||/^hw_simal_(?:mirror_4|shelf_6|f1_optiwhite|f11_mirror|f11_lacobel)$/.test(id)
 ||/^hw_rik_pb_axispro_(?:p2o_)?kpl\d+[abcd][12]?$/.test(id)
 ||/^hw_rik_pb_0fpo18_\d+$/.test(id)
 ||/^hw_(?:bimeb|mf)_rejs_th03_\d{4}_(?:01|05)_\d{3}$/.test(id)
 ||/^hw_(?:wip_drawer_320[mkhn]\d+(?:c15)?_(?:white|grey)|bimeb_pk_p_h45_\d+_gx)$/.test(id)
 ||['hw_realization_silicone','hw_realization_cutout_silicone','hw_realization_cleaner','hw_realization_film','hw_realization_counter_pcv','hw_realization_counter_profile_angle','hw_realization_counter_profile_straight','hw_seed_gtv_hexa_96_black','hw_seed_blum_tipon_long_956a1004','hw_belmeb_double_450_65_white','hw_belmeb_double_500_65_white','hw_belmeb_double_550_65_white'].includes(id);
const material=id=>/^m_kitchen_(?:alaska|cash|anth|acrylic|lacquer|wide|wide_egger|hpl|panel|panel_hpl)$/.test(id)||/^m_drawer_bottom_(?:10|16)_(?:white|grey)$/.test(id);
const legacyBasicMaterials={
 m1:[280,'Cena startowa — sprawdzić przed realną ofertą.'],
 m2:[380,'Cena startowa za m² gotowego frontu.'],
 m3:[450,'Cena startowa za m² gotowego frontu.'],
 m6:[420,'Cena startowa za całą sztukę blatu 4,1 m.'],
 m_worktop_d4225_ov:[533,'Cena startowa brutto za całą sztukę, 130 zł/mb × 4,1 m. Oferta Kosmaz z 02.12.2026. Sprawdź przed wyceną.'],
 m_worktop_f800_st9:[666.65,'Cena startowa brutto za całą sztukę. Oferta Meble.pl z 02.12.2026. Sprawdź przed wyceną.'],
};
const support=id=>/^hw_bivert_axilo_(?:60|80|100|125|150|180|200)$/.test(id)||/^hw_bivert_camar806_(?:left|right|cover_left|cover_right)$/.test(id)||/^hw_schach_camar816_(?:left|right|cover_white)$/.test(id)||['hw_bivert_cargo_51262','hw_bivert_cargo_51264'].includes(id);
const hinge=id=>/^hw_bivert_blum_(?:71t3550_173l6100|70t3550|71t3750|70t3750|71t7550|70t7550|173l6100)$/.test(id);
const lift=new Set(["hw_gral_lift_duo_37366612","hw_stolmet_lift_duo_37366632","hw_bivert_lift_12528","hw_bivert_lift_12637","hw_bivert_lift_12699","hw_bivert_lift_13076","hw_bivert_lift_13121","hw_bivert_lift_13123","hw_bivert_lift_13125","hw_bivert_lift_13127","hw_bivert_lift_13130","hw_bivert_lift_13132","hw_bivert_lift_121426","hw_bivert_lift_121427","hw_bivert_lift_121428","hw_bivert_lift_121430","hw_bivert_lift_121431","hw_bivert_lift_121432","hw_bivert_lift_121433","hw_bivert_lift_121861","hw_bivert_lift_121862","hw_bivert_lift_125548","hw_bivert_lift_131593","hw_bivert_lift_132821","hw_bivert_lift_140167","hw_bivert_lift_140170","hw_bivert_lift_140506","hw_bivert_lift_148022","hw_bivert_lift_148023","hw_bivert_lift_148024","hw_bivert_lift_148025","hw_bivert_lift_148026","hw_bivert_lift_148027","hw_bivert_lift_148028","hw_bivert_lift_148035","hw_bivert_lift_148036","hw_bivert_lift_148040","hw_bivert_lift_148041","hw_bivert_lift_148042","hw_bivert_lift_148043","hw_bivert_lift_148044","hw_bivert_lift_148045","hw_bivert_lift_148046","hw_bivert_lift_148047","hw_bivert_lift_148049","hw_bivert_lift_148136","hw_bivert_lift_156400","hw_bivert_lift_156401","hw_bivert_lift_156402","hw_bivert_lift_156403","hw_bivert_lift_156404","hw_bivert_lift_156405","hw_bivert_lift_156406","hw_bivert_lift_156407","hw_bivert_lift_156408","hw_bivert_lift_156410","hw_bivert_lift_156918","hw_bivert_lift_156935"]);
// Read-only proof for two installations starting across the same approved
// upgrade. The remote must equal the exact additive plan from this code;
// changed private prices, unrelated rows or an arbitrary remote seed refuse.
export function matchesApprovedPricingAdditions({current,remote,candidate,contract}){
 contract.validateBundle(remote);
 const plan=planPricingFactoryAdditions({current,candidate,contract});
 return !!plan&&equal(plan.model,remote);
}
export function planPricingFactoryAdditions({current,candidate,contract:c}){
 c.validateBundle(current);c.validateBundle(candidate);
 const model=copy(current),added={};
 function append(domain,rows,key=row=>row.id){
  const seen=new Set(model[domain].map(key));
  for(const row of rows){const id=key(row);if(seen.has(id))continue;seen.add(id);model[domain].push(copy(row));(added[domain]??=[]).push(id);}
 }
 const approvedHardware=candidate.hardware.filter(row=>hardware(row.id)||support(row.id)||hinge(row.id)||lift.has(row.id));
 append('materials',candidate.materials.filter(row=>material(row.id)));
 const approvedLabor=candidate.labor.filter(row=>labor.has(row.id)||row.id.startsWith('realization_'));
 const hourly=row=>row.isHourlyRate||row.systemRate||row.category==='Stawki godzinowe';
 const rateCode=row=>row.rateKey||row.rateCode||row.rateType;
 const existingRates=new Set(model.labor.filter(hourly).map(rateCode));
 const requiredRates=new Set(approvedLabor.filter(row=>row.pricingMode!=='fixed'&&row.rateType).map(row=>row.rateType));
 // References use the rate code, not the factory row ID: a private rate with
 // that code (including an explicit zero) already satisfies the dependency.
 append('labor',candidate.labor.filter(row=>hourly(row)&&requiredRates.has(rateCode(row))&&!existingRates.has(rateCode(row))));
 append('labor',approvedLabor);
 const symbol=row=>String(row.symbol||'').trim().toUpperCase();
 const existingHandles=new Set(current.hardware.filter(row=>String(row.manufacturer||'').trim().toUpperCase()==='GTV').map(symbol));
 append('hardware',approvedHardware.filter(row=>!/^hw_(?:gtv_(?:ua_hexa|uz_819)|seed_gtv_hexa)/.test(row.id)||!existingHandles.has(symbol(row))));
 const suppliers=new Set(approvedHardware.map(row=>row.supplierId));
 append('suppliers',candidate.suppliers.filter(row=>suppliers.has(row.id)));
 const manufacturers=new Set(approvedHardware.map(row=>row.manufacturer));
 append('manufacturers',candidate.manufacturers.filter(name=>manufacturers.has(name)),name=>name);
 const categories=new Set(approvedHardware.map(row=>row.hardwareCategory));
 append('categories',candidate.categories.filter(name=>categories.has(name)),name=>name);
 const required=new Set(approvedHardware.flatMap(row=>Object.keys(row.technicalParams||{}).map(key=>row.hardwareCategory+'\0'+key)));
 append('technicalParams',candidate.technicalParams.filter(row=>required.has(row.category+'\0'+row.key)),row=>row.category+'\0'+row.key);
 // A pre-update enum may lack a new approved profile/colour. Append only the
 // values actually used by these hardware entries; never reset a private
 // definition, remove choices, or reinterpret its field type.
 const extended=new Set();
 for(const item of approvedHardware)for(const [key,value]of Object.entries(item.technicalParams||{})){
  const row=model.technicalParams.find(row=>row.category===item.hardwareCategory&&row.key===key);
  if(row?.fieldType!=='text'||!row.options?.length||!value.value||row.options.includes(value.value))continue;
  row.options.push(value.value);extended.add(row.id);
  const id=row.category+'\0'+row.key;
  if(!added.technicalParams?.includes(id))(added.technicalParams??=[]).push(id);
 }
 // Verify the additive promise independently of the ID matching above.
 for(const domain of Object.keys(current)){
  if(!Array.isArray(current[domain])){if(!equal(model[domain],current[domain]))fail('LF_FACTORY_EXISTING_CHANGED');continue;}
  const prefix=model[domain].slice(0,current[domain].length);
  if(domain==='technicalParams')for(const [index,row]of current[domain].entries()){
   if(!extended.has(row.id))continue;
   if(!equal(prefix[index].options.slice(0,row.options.length),row.options))fail('LF_FACTORY_EXISTING_CHANGED');
   prefix[index]={...prefix[index],options:row.options};
  }
  if(!equal(prefix,current[domain]))fail('LF_FACTORY_EXISTING_CHANGED');
 }
 // Replace only the exact published starter rows. Manual values (including
 // zero), custom supplier rows, names, notes and deletion remain authoritative.
 for(const [id,[price,note]] of Object.entries(legacyBasicMaterials)){
  const index=current.materials.findIndex(row=>row.id===id),fresh=candidate.materials.find(row=>row.id===id);
  if(index<0||!fresh)continue;
  const existing=current.materials[index],previous={...fresh,price,note};
  if(existing.priceUserEditedAt==='')previous.priceUserEditedAt='';
  for(const key of ['purchasePrice','purchaseVat','purchaseEstimated','markupPercent','pricingMode'])delete previous[key];
  if(equal(existing,previous)&&!equal(existing,fresh)){
   model.materials[index]=copy(fresh);
   (added.materials??=[]).push(id);
  }
 }
 for(const [domain,ids] of [['materials',['m4','m5','m7']],['hardware',['hw_realization_strip','hw_realization_profile']],
  ['labor',['realization_sink','realization_silicone','realization_read_cut','realization_own_cut']]]){
  for(const id of ids){
   const index=current[domain].findIndex(row=>row.id===id);
   const fresh=candidate[domain].find(row=>row.id===id);
   if(index<0||!fresh)continue;
   const existing=current[domain][index],previous=copy(fresh);
   let older=null;
   if(domain==='materials'){
    delete previous.purchasePrice;
    if(existing.priceUserEditedAt==='')previous.priceUserEditedAt='';
    if(id==='m4'){previous.manufacturer='Start';previous.note='Cena startowa za m² pleców.';}
    else{
     delete previous.pricingMode;
     delete previous.markupPercent;
     previous.price=id==='m5'?10:20;
     older=copy(previous);
     previous.purchasePrice=fresh.purchasePrice;
    }
   }else if(domain==='labor'){
    if(['realization_sink','realization_silicone'].includes(id))previous.timeBlockHours=0.5;
    else previous.rateType='specialist';
   }else{
    const symbol=id==='hw_realization_strip'?'REALIZATION-STRIP':'REALIZATION-PROFILE';
    Object.assign(previous,{symbol,manufacturer:'',supplierId:'local',priceSource:'Hurtownia lokalna',note:'',
     supplierPrices:[{supplierId:'local',catalogPriceNet:24.39,catalogPriceGross:30,enteredPriceType:'gross',priceDate:'2026-11-29',priceStatus:'current',useForQuote:true}],
     catalogPriceNet:24.39,catalogPriceGross:30,purchasePriceNet:24.39,purchasePriceGross:30,purchasePrice:30,
     quotePriceNet:29.27,quotePriceGross:36,price:36,marginGross:6,effectiveMarkupPercent:20,priceUpdatedAt:'2026-11-29'});
   }
   if((!equal(existing,previous)&&!(older&&equal(existing,older)))||equal(existing,fresh))continue;
   model[domain][index]=copy(fresh);
   (added[domain]??=[]).push(id);
  }
 }
 c.validateBundle(model);
 return Object.keys(added).length?{model,added}:null;
}
