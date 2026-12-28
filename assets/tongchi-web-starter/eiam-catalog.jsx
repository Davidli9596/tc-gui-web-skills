import {candidates,validPoints} from './scoped-permissions';
import {pointSeed,record} from './eiam-maintain';
import StandardTable from './standard-table';
import React,{useState} from 'react';
import {Transfer,InputNumber,Button,Form,Input,Select,Space,message} from 'antd';
import FormDialog from './shared-form-dialog';
import ConfirmBubble from './confirm-bubble';
import ListAction from './list-action';


const key='tc:eiam:catalog';
const seed={systems:[{id:'eiam',code:'EIAM',name:'身份权限',serial:'00'}],menus:[
 {id:'eiam:permissions',system:'eiam',name:'系统级权限',kind:'权限集',points:[]},
 {id:'eiam:account',system:'eiam',name:'账号管理',kind:'目录',weight:8000,state:'正常'},
 {id:'eiam:users',parent:'eiam:account',code:'000001',weight:7000,state:'正常',system:'eiam',name:'用户管理',kind:'菜单',route:'/users',points:[]}
]};
export default function EiamCatalog({route}){
 const [data,setData]=useState(()=>JSON.parse(localStorage.getItem(key)||'null')||seed);
 const [editor,edit]=useState(null);
 const [search,find]=useState('');
 const [selected,pick]=useState('eiam');
 const [keyword,filterSystems]=useState('');
 const active=data.systems.find(x=>x.id===selected)||data.systems[0];
 const [form]=Form.useForm();
 const system=route==='systems';
 const admin=(sessionStorage.getItem('tc:eiam:role')||'演示管理员')==='演示管理员';
 const selectedKeys=Form.useWatch('points',form)||[];
 const choicesForRow=editor?.permissionOnly?candidates(data.systems,editor.row):[];
 const views=choicesForRow.filter(p=>p.kind==='查看'&&selectedKeys.includes(p.key));
 function prune(old,next){
  if(old?.system!=='eiam'||!old.points?.length)return;
  const removed=new Set(old.points.map(k=>JSON.parse(k).at(-1)));
  for(const m of next.menus)if(m.system==='eiam')for(const k of m.points||[])if(k.startsWith('['))removed.delete(JSON.parse(k).at(-1));
  if(!removed.size)return;
  const list=JSON.parse(localStorage.getItem('tc:eiam:points')||'null')||pointSeed;
  localStorage.setItem('tc:eiam:points',JSON.stringify(list.filter(p=>!removed.has(p.id))));
 }
 const kind=Form.useWatch('kind',form);
 const systemId=Form.useWatch('system',form);
 const choices=data.systems.map(item=>({value:item.id,label:[item.code,item.name,item.serial].join(' ')}));
 const catalog=data[route];
 function save(next){
  if(!admin)return;
  localStorage.setItem(key,JSON.stringify(next));setData(next);
 }
 function open(row,permissionOnly=false){
  const {children,...fields}=row;row=fields;if(!system)row.points=validPoints(data.systems,row);form.resetFields();form.setFieldsValue(row);
  edit({row,permissionOnly});
 }
 function commit(values){
  if(!admin)return;
  const row={...editor.row,...values,id:editor.row.id||crypto.randomUUID()};
  if(!system&&!editor.permissionOnly){
   if(row.kind==='目录'){delete row.route;delete row.note;}
   if(!row.code&&row.kind==='菜单')row.code=String(1+Math.max(0,...catalog.map(x=>Number(x.code)||0))).padStart(6,'0');
   let parent=row.parent;
   const seen=new Set([row.id]);
   while(parent){
    const item=catalog.find(x=>x.id===parent&&x.system===row.system&&x.kind==='目录');
    if(!item||seen.has(parent)){form.setFields([{name:'parent',errors:['上级目录无效']}]);return}
    seen.add(parent);parent=item.parent;
   }
  }
  if(!system)row.points=validPoints(data.systems,row);
  const duplicate=catalog.some(item=>item.id!==row.id&&(system?
   [item.code===row.code,item.serial===row.serial,item.name===row.name].some(Boolean):
   item.system===row.system&&(item.name===row.name||row.kind==='菜单'&&item.route===row.route)));
  if(duplicate){form.setFields([{name:'name',errors:[system?'编码、名称或流水号已存在':'目录/菜单名称已存在，请重新输入']}]);return;}
  const next={...data,[route]:[...catalog.filter(item=>item.id!==row.id),row]};
  if(system&&!editor.row.id)next.menus=[...data.menus,{id:row.id+':permissions',system:row.id,name:'系统级权限',kind:'权限集',points:[]}];
  if(editor.permissionOnly&&row.kind==='菜单'&&!choicesForRow.some(p=>p.kind==='查看'&&row.points.includes(p.key))){
   form.setFields([{name:'points',errors:['菜单至少保留一个查看权限']}]);return;
  }
  if(editor.permissionOnly)prune(editor.row,next);
  record(system?'系统管理':'菜单管理',editor.permissionOnly?'关联权限':editor.row.id?'编辑':'新增',row.name,JSON.stringify(editor.row),JSON.stringify(row));
  save(next);edit(null);
 }
 function remove(row){
  if(system&&data.menus.some(menu=>menu.system===row.id&&menu.kind!=='权限集')||
     !system&&data.menus.some(menu=>menu.parent===row.id)){message.error('请先移除关联子项');return;}
  const next={...data,[route]:catalog.filter(item=>item.id!==row.id)};
  if(!system)prune({...row,points:validPoints(data.systems,row)},next);
  if(system)next.menus=data.menus.filter(menu=>menu.system!==row.id);
  record(system?'系统管理':'菜单管理','删除',row.name,row.name);save(next);
 }
 const columns=(system?{code:'系统标识',name:'系统名称',serial:'系统流水号',note:'系统说明'}:
  {name:'菜单名称',code:'菜单编码',kind:'菜单类型',weight:'排序权重值',state:'状态',note:'菜单说明'});
 function tree(parent){
  return catalog.filter(r=>r.system===active?.id&&r.parent===parent).sort((a,b)=>b.weight-a.weight)
   .flatMap(r=>{
    const children=tree(r.id);
    if(!children.length&&![r.name,r.code].some(v=>v?.includes(search)))return [];
    return [children.length?{...r,children}:r];
   });
 }
 const rows=system?catalog.filter(row=>Object.values(row).some(value=>String(value).includes(search))).sort((a,b)=>Number(a.serial)-Number(b.serial)):tree(undefined);
 const display=Object.entries(columns).map(([dataIndex,title])=>({dataIndex,title}));
 if(admin)display.push({title:'操作',key:'action',className:'tc-table-actions',render:(_,row)=><>
 {!system&&row.kind!=='目录'&&<Button type="link" onClick={()=>open(row,true)}>关联权限</Button>}
 {row.kind!=='权限集'&&<><Button type="link" onClick={()=>open(row)}>编辑</Button><ConfirmBubble title="确认删除？" onConfirm={()=>remove(row)}><Button danger type="link">删除</Button></ConfirmBubble></>}
 </>});
 const required={required:true};
 return <main className={system?'inspection-plans':'tc-catalog'}>
 {!system&&<aside><h3>系统管理</h3><Input allowClear placeholder="请输入系统名称" onChange={e=>filterSystems(e.target.value)}/>
 {data.systems.filter(x=>(x.code+x.name).includes(keyword)).sort((a,b)=>a.serial.localeCompare(b.serial)).map(x=><button key={x.id} aria-pressed={active===x} onClick={()=>{pick(x.id);find('')}}>{x.code} {x.name} ({x.serial})</button>)}</aside>}
 <section className="plan-result">
 {!system&&<h3>菜单管理　当前系统: {active?.name}</h3>}
 <div className="tc-list-actions" style={{display:'flex',justifyContent:'space-between',marginBottom:8}}>
 {admin&&(system||active)&&<ListAction kind="create" type="primary" onClick={()=>open(system?{}:{kind:'菜单',system:active.id,state:'正常',weight:9999})}>新增</ListAction>}
 <Input.Search allowClear style={{width:240}} placeholder={system?'请输入系统名称':'请输入菜单编码或名称'} value={search} onChange={e=>find(e.target.value)}/></div>
 <StandardTable key={active?.id+search} expandable={{defaultExpandAllRows:true}} rowKey="id" size="small" columns={display} dataSource={rows} pagination={{pageSize:50,hideOnSinglePage:true}}/>
 </section>
 {editor&&<FormDialog open title={editor.permissionOnly?'关联权限':(editor.row.id?'编辑':'新增')+(system?'系统':'菜单')} okText="保存" onCancel={()=>edit(null)} onOk={()=>form.submit()}>
 <Form form={form} layout="horizontal" labelCol={{flex:'112px'}} onFinish={commit}>
 {editor.permissionOnly?<><Button type="link" onClick={()=>form.setFieldValue("points",editor.row.kind==="菜单"?views.map(p=>p.key):[])}>清空已选</Button><Form.Item name="points" valuePropName="targetKeys" label="权限点"><Transfer showSearch titles={['权限点','已选权限点']} key={editor.row.id} dataSource={choicesForRow.map(p=>({...p,disabled:editor.row.kind==='菜单'&&views.length===1&&views[0].key===p.key}))} filterOption={(q,item)=>(item.title+item.code).includes(q)} render={item=>item.code+' '+item.title} oneWay /></Form.Item></>:<>
 {system?<><Form.Item name="code" label="系统标识" rules={[required,{pattern:/^[A-Z]{1,5}$/,message:'请输入最多5个大写英文字母'}]}><Input disabled={!!editor.row.id}/></Form.Item>
 <Form.Item name="serial" label="系统流水号" rules={[required,{pattern:/^\d{2}$/}]}><Input maxLength={2}/></Form.Item></>:<>
 <Form.Item name="system" label="所属系统" rules={[required]}><Select options={choices} disabled={!!editor.row.id} onChange={()=>form.setFieldValue('parent',undefined)}/></Form.Item>
 <Form.Item name="kind" label="菜单类型" rules={[required]}><Select options={['目录','菜单'].map(value=>({value}))}/></Form.Item>
 <Form.Item name="parent" label="上级目录"><Select allowClear options={data.menus.filter(item=>item.kind==='目录'&&item.system===systemId&&item.id!==editor.row.id).map(item=>({value:item.id,label:item.name}))}/></Form.Item>
 <Form.Item name="weight" label="排序权重值"><InputNumber min={0} precision={0}/></Form.Item>
 <Form.Item name="state" label="状态"><Select options={['正常','停用'].map(value=>({value}))}/></Form.Item>
 {kind==='菜单'&&<Form.Item name="route" label="路由地址" rules={[required,{pattern:/^\//}]}><Input/></Form.Item>}</>}
 <Form.Item name="name" label={system?'系统名称':'菜单名称'} rules={[required,{pattern:system?/^.{1,10}$/:/^[一-龥A-Za-z0-9_-]{1,10}$/}]}><Input maxLength={10}/></Form.Item>
 {(system||kind==="菜单")&&<Form.Item normalize={v=>v.trim()} name="note" label={system?'系统说明':'菜单说明'}><Input.TextArea maxLength={30} placeholder={system?undefined:"请输入菜单功能简述"}/></Form.Item>}</>}
 </Form></FormDialog>}
 </main>;
}
