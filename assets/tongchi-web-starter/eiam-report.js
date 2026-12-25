export const permissionByRole={
 '采购审批':'审批采购单',
 '采购申请':'创建采购单',
 '用户查看':'查看用户资料'
};

export function exportScope(rows,selection){
 const selected=new Set(selection);
 const eligible=selected.size?rows.filter(row=>selected.has(row.id)):rows;
 return {rows:eligible.slice(0,60000),overLimit:eligible.length>60000};
}

export function permissionReport(view,users){
 const unique=values=>[...new Set(values)].join('、');
 if(view==='用户')return users.map(({user,assignments})=>({
  id:user,subject:user,roles:unique(assignments.map(entry=>entry.role)),
  permissions:unique(assignments.flatMap(entry=>entry.permissions))
 }));
 const index=new Map();
 for(const {user,assignments} of users){
  for(const entry of assignments){
   for(const permission of entry.permissions){
    const subject=view==='角色'?entry.role:permission;
    if(!index.has(subject))index.set(subject,{roles:[],permissions:[],users:[]});
    const item=index.get(subject);
    item.roles.push(entry.role);
    item.permissions.push(permission);
    item.users.push(user);
   }
  }
 }
 return [...index].map(([subject,item])=>({
  id:subject,subject,roles:unique(item.roles),permissions:unique(item.permissions),
  users:unique(item.users),system:'EIAM 身份权限'
 }));
}

export function filterAudit(rows,criteria){
 const {area,actor,actions,dates}=criteria;
 return rows.filter(row=>{
  const time=Date.parse(row.time);
  return (!area||row.area.includes(area))&&(!actor||row.actor.includes(actor))&&
   (!actions?.length||actions.includes(row.action))&&(!dates||time>=dates[0]&&time<=dates[1]);
 });
}

export function effectiveAssignments(direct,groupMembership,publishedRecords,identity){
 const inherited=Object.entries(groupMembership).filter(([,ids])=>ids.includes(identity.id))
  .map(([group])=>({role:group,source:'用户组'}));
 const fromPosition=(identity.positions||(identity.position?[identity.position]:[])).map(role=>({role,source:'职位'}));
 const assignments=[...new Set(direct)].map(role=>({role,source:'直接授权'}));
 for(const entry of [...inherited,...fromPosition]){
  if(!assignments.some(item=>item.role===entry.role))assignments.push(entry);
 }
 return assignments.map(entry=>({...entry,permissions:[...new Set([
  permissionByRole[entry.role],
  ...publishedRecords.filter(record=>record.state==='已发布')
   .flatMap(record=>(record.points||[]).filter(point=>point.roles?.includes(entry.role)).map(point=>point.label))
 ].filter(Boolean))]}));
}
