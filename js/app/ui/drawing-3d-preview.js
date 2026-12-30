(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  const clamp=(n,min,max)=>Math.max(min,Math.min(n,max));
  const add=(a,b)=>a.map((n,i)=>n+b[i]);
  const sub=(a,b)=>a.map((n,i)=>n-b[i]);
  const dot=(a,b)=>a.reduce((sum,n,i)=>sum+n*b[i],0);
  const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
  const defaults={yaw:.52,pitch:.65,zoom:1,offset:[0,0,0]};
  const instructions='Przeciągnij, aby obrócić. Użyj kółka lub dwóch palców, aby przybliżyć.';

  function rayHit(mesh,eye,direction){
    let best=Infinity,offset=-1;
    for(let index=0;index<mesh.length;index+=18){
      const a=mesh.slice(index,index+3),b=mesh.slice(index+6,index+9),c=mesh.slice(index+12,index+15);
      const ab=sub(b,a),ac=sub(c,a),h=cross(direction,ac),det=dot(ab,h);
      if(Math.abs(det)<1e-8)continue;
      const fromVertex=sub(eye,a),q=cross(fromVertex,ab);
      const u=dot(fromVertex,h)/det,v=dot(direction,q)/det;
      if(u<0||v<0||u+v>1)continue;
      const depth=dot(ac,q)/det;
      if(depth>0&&depth<best){best=depth;offset=index;}
    }
    return {depth:best,offset};
  }

  function pickRoom(scene,mesh,eye,direction){
    const hit=rayHit(mesh,eye,direction);
    if(scene.fittings?.mesh?.length){
      const extra=rayHit(scene.fittings.mesh,eye,direction);
      const link=extra.depth<hit.depth&&scene.fittings.hits.find(r=>extra.offset>=r.start&&extra.offset<r.end);
      if(link){hit.depth=extra.depth;hit.offset=link.offset;}
    }
    const cabinet=scene.cabinetRanges.find(({start,end})=>hit.offset>=start&&hit.offset<end);
    if(!cabinet)return null;
    const hidden=scene.wallMeshes.some(wall=>dot(sub(eye,wall.origin),wall.normal)>0&&rayHit(wall.mesh,eye,direction).depth<hit.depth);
    return hidden?null:{item:cabinet.item,offset:hit.offset};
  }

  const vertexSource=`
    attribute vec3 position;
    attribute vec3 color;
    attribute vec4 finish;
    attribute vec3 boardUV;
    varying vec3 uvShade;
    uniform vec3 eye, right, up, forward;
    uniform vec4 projection;
    uniform mediump vec3 ceilingLight;
    uniform mediump float shadowPass;
    varying vec3 tint;
    varying vec3 surface;
    varying vec4 effect;
    void main() {
      vec3 world = position;
      if (shadowPass > .5) {
        float stretch = clamp((ceilingLight.y + 4.0) / max(ceilingLight.y - position.y, 1.0), 1.0, 1.55);
        world = vec3(ceilingLight.x + (position.x - ceilingLight.x) * stretch, -4.0,
          ceilingLight.z + (position.z - ceilingLight.z) * stretch);
      }
      vec3 point = world - eye;
      float depth = dot(point, forward);
      gl_Position = vec4(dot(point, right) * projection.x, dot(point, up) * projection.y,
        depth * projection.z + projection.w, depth);
      tint = color;
      surface = world * 0.001;
      effect = finish;
      uvShade = boardUV;
    }`;
  const fragmentSource=`
    precision mediump float;
    varying vec3 tint;
    varying vec3 surface;
    varying vec4 effect;
    uniform float appearance;
    varying vec3 uvShade;
    uniform sampler2D boardImage;
    uniform float useBoard;
    uniform float shadowPass;
    uniform vec3 ceilingLight;
    uniform vec4 floorBounds;
    void main() {
      if (shadowPass > .5) {
        if (surface.x < floorBounds.x || surface.z < floorBounds.y ||
            surface.x > floorBounds.z || surface.z > floorBounds.w) discard;
        gl_FragColor = vec4(.66,.70,.70,1.0);
        return;
      }
      vec3 color = tint;
      if (effect.x < -.5) {
        // A single pane with a soft reflection. Shelves have a polished edge in the mesh.
        float u = effect.z + effect.w * .44;
        float glint = 1.0 - smoothstep(.0,.13,abs(u-.48));
        float sky = smoothstep(.55,1.0,effect.w);
        float alpha = effect.x < -1.5 ? .26 : .105 + .14 * glint + .12 * sky;
        if (appearance > 1.5) color *= vec3(.55,.62,.75);
        gl_FragColor = vec4(color,alpha);
        return;
      }
      if (useBoard > .5) color = texture2D(boardImage,uvShade.xy).rgb * uvShade.z;
      /*ROOM_LIGHT*/
      if (appearance > .5) {
        float band = effect.z * 183.0 + sin(effect.w * 12.0) * .28 + sin(effect.w * 26.0 + effect.z * 29.0) * .21;
        float pores = sin(band * 5.1 + sin(effect.w * 16.0) * .22);
        float grain = 1.0 + (sin(band) * .048 + pores * .014) * effect.x;
        if (useBoard < .5) color *= grain;
        if (appearance > 1.5) color = mix(color * vec3(.43,.48,.62), vec3(.98,.77,.41), max(effect.y,0.0) * .92);
        else color = color * vec3(1.02,1.01,.98);
      }
      if (effect.y < 0.0) {
        float spill = effect.y * effect.y;
        color = mix(color, vec3(1.0,.84,.57), spill * (appearance > 1.5 ? .68 : .32));
      }
      gl_FragColor = vec4(color, 1.0);
    }`;

  function program(gl){
    const result=gl.createProgram();
    const lighting=gl.getExtension('OES_standard_derivatives');
    const fragment=lighting?'#extension GL_OES_standard_derivatives : enable\n'+fragmentSource.replace('/*ROOM_LIGHT*/',`
      vec3 normal = normalize(cross(dFdx(surface), dFdy(surface)));
      vec3 beam = ceilingLight * .001 - surface;
      float light = max(dot(normal, normalize(beam)), 0.0);
      if (appearance < 1.5 && surface.y > 0.0) color *= .79 + light * .23;`):fragmentSource;
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertexSource],[gl.FRAGMENT_SHADER,fragment]]){
      const shader=gl.createShader(kind);
      gl.shaderSource(shader,source);
      gl.compileShader(shader);
      if(gl.getShaderParameter(shader,gl.COMPILE_STATUS))gl.attachShader(result,shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(result);
    if(gl.getProgramParameter(result,gl.LINK_STATUS))return result;
    gl.deleteProgram(result);
    return null;
  }

  function painting(gl,canvas,scene){
    const pipeline=program(gl);
    if(!pipeline)return null;
    gl.useProgram(pipeline);
    const position=gl.getAttribLocation(pipeline,'position'),color=gl.getAttribLocation(pipeline,'color'),finish=gl.getAttribLocation(pipeline,'finish');
    const uniforms=Object.fromEntries(['eye','right','up','forward','projection','appearance','ceilingLight','shadowPass','floorBounds'].map(key=>[key,gl.getUniformLocation(pipeline,key)]));
    const light=[scene.center[0],(scene.height||scene.span)+120,scene.center[2]];
    function upload(mesh){
      const buffer=gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(mesh),gl.STATIC_DRAW);
      return {buffer,count:mesh.length/6};
    }
    const model=upload(scene.mesh), walls=scene.wallMeshes.map(w=>({...w,...upload(w.mesh)}));
    const fittings={buffer:gl.createBuffer(),count:0};
    const ranges=FC.drawing3dEquipment.batches(scene.marks,model.count);
    const textures=FC.drawing3dTextures.create(gl,pipeline,scene,ranges.solid);
    let vertices=scene.mesh;
    const finishBuffer=gl.createBuffer(),finishData=new Float32Array(model.count*4);
    // Finish channels: grain or negative pane type, emitter or negative light falloff, UV.
    for(const {start,end,grain,led,pane,lights,low,high} of scene.marks||[])for(let i=start/6;i<end/6;i++){
      if(lights){
        const [x,y,z]=scene.mesh.slice(i*6,i*6+3);
        if(y>=low&&y<=high&&finishData[i*4]>=0){
          const d=Math.min(...lights.map(p=>Math.hypot(p.x-x,p.y-z)));
          finishData[i*4+1]=-1/(1+d/235);
        }
        continue;
      }
      if(pane){
        const corner=[0,1,2,2,1,3][i-start/6];
        finishData.set([pane==='door'?-1:-2,0,corner%2,Math.floor(corner/2)],i*4);
        continue;
      }
      if(grain&&(finishData[i*4]<0||finishData[i*4+1]>0))continue;
      finishData[i*4]=Number(!!grain);
      if(led)finishData[i*4+1]=1;
      if(Array.isArray(grain)){
        const [x,y,z]=scene.mesh.slice(i*6,i*6+3);
        finishData[i*4+2]=(x*grain[0]+y*grain[1]+z*grain[2])*.001;
        finishData[i*4+3]=grain[1]?x*.001:(y+x*grain[2]-z*grain[0])*.001;
      }
    }
    gl.bindBuffer(gl.ARRAY_BUFFER,finishBuffer);gl.bufferData(gl.ARRAY_BUFFER,finishData,gl.STATIC_DRAW);
    gl.enable(gl.DEPTH_TEST);
    gl.enableVertexAttribArray(position);
    gl.enableVertexAttribArray(color);
    function bind({buffer}){
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.vertexAttribPointer(position,3,gl.FLOAT,false,24,0);
      gl.vertexAttribPointer(color,3,gl.FLOAT,false,24,12);
    }
    function glassPass(forward){
      if(!ranges.panes.length)return;
      // Re-evaluate the centres after moving a door. Opaque depth still occludes glass.
      for(const row of ranges.panes){
        const a=row.first*6,b=a+(row.count-1)*6;
        row.depth=forward[0]*(vertices[a]+vertices[b])+forward[1]*(vertices[a+1]+vertices[b+1])+forward[2]*(vertices[a+2]+vertices[b+2]);
      }
      ranges.panes.sort((a,b)=>b.depth-a.depth);
      bind(model);
      gl.enableVertexAttribArray(finish);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      for(const row of ranges.panes)gl.drawArrays(gl.TRIANGLES,row.first,row.count);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.disableVertexAttribArray(finish);
    }
    function draw({eye,right,up,forward,focal,aspect},style=0,textured=false){
      const near=Math.max(1,scene.span/400),far=scene.span*20;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clearColor(...(style===2?[.16,.19,.25,1]:[.94,.96,.96,1]));
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      for(const [name,value] of Object.entries({eye,right,up,forward}))gl.uniform3fv(uniforms[name],value);
      gl.uniform4f(uniforms.projection,focal/aspect,focal,(far+near)/(far-near),-2*far*near/(far-near));
      gl.uniform1f(uniforms.appearance,style);
      gl.uniform3fv(uniforms.ceilingLight,light);
      gl.uniform1f(uniforms.shadowPass,0);
      gl.bindBuffer(gl.ARRAY_BUFFER,finishBuffer);gl.enableVertexAttribArray(finish);gl.vertexAttribPointer(finish,4,gl.FLOAT,false,0,0);
      bind(model);
      textures.draw(textured);
      gl.disableVertexAttribArray(finish);gl.vertexAttrib4f(finish,0,0,0,0);
      if(scene.floor&&style!==2){
        gl.uniform4fv(uniforms.floorBounds,scene.floor.map(value=>value*.001));
        gl.uniform1f(uniforms.shadowPass,1);
        gl.drawArrays(gl.TRIANGLES,0,scene.contentsEnd/6);
        gl.uniform1f(uniforms.shadowPass,0);
      }
      for(const wall of walls)if(dot(sub(eye,wall.origin),wall.normal)>0){
        bind(wall);gl.drawArrays(gl.TRIANGLES,0,wall.count);
      }
      if(fittings.count){bind(fittings);gl.drawArrays(gl.TRIANGLES,0,fittings.count);}
      glassPass(forward);
    }
    return {draw,prepare:textures.prepare,replace(mesh){
      vertices=mesh;gl.bindBuffer(gl.ARRAY_BUFFER,model.buffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,new Float32Array(mesh));
      const extra=scene.fittings?.mesh;
      fittings.count=extra?.length/6||0;
      if(fittings.count){
        gl.bindBuffer(gl.ARRAY_BUFFER,fittings.buffer);
        gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(extra),gl.DYNAMIC_DRAW);
      }
    },dispose(){
      textures.dispose();
      for(const {buffer} of [model,fittings,...walls])gl.deleteBuffer(buffer);
      gl.deleteBuffer(finishBuffer);
      gl.deleteProgram(pipeline);
    }};
  }

  function mount(host,options,pose){
    const {node}=FC.drawingEditorControls;
    const section=node('section',{class:'drawing-3d','aria-label':'Podgląd 3D'});
    host.append(section);
    const note=text=>section.append(node('p',{class:'drawing-3d-message',role:'status'},text));
    if(!options.sample&&!options.studio&&!options.walls.length){
      note('Dodaj ścianę na rzucie, aby zobaczyć pomieszczenie w 3D.');
      return {dispose:()=>section.remove()};
    }
    const isolated=options.sample||options.studio;
    const canvas=node('canvas',{class:'drawing-3d-canvas',tabindex:'0','aria-label':isolated?'Model 3D elementu':'Model 3D pomieszczenia','aria-describedby':isolated?'cabinet-pattern-3d-help':'drawing-3d-help'});
    const gl=canvas.getContext('webgl',{alpha:false,antialias:true});
    const scene=gl&&(options.studio?FC.drawing3dScene.studioSample(options.studio,options.selectedPartId):
      options.sample?options.sample.fittingScene||FC.drawing3dScene.sample(options.sample):FC.drawing3dScene.build(options));
    let painter=gl&&painting(gl,canvas,scene);
    if(!painter){
      note(isolated?'Podgląd 3D wymaga WebGL. Możesz wrócić do widoku 2D.':'Podgląd 3D wymaga WebGL. Rzut z góry i widoki ścian są dostępne.');
      return {dispose:()=>section.remove()};
    }
    const tools=node('div',{class:'drawing-3d-controls','aria-label':'Sterowanie widokiem 3D'});
    const help=node('p',{id:canvas.getAttribute('aria-describedby'),class:isolated?'drawing-3d-help':'drawing-3d-help drawing-3d-help-sr'},instructions);
    const equipment=options.sample?.equipment;
    const samplePitch=equipment&&FC.drawing3dEquipment.onCounter(equipment) ? .65 :
      equipment?.includes('hood') ? -.26 : options.sample?.kind==='dishwasher' ? .10 : .25;
    const start=options.sample?{...defaults,pitch:samplePitch}:defaults;
    const reset=()=>{Object.assign(pose,start);frame();};
    Object.assign(pose,{...start,...pose});
    const makeButton=(label,action,ariaLabel=label)=>{
      const button=node('button',{type:'button','aria-label':ariaLabel},label);
      button.addEventListener('click',action);tools.append(button);return button;
    };
    makeButton('−',()=>zoom(.83),'Pomniejsz 3D');
    makeButton('+',()=>zoom(1.2),'Powiększ 3D');
    makeButton('Dopasuj',reset,'Dopasuj widok 3D');
    let stopOpening=()=>{};
    const panToggle=makeButton('Przesuń',()=>{
      const active=!panning();
      if(active)stopOpening();
      panToggle.setAttribute('aria-pressed',String(active));
    },'Tryb przesuwania 3D');
    const panning=()=>panToggle.getAttribute('aria-pressed')==='true';
    panToggle.setAttribute('aria-pressed','false');
    section.append(canvas,tools,help);
    let raf=0,style=0,capture=null,mode='',modeRevision=0,disposed=false,ar,motion,openMotion,model=scene.mesh;
    let textured=false,ready=false,unsubscribe,restoreTextures=()=>{};
    const fittingNote=node('p',{class:'drawing-3d-message',role:'status'});
    fittingNote.hidden=true;
    function replace(mesh){
      model=mesh;
      const message=scene.fittings?.unavailable?'Część okuć nie ma dostępnego podglądu.':
        scene.fittings?.approximate?'Uproszczony obrys cargo. Sprawdź dobór szuflad w wycenie.':'';
      if(fittingNote.textContent!==message){
        fittingNote.textContent=message;
        fittingNote.hidden=!message;
      }
      painter?.replace(mesh);
      frame();
    }
    if(!isolated){
      const optionsBox=node('div',{class:'drawing-3d-special'});optionsBox.hidden=true;section.append(optionsBox);
      const toggleOpening=scene.motions.length?makeButton('Otwieranie',()=>setMode(mode==='opening'?'':'opening')):null;
      const togglePresent=makeButton('Wizualizacja',()=>setMode(mode==='present'?'':'present'));
      const percent=node('input',{type:'number',min:0,max:100,step:1,value:100,inputmode:'numeric','aria-label':'Otwarcie frontów w procentach'});
      const opening=node('label',{class:'drawing-3d-opening',hidden:''});
      opening.append(percent,node('span',{'aria-hidden':'true'},'%'));
      if(scene.motions.length)section.append(opening);
      if(scene.motions.length)section.append(fittingNote);
      openMotion=(api,hit)=>{
        motion??=api.controls(scene,options,replace,percent);
        motion.toggleHit(hit.item,hit.offset);
      };
      stopOpening=()=>{if(mode==='opening')setMode('');};
      const texture=node('button',{type:'button','aria-pressed':'false'},'Teksturowany');
      const drive=node('button',{type:'button'},'Połącz Dysk Google');
      const library=node('button',{type:'button'},'Wczytaj próbnik');
      const file=node('input',{type:'file',accept:'.html,text/html','aria-label':'Próbnik offline.html'});
      const status=node('p',{role:'status'},'Kolor i faktura poglądowe.');
      const screenshot=node('button',{type:'button'},'Zapisz obraz');
      let busy=false,pending=false,nightActive=false,summary='';
      function refresh(){
        texture.setAttribute('aria-pressed',String(textured));
        library.hidden=!textured;
        const sync=FC.decorDrive?.status();
        drive.hidden=!textured||!sync;
        drive.disabled=busy||!!sync?.busy;
        drive.textContent=sync?.message?.startsWith('Próbnik aktualny')?'Sprawdź aktualizacje':'Połącz Dysk Google';
        library.disabled=busy||!!sync?.busy;
        screenshot.disabled=textured&&busy;
        status.textContent=!textured?'Kolor i faktura poglądowe.':busy?'Wczytywanie dekorów…':summary+(sync?.message||'');
        frame();
      }
      async function loadTextures(chosen){
        const target=painter;
        if(!target||disposed)return;
        busy=true;refresh();
        try{
          const saved=chosen?await FC.drawing3dDecor.install(chosen):true;
          if(target!==painter||disposed)return;
          const result=await target.prepare();
          if(!result||target!==painter||disposed)return;
          ready=true;
          const {total,photos,missing,scans,estimated,unknown}=result;
          summary=total?'Próbki '+photos+'/'+total+'. ':'Brak dopasowanych dekorów. ';
          if(scans)summary+='EGGER 1:1 przy założeniu 1300 × 2800 mm ('+scans+'). ';
          if(estimated)summary+='Skala orientacyjna ('+estimated+'). ';
          if(unknown&&total)summary+='Pozostałe elementy w kolorach projektu. ';
          if(missing&&!FC.decorDrive?.status())summary+='Wzory zastępcze ('+missing+'). Wczytaj plik „Próbnik offline.html”. ';
          if(missing&&FC.decorDrive?.status())summary+='Wzory zastępcze ('+missing+'). ';
          if(!saved)summary+='Próbnik dostępny tylko do zamknięcia strony.';
        }catch(error){
          summary=chosen?'Nie udało się wczytać próbnika. Wybierz oryginalny plik „Próbnik offline.html”.':
            'Nie udało się przygotować tekstur. Dostępny jest standardowy widok.';
        }finally{
          if(!disposed&&target===painter){
            busy=false;refresh();
            if(pending){pending=false;restoreTextures();}
          }
        }
      }
      restoreTextures=()=>{ready=false;busy=false;if(textured)void loadTextures();};
      texture.onclick=()=>{
        textured=!textured;
        if(textured&&!ready&&!busy)void loadTextures();
        else refresh();
      };
      unsubscribe=FC.decorDrive?.subscribe(updated=>{
        if(disposed)return;
        if(updated){
          if(busy)pending=true;
          else restoreTextures();
        }
        refresh();
      });
      drive.onclick=()=>void FC.decorDrive.connect();
      library.onclick=()=>file.click();
      file.onchange=()=>{
        const chosen=file.files[0];file.value='';
        if(chosen&&!busy)void loadTextures(chosen);
      };
      function setMode(next){
        if(mode==='opening'&&next!=='opening'&&!(textured&&next==='present'))motion?.reset();
        mode=next;modeRevision++;
        const openingActive=mode==='opening',present=mode==='present';
        if(openingActive)panToggle.setAttribute('aria-pressed','false');
        toggleOpening?.setAttribute('aria-pressed',String(openingActive));
        if(!present&&!openingActive&&!textured){nightActive=false;motion?.reset();}
        togglePresent.setAttribute('aria-pressed',String(present));style=present||textured?(nightActive?2:1):0;frame();
        opening.hidden=!openingActive;
        optionsBox.replaceChildren();optionsBox.hidden=!present;if(!present)return;
        const night=node('button',{type:'button','aria-pressed':String(nightActive)},'Tryb nocny');
        night.onclick=()=>{nightActive=!nightActive;style=nightActive?2:1;night.setAttribute('aria-pressed',String(nightActive));frame();};
        screenshot.onclick=()=>{capture=()=>canvas.toBlob(blob=>{
          if(!blob)return;
          const link=node('a',{download:'Meble-App-wizualizacja.png',href:URL.createObjectURL(blob)});link.click();root.setTimeout(()=>URL.revokeObjectURL(link.href),1000);
        },'image/png');frame();};
        optionsBox.append(texture,night,screenshot,drive,library,status);
        refresh();
        void FC.designTools.prepare('ar').then(api=>{
          if(mode!=='present'||disposed)return;
          ar??=api.create(scene);
          optionsBox.append(ar.controls());
        }).catch(()=>{});
      }
      toggleOpening?.setAttribute('aria-pressed','false');
      togglePresent.setAttribute('aria-pressed','false');
    }
    const focal=1.8;
    const basis=()=>{
      const sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw),sp=Math.sin(pose.pitch),cp=Math.cos(pose.pitch);
      return {right:[cos,0,-sin],up:[-sin*sp,cp,-cos*sp],forward:[-sin*cp,-sp,-cos*cp]};
    };
    const camera=aspect=>{
      const vectors=basis(),distance=scene.span*1.14/(Math.min(1,aspect)*pose.zoom);
      return {...vectors,eye:add(add(scene.center,pose.offset),vectors.forward.map(n=>-n*distance)),focal,aspect};
    };
    function frame(){
      if(raf)return;
      raf=root.requestAnimationFrame(()=>{
        raf=0;
        const ratio=Math.min(2,root.devicePixelRatio||1),width=Math.round(canvas.clientWidth*ratio),height=Math.round(canvas.clientHeight*ratio);
        if(!painter||!width||!height)return;
        if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
        painter.draw(camera(width/height),style,textured&&ready);
        if(capture){const finish=capture;capture=null;finish();}
      });
    }
    function zoom(amount){pose.zoom=clamp(pose.zoom*amount,.45,4);frame();}
    function turn(x,y){pose.yaw-=x*.008;pose.pitch=clamp(pose.pitch+y*.008,options.sample?-1.42:.06,1.52);frame();}
    function pan(x,y){
      const {right,up}=basis(),factor=scene.span/(Math.min(canvas.clientHeight,canvas.clientWidth)*pose.zoom);
      pose.offset=pose.offset.map((n,i)=>n+(-x*right[i]+y*up[i])*factor);
      frame();
    }
    function pinch([a,b]){return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)};}
    function selectAt(event){
      const rect=canvas.getBoundingClientRect();
      if(!rect.width||!rect.height)return;
      const aspect=rect.width/rect.height,{eye,right,up,forward}=camera(aspect);
      const x=((event.clientX-rect.x)/rect.width*2-1)*aspect/focal,y=(1-(event.clientY-rect.y)/rect.height*2)/focal;
      const direction=forward.map((n,i)=>n+x*right[i]+y*up[i]);
      if(options.onSelect){
        const {offset}=rayHit(scene.mesh,eye,direction);
        const part=scene.ranges?.find(({start,end})=>offset>=start&&offset<end);
        if(part)options.onSelect(part.id);
        return;
      }
      if(!openMotion||panning()||event.shiftKey||mode!=='opening')return;
      const hit=pickRoom(scene,model,eye,direction);
      if(!hit||!scene.motions.some(row=>row.item===hit.item))return;
      if(motion){motion.toggleHit(hit.item,hit.offset);return;}
      const revision=modeRevision;
      void FC.designTools.prepare('motion').then(api=>{
        if(!disposed&&modeRevision===revision)openMotion(api,hit);
      }).catch(()=>{});
    }
    const pointers=new Map();
    let press;
    canvas.addEventListener('pointerdown',event=>{
      if(event.button!==0&&event.button!==2)return;
      pointers.set(event.pointerId,{x:event.clientX,y:event.clientY});
      press=pointers.size===1&&event.button===0?{id:event.pointerId,x:event.clientX,y:event.clientY}:null;
      canvas.setPointerCapture(event.pointerId);
    });
    canvas.addEventListener('pointermove',event=>{
      const point=pointers.get(event.pointerId);
      if(!point)return;
      const next={x:event.clientX,y:event.clientY}, before=[...pointers.values()];
      if(press&&Math.hypot(next.x-press.x,next.y-press.y)>=4)press=null;
      pointers.set(event.pointerId,next);
      if(before.length>=2){
        const a=pinch(before),b=pinch([...pointers.values()]);
        if(a.d>0&&b.d>0)zoom(b.d/a.d);
        pan(b.x-a.x,b.y-a.y);
      }else if(panning()||event.shiftKey||event.buttons===2)pan(next.x-point.x,next.y-point.y);
      else turn(next.x-point.x,next.y-point.y);
    });
    for(const kind of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(kind,event=>{
      if(kind==='pointerup'&&press?.id===event.pointerId)selectAt(event);
      if(press?.id===event.pointerId)press=null;
      pointers.delete(event.pointerId);
    });
    canvas.addEventListener('contextmenu',event=>event.preventDefault());
    canvas.addEventListener('wheel',event=>{event.preventDefault();zoom(Math.exp(clamp(-event.deltaY,-180,180)*.002));},{passive:false});
    canvas.addEventListener('keydown',event=>{
      const directions={ArrowLeft:[-24,0],ArrowRight:[24,0],ArrowUp:[0,-24],ArrowDown:[0,24]};
      if(directions[event.key])(event.shiftKey||panning()?pan:turn)(...directions[event.key]);
      else if(event.key==='+'||event.key==='=')zoom(1.2);
      else if(event.key==='-')zoom(.83);
      else if(event.key==='Home')reset();
      else return;
      event.preventDefault();
    });
    canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();painter=null;help.classList.remove('drawing-3d-help-sr');help.textContent='Wstrzymano podgląd 3D. Poczekaj na wznowienie lub wróć na rzut.';});
    canvas.addEventListener('webglcontextrestored',()=>{
      if(!section.isConnected)return;
      painter=painting(gl,canvas,scene);
      if(painter){help.classList.toggle('drawing-3d-help-sr',!isolated);help.textContent=instructions;restoreTextures();replace(model);}
    });
    const observer=new ResizeObserver(frame);
    observer.observe(canvas);
    frame();
    return {snapshot(){
      if(disposed||!painter)return '';
      canvas.width=1000;canvas.height=620;
      painter.draw(camera(1000/620),style,textured&&ready);
      return canvas.toDataURL('image/jpeg',.91);
    },dispose(){
      disposed=true;unsubscribe?.();ar?.dispose();motion?.dispose?.();
      observer.disconnect();root.cancelAnimationFrame(raf);
      painter?.dispose();section.remove();
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }};
  }

  FC.drawing3dPreview={mount};
})(window);
