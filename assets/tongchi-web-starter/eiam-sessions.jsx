import ListAction from './list-action';
import StandardTable from './standard-table';
import React,{useState} from 'react';
import {Button,Form,Input,Select,Switch,DatePicker,Space,Tag,message} from 'antd';
import dayjs from 'dayjs';
import QueryForm from './query-form';
import FormDialog from './shared-form-dialog';
import {changeAccountState,sessionExpiry,syncMisDeparture,syncPositions} from './eiam-lifecycle';

const key='tc:eiam:lifecycle';
const initial={accounts:{林晓:'正常',陆晨:'正常',周宁:'正常'},sessions:{},logs:[],positions:{},positionRoles:[]};
const options=values=>values.map(value=>({value}));
const display=time=>time?dayjs(time).format('YYYY-MM-DD HH:mm:ss'):'-';

export default function EiamSessions({route,onExport}){
 const [state,update]=useState(()=>JSON.parse(localStorage.getItem(key)||'null')||initial);
 const [form]=Form.useForm(),[query]=Form.useForm();
 const [dialog,show]=useState(null),[filters,setFilters]=useState({});
 const method=Form.useWatch('method',form);
 const admin=(sessionStorage.getItem('tc:eiam:role')||'演示管理员')==='演示管理员';
 function save(value){
  if(value.accounts!==state.accounts){
   for(const user of Object.keys(state.sessions)){
    if(state.sessions[user]>Date.now()&&!value.sessions[user])value.logs=[{id:crypto.randomUUID(),user,time:Date.now(),result:'强制登出',reason:'账号'+value.accounts[user]},...value.logs];
   }
  }
  localStorage.setItem(key,JSON.stringify(value));update(value)}
 function open(mode,record={}){form.resetFields();form.setFieldsValue(record);show(mode)}
 function apply(values){
  const now=Date.now();
  if(dialog==='login'){
   if(values.method!=='钉钉')localStorage.setItem('tc:eiam:method',values.method);
   const OK=state.accounts[values.user]==='正常';
   const expires=OK?sessionExpiry(now,values.method==='钉钉'||values.remember):null;
   const log={id:crypto.randomUUID(),user:values.user,method:values.method,time:now,result:OK?'成功':'失败',
    reason:OK?'—':'账号'+state.accounts[values.user],expires};
   const sessions=OK?{...state.sessions,[values.user]:expires}:state.sessions;
   save({...state,sessions,logs:[log,...state.logs]});
   if(!OK)message.error(log.reason);
  }else if(admin&&dialog==='account'){
   const updated=changeAccountState(state,values.user,values.status,now);
   if(updated===state&&state.accounts[values.user]==='注销')message.error('注销账号不可恢复');
   save(updated);
  }else if(admin&&dialog==='mis'){
   save(syncMisDeparture(state,{...values,time:now}));
  }else if(admin&&dialog==='position'){
   if(state.accounts[values.user]==='注销'){message.error('注销账号不能同步职位');return;}
   save(syncPositions(state,{...state.positions,[values.user]:(values.positions||[]).map(job=>(values.user==='陆晨'?'运营中心':'信息中心')+'_'+job)},now));
  }
  show(null);
 }
 const logRoute=route==='login-log',positionRoute=route==='position-sync';
 React.useEffect(()=>{if(logRoute)query.setFieldsValue({dates:[dayjs(),dayjs()]})},[logRoute]);
 const last=new Map();
 const records=[...state.logs].reverse().map(l=>{
  const previous=last.get(l.user);
  if(l.result==='成功')last.set(l.user,l.time);
  const index=Object.keys(state.accounts).indexOf(l.user);
  return {...l,number:3000-index,dept:index===1?'运营中心':'信息中心',job:index===1?'专员':'管理员',
    device:navigator.platform,browser:navigator.userAgent,previous};
 }).reverse();
 const rows=logRoute?records.filter(log=>(!filters.user||log.user.includes(filters.user))&&
  (!filters.result||log.result===filters.result)&&(filters.dates?log.time>=filters.dates[0]&&log.time<=filters.dates[1]:dayjs(log.time).isSame(dayjs(),'day'))):
  positionRoute?state.positionRoles.map(role=>({id:role.name,...role,members:Object.keys(state.positions).filter(user=>state.positions[user].includes(role.name)).join('、')})):
  Object.entries(state.accounts).map(([user,status])=>({id:user,user,status,session:state.sessions[user]>Date.now()?'有效':'无有效会话'}));
 const allColumns=logRoute?{number:'工号',user:'姓名',dept:'所属部门',job:'职位',method:'登录方式',device:'设备型号',fingerprint:'设备指纹',os:'系统型号',browser:'浏览器版本',ip:'IP地址',location:'登录地址',result:'登录状态',time:'登录时间',previous:'上次登录成功时间',reason:'原因',expires:'会话到期'}:
  positionRoute?{name:'职位角色',members:'关联人员',removedAt:'停止同步时间'}:{user:'用户',status:'账号状态',session:'会话状态'};
 const columns=Object.entries(allColumns).map(([key,title])=>({title,dataIndex:key,width:180,ellipsis:true,render:['time','previous','expires','removedAt'].includes(key)?display:undefined}));
 return <main className="inspection-plans">
 {logRoute&&<QueryForm form={query} fields={[{key:'user',label:'姓名'},{key:'result',label:'登录状态',options:['成功','失败','强制登出']},
 {key:'dates',label:'登录时间',render:()=> <DatePicker.RangePicker disabledDate={date=>date.isAfter(dayjs(),'day')||date.isBefore(dayjs().subtract(3,'month'),'day')}/>} ]}
 onQuery={values=>{
  if(values.dates&&values.dates[1].startOf('day').diff(values.dates[0].startOf('day'),'day')>=180){
   query.setFields([{name:'dates',errors:['查询范围最多180天']}]);return;
  }
  setFilters({...values,dates:values.dates?.map((date,index)=>index?date.endOf('day').valueOf():date.startOf('day').valueOf())});
 }} onReset={()=>{query.resetFields();query.setFieldsValue({dates:[dayjs(),dayjs()]});setFilters({})}}/>}
 <section className="plan-result">
 <Space className="tc-list-actions" style={{padding:12}}>
 {logRoute&&<Button type="primary" onClick={()=>open('login')}>模拟登录</Button>}
 {logRoute&&admin&&<ListAction kind="export" onClick={()=>{
 if(rows.length>60000)return message.warning('超过6万条，请修改筛选范围');
 onExport(rows.map(r=>({...r,time:display(r.time),previous:display(r.previous),expires:display(r.expires)})),{name:'登录日志.xlsx',format:'xlsx',columns:Object.entries(allColumns)});
 }}>导出</ListAction>}
 {!logRoute&&admin&&<Button type="primary" onClick={()=>open(positionRoute?'position':'account')}>{positionRoute?'同步职位':'调整账号状态'}</Button>}
 {route==='accounts'&&admin&&<Button onClick={()=>open('mis',{userCategory:'已注销',category:'0503注销'})}>模拟 MIS 离职同步</Button>}
 </Space>
 <StandardTable rowKey="id" size="small" columns={columns} scroll={logRoute?{x:2880}:undefined} dataSource={rows} pagination={{pageSize:50,hideOnSinglePage:true}}/>
 {route==='accounts'&&<StandardTable aria-label="账号状态变更记录" rowKey="id" size="small" pagination={{pageSize:10,hideOnSinglePage:true}}
 columns={Object.entries({user:'用户',source:'来源',before:'原状态',after:'新状态',time:'操作时间'}).map(([dataIndex,title])=>({title,dataIndex,render:dataIndex==='time'?display:undefined}))} dataSource={state.accountAudit||[]}/>}
 </section>
 {dialog&&<FormDialog open title={{login:'模拟登录',account:'调整账号状态',position:'同步职位',mis:'模拟 MIS 离职同步'}[dialog]} okText={dialog==='login'?'登录':'保存'} onCancel={()=>show(null)} onOk={()=>form.submit()}>
 <Form form={form} layout="horizontal" labelCol={{flex:'112px'}} onFinish={apply}>
 <Form.Item name="user" label="用户" rules={[{required:true}]}><Select options={options(Object.keys(state.accounts))}/></Form.Item>
 {dialog==='login'&&<><Form.Item name="method" label="演示认证方式" initialValue={localStorage.getItem('tc:eiam:method')||'账号密码'} rules={[{required:true}]}><Select options={options(['账号密码','手机号','钉钉'])}/></Form.Item>
 {method!=='钉钉'&&<Form.Item tooltip="7 天内免登录，公共设备请勿勾选" name="remember" label="保持登录" valuePropName="checked"><Switch/></Form.Item>}</>}
 {dialog==='mis'&&<><Form.Item name="userCategory" label="用户类别" rules={[{required:true}]}><Input/></Form.Item>
 <Form.Item name="category" label="所属类别" rules={[{required:true}]}><Input/></Form.Item></>}
 {dialog==='account'&&<Form.Item name="status" label="账号状态" rules={[{required:true}]}><Select options={options(['正常','冻结','注销'])}/></Form.Item>}
 {dialog==='position'&&<Form.Item name="positions" label="职位" initialValue={[]}><Select mode="tags" placeholder="输入职位后回车"/></Form.Item>}
 </Form></FormDialog>}
 </main>;
}
