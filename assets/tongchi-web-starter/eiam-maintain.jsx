import React,{useState} from 'react';
import {Form,Input,Select,DatePicker,Switch,Button,Tooltip,Modal,Descriptions,Tag} from 'antd';
import QueryForm from './query-form';
import StandardTable from './standard-table';
import ListAction from './list-action';
import FormDialog from './shared-form-dialog';
import ConfirmBubble from './confirm-bubble';
import {ListToolbar} from './table-tools';
const read=(k,v)=>JSON.parse(localStorage.getItem('tc:eiam:'+k)||'null')??v;
const write=(k,v)=>localStorage.setItem('tc:eiam:'+k,JSON.stringify(v));
const defaults={业务管理员:['2999'],组织管理员:['3000']};
export const pointSeed=['查看用户','维护用户','导出用户'].map((name,i)=>({id:'user'+i,code:'user:'+['read','write','export'][i],name,kind:i?'操作':'查看',api:'/users',time:'2026-12-01 09:30:00'}));
export function record(area,action,target,before,after){
 const entry={id:crypto.randomUUID(),time:new Date().toISOString(),actor:sessionStorage.getItem('tc:eiam:role')||'演示管理员',area,action,target,before:before||'-',after:after||'-'};
 write('events',[entry,...read('events',[])]);
}
export default function Maintain({route,hints,setHints}){
 const group=route==='teams',area=group?'用户组管理':'权限点管理',admin=(sessionStorage.getItem('tc:eiam:role')||'演示管理员')==='演示管理员';
 const [q]=Form.useForm(),[form]=Form.useForm(),[filter,setFilter]=useState({}),[selected,pick]=useState([]),[editing,edit]=useState(null),[search,find]=useState('');
 if(route==='profile')return <section className="plan-result eiam-profile" style={{padding:20}}><Descriptions title="基础信息" items={[{label:'姓名',children:'林晓'},{label:'手机号码',children:'13800003000'},{label:'角色',children:sessionStorage.getItem('tc:eiam:role')||'演示管理员'}]}/><h4>偏好设置</h4>标签页悬停提示　<Switch aria-label="标签页悬停提示" checked={hints} onChange={setHints}/></section>;
 const teams=read('51:groups',defaults),dates=read('teamDates',{}),menus=read('catalog',{}).menus||[];
 const all=group?Object.entries(teams).map(([name,m])=>({id:name,name,count:m.length,time:dates[name]||'2026-12-01 09:30:00'})):
 read('points',pointSeed).map(p=>({...p,links:menus.filter(m=>m.system==='eiam'&&m.points?.some(k=>k.endsWith(',"'+p.id+'"]'))).map(m=>m.name+(m.code||'')).join('、')}));
 const rows=all.filter(r=>Object.values(r).join(' ').includes(search)&&Object.entries(filter).every(([k,v])=>!v||(k==='time'?r.time.slice(0,10)>=v[0].format('YYYY-MM-DD')&&r.time.slice(0,10)<=v[1].format('YYYY-MM-DD'):String(r[k]).includes(v))));
 const labels=group?{name:'用户组名称',count:'成员数',time:'创建时间'}:{code:'权限点编码',name:'权限点名称',kind:'权限点类型',note:'权限点说明',links:'关联详情',time:'创建时间',updated:'更新时间'};
 const kinds=['查看','操作'].map(value=>({value}));
 function open(row){form.resetFields();form.setFieldsValue(row);edit(row)}
 function remove(ids){
  if(!admin||all.some(r=>ids.includes(r.id)&&r.links))return;
  if(group){for(const id of ids){delete teams[id];delete dates[id]}write('51:groups',teams);write('teamDates',dates)}
  else write('points',all.filter(r=>!ids.includes(r.id)));
  record(area,'删除',ids.join('、'),ids.join('、'));pick([]);
 }
 function save(v){
  if(!admin)return;
  for(const name of group?['name']:['name','code'])if(all.some(r=>r.id!==editing.id&&r[name]===v[name])){
   form.setFields([{name,errors:[labels[name]+'已存在，请重新输入']}]);return;
  }
  const now=new Date().toLocaleString('sv-SE');
  if(group){
   const members=teams[editing.id]||[],time=editing.time||now;
   if(editing.id){delete teams[editing.id];delete dates[editing.id]}
   write('51:groups',{...teams,[v.name]:members});write('teamDates',{...dates,[v.name]:time});
  }else write('points',[{...v,id:editing.id||crypto.randomUUID(),time:editing.time||now,updated:now},...all.filter(r=>r.id!==editing.id)]);
  record(area,editing.id?'编辑':'新增',v.name,editing.name,v.name);pick([]);edit(null);
 }
 const cols=[{title:'序号',render:(_,r,i)=>rows.indexOf(r)+1},...Object.entries(labels).map(([dataIndex,title])=>({dataIndex,title,render:v=>dataIndex==='kind'?<Tag>{v}</Tag>:v??'-'}))];
 if(admin)cols.push({title:'操作',className:'tc-table-actions',width:125,render:(_,r)=><><Button type="link" onClick={()=>open(r)}>编辑</Button>{r.links?<Tooltip title="该权限点已关联菜单，无法删除，请先解除关联关系"><Button type="link" disabled>删除</Button></Tooltip>:<ConfirmBubble title="确认删除？" onConfirm={()=>remove([r.id])}><Button type="link" danger>删除</Button></ConfirmBubble>}</>});
 return <main className="inspection-plans"><QueryForm name={route} form={q} fields={(group?['name']:['code','name','kind','time']).map(key=>({key,label:labels[key],render:key==='kind'?()=> <Select allowClear options={kinds}/>:key==='time'?()=> <DatePicker.RangePicker/>:undefined}))} onQuery={v=>{setFilter(v);pick([])}} onReset={()=>{q.resetFields();setFilter({});pick([]);find('')}}/>
 <section className="plan-result"><ListToolbar columns={Object.entries(labels)} onSearch={find} actions={admin&&<><ListAction type="primary" kind="create" onClick={()=>open({})}>新增</ListAction>{group&&<Button disabled={!selected.length} onClick={()=>Modal.confirm({title:'确定批量删除？',onOk:()=>remove(selected)})}>批量删除</Button>}</>}/>
 <StandardTable size="small" rowKey="id" columns={cols} dataSource={rows} pagination={{pageSize:50,showTotal:n=>'共 '+n+' 条'}} rowSelection={admin&&group?{selectedRowKeys:selected,onChange:pick}:undefined}/>
 {editing&&<FormDialog open title={(editing.id?'编辑':'新增')+area.slice(0,-2)} okText="保存" onCancel={()=>edit(null)} onOk={()=>form.submit()}><Form form={form} labelCol={{flex:'112px'}} onFinish={save}>
 {!group&&<Form.Item label="权限点编码" name="code" rules={[{required:true,pattern:/^[a-zA-Z0-9:_-]{1,40}$/}]}><Input maxLength={40} disabled={!!editing.id}/></Form.Item>}
 <Form.Item name="name" label={labels.name} rules={[{required:true,pattern:group?/^[一-龥A-Za-z0-9]{1,20}$/:/^[一-龥A-Za-z0-9_-]{1,20}$/}]}><Input maxLength={20}/></Form.Item>
 {!group&&<><Form.Item label="关联接口" name="api" rules={[{required:true,whitespace:true}]}><Input/></Form.Item><Form.Item label="权限点类型" name="kind" rules={[{required:true}]}><Select disabled={!!editing.id} options={kinds}/></Form.Item><Form.Item label="权限点说明" name="note"><Input.TextArea maxLength={30}/></Form.Item></>}
 </Form></FormDialog>}</section></main>
}
