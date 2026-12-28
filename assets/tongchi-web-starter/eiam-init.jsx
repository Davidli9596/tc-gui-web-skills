import React,{useRef,useEffect,useState} from 'react';
import {App,Button,Form,Input,InputNumber,Select,Space,Steps,Result,Modal,message,Checkbox} from 'antd';
import UnsavedConfirm from './unsaved-confirm';
import FormDialog from './shared-form-dialog';
const catalog=()=>JSON.parse(localStorage.getItem('tc:eiam:catalog')||'null')||{menus:[],systems:[]};
function existing(system){
 const db=catalog(),owner=db.systems.find(s=>s.code+' '+s.name+'('+s.serial+')'===system);
 return [...new Set([...(system==='EIAM 身份权限(00)'?['用户管理','数据字典']:[]),...db.menus.filter(m=>m.system===owner?.id&&m.kind==='菜单').map(m=>m.name)])];
}
export const systems=['EIAM 身份权限(00)','EOS 同驰云枢(99)','CRM 客户管理(01)','SRM 供应商管理(02)','PIM 商品中台(03)','PMS 促销管理(04)','OMP 统一订单(05)','WMS 仓库管理(06)','TMS 运输管理(07)','CSW 客服工作台(08)','FMS 财务中台(09)','LBBCBP 萝卜白菜筑界(10)'];
for(const s of catalog().systems){
 const label=s.code+' '+s.name+'('+s.serial+')';
 if(!systems.some(x=>x.startsWith(s.code+' ')))systems.push(label);
}
const opts=items=>items.map(value=>({value,label:value}));
const empty={menus:[],points:[]};
const req={required:true,message:'请填写必填项'};
function Rows({points}){
 const f=Form.useFormInstance();
 const menus=Form.useWatch('menus',{form:f,preserve:true})||[];
 const system=Form.useWatch('system',{form:f,preserve:true});
 const labels=[...existing(system),...menus.filter(m=>m?.kind==='菜单').map(x=>x?.label).filter(Boolean)];
 return <Form.List name={points?'points':'menus'}>{(fields,{add,remove})=><>
 <Button onClick={()=>add(points?{kind:'查看',roles:['系统管理员']}:{kind:'菜单',weight:9999,state:'正常'})}>{points?'新增权限点':'新增菜单'}</Button>
 {fields.map(({key,name})=>{
  function item(k,label,child=<Input/>,rules=[req]){return <Form.Item label={label} name={[name,k]} rules={rules}>{child}</Form.Item>}
  return <div key={key} style={{borderTop:'1px solid #eee',paddingTop:12,marginTop:12}}>
   {points?<>{item('code','权限点编码')}{item('label','权限点名称')}{item('kind','权限点类型',<Select options={opts(['查看','操作'])}/>)}{item('api','关联接口')}{item('note','权限点说明',<Input/>,[])}
   {item('menus','关联菜单',<Select mode="multiple" options={opts(labels)}/>,[req,{validator:(_,v)=>v?.every(x=>labels.includes(x))?Promise.resolve():Promise.reject(Error('请选择有效菜单'))}])}
   {item('roles','可操作角色',<Select mode="multiple" options={opts(['系统管理员','组织管理员'])}/>)}</>:<>
   {item('kind','菜单类型',<Select options={opts(['目录','菜单'])}/>)}{item('parent','上级目录',<Select allowClear options={opts(menus.filter((m,i)=>i!==name&&m?.kind==='目录'&&m.label).map(x=>x.label))}/>,[])}
   {item('label','菜单/目录名称')}{item('note','菜单说明',<Input/>,[])}
   <Form.Item noStyle shouldUpdate>{()=>f.getFieldValue(['menus',name,'kind'])==='菜单'?<>
   {item('route','路由名称')}{item('path','路由地址')}{item('component','组件路径',<Input/>,[])}{item('params','路由参数',<Input/>,[])}
   <Form.Item name={[name,'external']} label="是否外链" valuePropName="checked"><Checkbox/></Form.Item>
   {f.getFieldValue(['menus',name,'external'])&&item('url','外链地址',<Input/>,[req,{type:'url'}])}</>:null}</Form.Item>
   {item('weight','排序权重值',<InputNumber min={0} precision={0}/>)}{item('state','菜单状态',<Select options={opts(['正常','停用'])}/>)}</>}
   <Button danger type="link" onClick={()=>remove(name)}>删除该行</Button></div>
 })}
 </>}</Form.List>
}
export default function Editor({registerCloseGuard,closeWorkspaceTab,workspacePage:w}){
 const [f]=Form.useForm(),dirty=useRef(false),[confirm,ask]=useState(null),[step,go]=useState(0),[json,setJson]=useState(null),[read,readonly]=useState(w.read);
 const [importErrors,setImportErrors]=useState([]);
 const switched=useRef([]);
 const current=useRef(w.row?.system);
 useEffect(()=>{registerCloseGuard(()=>!dirty.current||new Promise(resolve=>ask({resolve})));return ()=>registerCloseGuard(null)},[]);
 const unique=k=>({validator:(_,v)=>w.rows.some(r=>r[k]===v&&r.id!==w.row?.id)?Promise.reject(Error('不可重复')):Promise.resolve()});
 async function submit(mode){
  try{
   const v=await f.validateFields();
   for(const [key,field] of [['menus','label'],['points','code']]){
    const list=v[key].map(r=>r[field]);
    if(new Set(list).size!==list.length){go(key==='menus'?0:1);message.error('存在重复名称或编码');return}
   }
   if(mode==='next'){go(1);return}
   dirty.current=false;w.commit({...w.row,...v,state:mode==='run'?'待发布':'草稿'},undefined,switched.current);
   switched.current=[];
   if(mode==='run')go(2);else closeWorkspaceTab();
  }catch(e){if(!e.errorFields)throw e;go(e.errorFields[0].name[0]==='points'?1:0)}
 }
 function change({system}){
  dirty.current=true;
  if(!system)return;
  const old=current.current;
  if(!old){current.current=system;return}
  Modal.confirm({title:'确定切换所属系统？',content:'保留菜单和权限点，清除原目录层级、菜单关联和角色授权。',onCancel:()=>f.setFieldValue('system',old),onOk:()=>{
   switched.current.push({before:old,after:system});current.current=system;f.setFieldsValue({menus:f.getFieldValue('menus').map(m=>({...m,parent:undefined})),points:f.getFieldValue('points').map(p=>({...p,menus:[],roles:[]}))});
  }});
 }
 return <section style={{height:'100%',display:'flex',flexDirection:'column'}}>
 <h2 style={{margin:'0 0 12px'}}>{w.title}</h2>
 <div style={{flex:1,background:'white',padding:20,overflow:'auto'}}>
 <Steps current={step} items={['系统与菜单','权限点与角色','完成创建'].map(title=>({title}))}/>
 <Form form={f} className="inspection-editor" disabled={read} initialValues={w.row||empty} onValuesChange={change} style={{maxWidth:720,margin:'24px auto'}} labelCol={{flex:'120px'}}>
 <div hidden={step!==0}>
 <Form.Item label="需求编码" name="code" rules={[req,{pattern:/^\d{1,10}$/,message:'请输入最多10位数字'},unique('code')]}><Input maxLength={10}/></Form.Item>
 <Form.Item label="需求名称" name="name" rules={[req,{pattern:/^\S{1,50}$/,message:'不可包含空格'},unique('name')]}><Input maxLength={50}/></Form.Item>
 <Form.Item label="产品版本号" name="version" rules={[req,{pattern:/^[0-9.]{1,20}$/,message:'仅允许数字和点'}]}><Input maxLength={20}/></Form.Item>
 <Form.Item label="所属系统" name="system" rules={[req]}><Select options={opts(systems)}/></Form.Item>
 <Rows/></div><div hidden={step!==1}><Rows points/></div>
 </Form>
 {read&&w.row?.audit?.length>0&&<section aria-label="操作及角色权限日志">
 <h3>操作及角色权限日志</h3>
 <ul>{w.row.audit.map((entry,index)=><li key={index}>
 {entry.time}　{entry.actor}　{entry.action}　{entry.area}　{entry.target}　{entry.change}
 </li>)}</ul>
 </section>}
 {step===2&&<Result status="success" title="完成初始化配置，可执行发布" extra={<Space><Button onClick={()=>{readonly(true);go(0)}}>查看详情</Button><Button onClick={()=>{f.resetFields();current.current=null;go(0)}}>再次创建</Button></Space>}/>}
 </div>
 <footer style={{background:'white',margin:'0 -12px -12px',padding:'8px 0',textAlign:'center',borderTop:'1px solid #eee'}}><Space>
 <Button onClick={closeWorkspaceTab}>{read||step===2?'关闭':'取消'}</Button>
 {step===1&&<Button onClick={()=>go(0)}>上一步</Button>}
 {!read&&step<2&&<><Button onClick={()=>setJson('')}>导入 JSON</Button><Button onClick={()=>setJson(JSON.stringify(f.getFieldsValue(true),null,2))}>编辑 JSON</Button><Button onClick={()=>submit('save')}>保存</Button></>}
 {step===0&&<Button type="primary" onClick={()=>read?go(1):submit('next')}>下一步</Button>}
 {step===1&&!read&&<Button type="primary" onClick={()=>submit('run')}>保存并执行</Button>}
 </Space></footer>
 {confirm&&<UnsavedConfirm onCancel={()=>{confirm.resolve(false);ask(null)}} onDiscard={()=>confirm.resolve(true)} onSave={()=>{confirm.resolve(false);ask(null);submit('save')}}/>}
 {json!==null&&<FormDialog open title="配置 JSON" onCancel={()=>{setJson(null);setImportErrors([])}} onOk={()=>{
  let value;
  try{value=JSON.parse(json)}catch{setImportErrors(['JSON 格式错误']);return}
  if(!value||!systems.includes(value.system)||!Array.isArray(value.menus)||!Array.isArray(value.points)){
   setImportErrors(['请选择有效系统并提供菜单和权限点数组']);return;
  }
  const errors=[];
  function validRows(rows,key,label,valid){
   const used=new Set();
   return rows.filter((row,index)=>{
    if(!row||!valid(row)||used.has(row[key])){
     errors.push(label+'第 '+(index+1)+' 行缺少必填值、格式错误或重复');return false;
    }
    used.add(row[key]);return true;
   });
  }
  const required=text=>typeof text==='string'&&text.trim().length>0;
  const menus=validRows(value.menus,'label','菜单',row=>required(row.label)&&!existing(value.system).includes(row.label)&&['目录','菜单'].includes(row.kind)&&Number.isInteger(row.weight)&&row.weight>=0&&['正常','停用'].includes(row.state)&&(row.kind==='目录'||required(row.route)&&required(row.path)&&(!row.external||/^https?:\/\//.test(row.url))));
  const allowedMenus=new Set([...existing(value.system),...menus.filter(m=>m.kind==='菜单').map(row=>row.label)]);
  const points=validRows(value.points,'code','权限点',row=>required(row.code)&&required(row.label)&&['查看','操作'].includes(row.kind)&&required(row.api)&&Array.isArray(row.menus)&&row.menus.length&&row.menus.every(menu=>allowedMenus.has(menu))&&Array.isArray(row.roles)&&row.roles.length&&row.roles.every(role=>['系统管理员','组织管理员'].includes(role)));
  f.setFieldsValue({code:value.code,name:value.name,version:value.version,system:value.system,menus,points});
  dirty.current=true;current.current=value.system;
  setImportErrors(errors.length?[...errors,'已带入 '+menus.length+' 个菜单、'+points.length+' 个权限点，关闭后可继续编辑']:[]);
  if(!errors.length)setJson(null);
  f.validateFields().catch(()=>go(0));
 }}>
 <input type="file" aria-label="选择 JSON 文件" accept=".json,application/json" onChange={async event=>{
   try{setJson(await event.target.files[0].text());setImportErrors([])}catch{setImportErrors(['无法读取文件'])}
 }}/>
 <Input.TextArea aria-label="JSON 内容" rows={10} value={json} onChange={e=>{setJson(e.target.value);setImportErrors([])}}/>
 {importErrors.length>0&&<ul role="alert">{importErrors.map(error=><li key={error}>{error}</li>)}</ul>}
 </FormDialog>}
 </section>
}
