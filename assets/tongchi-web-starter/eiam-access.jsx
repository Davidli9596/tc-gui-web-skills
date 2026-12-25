import StandardTable from './standard-table';
import {rescanRoleAlerts} from './eiam-lifecycle';
import {effectiveAssignments,exportScope,filterAudit,permissionReport} from './eiam-report';
import QueryForm from './query-form';
import dayjs from 'dayjs';
import React,{useState} from 'react';
import {Button,DatePicker,Form,Input,Select,Space,Tag,message,Modal} from 'antd';
import FormDialog from './shared-form-dialog';
import ListAction from './list-action';
import {ListToolbar} from './table-tools';

const storageKey='tc:eiam:access';
const roles=['采购申请','采购审批','用户查看'];
const users=['林晓','陆晨','周宁'];
const options=values=>values.map(value=>({value}));
const initial={grants:{林晓:['采购申请','采购审批']},rules:[],alerts:[],logs:[]};
const pairMatches=(assigned,pair)=>pair.every(role=>assigned.includes(role));
const label={roles:'角色管理',rules:'互斥管理',alerts:'冲突告警',logs:'操作日志',reports:'权限报表'};
const severity={待处理:'warning',已处理:'success'};

export default function EiamAccess({route,onExport,openRoute}){
 const [data,setData]=useState(()=>JSON.parse(localStorage.getItem(storageKey)||'null')||initial);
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
  return rescanRoleAlerts(next,rules,new Date().toISOString(),JSON.parse(localStorage.getItem('tc:eiam:lifecycle')||'null')?.accounts);
 }
 function grant(user,assigned){
  if(!admin)return;
  if(JSON.parse(localStorage.getItem('tc:eiam:lifecycle')||'null')?.accounts[user]==='注销'){
   message.error('注销账号不可授权');return;
  }
  if(data.rules.some(rule=>pairMatches(assigned,rule.pair))){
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
  const rule={id:editing.id||crypto.randomUUID(),pair:values.pair,note:values.note,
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
  const remaining=previous.filter(item=>item!==role);
  save(scan({...data,grants:{...data.grants,[user]:remaining}}),'移除冲突角色',user,previous.join('、'),remaining.join('、'));
  edit(null);
 }
 const ob=(pairs)=>pairs.map(([dataIndex,title])=>({title,dataIndex,key:dataIndex}));
 const baseCols={
  roles:ob([['user','用户'],['assigned','已授权角色'],['origins','角色来源'],['effective','当前可用权限']]),
  rules:ob([['roleNames','互斥角色'],['note','互斥说明'],['creator','创建人'],['created','创建时间'],['updater','更新人'],['updated','更新时间']]),
  alerts:[...ob([['roleNames','互斥规则'],['note','互斥说明'],['subjectNames','冲突主体'],['time','告警时间']]),{title:'状态',dataIndex:'status',render:value=><Tag color={severity[value]}>{value}</Tag>}],
  reports:ob([['subject',perspective],['roles','关联角色'],['permissions','权限点'],...(perspective==='用户'?[]:[['system','所属系统'],['users','关联人员']])]),
  logs:ob([['time','操作时间'],['actor','操作人'],['area','菜单名称'],['action','操作类型'],['target','操作对象'],['before','变更前'],['after','变更后']])
 };
 const groupMembership=JSON.parse(localStorage.getItem('tc:eiam:51:groups')||'null')||{业务管理员:['2999'],组织管理员:['3000']};
 const initRecords=JSON.parse(localStorage.getItem('tc:eiam:51:init')||'[]');
 const lifecycle=JSON.parse(localStorage.getItem('tc:eiam:lifecycle')||'null');
 const positions=lifecycle?.positions||{};
 const roleRows=users.map((user,index)=>{
  const assigned=lifecycle?.accounts[user]==='注销'?[]:effectiveAssignments(data.grants[user]||[],groupMembership,initRecords,{
   id:String(3000-index),positions:positions[user]??[index%2===0?'管理员':'专员']
  });
  return {id:user,user,assignments:assigned,assigned:assigned.map(item=>item.role).join('、'),
   origins:assigned.map(item=>item.role+'（'+item.source+'）').join('、'),
   effective:[...new Set(assigned.flatMap(item=>item.permissions))].join('、')};
 });
 const source=route==='reports'?permissionReport(perspective,roleRows):route==='roles'?roleRows:
  route==='logs'?[...data.logs,...(JSON.parse(localStorage.getItem('tc:eiam:51:init')||'[]')).flatMap(record=>(record.audit||[]).map((entry,index)=>({...entry,id:record.id+':'+index,after:entry.change||''})))]:
  data[route].map(row=>({...row,roleNames:row.pair.join('、'),subjectNames:row.subjects?.join('、')}));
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
 {route==='reports'&&<Select aria-label="查询视角" value={perspective} options={options(['用户','角色','权限点'])} onChange={value=>{setPerspective(value);select([])}}/>}
 {route==='rules'&&admin&&<ListAction kind="create" type="primary" onClick={()=>open({})}>新增</ListAction>}
 {route==='alerts'&&admin&&<Button onClick={()=>save(scan(data),'扫描互斥冲突','全部规则','','扫描完成')}>扫描</Button>}
 {['rules','logs'].includes(route)&&admin&&<ListAction kind="export" onClick={()=>{
  const scope=exportScope(rows,selected);
  const submit=()=>onExport(scope.rows,{name:label[route]+'.xlsx',format:'xlsx',columns:baseCols[route].map(col=>[col.dataIndex,col.title])});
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
 {route==='roles'?<Form.Item name="roles" label="角色"><Select mode="multiple" options={options(roles)}/></Form.Item>:
 route==='rules'?<><Form.Item name="leftRole" label="角色一" rules={[{required:true}]}><Select options={options(roles)}/></Form.Item>
 <Form.Item name="rightRole" label="角色二" rules={[{required:true}]}><Select options={options(roles)}/></Form.Item>
 <Form.Item name="note" label="互斥说明" rules={[{required:true,whitespace:true}]}><Input/></Form.Item></>:
 <><Form.Item name="user" label="冲突用户" rules={[{required:true}]}><Select options={options(editing.subjects)}/></Form.Item>
 <Form.Item name="role" label="移除角色" rules={[{required:true}]}><Select options={options(editing.pair)}/></Form.Item></>}
 </Form></FormDialog>}
 </main>;
}
