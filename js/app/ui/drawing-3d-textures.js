(function(root){
  'use strict';
  const FC=root.FC=root.FC||{};
  // POT textures allow mipmaps and mirrored wrapping in WebGL 1. Physical scale
  // is carried by UV coordinates, independently of this GPU resolution.
  function pixels(desc,image,limit){
    const canvas=root.document.createElement('canvas');
    const horizontal=desc.w>desc.h,ratio=Math.min(desc.w,desc.h)/Math.max(desc.w,desc.h);
    const long=image?limit:desc.kind==='solid'?1:256;
    const short=Math.max(1,2**Math.round(Math.log2(long*ratio)));
    canvas.width=horizontal?long:short;
    canvas.height=horizontal?short:long;
    const ctx=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
    if(image){
      if(desc.scale==='crop'){
        // Extract only the top plane from oblique worktop samples, excluding chipboard.
        ctx.setTransform(w/.65, .34*h/.10, 0,h/.10,-.08*w/.65,-.31*h/.10);
        ctx.drawImage(image,0,0,1,1);
      }else ctx.drawImage(image,0,0,w,h);
      return canvas;
    }
    const rgb=desc.color.match(/../g).map(hex=>parseInt(hex,16));
    const data=ctx.createImageData(w,h);
    let seed=parseInt(desc.color,16)+1;
    const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296-.5);
    const sin=Math.sin;
    for(let i=0;i<w*h;i++){
      const u=(i%w)/w,v=Math.floor(i/w)/h;
      const x=desc.alongX?v:u,y=desc.alongX?u:v;
      const ring=x*57+sin(7*y+sin(15*x))*.35+sin(x*14+y*2)*2.2;
      const vein=sin(x*12+sin(y*11)*.4+y*4)+sin(y*19+x*28)*.14;
      const k=desc.kind==='wood'?sin(ring*6.28)*5+sin(ring*.64)*9+sin(ring*2.7)*3+noise()*10:
        desc.kind==='stone'?vein*5+noise()*11-17*Math.exp(-Math.abs(vein)*36):0;
      for(let j=0;j<3;j++)data.data[4*i+j]=rgb[j]+k;
      data.data[4*i+3]=255;
    }
    ctx.putImageData(data,0,0);
    return canvas;
  }

  function batches(solid,groups){
    const result=[];
    let i=0;
    for(const range of solid){
      let start=range.first;
      const end=start+range.count;
      while(i<groups.length&&groups[i].first<end){
        const row=groups[i++];
        if(row.first<start||row.first+row.count>end)throw Error('TEXTURE_RANGE_INVALID');
        if(start<row.first)result.push({first:start,count:row.first-start});
        result.push(row);
        start=row.first+row.count;
      }
      if(start<end)result.push({first:start,count:end-start});
    }
    return result;
  }

  function create(gl,program,scene,solid){
    const attr=gl.getAttribLocation(program,'boardUV'),enabled=gl.getUniformLocation(program,'useBoard');
    const buffers=new Map();
    const neutral=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,neutral);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));
    gl.uniform1i(gl.getUniformLocation(program,'boardImage'),0);
    let uv,plan,ranges,revision=0;
    function put(key,canvas){
      let tex=buffers.get(key);
      if(!tex){tex=gl.createTexture();buffers.set(key,tex);}
      const target=gl.TEXTURE_2D;
      gl.bindTexture(target,tex);
      gl.texImage2D(target,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,canvas);
      gl.texParameteri(target,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(target,gl.TEXTURE_WRAP_S,gl.MIRRORED_REPEAT);
      gl.texParameteri(target,gl.TEXTURE_WRAP_T,gl.MIRRORED_REPEAT);
      gl.generateMipmap(target);
      gl.bindTexture(target,neutral);
    }
    async function prepare(){
      const id=++revision,api=FC.drawing3dDecor;
      if(!plan){
        plan=FC.drawing3dBoards.plan(scene);
        ranges=batches(solid,plan.groups);
        uv=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,uv);
        gl.bufferData(gl.ARRAY_BUFFER,plan.uv,gl.STATIC_DRAW);
      }
      const book=await api.open();
      const limit=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),plan.used.size>30?256:plan.used.size>9?512:1024);
      const info={photos:0,scans:0,estimated:0,missing:0,unknown:plan.unknown,total:plan.used.size};
      for(const [key,desc] of plan.used){
        if(id!==revision)return;
        let image=null;
        try{
          const blob=await api.photo(desc,book);
          if(blob&&id===revision)image=await root.createImageBitmap(blob);
        }catch(_){ /* A missing scan uses its measured colour and a generated pattern. */ }
        try{
          if(id!==revision)return;
          put(key,pixels(desc,image,limit));
          if(image){
            info.photos++;
            if(desc.scale==='scan')info.scans++;
            else info.estimated++;
          }else if(desc.scale==='solid')info.photos++;
          else info.missing++;
        }finally{image?.close();}
      }
      return info;
    }
    function draw(active){
      if(!active||!ranges){
        for(const row of solid)gl.drawArrays(gl.TRIANGLES,row.first,row.count);
        return;
      }
      gl.bindBuffer(gl.ARRAY_BUFFER,uv);
      gl.enableVertexAttribArray(attr);
      gl.vertexAttribPointer(attr,3,gl.FLOAT,false,0,0);
      for(const row of ranges){
        const texture=buffers.get(row.key);
        gl.uniform1f(enabled,texture?1:0);
        gl.bindTexture(gl.TEXTURE_2D,texture||neutral);
        gl.drawArrays(gl.TRIANGLES,row.first,row.count);
      }
      gl.disableVertexAttribArray(attr);
      gl.uniform1f(enabled,0);
      gl.bindTexture(gl.TEXTURE_2D,neutral);
    }
    function dispose(){
      revision++;
      if(uv)gl.deleteBuffer(uv);
      for(const tex of buffers.values())gl.deleteTexture(tex);
      gl.deleteTexture(neutral);
    }
    return {draw,prepare,dispose};
  }
  FC.drawing3dTextures={create,batches};
})(window);
