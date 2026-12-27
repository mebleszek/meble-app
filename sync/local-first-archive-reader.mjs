// Discover new keys on each read. A snapshot only retains key ownership.
// Read the current payload and operation phase in the same transaction.
function readCandidates(table,known,scope,done){
  if(!known.size||typeof table.getAllKeys!=='function'){
    const all=table.getAll();
    all.onsuccess=()=>done(all.result);
    return;
  }
  const keys=table.getAllKeys();
  keys.onsuccess=()=>{
    const selected=keys.result.filter(key=>!known.has(key)||known.get(key)===scope);
    const rows=new Array(selected.length);
    let left=selected.length;
    if(!left)return done(rows);
    selected.forEach((key,i)=>{
      const request=table.get(key);
      request.onsuccess=()=>{
        rows[i]=request.result;
        if(!--left)done(rows);
      };
    });
  };
}

export function createSnapshotReader(transaction){
  const protectedScopes=new Map(),queueScopes=new Map();
  return async function readSnapshot(scope,timing){
    const start=timing?Date.now():0;
    const value=await transaction('readonly',(s,done)=>{
      const row=s.replicas.get(scope);
      let archives,queue,pending=3;
      const finish=()=>{
        if(--pending)return;
        // Every new operation creates a permanent protected row under its ID.
        // Coalescing can delete the operation but cannot reuse that ID.
        // Always reload legacy entries without a matching protected record.
        for(const entry of archives)protectedScopes.set(entry.key,entry.scope);
        for(const entry of queue){
          if(protectedScopes.get(entry.key)===entry.scope)queueScopes.set(entry.key,entry.scope);
        }
        if(timing)timing.queueRows=queue.length;
        done({replica:row.result||null,operations:queue.filter(op=>op.scope===scope),
          protected:archives.filter(entry=>entry.scope===scope)});
      };
      const requested=timing?Date.now():0;
      row.onsuccess=finish;
      readCandidates(s.outbox,queueScopes,scope,items=>{
        if(timing)timing.queueReadyMs=Math.max(0,Date.now()-requested);
        queue=items;
        finish();
      });
      readCandidates(s.protected,protectedScopes,scope,items=>{
        if(timing)timing.archivesReadyMs=Math.max(0,Date.now()-requested);
        archives=items;
        finish();
      });
    });
    if(timing){
      timing.transactionMs=Math.max(0,Date.now()-start);
      timing.matchingRows=value.operations.length;
      timing.archives=value.protected.length;
    }
    return value;
  };
}
