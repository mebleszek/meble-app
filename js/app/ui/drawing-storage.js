(function(root){
  'use strict';
  const FC = root.FC = root.FC || {};
  const fail = code=>{throw Object.assign(Error(code),{code});};

  function scope(room){
    return {
      room, investor:FC.investors?.getCurrentId(),
      project:FC.projectStore?.getCurrentProjectId(), writer:FC.applicationWrite
    };
  }

  function current(expected){
    const live = scope(expected.room);
    return !!expected.project && !!expected.investor && live.project === expected.project
      && live.investor === expected.investor && live.writer === expected.writer
      && root.uiState?.roomType === expected.room && root.uiState?.activeTab === 'rysunek';
  }

  function applyCabinets(room,patch){
    if(!patch)return;
    if(patch.library){
      if(JSON.stringify(room)!==patch.expected)fail('LF_DRAWING_CONTEXT_CHANGED');
      if(patch.library.length)room.layoutVariants=structuredClone(patch.library);
      else delete room.layoutVariants;
      return;
    }
    if(patch.replace){
      const expected=patch.remove?patch.saved:patch.replace;
      const active=({layoutVariants,...data})=>JSON.stringify(data);
      if(!expected||active(room)!==active(expected))fail('LF_DRAWING_CONTEXT_CHANGED');
      const variants=room.layoutVariants;
      if(patch.remove){
        for(const key of Object.keys(room))delete room[key];
        Object.assign(room,structuredClone(patch.replace));
        if(variants)room.layoutVariants=variants;
        else delete room.layoutVariants;
      }else if(patch.variantId){
        const selected=variants?.find(row=>row.id===patch.variantId);
        if(!selected||!FC.layoutLibrary.matches(room,selected.plan))fail('LF_DRAWING_CONTEXT_CHANGED');
        delete room.production;
        delete room.layout;
        Object.assign(room,structuredClone(selected.plan));
      }else{
        delete room.production;delete room.layout;
        room.sets=[];room.cabinets=structuredClone(patch.cabinets);room.fronts=structuredClone(patch.fronts);
      }
      return;
    }
    if(patch.remove){
      for(const field of ['cabinets','fronts']){
        const ids=new Set(patch[field].map(row=>row.id));
        if(JSON.stringify(room[field].filter(row=>ids.has(row.id)))!==JSON.stringify(patch[field]))fail('LF_DRAWING_CONTEXT_CHANGED');
        room[field]=room[field].filter(row=>!ids.has(row.id));
      }
    }else{
      room.cabinets.push(...patch.cabinets);
      room.fronts.push(...patch.fronts);
    }
  }

  async function save(expected, drawing,patch){
    const room = expected.room;
    const before = JSON.stringify(root.projectData[room]);
    const write = ()=>{
      if(!current(expected) || JSON.stringify(root.projectData[room]) !== before) fail('LF_DRAWING_CONTEXT_CHANGED');
      const record = FC.projectStore.getById(expected.project);
      if(record?.investorId !== expected.investor || !record.projectData?.[room]) fail('LF_DRAWING_CONTEXT_CHANGED');
      const session = FC.session;
      if(!session || (session.active && (session.projectId !== expected.project || session.roomId && session.roomId !== room))) fail('LF_DRAWING_CONTEXT_CHANGED');
      const next = structuredClone(root.projectData);
      applyCabinets(next[room],patch);
      if(patch?.library){
        FC.projectExportContract.validateLocalOwnedRoom(next[room]);
      }else if(drawing===undefined) delete next[room].drawing2d;
      else{
        drawing=FC.drawingSurfaces.pruneConnections(drawing);
        FC.projectExportContract.validateDrawing(drawing,next[room].cabinets);
        next[room].drawing2d = structuredClone(drawing);
        FC.drawingSurfaces.panelFronts?.(next[room],root.projectData[room].drawing2d);
      }
      if(session.begin(room) !== true) fail(session.lastError?.code || 'LF_DRAWING_BEGIN_FAILED');
      const result = FC.project.saveConfirmed(next,{expectedRecord:record,draft:!!expected.writer});
      if(!result.ok) fail(result.code || 'LF_DRAWING_SAVE_FAILED');
      if(expected.writer) expected.writer.afterCommit(()=>{if(current(expected)) root.projectData = result.project;});
      else root.projectData = result.project;
      return true;
    };
    return expected.writer ? expected.writer.draftHandler(write)() : write();
  }

  FC.drawingStorage = {scope,current,save};
})(window);
