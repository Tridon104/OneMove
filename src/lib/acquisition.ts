export type Count={cohort:string;source:string;event:string;n:number};
export function acquisition(data:Count[],today:string){
  const rows=new Map<string,Record<string,number>>();
  const totals:Record<string,number>={};
  for(const item of data){
    const id=item.cohort+" · "+item.source;
    const row=rows.get(id)??{};
    row[item.event]=item.n;
    rows.set(id,row);
    totals[item.event]=(totals[item.event]??0)+item.n;
  }
  const returns=[1,7,30].map(day=>{
    let eligible=0,opens=0,plays=0,pending=0,dailyEligible=0,finishes=0;
    for(const [id,row] of rows){
      const age=(Date.parse(today)-Date.parse(id.slice(0,10)))/86400000;
      // Wait until the whole target UTC day is over.
      if(age<=day){pending+=row.completedFirst??0;continue;}
      eligible+=row.completedFirst??0;
      opens+=row["completedD"+day]??0;
      dailyEligible+=row.dailyCohort??0;
      finishes+=row["dailyCompletedD"+day]??0;
      plays+=row["playedD"+day]??0;
    }
    return {day,eligible,opens,plays,pending,dailyEligible,finishes};
  });
  return {rows,totals,returns};
}
