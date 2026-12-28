import {permissionByRole} from './eiam-report';
const hour=3600000;

export function sessionExpiry(time,remember){
 const local=new Date(time+8*hour);
 const atTwo=Date.UTC(local.getUTCFullYear(),local.getUTCMonth(),local.getUTCDate(),2)-8*hour;
 if(remember)return atTwo+8*24*hour;
 return atTwo+(time<atTwo?1:2)*24*hour;
}

export function syncPositions(state,positions,time){
 const previous=new Map(state.positionRoles.map(role=>[role.name,role]));
 const active=new Set(Object.values(positions).flat().filter(Boolean));
 for(const name of active)previous.set(name,{name,removedAt:null});
 for(const [name,role] of previous)if(!active.has(name)){
  const removedAt=role.removedAt??time;
  if(time-removedAt>=30*24*hour)previous.delete(name);
  else previous.set(name,{name,removedAt});
 }
 return {...state,positions,positionRoles:[...previous.values()]};
}

export function rescanRoleAlerts(state,rules,time,accounts={},permissionNames=r=>[permissionByRole[r]]){
 const alerts=new Map(state.alerts.map(alert=>[alert.id,alert]));
 for(const rule of rules){
  const subjects=Object.entries(state.grants).filter(([name,assigned])=>accounts[name]!=='注销'&&rule.pair.every(role=>(rule.points?assigned.flatMap(permissionNames):assigned).includes(role))).map(([name])=>name);
  const previous=alerts.get(rule.id);
  if(!subjects.length&&!previous)continue;
  const unchanged=previous&&previous.pair.every(role=>rule.pair.includes(role))&&subjects.join()===previous.subjects.join();
  alerts.set(rule.id,{...rule,subjects,status:subjects.length?'待处理':'已处理',time:unchanged?previous.time:time});
 }
 return {...state,alerts:[...alerts.values()]};
}

export function changeAccountState(state,user,status,time,source='EIAM'){
 const previous=state.accounts[user];
 if(!previous||previous==='注销'||previous===status)return state;
 const sessions={...state.sessions};
 if(status!=='正常')delete sessions[user];
 const next={...state,sessions,accounts:{...state.accounts,[user]:status}};
 const updated=status==='注销'?syncPositions(next,{...state.positions,[user]:[]},time):next;
 return {...updated,accountAudit:[
  {id:source+':'+user+':'+time,user,source,before:previous,after:status,time},
  ...(state.accountAudit||[])
 ]};
}

export function syncMisDeparture(state,event){
 if(event.userCategory!=='已注销'||event.category!=='0503注销')return state;
 return changeAccountState(state,event.user,'注销',event.time,'MIS');
}
