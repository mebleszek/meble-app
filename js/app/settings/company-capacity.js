(function(){
  'use strict';
  function simulateCapacity({workers,jobs,crewSize=2,days=20,stations=1,machineHours=8,assemblyTeams=1,assemblyHours=8}){
    const valid=n=>Number.isFinite(n)&&n>=0;
    if(!Number.isInteger(crewSize)||crewSize<1||!Number.isInteger(days)||days<1||days>31||
      ![stations,assemblyTeams].every(n=>Number.isInteger(n)&&n>=0)||![machineHours,assemblyHours].every(valid)||
      workers.some(w=>!valid(w.hours)||!valid(w.productivity))||
      jobs.some(j=>![j.workshop,j.assembly,j.net,j.purchases,j.availableDay??0].every(valid)))throw Error('FINANCE_CAPACITY_INVALID');
    const orders=jobs.map(job=>({...job,availableDay:job.availableDay??0,workshopLeft:job.workshop,assemblyLeft:job.assembly,packed:job.workshop===0,done:false}));
    let workshop=0,mounting=0,daysWithOverlap=0;
    for(let day=0;day<days;day++){
      // All resources share one clock. A site has one crew at a time and
      // a worker cannot run a machine while installing a different order.
      const available=workers.map(worker=>({...worker,until:worker.hours/days}));
      const ready=orders.filter(order=>!order.done&&order.availableDay<=day);
      const sites=ready.filter(order=>order.packed);
      const production=ready.filter(order=>!order.packed);
      let site=0,shop=0,now=0,parallel=false;
      for(const order of sites)if(order.assemblyLeft<=1e-8)order.done=true;
      while(now<Math.max(machineHours,assemblyHours)-1e-8){
        const free=available.filter(w=>w.until>now+1e-8&&w.productivity>0);
        const assignments=[];
        const chosen=new Set();
        if(now<assemblyHours-1e-8&&assemblyTeams>0){
          const fit=free.filter(w=>w.assembly).sort((a,b)=>Number(a.workshop)-Number(b.workshop)||b.until-a.until);
          for(const order of sites){
            if(order.done)continue;
            if(assignments.length>=assemblyTeams||fit.length<crewSize)break;
            const crew=fit.splice(0,crewSize);
            crew.forEach(w=>chosen.add(w));
            assignments.push({order,crew,speed:Math.min(...crew.map(w=>w.productivity))});
          }
        }
        const producers=now<machineHours-1e-8?free.filter(w=>w.workshop&&!chosen.has(w))
          .sort((a,b)=>b.productivity-a.productivity).slice(0,stations):[];
        const next=production.find(order=>!order.packed);
        const speed=next?producers.reduce((sum,w)=>sum+w.productivity,0):0;
        if(!assignments.length&&!speed)break;
        let step=Infinity;
        for(const task of assignments)step=Math.min(step,assemblyHours-now,task.order.assemblyLeft/task.speed,...task.crew.map(w=>w.until-now));
        if(speed)step=Math.min(step,machineHours-now,next.workshopLeft/speed,...producers.map(w=>w.until-now));
        if(!(step>0&&Number.isFinite(step)))throw Error('FINANCE_CAPACITY_INVALID');
        for(const task of assignments){
          task.order.assemblyLeft-=task.speed*step;
          if(task.order.assemblyLeft<=1e-8)task.order.done=true;
        }
        site+=step*assignments.length;
        if(speed){
          next.workshopLeft-=speed*step;shop+=step*producers.length;
          if(assignments.length)parallel=true;
          if(next.workshopLeft<=1e-8){next.packed=true;next.done=next.assemblyLeft===0;}
        }
        now+=step;
      }
      workshop+=shop;mounting+=site;if(parallel)daysWithOverlap++;
    }
    const finished=orders.filter(order=>order.done),remaining=orders.filter(order=>!order.done);
    return {finished:finished.length,queued:remaining.length,workshop,mounting,daysWithOverlap,
      revenue:finished.reduce((sum,order)=>sum+order.net,0),directPurchases:finished.reduce((sum,order)=>sum+order.purchases,0),
      bottleneck:!remaining.length?'popyt':remaining.every(order=>order.availableDay>=days)?'termin materiałów':
        remaining.some(order=>order.packed)?'montaż':'warsztat / stanowiska'};
  }
  window.FC.companyFinance.simulateCapacity=simulateCapacity;
})();
