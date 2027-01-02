// Closed pilot projection and shared owned-room integrity. Native geometry is
// delegated explicitly to the existing creator; no normalization or storage access.
(function(){
  'use strict';
  const FC = window.FC = window.FC || {};
  const own = (v,k)=>Object.prototype.hasOwnProperty.call(v,k);
  const obj = v=>v !== null && typeof v === 'object' && !Array.isArray(v);
  const fail = (code,path)=>{ throw {exportFailure:true,code,path}; };
  const bad = p=>fail('EXPORT_INVALID_FIELD',p);
  const id = v=>typeof v === 'string' && v.length>0 && v.trim()===v
    && !['__proto__','constructor','prototype','schemaVersion','meta'].includes(v);
  const text = (v,p)=>{ if(typeof v!=='string' || /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v))bad(p);return v; };
  const ident = (v,p)=>{ if(!id(v))fail('EXPORT_INVALID_ID',p);return v; };
  const boolean = (v,p)=>{if(typeof v!=='boolean')bad(p);return v;};
  const number = (v,p)=>{if(typeof v!=='number'||!Number.isFinite(v))bad(p);return v;};
  const amountUpTo = limit=>(v,p)=>{number(v,p);if(v<0||v>limit)bad(p);return v;};
  const optionalAmount=limit=>(v,p)=>v===''?'':amountUpTo(limit)(v,p);
  const numeric = (v,p)=>{if(!((typeof v==='number'&&Number.isFinite(v))||(typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v))))bad(p);return v;};
  const positive = (v,p)=>{numeric(v,p);if(Number(v)<=0)fail('EXPORT_INVALID_GEOMETRY',p);return v;};
  const count = (v,p)=>{numeric(v,p);if(!Number.isSafeInteger(Number(v))||Number(v)<0)bad(p);return v;};
  const stamp = (v,p)=>{number(v,p);if(!Number.isSafeInteger(v)||v<=0||!Number.isFinite(new Date(v).getTime()))fail('EXPORT_INVALID_DATE',p);return v;};
  const empty = (v,p)=>{if(v!=='')fail('EXPORT_UNSUPPORTED_NOTE',p);return v;};
  const excluded = Symbol('known technical exclusion');
  const oneOf = choices=>(v,p)=>{if(!choices.includes(v))bad(p);return v;};
  const nullable = rule=>(v,p)=>v===null?null:rule(v,p);
  const array = rule=>(v,p)=>{if(!Array.isArray(v))bad(p);return v.map((x,i)=>rule(x,p+'['+i+']'));};
  function shape(fields,required=[]){return (v,p)=>{
    if(!obj(v))bad(p);
    const out={};
    for(const k of Object.keys(v)){
      if(!own(fields,k))fail('EXPORT_UNSUPPORTED_FIELD',p); // Never echo an unknown, possibly secret key.
      const value=fields[k](v[k],p+'.'+k);
      if(value!==excluded)out[k]=value;
    }
    for(const k of required)if(!own(v,k))fail('EXPORT_REQUIRED_FIELD',p+'.'+k);
    return out;
  };}
  const dict = rule=>(v,p)=>{if(!obj(v))bad(p);const out={};for(const k of Object.keys(v)){ident(k,p);out[k]=rule(v[k],p+'[]');}return out;};
  const fields = (names,rule)=>Object.fromEntries(names.split(' ').filter(Boolean).map(k=>[k,rule]));
  const dateInput=(v,p)=>{text(v,p);const time=Date.parse(v);if(!/^\d{4}-\d{2}-\d{2}$/.test(v)||!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==v)fail('EXPORT_INVALID_DATE',p);return v;};
  const technicalMeta=shape({...fields('testData __test',boolean),...fields('testOwner testRunId __testRunId createdBy source',text)});
  const mirror=shape({...fields('id',ident),...fields('baseType name label projectStatus lastManualProjectStatus',text)},['id']);
  // normalizeGeocode() persists this empty template even without a route.
  // Preserve it exactly; populated/free-form geocoder responses are outside the pilot.
  const emptyGeocode=shape({...fields('input query label name layer source confidence accuracy country region county locality localadmin borough postalcode street housenumber expectedLocality expectedPostalCode localityMatch postalCodeMatch candidateCount lon lat',empty),
    coordinates:(v,p)=>{if(!Array.isArray(v)||v.length)bad(p);return [];}});
  const investor=shape({id:ident,kind:oneOf(['person','company']),
    ...fields('name companyName ownerName phone email city address source nip',text),notes:empty,
    createdAt:stamp,updatedAt:stamp,addedDate:dateInput,rooms:array(mirror),meta:technicalMeta,__test:boolean,__testRunId:text,
    carrying:shape({floorNumber:text,elevatorStatus:oneOf(['','yes','no']),elevator:shape(fields('doorWidthCm doorHeightCm cabinDepthCm cabinHeightCm',text)),note:empty}),
    transport:shape({...fields('distanceKm durationMin source provider status calculatedAt origin destination routeProfile originHash destinationHash addressHash routeDistanceMeters routeDurationSeconds orsMapsUrl',text),note:empty,lastError:empty,
      originGeocode:emptyGeocode,destinationGeocode:emptyGeocode}),
    realization:shape({
      visits:array(shape({id:ident,date:dateInput,start:text,finish:text,description:text,travel:boolean,driveMinutes:number,km:number,settled:boolean})),
      payments:array(shape({id:ident,amount:positive,settled:boolean})),
      cutting:dict(oneOf(['own','supplier'])),
      expenses:array(shape({id:ident,name:text,gross:amountUpTo(1e8),vat:amountUpTo(100),markup:amountUpTo(10000),settled:boolean},['id','name','gross','vat','markup','settled'])),
      vehicles:shape(fields('delivery survey',text)),
      supply:shape(Object.fromEntries(['sheets','accessories'].map(key=>[key,shape({
        count:optionalAmount(999),gross:optionalAmount(1e8),vat:optionalAmount(100),km:optionalAmount(99999),
      },['count','gross','vat','km'])]))),
    },['visits','payments','cutting']),
  },['id','kind','createdAt','updatedAt']);
  const handleOrientation=oneOf(['horizontal','vertical']);
  const handleFitSku=oneOf(['UZ-819096-20','UA-HEXA-32-20M','UKW-50']);
  const zone=shape({handleOrientation,...fields('bodyColor frontMaterial frontColor backMaterial openingSystem bodyPcvCustomColor',text),bodyPcvMode:oneOf(['','body','front']),frontLacquer:(v,p)=>frontLacquer(v,p)});
  const drawer=(v,p)=>{
    if(v===null)return null;
    if(!obj(v))bad(p);
    const out=v.kind==='system'?shape({kind:oneOf(['system']),systemKey:text},['kind','systemKey'])(v,p)
      :shape({kind:oneOf(['box']),runnerType:oneOf(['ball','undermount','roller']),manufacturer:text,runnerSeries:text},['kind','runnerType','manufacturer','runnerSeries'])(v,p);
    if(out.kind==='system'){
      const options=FC.roomPreferences&&FC.roomPreferences.DRAWER_SYSTEM_OPTIONS;
      if(!Array.isArray(options))fail('EXPORT_DEPENDENCY_UNAVAILABLE',p);
      if(out.systemKey!=='rejs_systemowe'&&!options.some(option=>option.key===out.systemKey&&option.system==='systemowe'))bad(p+'.systemKey');
    }else if(!out.manufacturer.trim()||!out.runnerSeries.trim())bad(p);
    return out;
  };
  const preferences=shape({...fields('finishStandard blendStandard hardwareManufacturer',text),zones:shape({lower:zone,middle:zone,upper:zone}),
    hardwareProducers:shape(fields('hinges drawers lifts sliding cargo accessories',text)),hardwareDrawerSystems:shape({drawers:text}),drawerPreference:drawer,
    ledPanelMaterialZone:oneOf(['lower']),surfaceMaterials:shape({countertop:ident,wall:ident,led:ident})});
  const materialSource=shape({...fields('source material color',text)});
  const sourceLabels={lower:'jak dolna / stojące',middle:'jak środkowa / moduły',upper:'jak górna / wiszące',custom:'własny'};
  const sourceFields={source:oneOf(Object.keys(sourceLabels)),...fields('label material color',text)};
  const setSource=shape(sourceFields,['source','label','material','color']);
  const serializedSource=shape({...sourceFields,part:oneOf(['single','lower','upper'])},['source','label']);
  const led=shape({enabled:boolean,supply:boolean,switch:oneOf(['none','front','integrated','toggle'])});
  const applianceDepthKeys='free-fridge built-in-fridge tall compact microwave dishwasher hood under-hood hood-chimney hood-island washer dryer coffee-machine warming-drawer';
  const applianceDepth=(v,p)=>{
    if(!Number.isSafeInteger(v)||v<1||v>3000)bad(p);
    return v;
  };
  const details=shape({kitchen:shape({cutlery:boolean,servo:boolean,glassShelves:boolean,straight:boolean,tier:oneOf([1,2]),hinges:oneOf(['gtv','mixed','soft']),bottomExtension:count,topExtension:count,pantry:boolean,channel:boolean,mill:boolean}),cargoModel:text,layoutExtra:shape({
    kind:oneOf(['nerka','magic_corner','sorter','rack','glass']),price:positive,item:ident},['kind']),
    additionalLegs:count,hangerCount:count,shelfType:oneOf(['adjustable','fixed']),hingeDrilling:oneOf(['workshop','predrilled']),
    carryingBodyKg:amountUpTo(5000),carryingDetachedKg:amountUpTo(5000),
    cornerFlip:(v,p)=>typeof v==='boolean'?v:text(v,p),
    ...fields('fridgeRequiresFurnitureHinges needsFurnitureHinges requiresFurnitureHinges',(v,p)=>typeof v==='boolean'?v:text(v,p)),
    ...fields('insideMode heightIncludesLegs projectUnusual subTypeOption cornerOption dishWasherWidth ovenOption sinkOption sinkFront sinkExtra sinkDoorCount fridgeOption fridgeFreeOption drawerLayout drawerSystem drawerBrand drawerModel drawerRunnerType drawerRunnerSeries innerDrawerType innerDrawerBrand innerDrawerModel sinkInnerDrawerType sinkInnerDrawerBrand sinkInnerDrawerModel podFrontMode podInsideMode flapVendor flapKind hoodFrontMode hasBack hasHandle applianceMounting applianceMountingMode drawerPreferenceApplied',text),
    hoodVariant:oneOf(['w_zabudowie','z_szufladka','podszafkowa']),hoodDrawerHeightCm:positive,
    ovenModule:shape({cover:oneOf(['door','flap']),appliances:array(shape({kind:oneOf(['tall','compact','microwave']),heightMm:positive},['kind','heightMm']))},['cover','appliances']),
    equipmentDepthsMm:shape(fields(applianceDepthKeys,applianceDepth)),
    equipmentDepthLocks:shape(fields(applianceDepthKeys,boolean)),
    patternDimensionsLocked:shape(fields('width height depth',positive)),
    cabinetLed:shape({left:boolean,right:boolean,top:boolean,bottom:boolean,traverse:count,partitions:array(ident),supply:boolean,switch:oneOf(['none','front','integrated','toggle'])}),
    drawerBottomColor:oneOf(['','white','grey']),drawerLoadKg:positive,innerDrawerLoadKg:positive,
    backPosition:oneOf(['','internal','external']),
    innerDrawerDistribution:oneOf(['equal','declared']),innerDrawerSpace:oneOf(['cabinet','custom']),innerDrawerSpaceHeightCm:(v,p)=>v===''?'':numeric(v,p),
    innerDrawerHeightType:oneOf(['front','inside']),innerDrawerHeightsCm:array(positive),
    channelOrientation:oneOf(['horizontal','vertical']),
    ...fields('shelves sinkExtraCount fridgeFrontCount techDividerCount techShelfCount innerDrawerCount podInnerDrawerCount',count),
    ...fields('legHeightCm blindPart gl gp st sp ovenHeight ovenShelfVentMm hplOvenFillerMm fridgeWidth fridgeNicheHeight',numeric),
    fridgeFrontSources:shape({single:materialSource,lower:materialSource,upper:materialSource}),
    ...fields('fridgeFrontSourceSingle fridgeFrontSourceLower fridgeFrontSourceUpper fridgeFrontCustomMaterialSingle fridgeFrontCustomMaterialLower fridgeFrontCustomMaterialUpper fridgeFrontCustomColorSingle fridgeFrontCustomColorLower fridgeFrontCustomColorUpper',text)});
  const swatchText=(v,p)=>{if(text(v,p).length>100)bad(p);return v;};
  const frontLacquer=shape({
    id:(v,p)=>{if(!/^ML1-\d{5}$/.test(ident(v,p))||Number(v.slice(4))<1||Number(v.slice(4))>15000)bad(p);return v;},
    hex:(v,p)=>{if(!/^#[\dA-F]{6}$/i.test(text(v,p)))bad(p);return v;},
    name:swatchText,reference:swatchText
  },['id','hex','name','reference']);
  const frontService=shape({id:ident,double:boolean,sides:dict(boolean),samples:count,
    ...fields('credit supplied thick drilling gold grain express',boolean)},['id']);
  const fridgeFinish=shape({frontMaterial:oneOf(['lakier','akryl']),frontLacquer,frontService},['frontMaterial']);
  const fridgeFinishes=shape({single:fridgeFinish,lower:fridgeFinish,upper:fridgeFinish});
  const cabinet=shape({handleOrientation,handleFitSku,id:ident,type:oneOf(['stojąca','wisząca','moduł']),subType:text,width:positive,height:positive,depth:positive,frontCount:count,frontLacquer,frontService,
    fridgeFinishes,
    studioFurniture:(value,p)=>{if(!FC.studioFurniture)fail('EXPORT_DEPENDENCY_UNAVAILABLE',p);FC.studioFurniture.validate(value);},
    ...fields('bodyColor frontMaterial frontColor backMaterial openingSystem bodyPcvCustomColor',text),bodyPcvMode:oneOf(['body','front']),details,
    setId:nullable(ident),...fields('setPreset setRole setName',text),setNumber:nullable(count),
    laborItems:array(shape({rateId:ident,qty:numeric},['rateId','qty'])),
    // Explicit technical exclusion: any contents remain local and are never projected.
    derivedFacts:()=>excluded,_derivedFacts:()=>excluded
  },['id','type','subType','width','height','depth','details']);
  const set=shape({handleOrientation,handleFitSku,id:ident,presetId:oneOf(['A','C','D']),number:count,backPosition:oneOf(['','internal','external']),
    ...fields('bodyColor backMaterial openingSystem frontMaterial frontColor',text),frontCount:oneOf([1,2]),frontSource:setSource,
    params:shape({presetId:oneOf(['A','C','D']),...fields('w1 w2 w hB hM hTop dBottom dModule blende',numeric)})},['id','presetId','frontCount','params']);
  const front=shape({id:ident,cabId:nullable(ident),setId:nullable(ident),setNumber:nullable(count),...fields('material color',text),width:positive,height:positive,note:text,frontMaterialSource:serializedSource},['id','width','height']);
  const edges=shape(fields('w1 w2 h1 h2',boolean),['w1','w2','h1','h2']);
  const cutAllowance=(value,p)=>{
    if(!value||!Object.keys(value).length)bad(p);
    return shape(fields('start end near far',wallMeasure))(value,p);
  };
  const overrides=dict(dict((value,p)=>{
    if(!value?.edges&&!value?.cutAllowance)fail('EXPORT_REQUIRED_FIELD',p+'.edges');
    return shape({edges,cutAllowance})(value,p);
  }));
  const production=shape({partOverrides:overrides,cabinetGroupOverrides:overrides,setGroupOverrides:overrides});
  const rowItem=(v,p)=>obj(v)&&v.kind==='cabinet'?shape({kind:oneOf(['cabinet']),id:ident},['kind','id'])(v,p)
    :shape({kind:oneOf(['gap']),id:ident,width:positive,label:text},['kind','id','width'])(v,p);
  const layout=shape({segments:array(shape({id:ident,name:text,anchor:text,offsets:shape(fields('base module wall',numeric)),rows:shape({base:array(rowItem),module:array(rowItem),wall:array(rowItem)})},['id','rows'])),activeSegmentId:()=>excluded});
  const millimeters=(v,p)=>{if(!Number.isSafeInteger(v))bad(p);return v;};
  const wallMeasure=(v,p)=>{millimeters(v,p);if(v<=0)bad(p);return v;};
  const wallOffset=(v,p)=>{millimeters(v,p);if(v<0)bad(p);return v;};
  const measured=(v,p)=>{number(v,p);if(Math.abs(v)>99999||Math.abs(v*100-Math.round(v*100))>1e-7)bad(p);return v;};
  const magnitude=(v,p)=>{measured(v,p);if(v<0)bad(p);return v;};
  const extent=(v,p)=>{magnitude(v,p);if(!v)bad(p);return v;};
  const caption=(v,p)=>{if(text(v,p).length>240)bad(p);return v;};
  const rotation=(v,p)=>{magnitude(v,p);if(v>=360)bad(p);return v;};
  const observation=shape({...fields('right topWidth midWidth sillL sillR recessL recessR lipL lipR sashL sashR frameL frameR frameWidth trimLeft trimRight trimDepth leaf handleHeight handleDepth diameter protrusion units faceWidth faceHeight reveal thickness jambL jambR midL midR',magnitude),
    ...fields('rearShift referenceX referenceZ',measured),...fields('purpose note axisX axisZ edgeX edgeZ pipe group',caption),
    swing:oneOf(['left','right','outsideLeft','outsideRight','none','both']),removeSill:boolean,intoWindow:boolean});
  const surveyLine=shape({id:ident,view:wallOffset,...fields('x y x2 y2',measured),check:magnitude,note:caption},['id','view','x','y','x2','y2']);
  const obstacleFields={id:ident,kind:oneOf(['window','door','radiator','drain','socket','passage','beam','column','box','pipe','cold','hot','valve','meter','gas','gasMeter','gasValve','vent','hood','wire','switch','junction','power','other']),wallId:wallMeasure,
    along:magnitude,elevation:magnitude,width:extent,height:extent};
  const obstacle=(v,p)=>{
    const radiator=['radiator','beam','column','pipe','box','other'].includes(v?.kind);
    const point=['drain','socket','cold','hot','valve','meter','gas','gasMeter','gasValve','vent','hood','wire','switch','junction','power'].includes(v?.kind);
    const supported=point?{...obstacleFields,width:oneOf([0]),height:oneOf([0])}:radiator?{...obstacleFields,depth:extent}:obstacleFields;
    const value=shape({...supported,detail:observation},Object.keys(supported))(v,p);
    if(value.kind==='door'&&value.elevation!==0)bad(p+'.elevation');
    if(value.kind==='passage'&&value.elevation!==0)bad(p);
    if(value.detail?.units!=null&&(!Number.isSafeInteger(value.detail.units)||value.detail.units<1||value.detail.units>20))bad(p);
    return value;
  };
  const surfaceGeometry=fields('along inset elevation length depth height',millimeters);
  const fixture=shape({along:wallOffset,inset:wallOffset,width:wallMeasure,depth:wallMeasure,confirmed:boolean,
    dimensionLocks:shape({width:boolean,depth:boolean}),cutout:shape({width:wallMeasure,depth:wallMeasure},['width','depth'])},
    ['along','inset','width','depth','confirmed']);
  const surfaceSection=shape({...fields('wallId length depth height',wallMeasure),
    ...fields('along inset elevation',millimeters),cabinetIds:array(ident),
    offsets:shape(surfaceGeometry,Object.keys(surfaceGeometry)),cutAllowance,segmentId:ident,
    stripDepth:wallMeasure,baseDepth:wallMeasure,lip:millimeters,baseLip:millimeters,baseRight:boolean,returnSide:boolean,
    fixtures:shape({sink:fixture,hob:fixture,'gas-hob':fixture}),
    pcv:shape({left:boolean,right:boolean,rear:boolean,front:boolean,joinStart:boolean,joinEnd:boolean}),
    windowReturns:array(shape({obstacleId:ident,along:wallOffset,width:wallMeasure,left:extent,right:extent},['obstacleId','along','width','left','right'])),
    windowCut:shape({obstacleId:ident,along:wallOffset,width:wallMeasure,depth:wallMeasure},['obstacleId','along','width','depth'])},
    ['wallId','cabinetIds',...Object.keys(surfaceGeometry)]);
  const surfaceWork=shape({
    rackLight:oneOf(['gap','rear','frame','sensor']),
    profilePosition:oneOf(['front','middle','back','custom']),profileOffset:wallOffset,
    kitchenFit:oneOf(['straight','comfort','precise','uneven','wave','corner']),kitchenSide:boolean,kitchenSeal:boolean,kitchenHpl:boolean,
    glued:boolean,shorten:boolean,narrow:boolean,fitLength:numeric,templates:array(text),
    sockets:count,ready:boolean,sinkCuts:count,hobCuts:count,sinks:count,sinkUndermounts:count,hobMounts:count,gasHobMounts:count,silicone:numeric,lighting:led,
    joints:array(shape({depth:positive,work:oneOf(['ready','workshop','site'])},['depth','work'])),
  });
  const surface=shape({id:ident,kind:oneOf(['countertop','led','wall','filler','side','panel','side-filler','top-filler','plinth','closing-side']),plane:oneOf(['horizontal','vertical']),
    sections:array(surfaceSection),work:surfaceWork,materialId:ident,frontClearanceMm:wallOffset,
    connections:dict(shape({mode:oneOf(['left','right','miter','template','miter45','butt','profile']),work:oneOf(['ready','workshop','site','none']),
      fitted:oneOf(['first','second']),adjustment:wallOffset,target:shape({first:ident,surface:ident,second:ident},['first','surface','second'])},['mode','work']))},['id','kind','sections']);
  const drawing2d=shape({version:oneOf([1]),
    walls:array(shape({...fields('id length height',wallMeasure),name:text,bearing:rotation,guide:oneOf(['square','wall']),angleSource:oneOf(['laser','triangle','manual']),angleData:shape({...fields('a b c delta span',measured)}),slope:shape({...fields('low high run endLow endHigh',extent)},['low','high','run'])},['id','length','height'])),
    placements:array(shape({cabinetId:ident,wallId:wallMeasure,...fields('along inset elevation',millimeters),rotation:oneOf([0,1,2,3]),mirrored:boolean},
      ['cabinetId','wallId','along','inset','elevation','rotation'])),
    obstacles:array(obstacle),surfaces:array(surface),
    survey:shape({initial:(v,p)=>{
      if(!obj(v)||Object.keys(v).some(k=>!['version','walls','placements','obstacles','survey'].includes(k))||v.survey?.initial!==undefined)bad(p);
      const copy=drawing2d(v,p);
      checkDrawingReferences(copy,new Set(),p,new Set());
      return copy;
    },readings:array(shape({id:ident,wallId:wallMeasure,kind:oneOf(['width','floor','ceiling','offset','side-a','side-b','diagonal','utility']),
      along:magnitude,depth:magnitude,height:magnitude,value:measured,source:oneOf(['manual','laser']),note:text},
      ['id','wallId','kind','along','depth','height','value','source','note'])),revisions:array(wallMeasure),lines:array(surveyLine),zero:magnitude,transfer:measured,accepted:caption,notes:array(shape({id:ident,wallId:wallMeasure,along:magnitude,height:magnitude,note:caption},['id','wallId','along','height','note']))},['readings','revisions']),
    handleLayouts:dict(shape({orientation:oneOf(['horizontal','vertical']),hinges:dict(oneOf(['top','bottom','left','right'])),overrides:dict(shape({
      center:(v,p)=>positive(number(v,p),p),series:oneOf(['hexa','uz','ukw']),orientation:oneOf(['horizontal','vertical']),
      sku:ident,topology:text,edge:oneOf(['top','bottom','left','right','center'])
    },['center','series','orientation','edge']))})),
    finish:shape({fillerFit:numeric,fillerLength:count,plinth:numeric,plinthCut:count,silicone:numeric})},['version','walls','placements']);
  const planFields={cabinets:array(cabinet),fronts:array(front),sets:array(set),production,layout,drawing2d};
  const planKeys=['cabinets','fronts','sets','drawing2d'];
  const variantShape=plan=>shape({
    id:ident,name:text,createdAt:stamp,total:nullable(amountUpTo(Number.MAX_SAFE_INTEGER)),
    missing:array(text),plan
  },['id','name','createdAt','total','missing','plan']);
  const layoutVariants=array(variantShape(shape(planFields,planKeys)));
  const room=shape({...planFields,layoutVariants,settings:shape({...fields('roomHeight bottomHeight legHeight counterThickness gapHeight ceilingBlende',numeric),designMode:oneOf(['documentation','concept','adaptation'])}),preferences},['cabinets','fronts','sets','settings','preferences']);
  const roomDef=shape({id:ident,...fields('baseType name label projectStatus lastManualProjectStatus',text),legacy:boolean},['id','baseType','name','label']);
  const meta=shape({assignedInvestorId:ident,productionPcvMode:oneOf(['project']),roomOrder:array(ident),roomDefs:dict(roomDef),projectStatus:text},['assignedInvestorId','productionPcvMode','roomOrder','roomDefs']);
  const projectData=(v,p)=>{
    if(!obj(v))bad(p);
    if(v.schemaVersion!==12)fail('EXPORT_SCHEMA_UNSUPPORTED',p+'.schemaVersion');
    const out={schemaVersion:12,meta:meta(v.meta,p+'.meta')};
    for(const key of Object.keys(v))if(key!=='meta'&&key!=='schemaVersion'){ident(key,p);out[key]=room(v[key],p+'.rooms[]');}
    return out;
  };
  const project=shape({id:ident,investorId:ident,title:text,status:text,createdAt:stamp,updatedAt:stamp,roomKeys:array(ident),roomCount:count,cabinetCount:count,projectData,
    meta:shape({source:text,...fields('testData __test',boolean),...fields('testOwner testRunId __testRunId createdBy',text)}),__test:boolean,__testRunId:text
  },['id','investorId','title','status','createdAt','updatedAt','roomKeys','roomCount','cabinetCount','projectData']);
  function unique(values,p){if(new Set(values).size!==values.length)fail('EXPORT_DUPLICATE_ID',p);}
  function sameKeys(a,b){return a.length===b.length&&a.every(k=>b.includes(k));}
  function chronological(v,p){if(v.updatedAt<v.createdAt)fail('EXPORT_INVALID_DATE',p+'.updatedAt');}
  function validateSource(source,p){
    if(source && source.label!==sourceLabels[source.source])fail('EXPORT_INVALID_REFERENCE',p);
  }
  // Exact captions AND owner/quantity/material/geometry, never a free-text regex.
  // This is structural validation of controlled synthetic data, not proof of authorship.
  function validateFrontCaptions(value,cabinets,sets,p){
    const owners=new Map();
    for(const f of value.fronts){
      const key=(f.setId?'set:':'cabinet:')+(f.setId||f.cabId);
      if(!owners.has(key))owners.set(key,[]);
      owners.get(key).push(f);
    }
    for(const fronts of owners.values()){
      if(!fronts.some(f=>f.note))continue; // Empty/missing notes retain the original contract.
      const first=fronts[0],owner=first.setId?sets.get(first.setId):cabinets.get(first.cabId);
      let expected,legacyHeight;
      if(first.setId){
        const s=owner,d=s.params,height=Number(d.hB)+Number(d.hTop)+(s.presetId==='D'?Number(d.hM):0);
        const width=s.presetId==='A'?Number(d.w1)+Number(d.w2):Number(d.w);
        const left=s.presetId==='A'?Number(d.w1):Math.round(width/2*10)/10;
        expected=Number(s.frontCount)===1?[[width,height,'1 front']]
          :[[left,height,s.presetId==='A'?'front lewy':'front 1/2'],[width-left,height,s.presetId==='A'?'front prawy':'front 2/2']];
        if(!Number.isSafeInteger(Number(s.number))||Number(s.number)<=0)fail('EXPORT_INVALID_REFERENCE',p+'.sets[].number');
        expected=expected.map(([w,h,n])=>[w,h,`Zestaw ${s.number}: ${n}`]);
      }else if(owner.subType==='szuflady'){
        const geometry=FC.cabinetCutlist.resolveDrawerFrontGeometry(owner,value);
        expected=geometry.panels.map((panel,index)=>[panel.widthMm/10,panel.heightMm/10,`Szuflada ${index+1}`]);
        if(Number(owner.frontCount)!==expected.length)fail('EXPORT_INVALID_GEOMETRY',p+'.cabinets[].frontCount');
      }else{
        const width=Number(owner.width),prior=Number(owner.height)-(owner.type==='stojąca'?Number(value.settings.legHeight||0):0);
        const height=FC.cabinetCutlist?.bodyHeightCm?.(owner,value)??prior;
        if(fronts.every(front=>Math.abs(Number(front.height)-prior)<=1e-8))legacyHeight=prior;
        const left=Math.round(width/2*10)/10;
        expected=Number(owner.frontCount)===1?[[width,height,'1 front']]
          :Number(owner.frontCount)===2?[[left,height,'Front 1/2'],[width-left,height,'Front 2/2']]:[];
      }
      const used=new Set();
      for(const f of fronts){
        const index=expected.findIndex(item=>item[2]===f.note);
        if(index<0||used.has(index))fail('EXPORT_UNSUPPORTED_NOTE',p+'.fronts[].note');
        used.add(index);
        const [width,currentHeight]=expected[index],height=legacyHeight??currentHeight;
        if(!(width>0&&height>0)||Math.abs(Number(f.width)-width)>1e-8||Math.abs(Number(f.height)-height)>1e-8)
          fail('EXPORT_INVALID_GEOMETRY',p+'.fronts[]');
        if(f.material!==(owner.frontMaterial||'laminat')||f.color!==(owner.frontColor||''))fail('EXPORT_INVALID_REFERENCE',p+'.fronts[]');
      }
      if(fronts.length!==expected.length)fail('EXPORT_INVALID_GEOMETRY',p+'.fronts[]');
    }
  }
  // This pilot validates only roles whose existence follows directly from supported
  // native template fields. Unknown/custom roles are refused, never guessed.
  const noBack = value=>['brak','— brak —'].includes(String(value).trim().toLowerCase());
  function roleAllowed(space,role,owner,roomValue){
    if(space==='setGroupOverrides')return owner.presetId==='A'?(Number(owner.frontCount)===1?role==='front.A.single':['front.A.left','front.A.right'].includes(role)):role==='front.'+owner.presetId+'.panels';
    const standing=owner.type==='stojąca',drawers=owner.subType==='szuflady',setMember=!!owner.setId;
    if(space==='partOverrides'){
      const roles=['body.side.left','body.side.right','body.bottom'];
      if(!standing)roles.push('body.top');else roles.push('body.top-traverse.a','body.top-traverse.b');
      if(owner.backMaterial && !noBack(owner.backMaterial))roles.push('body.back');
      if(!drawers&&!setMember){const fc=Number(owner.frontCount||0);if(fc===1)roles.push('front.door.single');if(fc===2)roles.push('front.door.left','front.door.right');}
      return roles.includes(role);
    }
    if(role==='body.shelves')return !drawers&&Number(owner.details.shelves)>0;
    if(drawers){
      const layout=owner.details.drawerLayout||'3_1_2_2';
      if(layout==='3_1_2_2'&&['front.drawer.small','front.drawer.large'].includes(role))return true;
      if(layout!=='3_1_2_2'&&role==='front.drawer.standard')return true;
      if(owner.details.drawerSystem==='skrzynkowe'&&['drawer.front_drawers.sides','drawer.front_drawers.back','drawer.front_drawers.bottom'].includes(role))return true;
    }
    return false;
  }
  // Owned records may contain native cabinets outside the selective export subset.
  // Validate each plan independently, without admitting another nested library.
  const nativePlan=shape(Object.fromEntries(Object.keys(planFields).map(k=>[k,v=>v])),planKeys);
  function validateVariants(value,p,local){
    const rows=array(variantShape(nativePlan))(value.layoutVariants,p);
    unique(rows.map(row=>row.id),p);
    for(const row of rows){
      if(!row.name.trim()||row.name.length>80)bad(p);
      const plan={...row.plan,settings:value.settings,preferences:value.preferences};
      if(local)validateOwnedRoom(plan,p+'.plan',true);
      else validateRoom(plan,p+'.plan',false);
      validateDrawing(plan.drawing2d,plan.cabinets);
    }
  }
  function validateRoom(value,p,local=false,nativeLibrary=local){
    if(own(value,'layoutVariants'))validateVariants(value,p+'.layoutVariants',nativeLibrary);
    unique(value.cabinets.map(c=>c.id),p+'.cabinets');unique(value.sets.map(s=>s.id),p+'.sets');unique(value.fronts.map(f=>f.id),p+'.fronts');
    const cabinets=new Map(value.cabinets.map(c=>[c.id,c])),sets=new Map(value.sets.map(s=>[s.id,s]));
    for(const cab of value.cabinets){
      if(own(cab,'frontLacquer'))frontLacquer(cab.frontLacquer,p+'.cabinets[].frontLacquer');
      if(own(cab,'frontService'))frontService(cab.frontService,p+'.cabinets[].frontService');
      if(own(cab,'fridgeFinishes'))fridgeFinishes(cab.fridgeFinishes,p+'.cabinets[].fridgeFinishes');
      if(!local&&!['standardowa','szuflady'].includes(cab.subType))fail('EXPORT_UNSUPPORTED_STRUCTURE',p+'.cabinets[].subType');
      if(!local&&cab.subType==='szuflady'&&cab.type==='wisząca')fail('EXPORT_UNSUPPORTED_STRUCTURE',p+'.cabinets[]');
      if(!local&&cab.subType==='standardowa'&&Number(cab.frontCount||0)>2)fail('EXPORT_UNSUPPORTED_STRUCTURE',p+'.cabinets[].frontCount');
      if(cab.setId&&!sets.has(cab.setId))fail('EXPORT_INVALID_REFERENCE',p+'.cabinets[].setId');
      if(cab.setId){
        const parent=sets.get(cab.setId);
        if((cab.setPreset&&cab.setPreset!==parent.presetId)||(cab.setNumber!=null&&cab.setNumber!==parent.number))fail('EXPORT_INVALID_REFERENCE',p+'.cabinets[].setId');
      }else if(cab.setPreset||cab.setRole||cab.setName||cab.setNumber!=null)fail('EXPORT_INVALID_REFERENCE',p+'.cabinets[].setId');
      if(cab.subType==='szuflady'){
        if(!FC.cabinetCutlist||typeof FC.cabinetCutlist.resolveDrawerFrontGeometry!=='function')fail('EXPORT_DEPENDENCY_UNAVAILABLE',p);
        const geometry=FC.cabinetCutlist.resolveDrawerFrontGeometry(cab,value);
        if(!geometry||geometry.ok!==true)fail('EXPORT_INVALID_GEOMETRY',p+'.cabinets[]');
      }
    }
    for(const s of value.sets){
      if(!value.cabinets.some(c=>c.setId===s.id))fail('EXPORT_INVALID_REFERENCE',p+'.sets[]');
      if(s.params.presetId&&s.params.presetId!==s.presetId)fail('EXPORT_INVALID_REFERENCE',p+'.sets[].params');
      const required=s.presetId==='A'?['w1','w2','hB','hTop']:s.presetId==='D'?['w','hB','hM','hTop']:['w','hB','hTop'];
      for(const key of required)positive(s.params[key],p+'.sets[].params.'+key);
      // A params map cannot quietly carry another template's construction.
      const allowed=s.presetId==='A'?['presetId','w1','w2','hB','hTop','dBottom','dModule','blende']:s.presetId==='D'?['presetId','w','hB','hM','hTop','dBottom','dModule','blende']:['presetId','w','hB','hTop','dBottom','dModule','blende'];
      if(Object.keys(s.params).some(k=>!allowed.includes(k)))fail('EXPORT_UNSUPPORTED_FIELD',p+'.sets[].params');
      validateSource(s.frontSource,p+'.sets[].frontSource');
      // In a zone-based choice material/color in frontSource remember the custom
      // selector, while frontMaterial/frontColor are the saved resolved material.
      if(s.frontSource && s.frontSource.source==='custom'
        && (s.frontSource.material!==s.frontMaterial||s.frontSource.color!==s.frontColor))fail('EXPORT_INVALID_REFERENCE',p+'.sets[].frontSource');
    }
    for(const f of value.fronts){
      if((!f.cabId&&!f.setId)||(f.cabId&&!cabinets.has(f.cabId))||(f.setId&&!sets.has(f.setId))||(f.setId&&f.cabId&&cabinets.get(f.cabId).setId!==f.setId))fail('EXPORT_INVALID_REFERENCE',p+'.fronts[]');
      if(!f.setId && cabinets.get(f.cabId).setId)fail('EXPORT_INVALID_REFERENCE',p+'.fronts[]');
      if(f.setNumber!=null&&(!f.setId||f.setNumber!==sets.get(f.setId).number))fail('EXPORT_INVALID_REFERENCE',p+'.fronts[].setNumber');
      validateSource(f.frontMaterialSource,p+'.fronts[].frontMaterialSource');
      if(f.setId){
        const parent=sets.get(f.setId);
        if(f.cabId || f.material!==parent.frontMaterial||f.color!==parent.frontColor
          || canonical(f.frontMaterialSource||null)!==canonical(parent.frontSource||null))fail('EXPORT_INVALID_REFERENCE',p+'.fronts[]');
      }else if(f.frontMaterialSource && ((!local&&f.frontMaterialSource.part)
        || (own(f.frontMaterialSource,'material')&&f.frontMaterialSource.material!==f.material)
        || (own(f.frontMaterialSource,'color')&&f.frontMaterialSource.color!==f.color)))fail('EXPORT_INVALID_REFERENCE',p+'.fronts[].frontMaterialSource');
    }
    const native=local?FC.projectLocalRoomContract.validate(value,p):null;
    if(!local)validateFrontCaptions(value,cabinets,sets,p);
    for(const space of Object.keys(value.production||{}))for(const ownerId of Object.keys(value.production[space])){
      const owner=(space==='setGroupOverrides'?sets:cabinets).get(ownerId);
      if(!owner)fail('EXPORT_PCV_OWNER_INVALID',p+'.production.'+space);
      for(const role of Object.keys(value.production[space][ownerId]))if(!(local?native.roleAllowed(space,role,owner):roleAllowed(space,role,owner,value)))fail('EXPORT_PCV_ROLE_INVALID',p+'.production.'+space+'[][]');
    }
    if(value.drawing2d)checkDrawingReferences(value.drawing2d,cabinets,p+'.drawing2d',new Set(value.sets.map(set=>set.id)));
    if(value.layout){
      unique(value.layout.segments.map(s=>s.id),p+'.layout.segments');const used=[];
      for(const seg of value.layout.segments)for(const row of Object.values(seg.rows))for(const item of row){
        if(item.kind==='cabinet'){if(!cabinets.has(item.id))fail('EXPORT_INVALID_REFERENCE',p+'.layout');used.push(item.id);}
      }
      unique(used,p+'.layout');
    }
  }
  function validate(rawInvestor,rawProject){
    try{
      const i=investor(rawInvestor,'investor'),p=project(rawProject,'project');
      // Existing test flags are an eligibility fence, not proof that arbitrary
      // text is non-sensitive. The caller must still supply synthetic fixtures.
      if(!(i.__test===true||i.meta&&i.meta.testData===true)||!(p.__test===true||p.meta&&p.meta.testData===true))fail('EXPORT_PILOT_DATA_REQUIRED','payload');
      chronological(i,'investor');chronological(p,'project');
      if(!(i.kind==='company'?i.companyName:i.name)||!p.title.trim())fail('EXPORT_REQUIRED_FIELD','payload.identity');
      if(p.investorId!==i.id||p.projectData.meta.assignedInvestorId!==i.id)fail('EXPORT_INVESTOR_MISMATCH','project.investorId');
      const data=p.projectData,keys=Object.keys(data).filter(k=>!['meta','schemaVersion'].includes(k));
      unique(p.roomKeys,'project.roomKeys');unique(data.meta.roomOrder,'project.projectData.meta.roomOrder');
      const defined=Object.keys(data.meta.roomDefs);
      if(!sameKeys(keys,p.roomKeys)||!sameKeys(defined,data.meta.roomOrder)||defined.some(k=>!keys.includes(k)))fail('EXPORT_ROOM_SCOPE_MISMATCH','project.projectData.meta');
      if(Number(p.roomCount)!==keys.length||Number(p.cabinetCount)!==keys.reduce((n,k)=>n+data[k].cabinets.length,0))fail('EXPORT_COUNT_MISMATCH','project');
      for(const k of keys){
        const def=data.meta.roomDefs[k],r=data[k];
        // The native schema persists four empty base templates even when only
        // named functional rooms are registered. Preserve them without inventing
        // room definitions or silently losing their stored settings/preferences.
        if(!def&&(!['kuchnia','szafa','pokoj','lazienka'].includes(k)||r.cabinets.length||r.fronts.length||r.sets.length||r.production||r.layout||r.drawing2d||r.layoutVariants))fail('EXPORT_ROOM_SCOPE_MISMATCH','project.projectData.meta.roomDefs');
        if(def&&def.id!==k)fail('EXPORT_INVALID_REFERENCE','project.projectData.meta.roomDefs');
        validateRoom(r,'project.projectData.rooms[]');
      }
      if(i.rooms){unique(i.rooms.map(r=>r.id),'investor.rooms');for(const r of i.rooms){if(!own(data.meta.roomDefs,r.id))continue;const def=data.meta.roomDefs[r.id];for(const k of Object.keys(r))if(k!=='id'&&r[k]!==def[k]&&!(r[k]===''&&def[k]===undefined))fail('EXPORT_ROOM_SCOPE_MISMATCH','investor.rooms');}}
      // Project is canonical for rooms; investor.rooms is a compatibility mirror.
      delete i.rooms;delete i.meta;delete i.__test;delete i.__testRunId;
      delete p.meta;delete p.__test;delete p.__testRunId;
      return {ok:true,payload:{investor:i,project:p}};
    }catch(e){return e&&e.exportFailure?{ok:false,code:e.code,path:e.path}:{ok:false,code:'EXPORT_INVALID_FIELD',path:'payload'};}
  }
  function canonical(value){
    if(value===null||typeof value==='boolean')return JSON.stringify(value);
    if(typeof value==='number'){if(!Number.isFinite(value))throw Error('nonfinite');return JSON.stringify(value);}
    if(typeof value==='string'){if(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?:^|[^\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(value))throw Error('unicode');return JSON.stringify(value);}
    if(Array.isArray(value)){if(Object.keys(value).length!==value.length)throw Error('array');return '['+value.map(canonical).join(',')+']';}
    if(obj(value))return '{'+Object.keys(value).sort().map(k=>canonical(k)+':'+canonical(value[k])).join(',')+'}';
    throw Error('not JSON');
  }
  function dependencies(payload){
    const out=[],seen=new Set();
    const add=(domain,reference)=>{const key=domain+'|'+reference;if(reference&&!seen.has(key)){seen.add(key);out.push({domain,reference});}};
    const drawers=value=>{
      const selector={};for(const [field,key]of [['brand','drawerBrand'],['model','drawerModel'],['runnerType','drawerRunnerType'],['runnerSeries','drawerRunnerSeries']])if(value?.[key])selector[field]=value[key];
      if(Object.keys(selector).length)add('drawer-hardware',JSON.stringify(selector));
    };
    const materials=value=>{for(const k of ['bodyColor','frontMaterial','frontColor','backMaterial','material','color'])if(value&&value[k]&&!(k==='backMaterial'&&noBack(value[k])))add('material',k==='backMaterial'&&/^(18\s*mm|płyta\s*18\s*mm)\s*pod\s*kolor(?:\s*korpusu)?$/i.test(value[k])?value.bodyColor:value[k]);};
    function collectPlan(r){
      for(const c of r.cabinets){materials(c);drawers(c.details);for(const prefix of ['inner','sinkInner'])drawers({drawerBrand:c.details[prefix+'DrawerBrand'],drawerModel:c.details[prefix+'DrawerModel']});for(const labor of c.laborItems||[])add('rate',labor.rateId);}
      for(const f of r.fronts)materials(f);
      for(const set of r.sets)materials(set);
      for(const surface of r.drawing2d?.surfaces||[])add('material',surface.materialId);
    }
    for(const [roomId,r] of Object.entries(payload.project.projectData)){
      if(roomId==='meta'||roomId==='schemaVersion')continue;
      for(const plan of [r,...(r.layoutVariants||[]).map(row=>row.plan)])collectPlan(plan);
      const prefs=r.preferences;
      for(const value of Object.values(prefs.surfaceMaterials||{}))add('material',value);
      for(const zone of Object.values(prefs.zones||{}))materials(zone);
      for(const value of Object.values(prefs.hardwareProducers||{}))add('hardware',value);
      add('hardware',prefs.hardwareManufacturer);
      for(const value of Object.values(prefs.hardwareDrawerSystems||{}))if(value)add('drawer-hardware',JSON.stringify({systemKey:value}));
      const drawer=prefs.drawerPreference;if(drawer)drawers({drawerBrand:drawer.manufacturer,drawerModel:drawer.systemKey==='box_runners'?'':drawer.systemKey,drawerRunnerSeries:drawer.runnerSeries,drawerRunnerType:drawer.runnerType});
      add('inherited-defaults',roomId); // Empty overrides retain native inheritance.
    }
    return out.sort((a,b)=>(a.domain+'|'+a.reference)<(b.domain+'|'+b.reference)?-1:1);
  }
  // Shared owned-record checks retain native fields. Default remains the pilot;
  // only the local commit boundary explicitly selects native geometry and PCV.
  function validateOwnedRoom(value,p='project.projectData.room',local=false){
    if(!obj(value)||!Array.isArray(value.cabinets)||!Array.isArray(value.fronts)||!Array.isArray(value.sets))bad(p);
    for(const c of value.cabinets){ident(c.id,p+'.cabinets[].id');for(const k of ['width','height','depth'])positive(c[k],p+'.cabinets[].'+k);if(!obj(c.details))bad(p+'.cabinets[].details');}
    for(const f of value.fronts){ident(f.id,p+'.fronts[].id');for(const k of ['width','height'])positive(f[k],p+'.fronts[].'+k);}
    for(const set of value.sets)ident(set.id,p+'.sets[].id');
    validateRoom(value,p,local,true);return true;
  }
  function validateBusinessOwnedRoom(value,p){
    const nativeVariants=Array.isArray(value?.cabinets)&&value.cabinets.some(cab=>!['standardowa','szuflady'].includes(cab?.subType));
    return validateOwnedRoom(value,p,nativeVariants);
  }
  function checkDrawingReferences(value,cabinets,p,sets){
    for(const key of Object.keys(value.handleLayouts||{}))if(!cabinets.has(key)&&!sets.has(key))fail('EXPORT_INVALID_REFERENCE',p);
    const walls=new Set(value.walls.map(wall=>wall.id));
    if(!Number.isSafeInteger(value.walls.reduce((length,wall)=>length+wall.length,0)))bad(p);
    if(value.survey){
      const {readings,revisions}=value.survey;
      if(readings.length>160||revisions.length>160||revisions.some((n,i)=>n<=0||n>readings.length||i&&n<=revisions[i-1]))bad(p+'.survey');
      if(readings.some(r=>!walls.has(r.wallId)||r.note.length>160||[r.along,r.depth,r.height,Math.abs(r.value)].some(n=>n>99999)||r.value===0&&['width','side-a','side-b','diagonal'].includes(r.kind)
        ||r.kind!=='offset'&&r.value<0))bad(p+'.survey');
      for(const rows of [value.survey.lines||[],value.survey.notes||[]]){
        if(rows.length>160||rows.some(r=>r.view!==0&&!walls.has(r.view??r.wallId)))bad(p+'.survey');
        unique(rows.map(r=>r.id),p+'.survey');
      }
      unique(readings.map(row=>row.id),p+'.survey');
    }
    if(!walls.size&&value.finish&&!value.placements.length&&!value.obstacles?.length&&!value.surfaces?.length)return;
    if(!walls.has(1)||walls.size!==value.walls.length)fail('EXPORT_INVALID_REFERENCE',p);
    if(value.walls.some(w=>w.slope&&Math.max(w.slope.low,w.slope.high,w.slope.endLow||0,w.slope.endHigh||0)>w.height))bad(p);
    unique(value.placements.map(placement=>placement.cabinetId),p);
    for(const placement of value.placements){
      if(!cabinets.has(placement.cabinetId)||!walls.has(placement.wallId))fail('EXPORT_INVALID_REFERENCE',p);
    }
    unique((value.obstacles||[]).map(obstacle=>obstacle.id),p);
    for(const obstacle of value.obstacles||[]){
      if(cabinets.has(obstacle.id)||!walls.has(obstacle.wallId))fail('EXPORT_INVALID_REFERENCE',p);
    }
    const surfaceIds = (value.surfaces||[]).map(surface=>surface.id);
    unique([...surfaceIds,...(value.obstacles||[]).map(obstacle=>obstacle.id)],p);
    for(const surface of value.surfaces||[]){
      if(cabinets.has(surface.id)||!surface.sections.length || (surface.plane && surface.kind!=='led'))fail('EXPORT_INVALID_REFERENCE',p);
      if(surface.frontClearanceMm!==undefined && surface.kind!=='countertop')bad(p);
      if(surface.connections){
        const sections=new Set(surface.sections.map(section=>section.wallId));
        const pairs=new Set(value.walls.slice(1).filter((wall,index)=>sections.has(wall.id)&&sections.has(value.walls[index].id))
          .map(wall=>value.walls[value.walls.indexOf(wall)-1].id+'-'+wall.id));
        const validConnection=([key,row])=>{
          if(!row.target)return pairs.has(key);
          const {first,surface:target,second}=row.target;
          const other=(value.surfaces||[]).find(candidate=>candidate.id===target);
          return surface.sections.some(section=>section.segmentId===first)&&other?.kind==='countertop'&&other.sections.some(section=>section.segmentId===second)&&
            (other!==surface||first!==second)&&key==='with:'+first+':'+target+':'+second;
        };
        if(surface.kind!=='countertop'||!Object.entries(surface.connections).every(validConnection))fail('EXPORT_INVALID_REFERENCE',p);
      }
      unique(surface.sections.flatMap(section=>section.cabinetIds),p);
      unique(surface.sections.flatMap(section=>section.segmentId?[section.segmentId]:[]),p);
      for(const section of surface.sections){
        if(!walls.has(section.wallId)||section.cabinetIds.some(id=>!cabinets.has(id))
          ||!!section.offsets!==!!section.cabinetIds.length)fail('EXPORT_INVALID_REFERENCE',p);
        if(surface.kind==='side-filler'&&(section.elevation!==0||section.height!==value.walls.find(row=>row.id===section.wallId).height))bad(p);
        if(![section.along+section.length,section.inset+section.depth,section.elevation+section.height].every(Number.isSafeInteger))bad(p);
        if(section.returnSide&&surface.kind!=='plinth')bad(p);
        if(section.stripDepth!=null||section.baseDepth!=null||section.lip!=null||section.baseRight!=null||section.baseLip!=null){
          if(surface.kind!=='side-filler'||section.lip==null|| (section.length===18?
            !(section.stripDepth>=42)||section.baseDepth!=null:!(section.baseDepth>=14)||section.stripDepth!=null||section.baseLip==null))bad(p);
        }
        if((section.pcv||section.windowCut)&&surface.kind!=='countertop')bad(p);
        if(section.windowReturns){
          if(surface.kind!=='countertop'||section.windowCut&&section.windowReturns.length)bad(p);
          let end=0;
          for(const row of section.windowReturns){
            if(row.along<end||row.along+row.width>section.length)bad(p);
            end=row.along+row.width;
          }
        }
        if(section.windowCut){
          const cut=section.windowCut;
          if(cut.along<=0||cut.along+cut.width>=section.length||cut.depth>=section.depth)bad(p);
        }
        if(section.fixtures&&(surface.kind!=='countertop'||section.fixtures.hob&&section.fixtures['gas-hob']))bad(p);
        for(const row of Object.values(section.fixtures||{})){
          if(!Number.isSafeInteger(row.along+row.width)||!Number.isSafeInteger(row.inset+row.depth))bad(p);
          if(row.cutout&&(row.cutout.width>row.width||row.cutout.depth>row.depth))bad(p);
        }
      }
    }
  }
  function validateDrawing(value,cabinets){
    const path='project.projectData.room.drawing2d';
    checkDrawingReferences(drawing2d(value,path),new Set(cabinets.map(cabinet=>cabinet.id)),path,new Set(cabinets.map(cabinet=>cabinet.setId).filter(Boolean)));
  }
  FC.projectExportContract={validate,validateOwnedRoom,validateBusinessOwnedRoom,validateLocalOwnedRoom:(value,p)=>validateOwnedRoom(value,p,true),validateDrawing,canonical,dependencies,isId:id,MAX_BYTES:819200};
})();
