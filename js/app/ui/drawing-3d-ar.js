(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  function meters(scene){
    const data=new Float32Array(scene.mesh.slice(0,scene.contentsEnd));
    let left=Infinity,right=-Infinity,near=Infinity,far=-Infinity;
    for(let i=0;i<data.length;i+=6){left=Math.min(left,data[i]);right=Math.max(right,data[i]);near=Math.min(near,data[i+2]);far=Math.max(far,data[i+2]);}
    for(let i=0;i<data.length;i+=6){data[i]=(data[i]-(left+right)/2)/1000;data[i+1]/=1000;data[i+2]=(data[i+2]-(near+far)/2)/1000;}
    return data;
  }
  function pipeline(gl){
    const program=gl.createProgram();
    const vert='attribute vec3 p,c; uniform mat4 projection,view; uniform vec3 anchor; uniform vec2 yaw; varying vec3 tint; void main(){ vec3 q=vec3(p.x*yaw.x-p.z*yaw.y,p.y,p.x*yaw.y+p.z*yaw.x)+anchor; gl_Position=projection*view*vec4(q,1.); tint=c; }';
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
        const overlay=node('div',{class:'drawing-ar-overlay'}),message=node('p',{role:'status'},'Skieruj telefon na podłogę.');
        const place=node('button',{type:'button',disabled:''},'Ustaw tutaj'),rotate=node('button',{type:'button'},'Obróć o 15°'),exit=node('button',{type:'button'},'Zakończ AR');
        overlay.append(message,place,rotate,exit);root.document.body.append(overlay);
        overlay.addEventListener('beforexrselect',event=>{if(event.target.closest('button'))event.preventDefault();});
        let owner,gl,program,buffer,source,done=false,marked=null,anchor=null,angle=0;
        function finish(){
          if(done)return;done=true;
          try{source?.cancel();}catch(_){ }
          if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);
          gl?.getExtension('WEBGL_lose_context')?.loseContext();overlay.remove();button.disabled=false;
          if(session===owner)session=null;
        }
        try{
          owner=await xr.requestSession('immersive-ar',{requiredFeatures:['hit-test','dom-overlay'],domOverlay:{root:overlay}});
          if(closed){await owner.end();finish();return;}
          session=owner;owner.addEventListener('end',finish,{once:true});
          gl=node('canvas').getContext('webgl',{xrCompatible:true,alpha:true});
          if(!gl)throw Error('Grafika AR jest niedostępna.');
          await gl.makeXRCompatible();
          if(session!==owner)return;
          const layer=new root.XRWebGLLayer(owner,gl,{alpha:true});owner.updateRenderState({baseLayer:layer});
          const space=await owner.requestReferenceSpace('local'),viewer=await owner.requestReferenceSpace('viewer');
          if(session!==owner)return;
          source=await owner.requestHitTestSource({space:viewer});
          if(session!==owner){source.cancel();return;}
          program=pipeline(gl);buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
          const model=meters(scene);gl.bufferData(gl.ARRAY_BUFFER,model,gl.STATIC_DRAW);
          for(const [name,offset] of [['p',0],['c',12]]){
            const location=gl.getAttribLocation(program,name);gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,3,gl.FLOAT,false,24,offset);
          }
          const uniforms=Object.fromEntries(['projection','view','anchor','yaw'].map(name=>[name,gl.getUniformLocation(program,name)]));
          place.onclick=()=>{if(marked)anchor=[...marked];};rotate.onclick=()=>{angle+=Math.PI/12;};
          exit.onclick=()=>{void owner.end().catch(()=>{});};
          gl.enable(gl.DEPTH_TEST);
          function frame(_time,frame){
            if(session!==owner)return;
            owner.requestAnimationFrame(frameLoop);
            gl.bindFramebuffer(gl.FRAMEBUFFER,layer.framebuffer);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
            const pose=frame.getViewerPose(space);
            const target=pose&&frame.getHitTestResults(source).map(hit=>hit.getPose(space)?.transform).find(hit=>hit?.matrix[5]>.8);
            marked=target?[target.position.x,target.position.y,target.position.z]:null;
            place.disabled=!marked;
            const text=!pose?'Utracono śledzenie. Porusz telefonem.':anchor?'Podgląd w skali nominalnej 1:1.':marked?'Podłoga wykryta. Wybierz „Ustaw tutaj”.':'Skieruj telefon na podłogę.';
            if(message.textContent!==text)message.textContent=text;
            if(!pose||!anchor)return;
            for(const view of pose.views){
              const v=layer.getViewport(view);gl.viewport(v.x,v.y,v.width,v.height);
              gl.uniformMatrix4fv(uniforms.projection,false,view.projectionMatrix);gl.uniformMatrix4fv(uniforms.view,false,view.transform.inverse.matrix);
              gl.uniform3fv(uniforms.anchor,anchor);gl.uniform2f(uniforms.yaw,Math.cos(angle),Math.sin(angle));gl.drawArrays(gl.TRIANGLES,0,model.length/6);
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
  FC.drawingRoomAr={create,meters};
})(window);
