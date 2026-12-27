export function createArchiveReader(){
  // Archives are append-only and their scope is fixed. Remember only ownership,
  // never payloads. Unknown keys from other tabs and matching content are read
  // inside the same transaction. The mutable outbox is always read in full.
  const protectedScopes=new Map();
  return function readProtected(table,scope,done){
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
  };
}
