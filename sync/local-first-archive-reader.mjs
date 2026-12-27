export function createSnapshotReader(transaction){
  // Archives are append-only and their scope is fixed. Remember only ownership,
  // never payloads. Unknown keys from other tabs and matching content are read
  // inside the same transaction. The mutable outbox is always read in full.
  const protectedScopes=new Map();
  function readProtected(table,scope,done){
    if(!protectedScopes.size||typeof table.getAllKeys!=='function'){
      const all=table.getAll();
      all.onsuccess=()=>{
        for(const row of all.result)protectedScopes.set(row.key,row.scope);
        done(all.result.filter(row=>row.scope===scope));
      };
      return;
    }
    const keys=table.getAllKeys();
    keys.onsuccess=()=>{
      const selected=keys.result.filter(key=>!protectedScopes.has(key)||protectedScopes.get(key)===scope);
      const rows=new Array(selected.length);
      let left=selected.length;
      if(!left)return done(rows);
      selected.forEach((key,i)=>{
        const request=table.get(key);
        request.onsuccess=()=>{
          const row=request.result;
          protectedScopes.set(key,row.scope);
          if(row.scope===scope)rows[i]=row;
          if(!--left)done(rows.filter(Boolean));
        };
      });
    };
  }
  return async function readSnapshot(scope,timing){
    const start=timing?Date.now():0;
    const value = await transaction('readonly', (s, done) => {
      const row=s.replicas.get(scope),queue=s.outbox.getAll();
      let archives,pending=3;
      const finish=()=>{
        if(--pending)return;
        if(timing)timing.queueRows=queue.result.length;
        done({replica:row.result||null,operations:queue.result.filter(op=>op.scope===scope),protected:archives});
      };
      const requested=timing?Date.now():0;
      row.onsuccess=finish;
      queue.onsuccess=()=>{
        if(timing)timing.queueReadyMs=Math.max(0,Date.now()-requested);
        finish();
      };
      readProtected(s.protected,scope,items=>{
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
