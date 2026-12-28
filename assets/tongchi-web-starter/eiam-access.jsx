import {exportScope} from './export-policy.mjs';
import StandardTable from './standard-table';
import {rescanRoleAlerts} from './eiam-lifecycle';
import {permissionByRole,effectiveAssignments,filterAudit,permissionReport} from './eiam-report';
import QueryForm from './query-form';
import dayjs from 'dayjs';
import React,{useState} from 'react';
import {Button,DatePicker,Form,Input,Select,Space,Tag,message,Modal} from 'antd';
import FormDialog from './shared-form-dialog';
import ListAction from './list-action';
import {ListToolbar} from './table-tools';

const storageKey='tc:eiam:access';
import {pointSeed} from './eiam-maintain';
const users=['林晓','陆晨','周宁'];
const options=values=>values.map(value=>({value}));
const initial={grants:{林晓:['采购申请','采购审批']},rules:[],alerts:[],logs:[]};
const pairMatches=(assigned,pair)=>pair.every(role=>assigned.includes(role));
const label={roles:'角色管理',rules:'互斥管理',alerts:'冲突告警',logs:'操作日志',reports:'权限报表'};
const severity={待处理:'warning',已处理:'success'};

export default function EiamAccess({route,onExport,openRoute}){
 const [pointMode,mode]=useState(false);
 const [data,setData]=useState(()=>JSON.parse(localStorage.getItem(storageKey)||'null')||initial);
 const [customMode,setCustomMode]=useState(false);
 const definitions=data.definitions||[];
 const valid=definitions.filter(x=>x.enabled&&(!x.until||Date.parse(x.until)>Date.now()));
 const pointList=JSON.parse(localStorage.getItem('tc:eiam:points')||'null')||pointSeed;
 const custom=Object.fromEntries(valid.map(r=>[r.name,pointList.filter(p=>r.points.includes(p.code)).map(p=>p.name)]));
 const roles=[...Object.keys(permissionByRole),...Object.keys(custom)];
 const availablePermissions=[...new Set([...Object.values(permissionByRole),...Object.values(custom).flat()])];
 const permissionNames=r=>[permissionByRole[r],...(custom[r]||[])].filter(Boolean);
 const [form]=Form.useForm(),[query]=Form.useForm();
 const [criteria,filter]=useState({}),[perspective,setPerspective]=useState('用户');
 const [editing,edit]=useState(null);
 const [prompt,setPrompt]=useState(false);
 const [keyword,search]=useState('');
 const [selected,select]=useState([]);
 const actor=sessionStorage.getItem('tc:eiam:role')||'演示管理员';
 const admin=actor==='演示管理员';
 function save(next,action,target,before,after){
  const log={id:crypto.randomUUID(),time:new Date().toISOString(),actor,area:label[route],action,target,before,after};
  const updated={...next,logs:[log,...next.logs]};
  localStorage.setItem(storageKey,JSON.stringify(updated));
  setData(updated);
 }
 function scan(next,rules=next.rules){
  return rescanRoleAlerts(next,rules,new Date().toISOString(),JSON.parse(localStorage.getItem('tc:eiam:lifecycle')||'null')?.accounts,permissionNames);
 }
 function grant(user,assigned){
  if(!admin)return;
  if(JSON.parse(localStorage.getItem('tc:eiam:lifecycle')||'null')?.accounts[user]==='注销'){
   message.error('注销账号不可授权');return;
  }
  if(data.rules.some(rule=>pairMatches(rule.points?assigned.flatMap(permissionNames):assigned,rule.pair))){
   message.error('存在互斥角色，无法授权');return;
  }
  const previous=data.grants[user]||[];
  save(scan({...data,grants:{...data.grants,[user]:assigned}}),'修改角色授权',user,previous.join('、'),assigned.join('、'));
  edit(null);
 }
 function ruleValues(values){
  if(!admin)return;
  values.pair=[values.leftRole,values.rightRole];
  if(values.leftRole===values.rightRole){form.setFields([{name:'rightRole',errors:['请选择不同角色']}]);return}
  const duplicate=data.rules.some(rule=>rule.id!==editing.id&&rule.pair.every(role=>values.pair.includes(role)));
  if(duplicate){form.setFields([{name:'rightRole',errors:['已存在相同互斥规则']}]);return}
  const rule={points:pointMode,id:editing.id||crypto.randomUUID(),pair:values.pair,note:values.note,
   creator:editing.creator||actor,created:editing.created||new Date().toISOString(),updater:actor,updated:new Date().toISOString()};
  const next=scan({...data,rules:editing.id?data.rules.map(item=>item.id===rule.id?rule:item):[rule,...data.rules]},[rule]);
  save(next,editing.id?'编辑互斥规则':'新增互斥规则',rule.pair.join('、'),editing.note||'',rule.note);
  if(next.alerts.some(alert=>alert.id===rule.id&&alert.status==='待处理'))setPrompt(true);
  edit(null);
 }
 function resolve(alert){
  if(!admin)return;
  const {user,role}=form.getFieldsValue();
  if(!alert.subjects.includes(user)||!alert.pair.includes(role))return;
  const previous=data.grants[user];
  const remaining=previous.filter(item=>alert.points?!permissionNames(item).includes(role):item!==role);
  save(scan({...data,grants:{...data.grants,[user]:remaining}}),'移除冲突角色',user,previous.join('、'),remaining.join('、'));
  edit(null);
 }
 const ob=(pairs)=>pairs.map(([dataIndex,title])=>({title,dataIndex,key:dataIndex}));
 const baseCols={
  roles:ob([['user','用户'],['assigned','已授权角色'],['origins','角色来源'],['effective','当前可用权限']]),
  rules:ob([['roleNames',pointMode?'互斥权限点':'互斥角色'],['note','互斥说明'],['creator','创建人'],['created','创建时间'],['updater','更新人'],['updated','更新时间']]),
  alerts:[...ob([['roleNames','互斥规则'],['note','互斥说明'],['subjectNames','冲突主体'],['time','告警时间']]),{title:'状态',dataIndex:'status',render:value=><Tag color={severity[value]}>{value}</Tag>}],
  reports:ob([['subject',perspective],['roles','关联角色'],['permissions','权限点'],...(perspective==='用户'?[]:[['system','所属系统'],['users','关联人员']])]),
  logs:ob([['time','操作时间'],['actor','操作人'],['area','菜单名称'],['action','操作类型'],['target','操作对象'],['before','变更前'],['after','变更后']])
 };
 const groupMembership=JSON.parse(localStorage.getItem('tc:eiam:51:groups')||'null')||{业务管理员:['2999'],组织管理员:['3000']};
 const initRecords=JSON.parse(localStorage.getItem('tc:eiam:51:init')||'[]');
 const lifecycle=JSON.parse(localStorage.getItem('tc:eiam:lifecycle')||'null');
 const positions=lifecycle?.positions||{};
 const roleRows=users.map((user,index)=>{
  const assigned=lifecycle?.accounts[user]==='注销'?[]:effectiveAssignments((data.grants[user]||[]).filter(r=>roles.includes(r)),groupMembership,initRecords,{
   id:String(3000-index),system:'EIAM 身份权限(00)',extra:custom,positions:positions[user]??[index%2===0?'信息中心_管理员':'运营中心_专员']
  });
  return {id:user,user,assignments:assigned,assigned:assigned.map(item=>item.role).join('、'),
   origins:assigned.map(item=>item.role+'（'+item.source+'）').join('、'),
   effective:[...new Set(assigned.flatMap(item=>item.permissions))].join('、')};
 });
 const source=route==='reports'?permissionReport(perspective,roleRows):route==='roles'?roleRows:
  route==='logs'?[...data.logs,...JSON.parse(localStorage.getItem('tc:eiam:events')||'[]'),...(JSON.parse(localStorage.getItem('tc:eiam:51:init')||'[]')).flatMap(record=>(record.audit||[]).map((entry,index)=>({...entry,id:record.id+':'+index,after:entry.change||'-'})))]:
  data[route].filter(row=>route!=='rules'||!!row.points===pointMode).map(row=>({...row,roleNames:row.pair.join('、'),subjectNames:row.subjects?.join('、')}));
 if(route==='logs')source.sort((a,b)=>Date.parse(b.time)-Date.parse(a.time));
 const rows=(route==='logs'?filterAudit(source,criteria):source).filter(row=>Object.values(row).some(value=>String(value).includes(keyword)));
 function open(row){
  form.resetFields();
  form.setFieldsValue(route==='roles'?{roles:data.grants[row.user]||[]}:{...row,leftRole:row.pair?.[0],rightRole:row.pair?.[1]});
  edit(row);
 }
 const rowActions=admin&&!['logs','reports'].includes(route)?[{title:'操作',key:'action',className:'tc-table-actions',render:(_,row)=>{
  if(route==='alerts'&&row.status==='已处理')return null;
  return <Button type="link" onClick={()=>open(row)}>{route==='roles'?'授权':route==='rules'?'编辑':'处理'}</Button>;
 }}]:[];
 function configure(v){
  if(!admin)return;
  if(definitions.some(r=>r.name===v.name&&r.id!==editing.id)||Object.hasOwn(permissionByRole,v.name)||['系统管理员','超级管理员','基础角色'].includes(v.name)||v.name.includes('_')){
   form.setFields([{name:'name',errors:['角色名称重复或与自动角色冲突']}]);return;
  }
  const row={...v,points:v.points||[],id:editing.id||crypto.randomUUID(),until:v.until?.endOf('day').toISOString()};
  save({...data,definitions:[row,...definitions.filter(r=>r.id!==row.id)]},editing.id?'编辑角色':'新增角色',v.name,editing.points?.join('、'),row.points.join('、'));
  edit(null);
 }
 if(route==='roles'&&customMode)return <main className="inspection-plans"><section className="plan-result">
 <Space style={{margin:12}}><Button onClick={()=>setCustomMode(false)}>返回授权</Button>{admin&&<ListAction type="primary" kind="create" onClick={()=>{form.resetFields();form.setFieldsValue({enabled:true});edit({})}}>新增角色</ListAction>}</Space>
 <StandardTable size="small" rowKey="name" dataSource={definitions} columns={[{title:'角色名称',dataIndex:'name'},{title:'角色描述',dataIndex:'note'},{title:'角色状态',render:(_,r)=>valid.includes(r)?'正常':'停用'},{title:'角色有效期',render:(_,r)=>r.until?dayjs(r.until).format('YYYY-MM-DD'):'永久有效'},{title:'权限点',render:(_,r)=>r.points.join('、')||'-'},...(admin?[{title:'操作',render:(_,r)=><Button type="link" onClick={()=>{form.resetFields();form.setFieldsValue({...r,until:r.until?dayjs(r.until):null});edit(r)}}>编辑</Button>}]:[])]}/>
 {editing&&<FormDialog open title="角色配置" onCancel={()=>edit(null)} okText="保存" onOk={()=>form.submit()}><Form form={form} labelCol={{flex:'112px'}} onFinish={configure}>
 <Form.Item label="角色名称" name="name" rules={[{required:true,whitespace:true}]}><Input maxLength={30} disabled={!!editing.id}/></Form.Item>
 <Form.Item label="角色描述" name="note"><Input maxLength={100}/></Form.Item>
 <Form.Item label="角色状态" name="enabled"><Select options={[{value:true,label:'正常'},{value:false,label:'停用'}]}/></Form.Item>
 <Form.Item label="有效期至" name="until"><DatePicker placeholder="永久有效"/></Form.Item>
 <Form.Item label="权限点" name="points"><Select mode="multiple" options={pointList.map(p=>({value:p.code,label:p.name}))}/></Form.Item></Form></FormDialog>}
 </section></main>;
 return <main className="inspection-plans">
 {route==='logs'&&<QueryForm form={query} name="eiam-log-query" fields={[
   {key:'area',label:'菜单名称'},{key:'actor',label:'操作人'},
   {key:'actions',label:'操作类型',render:()=> <Select mode="multiple" options={options([...new Set(source.map(row=>row.action))])}/>},
   {key:'dates',label:'操作时间',render:()=> <DatePicker.RangePicker disabledDate={date=>date.isAfter(dayjs(),'day')||date.isBefore(dayjs().subtract(3,'year'),'day')}/>}
 ]} onQuery={values=>{
   if(values.dates&&values.dates[1].startOf('day').diff(values.dates[0].startOf('day'),'day')>=180){
    query.setFields([{name:'dates',errors:['查询范围最多180天']}]);return;
   }
   filter({...values,dates:values.dates?.map((date,index)=>index?date.endOf('day').valueOf():date.startOf('day').valueOf())});select([]);
 }} onReset={()=>{filter({});select([])}}/>}
 <section className="plan-result">
 <ListToolbar onColumns={()=>{}} columns={baseCols[route].map(col=>[col.dataIndex,col.title])} onSearch={value=>{search(value);select([])}} actions={<Space>
 {route==='roles'&&<Button onClick={()=>setCustomMode(true)}>角色配置</Button>}
 {route==='reports'&&<Select aria-label="查询视角" value={perspective} options={options(['用户','角色','权限点'])} onChange={value=>{setPerspective(value);select([])}}/>}
 {route==='rules'&&<Select aria-label="互斥类型" value={pointMode?'权限点互斥':'角色互斥'} options={options(['角色互斥','权限点互斥'])} onChange={v=>{mode(v==='权限点互斥');select([]);search('')}}/>}
 {route==='rules'&&admin&&<ListAction kind="create" type="primary" onClick={()=>open({})}>新增</ListAction>}
 {route==='alerts'&&admin&&<Button onClick={()=>save(scan(data),'扫描互斥冲突','全部规则','','扫描完成')}>扫描</Button>}
 {['rules','logs'].includes(route)&&admin&&<ListAction kind="export" onClick={()=>{
  const scope=exportScope(rows,selected,60000);
  const submit=()=>onExport(scope.rows.map((r,i)=>({...r,seq:i+1})),{name:label[route]+'.xlsx',format:'xlsx',columns:[...(route==='rules'?[['seq','序号']]:[]),...baseCols[route].map(col=>[col.dataIndex,col.title])]});
  if(scope.overLimit)Modal.confirm({title:'操作提示',content:'数据量超出单次导出上限，本次仅导出前6万条。',okText:'导出',cancelText:'取消',okButtonProps:{autoInsertSpace:false},cancelButtonProps:{autoInsertSpace:false},onOk:submit});
  else submit();
 }}>导出</ListAction>}
 </Space>}/>
 <StandardTable size="small" rowKey="id" columns={[...baseCols[route],...rowActions]} dataSource={rows} pagination={{pageSize:50,hideOnSinglePage:true}}
 rowSelection={['rules','logs'].includes(route)&&admin?{selectedRowKeys:selected,onChange:select}:undefined}/>
 </section>
 {prompt&&<FormDialog open title="检测到冲突告警" cancelText="稍后处理" okText="前往处理"
  onCancel={()=>setPrompt(false)} onOk={()=>{setPrompt(false);openRoute('eiam:alerts')}}>
  互斥规则保存成功，产生冲突告警数据，请前往处理。
 </FormDialog>}
 {editing&&<FormDialog open title={route==='roles'?'角色授权':route==='rules'?'互斥规则':'处理冲突'}
 onCancel={()=>edit(null)} okText="保存" onOk={()=>form.submit()}>
 <Form form={form} layout="horizontal" labelCol={{flex:'112px'}} onFinish={values=>{
  if(route==='roles')grant(editing.user,values.roles||[]);
  else if(route==='rules')ruleValues(values);
  else resolve(editing);
 }}>
 {route==='roles'?<Form.Item name="roles" label="角色"><Select mode="multiple" options={options(pointMode?availablePermissions:roles)}/></Form.Item>:
 route==='rules'?<><Form.Item name="leftRole" label={pointMode?"权限点一":"角色一"} rules={[{required:true}]}><Select options={options(pointMode?availablePermissions:roles)}/></Form.Item>
 <Form.Item name="rightRole" label={pointMode?"权限点二":"角色二"} rules={[{required:true}]}><Select options={options(pointMode?availablePermissions:roles)}/></Form.Item>
 <Form.Item name="note" label="互斥说明" rules={[{required:true,whitespace:true}]}><Input/></Form.Item></>:
 <><Form.Item name="user" label="冲突用户" rules={[{required:true}]}><Select options={options(editing.subjects)}/></Form.Item>
 <Form.Item name="role" label={editing.points?"移除权限对应角色":"移除角色"} rules={[{required:true}]}><Select options={options(editing.pair)}/></Form.Item></>}
 </Form></FormDialog>}
 </main>;
}
