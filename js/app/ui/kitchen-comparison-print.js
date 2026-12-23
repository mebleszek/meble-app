(function(FC){
  'use strict';
  async function picture(roomId,room,walls){
    await FC.presentationFeatures?.prepare();
    const host=document.createElement('div');
    host.style.cssText='position:fixed;left:-2000px;top:0;width:1000px;height:620px';
    document.body.append(host);
    let viewer;
    try{
      viewer=FC.drawing3dPreview.mount(host,{room,roomId,walls,items:FC.drawingCanvas.itemsForRoom(room,walls),
        obstacles:FC.drawingGeometry.obstacles(room.drawing2d,walls),surfaces:room.drawing2d.surfaces,kitchen:true},{});
      return viewer?.snapshot?.();
    }finally{viewer?.dispose();host.remove();}
  }
  async function open({rows,walls,roomId,room,preview,check}){
    const win=window.open('','_blank');
    if(!win)throw Error('Zezwól na otwieranie okna z wydrukiem.');
    win.opener=null;
    const doc=win.document;
    doc.title='Kuchnia — porównanie propozycji';
    function write(parent,tag,value){
      const el=doc.createElement(tag);if(value)el.textContent=value;
      parent.append(el);return el;
    }
    write(doc.head,'style','@page{size:A4;margin:13mm}body{font:11pt/1.35 Arial;color:#243942}section+section{break-before:page}h2{color:#075953}svg,img{width:100%;height:72mm;object-fit:contain;display:block;margin:auto}h1{font-size:20pt}p{margin:8px 0}');
    const status=write(doc.body,'p','Przygotowuję porównanie…');
    try{
      const company=FC.companyProfile?.read?.().company;
      for(const row of rows){
        check();
        if(win.closed)return;
        const s=row.entry.summary,page=write(doc.body,'section');
        write(page,'strong',[company?.name,company?.phone,new Date().toLocaleDateString('pl-PL')].filter(Boolean).join(' · '));
        write(page,'h1','Kuchnia · '+s.title);
        write(page,'h2',row.total?FC.layoutOptions.money(row.total)+' brutto · szacunek':'Wycena wymaga uzupełnienia');
        write(page,'p',walls.map(w=>FC.drawingGeometry.wallName(w)+' '+w.length+' mm').join(' · '));
        write(page,'p','Szafki dolne '+s.lower+' · górne '+s.upper+' · szufladowe '+s.drawerCount);
        for(const text of row.entry.notes.filter(t=>/^(Korpus|Zmywarka)/.test(t)))write(page,'p',text);
        write(page,'p',s.extras.join(' · '));
        const svg=doc.importNode(preview(room,walls,row.entry),true);page.append(svg);
        try{
          const source=await picture(roomId,row.current,walls);
          if(source){const image=write(page,'img');image.src=source;await image.decode();}
          else write(page,'p','Podgląd 3D niedostępny.');
        }catch{write(page,'p','Podgląd 3D niedostępny.');}
        if(s.alerts.length)write(page,'p',s.alerts.join(' '));
        write(page,'small','Wycena wstępna. Ostateczna cena po pomiarze i potwierdzeniu zakresu oraz dostępności materiałów.');
      }
      check();status.remove();win.focus();win.print();
    }catch(error){if(!win.closed)win.close();throw error;}
  }
  FC.kitchenComparisonPrint={open};
})(window.FC);
