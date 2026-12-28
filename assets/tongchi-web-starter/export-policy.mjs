// Apply the business limit only after filtering and selection.
export function exportScope(rows,selection=[],limit=Infinity){
 if(limit!==Infinity&&(!Number.isSafeInteger(limit)||limit<1))throw RangeError('导出上限必须为正整数');
 const selected=new Set(selection);
 const eligible=selected.size?rows.filter(row=>selected.has(row.id)):rows;
 return {rows:eligible.slice(0,limit),overLimit:eligible.length>limit};
}
export function fileName(name,date=new Date()){
 const pad=n=>String(n).padStart(2,'0');
 const stamp=date.getFullYear()+pad(date.getMonth()+1)+pad(date.getDate())+'_'+pad(date.getHours())+pad(date.getMinutes())+pad(date.getSeconds());
 return name.replace(/(\.[^.]+)?$/,(_,ext)=>'_'+stamp+(ext||''));
}
export function visibleJobs(history,source,term='',now=Date.now()){
 return history.filter(j=>!j.expired&&!(j.expiresAt<=now)&&(!source||j.spec.system===source)&&j.name.includes(term.trim()));
}
