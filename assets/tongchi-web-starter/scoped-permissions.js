// Preview data only. Unknown systems and menus get no implicit permissions.
const fixtures = new Map([
 ['EIAM:/users',['查看用户','维护用户','导出用户']],
 ['TMS:/tms/shipments',['查看运单','编辑运单','导出运单']],
 ['TMS:/shipments',['查看运单','编辑运单','导出运单']]
]);
export function candidates(systems,row){
 const owner=systems.find(s=>s.id===row.system);
 if(!owner||row.kind!=='菜单')return [];
 const scope=owner.code.toUpperCase()+':'+row.route;
 const titles=owner.permissions?.[row.route]??fixtures.get(scope)??[];
 return titles.map((title,i)=>({
  key:JSON.stringify([owner.id,scope,row.id,title]),title,code:String(i+1).padStart(6,'0')
 }));
}
export function validPoints(systems,row){
 const saved=new Set(row.points||[]);
 return candidates(systems,row).filter(p=>saved.has(p.key)||
  (row.system==='eiam'&&row.id==='eiam:users'&&row.route==='/users'&&saved.has(p.title))).map(p=>p.key);
}
