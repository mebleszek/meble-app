(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const eyeHeight=1.70,moveStep=.05,turnStep=Math.PI/36,scaleStep=5;
  function meters(scene){
    const data=new Float32Array(scene.mesh.slice(0,scene.contentsEnd));
    let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity;
    for(let i=0;i<data.length;i+=6){left=Math.min(left,data[i]);right=Math.max(right,data[i]);near=Math.min(near,data[i+2]);far=Math.max(far,data[i+2]);}
    const [x,,z]=scene.center||[(left+right)/2,0,(near+far)/2];
    for(let i=0;i<data.length;i+=6){data[i]=(data[i]-x)/1000;data[i+1]/=1000;data[i+2]=(data[i+2]-z)/1000;}
    return data;
  }

  function heading(transform){
    const m=transform.matrix,x=-m[8],z=-m[10];
    // At steep angles a screen-up vector retains a stable horizontal heading.
    const sign=m[9]>=0?1:-1;
    return Math.hypot(x,z)>.2?Math.atan2(x,-z):Math.atan2(sign*m[4],-sign*m[6]);
  }
  function floorTarget(transforms,expectedFloor,tolerance){
    return transforms.filter(t=>t&&t.matrix[5]>.9&&Number.isFinite(t.position.y)&&Math.abs(t.position.y-expectedFloor)<=tolerance)
      .sort((a,b)=>Math.abs(a.position.y-expectedFloor)-Math.abs(b.position.y-expectedFloor))[0]||null;
  }
  function placement(target,viewer,direction){
    const {x,z}=viewer.position;
    return {anchor:[x,target.position.y,z],angle:direction,scale:100};
  }
  function adjusted(state,action,direction){
    if(action==='turnLeft'||action==='turnRight')return {...state,angle:state.angle+(action==='turnRight'?turnStep:-turnStep)};
    if(action==='grow'||action==='shrink')return {...state,scale:Math.max(25,Math.min(200,state.scale+(action==='grow'?scaleStep:-scaleStep)))};
    const anchor=[...state.anchor];
    if(action==='up'||action==='down')anchor[1]+=(action==='up'?1:-1)*moveStep;
    if(action==='left'||action==='right'){
      const step=(action==='right'?1:-1)*moveStep;
      anchor[0]+=Math.cos(direction)*step;anchor[2]+=Math.sin(direction)*step;
    }
    return {...state,anchor};
  }
  function pipeline(gl){
    const program=gl.createProgram();
    const vert='attribute vec3 p,c; uniform mat4 projection,view; uniform vec3 anchor; uniform vec2 yaw; uniform float scale; varying vec3 tint; void main(){ vec3 q=vec3(p.x*yaw.x-p.z*yaw.y,p.y,p.x*yaw.y+p.z*yaw.x)*scale+anchor; gl_Position=projection*view*vec4(q,1.); tint=c; }';
    const frag='precision mediump float; varying vec3 tint; void main(){gl_FragColor=vec4(tint,1.);}';
    for(const [type,source] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
      const shader=gl.createShader(type);gl.shaderSource(shader,source);gl.compileShader(shader);gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){gl.deleteProgram(program);throw Error('Grafika AR jest niedostępna.');}
    gl.useProgram(program);
    return program;
  }

  function create(scene){
    const {node}=FC.drawingEditorControls;
    let session=null,closed=false;
    function controls(){
      const section=node('div'),status=node('p',{role:'status'}),button=node('button',{type:'button'},'Zobacz w pomieszczeniu');
      const xr=root.navigator.xr;
      if(!scene.contentsEnd)return section;
      button.hidden=true;section.append(button,status);
      if(!xr||!root.XRWebGLLayer){status.textContent='Na tym urządzeniu dostępny jest podgląd 3D.';return section;}
      void xr.isSessionSupported('immersive-ar').then(supported=>{
        if(closed)return;
        button.hidden=!supported;status.textContent=supported?'':'Na tym urządzeniu dostępny jest podgląd 3D.';
      }).catch(()=>{status.textContent='Na tym urządzeniu dostępny jest podgląd 3D.';});

      button.onclick=async()=>{
        if(session||closed)return;
        button.disabled=true;status.textContent='';
        const overlay=node('div',{class:'drawing-ar-overlay'}),panel=node('div',{class:'drawing-ar-panel'});
        const message=node('p',{role:'status'},'Stań w środku pomieszczenia i skieruj telefon na podłogę.');
        const place=node('button',{type:'button',disabled:''},'Ustaw tutaj'),exit=node('button',{type:'button'},'Zakończ AR');
        const adjustments=node('div',{class:'drawing-ar-buttons'});
        panel.append(message,adjustments,place,exit);overlay.append(panel);root.document.body.append(overlay);
        overlay.addEventListener('beforexrselect',event=>{if(event.target.closest('button'))event.preventDefault();});
        let owner,gl,program,buffer,source,done=false,suggested=null,groundHit=null,modelPose=null,direction=0;
        const buttons=[
          ['↶ 5°','Obróć w lewo o 5 stopni','turnLeft'],['↷ 5°','Obróć w prawo o 5 stopni','turnRight'],
          ['←','Przesuń w lewo','left'],['→','Przesuń w prawo','right'],
          ['↑','Przesuń w górę','up'],['↓','Przesuń w dół','down'],
          ['−','Zmniejsz model','shrink'],['+','Powiększ model','grow']
        ].map(([label,description,action])=>{
          const button=node('button',{type:'button','aria-label':description,disabled:''},label);
          button.onclick=()=>{if(modelPose)modelPose=adjusted(modelPose,action,direction);};
          adjustments.append(button);
          return button;
        });
        function finish(){
          if(done)return;done=true;
          try{source?.cancel();}catch(_){ }
          if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);
          gl?.getExtension('WEBGL_lose_context')?.loseContext();overlay.remove();button.disabled=false;
          if(session===owner)session=null;
        }
        try{
          owner=await xr.requestSession('immersive-ar',{requiredFeatures:['hit-test','dom-overlay'],optionalFeatures:['local-floor'],domOverlay:{root:overlay}});
          if(closed){await owner.end();finish();return;}
          session=owner;owner.addEventListener('end',finish,{once:true});
          gl=node('canvas').getContext('webgl',{xrCompatible:true,alpha:true});
          if(!gl)throw Error('Grafika AR jest niedostępna.');
          await gl.makeXRCompatible();
          if(session!==owner)return;
          const layer=new root.XRWebGLLayer(owner,gl,{alpha:true});owner.updateRenderState({baseLayer:layer});
          const ground=await owner.requestReferenceSpace('local-floor').catch(()=>null);
          const space=ground||await owner.requestReferenceSpace('local'),viewer=await owner.requestReferenceSpace('viewer');
          if(session!==owner)return;
          source=await owner.requestHitTestSource({space:viewer});
          if(session!==owner){source.cancel();return;}
          program=pipeline(gl);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
          const model=meters(scene);gl.bufferData(gl.ARRAY_BUFFER,model,gl.STATIC_DRAW);
          const ranges=FC.drawing3dEquipment.batches(scene.marks,model.length/6);
          for(const [name,offset] of [['p',0],['c',12]]){
            const location=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,3,gl.FLOAT,false,24,offset);
          }
          const uniforms=Object.fromEntries(['projection','view','anchor','yaw','scale'].map(name=>[name,gl.getUniformLocation(program,name)]));
          place.onclick=()=>{if(suggested){modelPose=suggested;for(const button of buttons)button.disabled=false;}};
          exit.onclick=()=>{void owner.end().catch(()=>{});};
          gl.enable(gl.DEPTH_TEST);
          function frame(_time,frame){
            if(session!==owner)return;
            owner.requestAnimationFrame(frameLoop);
            gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
            const pose=frame.getViewerPose(space);
            const current=pose?.transform;
            if(current)direction=heading(current);
            const target=current&&floorTarget(frame.getHitTestResults(source).map(hit=>hit.getPose(space)?.transform),
              ground?0:current.position.y-eyeHeight,ground ? .25 : .35);
            if(target)groundHit=target;
            suggested=current&&groundHit&&placement(groundHit,current,direction);
            place.disabled=!suggested;
            const text=!pose?'Utracono śledzenie. Porusz telefonem.':modelPose
              ?(modelPose.scale===100?'Podgląd 1:1.':`Skala podglądu ${modelPose.scale}%.`)
              :suggested?'Podłoga wykryta. Unieś telefon na wysokość oczu i wybierz „Ustaw tutaj”.':'Skieruj telefon na podłogę, stojąc w środku pomieszczenia.';
            if(message.textContent!==text)message.textContent=text;
            if(!pose||!modelPose)return;
            const {anchor,angle,scale}=modelPose;
            for(const view of pose.views){
              const v=layer.getViewport(view);gl.viewport(v.x,v.y,v.width,v.height);
              gl.uniformMatrix4fv(uniforms.projection,false,view.projectionMatrix);gl.uniformMatrix4fv(uniforms.view,false,view.transform.inverse.matrix);
              gl.uniform3fv(uniforms.anchor,anchor);gl.uniform2f(uniforms.yaw,Math.cos(angle),Math.sin(angle));
              gl.uniform1f(uniforms.scale,scale/100);
              for(const row of ranges.solid)gl.drawArrays(gl.TRIANGLES,row.first,row.count);
              if(ranges.panes.length){
                gl.enable(gl.BLEND);gl.blendColor(0,0,0,.18);
                gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_CONSTANT_ALPHA);
                gl.depthMask(false);
                for(const row of ranges.panes)gl.drawArrays(gl.TRIANGLES,row.first,row.count);
                gl.depthMask(true);gl.disable(gl.BLEND);
              }
            }
          }
          const frameLoop=(time,current)=>{
            try{frame(time,current);}
            catch(_){if(session===owner)void owner.end().catch(finish);}
          };
          owner.requestAnimationFrame(frameLoop);
        }catch(error){
          if(owner&&session===owner){try{await owner.end();}catch(_){finish();}}else finish();
          status.textContent=error?.name==='NotAllowedError'?'Dostęp do AR został przerwany. Możesz dalej używać 3D.':'Nie udało się uruchomić AR. Możesz dalej używać 3D.';
        }
      };
      return section;
    }
    return {controls,dispose(){closed=true;if(session)void session.end().catch(()=>{});}};
  }
  FC.drawingRoomAr={create,meters,heading,floorTarget,placement,adjusted};
})(window);
