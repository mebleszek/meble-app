// One ordered loader for the inert startup manifest and later local JS/recovery.
(function(){
  'use strict';
  const FC=window.FC=window.FC||{};
  function create(assertAccess,onFailure,onStartProgress=()=>{}){
    const append=Node.prototype.appendChild,insert=Node.prototype.insertBefore;
    const tasks=new WeakMap(),cache=new Map();let aborted=false;
    const controller=new AbortController();
    function source(src){
      const url=new URL(src,document.baseURI);
      if(url.origin!==location.origin||!url.pathname.startsWith(new URL('js/',document.baseURI).pathname))throw Error('AUTH_SCRIPT_SOURCE');
      return url.href;
    }
    function code(src){
      const url=source(src);assertAccess();if(aborted)throw Error('AUTH_SCRIPT_ABORTED');
      if(!cache.has(url))cache.set(url,new Promise((resolve,reject)=>{
        let settled=false,timer;
        const finish=(error,text)=>{if(settled)return;settled=true;clearTimeout(timer);controller.signal.removeEventListener('abort',cancel);error?reject(error):resolve(text);};
        const cancel=()=>finish(Error('AUTH_SCRIPT_ABORTED'));
        const progress=()=>{clearTimeout(timer);timer=setTimeout(()=>{
          finish(Object.assign(Error('AUTH_SCRIPT_TIMEOUT'),{code:'AUTH_SCRIPT_TIMEOUT'}));aborted=true;controller.abort();
        },30000);};
        controller.signal.addEventListener('abort',cancel,{once:true});progress();
        (async()=>{
          const response=await fetch(url,{signal:controller.signal,credentials:'same-origin'});
          if(settled)return;if(!response.ok)throw Error('AUTH_SCRIPT_NETWORK');progress();
          if(!response.body?.getReader){const text=await response.text();if(!settled)finish(null,text);return;}
          const reader=response.body.getReader(),decoder=new TextDecoder();let text='';
          try{while(!settled){const chunk=await reader.read();if(settled)return;if(chunk.done){text+=decoder.decode();finish(null,text);return;}if(chunk.value.byteLength){progress();text+=decoder.decode(chunk.value,{stream:true});}}}
          finally{reader.releaseLock();}
        })().catch(error=>finish(error));
      }).catch(error=>{cache.delete(url);throw error;}));
      return cache.get(url);
    }
    function execute(parent,node,before,src){
      const pending=(async()=>{
        const text=await code(src);assertAccess();if(aborted)throw Error('AUTH_SCRIPT_ABORTED');
        node.removeAttribute('src');node.setAttribute('data-loaded-src',src);
        // Preserve the original source contract used by boot and dependency retries.
        const get=node.getAttribute.bind(node);
        node.getAttribute=name=>name==='src'?src:get(name);
        Object.defineProperty(node,'src',{get:()=>source(src)});
        node.textContent=text+'\n//# sourceURL='+source(src);
        let scriptError=null;
        const capture=event=>{scriptError=event.error||Error('AUTH_SCRIPT_EXECUTION');};
        window.addEventListener('error',capture);
        try{if(before)insert.call(parent,node,before);else append.call(parent,node);}
        finally{window.removeEventListener('error',capture);}
        if(scriptError)throw scriptError;
        node.dispatchEvent(new Event('load'));
      })().catch(error=>{node.dispatchEvent(new Event('error'));onFailure(error);throw error;});
      tasks.set(node,pending);pending.catch(()=>{});return node;
    }
    function intercepted(parent,node,before){
      const src=node?.tagName==='SCRIPT'?node.getAttribute('src'):null;
      if(src){
        const url=new URL(src,document.baseURI);
        if(url.origin===location.origin&&url.pathname.startsWith(new URL('js/',document.baseURI).pathname))return execute(parent,node,before,src);
      }
      return before?insert.call(parent,node,before):append.call(parent,node);
    }
    Node.prototype.appendChild=function(node){return intercepted(this,node,null);};
    Node.prototype.insertBefore=function(node,before){return intercepted(this,node,before);};
    async function batch(manifest,width=8,onExecuted=()=>{},onRead=()=>{}){
      // Bounded parallel fetch; evaluation stays in manifest order.
      let cursor=0;
      await Promise.all(Array.from({length:width},async()=>{while(cursor<manifest.length){const entry=manifest[cursor++];await code(entry.src);onRead();}}));
      for(const entry of manifest){
        assertAccess();const script=document.createElement('script');script.src=entry.src;script.async=false;
        script.setAttribute('data-load-group',entry.group);document.head.appendChild(script);await tasks.get(script);
        // Resume interrupted local deletion before a business initializer can
        // observe a partial multi-key state.
        if(entry.src.split('?')[0]==='js/app/investor/investor-deletion.js')await FC.investorDeletion.resumePending();
        onExecuted();
      }
    }
    function background(manifest){
      let pending,urgent=false,index=0;
      let wake;
      const yieldToUi=()=>new Promise(resolve=>{
        const idle=typeof window.requestIdleCallback==='function';
        const finish=()=>{wake=null;resolve();};
        const timer=idle?window.requestIdleCallback(finish,{timeout:250}):setTimeout(finish,32);
        wake=()=>{if(idle)window.cancelIdleCallback(timer);else clearTimeout(timer);finish();};
      });
      function prepare(prioritize=true){
        if(prioritize){urgent=true;wake?.();}
        if(index===manifest.length)return;
        return pending||=(async()=>{
          while(index<manifest.length){
            if(!urgent)await yieldToUi();
            await batch(manifest.slice(index,index+3),3,()=>{index++;});
          }
        })().finally(()=>{pending=null;});
      }
      return {prepare,warm:()=>{setTimeout(()=>{if(!aborted)void prepare(false)?.catch(onFailure);},0);}};
    }
    return {
      async start(manifest,report=onStartProgress){
        let view,restored;try{
          view=JSON.parse(window.localStorage.getItem('fc_ui_v1')||'null');
          const restoreKey=FC.applicationRegistry?.id==='p0b-rooms-v1'?'fc_p0b_rooms_reload_restore_v1':'fc_reload_restore_v1';
          restored=JSON.parse(window.sessionStorage.getItem(restoreKey)||'null')?.uiState;
        }catch(_){}
        const needsFeatures=[restored,view].some(state=>['magazyn','rozrys','wycena'].includes(state?.activeTab)||state?.workMode==='workshopServices');
        const path=entry=>entry.src.split('?')[0];
        // Presentation of sheet layouts is only consumed after businessFeatures.prepare().
        const drawings=/^js\/app\/rozrys\/rozrys-(sheet-model|sheet-helpers|sheet-draw|lists|render|summary|print-layout)\.js$/;
        const supplemental=entry=>!needsFeatures&&(entry.group==='optimizer-and-stock'||drawings.test(path(entry)));
        const three=entry=>/^js\/app\/ui\/drawing-3d-(decor|drive|boards|textures|equipment|scene|preview)\.js$/.test(path(entry));
        FC.businessFeatures=background(manifest.filter(supplemental));
        FC.presentationFeatures=background(manifest.filter(three));
        const essential=manifest.filter(entry=>!supplemental(entry)&&!three(entry));
        let read=0,executed=0;
        report('read',0,essential.length);
        await batch(essential,8,()=>report('execute',++executed,essential.length),()=>report('read',++read,essential.length));
      },
      abort(){aborted=true;controller.abort();}
    };
  }
  FC.mainBusinessLoader={create};
})();
