import React,{useRef,useState} from 'react';
import {Alert,Button,Card,Checkbox,Collapse,Dropdown,Form,Input,InputNumber,Select,Space,Table,Tag} from 'antd';

import {ApartmentOutlined,CopyOutlined,DeleteOutlined,FullscreenOutlined,PlusOutlined,RedoOutlined,UndoOutlined,UserOutlined} from '@ant-design/icons';
import ConfirmBubble from './confirm-bubble';
import Drawer from './shared-drawer';
import FormDialog from './shared-form-dialog';
import PersonnelInput from './personnel-input';

const types=['审批','填写','抄送','条件分支','并行分支'];
const calendar=['自然日','工作日（周一至周五）','法定工作日'];
const operators=['等于','不等于','大于','小于','包含'];
const actions=['通知发起人','催办处理人','自动转办','自动跳过','回退到上一个节点','回退到发起节点'];
const terminalActions=actions.slice(2);
const notify=actions.slice(0,2);
const isBranch=node=>node.type.endsWith('分支');
const isDate=field=>field.type==='日期';
const makeId=()=>crypto.randomUUID();
const option=(label,value=label)=>({label,value});
const choices=values=>values.map(item=>option(item));
const branch=()=>({id:makeId(),name:'',conditions:[],target:'next'});
const condition=()=>({id:makeId(),join:'且',operator:'等于',value:''});
const timeoutInitial=()=>({mode:'自定义时间',amount:1,unit:'天',time:'09:00',calendar:'自然日',actions:[]});
const actionInitial=type=>({id:makeId(),type,messageMode:'引用消息模板',repeat:false});
const references={
 'WMS 仓储管理':{'采购入库单':[{id:'reference:code',title:'入库单号',type:'单行文字'},{id:'reference:date',title:'入库日期',type:'日期'},{id:'reference:amount',title:'采购金额',type:'数字'}]},
 'PIM 商品中台':{'调价申请单':[{id:'reference:amount',title:'调价金额',type:'数字'},{id:'reference:date',title:'生效日期',type:'日期'}]},
};
export function nodeFields(value){
 return value.source==='reference'?(references[value.system]?.[value.menu]||[]).map(field=>({...field,id:JSON.stringify([value.system,value.menu,field.id])})):value.fields;
}

function Picker({label,items,value,onChange,clear=false,disabled=false}){
 return <Select virtual={false} aria-label={label} placeholder={'请选择'+label} options={items} value={value||undefined} onChange={onChange} allowClear={clear} disabled={disabled} style={{minWidth:135}}/>;
}
function FormSelect({label,items,value,onChange,clear,disabled}){
 return <Form.Item label={label}><Picker {...{label,items,value,onChange,clear,disabled}}/></Form.Item>;
}
function Text({label,value,onChange}){
 return <Form.Item label={label}><Input aria-label={label} value={value||''} onChange={event=>onChange(event.target.value)}/></Form.Item>;
}
function fieldOptions(fields,selected){
 const items=fields.map(field=>option(field.title,String(field.id)));
 if(selected&&!items.some(item=>item.value===selected))items.push({...option('字段已失效，请重新选择',selected),disabled:true});
 return items;
}
function targetOptions(nodes){return nodes.map(node=>option(node.name,String(node.id)));}
function earlier(nodes,index){return [option('发起申请','start'),...targetOptions(nodes.slice(0,index).filter(node=>['审批','填写'].includes(node.type)))];}
function later(nodes,index){return [option('进入下一节点','next'),...targetOptions(nodes.slice(index+2)),option('流程结束','end')];}
function validValue(field,operator,value){
 if(value==null||!String(value).trim())return false;
 if(field.type==='数字')return operator!=='包含'&&Number.isFinite(Number(value));
 if(isDate(field))return operator!=='包含'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&!Number.isNaN(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
 return !['大于','小于'].includes(operator);
}
function timeoutIssue(timeout,fields){
 if(!timeout)return '';
 if(timeout.mode==='根据表单内字段'){
  if(!fields.some(field=>String(field.id)===timeout.field&&isDate(field)))return '请选择有效的表单日期字段';
 }else if(!Number.isInteger(timeout.amount)||timeout.amount<1||!/^([01]\d|2[0-3]):[0-5]\d$/.test(timeout.time))return '请完善超时触发时间';
 if(!timeout.actions.length)return '请添加超时执行动作';
 if(timeout.actions.filter(action=>terminalActions.includes(action.type)).length>1)return '超时流转动作互斥，请保留一项';
 for(const action of timeout.actions){
  if(action.type==='自动转办'&&!action.person?.trim())return '请选择转办对象';
  if(notify.includes(action.type)){
   if(action.messageMode==='引用消息模板'&&!action.template)return '请选择消息模板';
   if(action.messageMode==='自定义消息'&&![action.category,action.title,action.content].every(value=>value?.trim()))return '请填写消息分类、标题和内容';
   if(action.repeat&&(!Number.isInteger(action.interval)||action.interval<1))return '请输入有效的重复通知间隔';
  }
 }
 return '';
}
export function workflowIssue(value,allFlows=[],checkBinding=false){
 const fields=nodeFields(value);
 if(!value.nodes.some(node=>node.type==='审批'))return '请添加至少一个审批节点';
 for(const [index,node] of value.nodes.entries()){
  const prefix=(node.name||'未命名节点')+'：';
  if(!node.name.trim())return prefix+'请输入节点名称';
  if(!isBranch(node)){
   if(!node.assignee?.trim())return prefix+'请选择默认处理人';
   if(node.emptyHandler==='指定人员'&&!node.backup?.trim())return prefix+'请选择备用处理人';
  }
  if(node.rollback&&!earlier(value.nodes,index).some(item=>item.value===node.rollbackTarget))return prefix+'回退目标失效，请重新选择';
  if(Object.keys(node.permissions||{}).some(id=>!fields.some(field=>String(field.id)===id)))return prefix+'表单权限引用的字段已失效';
  const timeoutError=timeoutIssue(node.timeout,fields);
  if(timeoutError)return prefix+timeoutError;
  if(!isBranch(node))continue;
  if((node.branches||[]).length<2)return prefix+'请配置至少两个分支';
  const names=node.branches.map(item=>item.name.trim());
  if(names.some(name=>!name)||new Set(names).size!==names.length)return prefix+'请填写不同的分支名称';
  if(node.branches.some(item=>!later(value.nodes,index).some(target=>target.value===item.target)))return prefix+'请选择有效的分支去向';
  if(node.type==='并行分支'){
   const destinations=node.branches.map(item=>item.target);
   if(new Set(destinations).size!==destinations.length)return prefix+'并行分支应分别指向不同路径';
   const validJoins=later(value.nodes,index).filter(item=>item.value!=='next');
   if(!validJoins.some(item=>item.value===node.joinTarget))return prefix+'请选择有效的汇合节点';
   const position=key=>key==='end'?value.nodes.length:key==='next'?index+1:value.nodes.findIndex(item=>String(item.id)===key);
   if(destinations.some(key=>position(key)>=position(node.joinTarget)))return prefix+'汇合节点必须位于各路径之后';
   continue;
  }
  if(!node.branches.some(item=>item.id===node.defaultBranch))return prefix+'请选择默认分支';
  for(const item of node.branches){
   if(item.id!==node.defaultBranch&&!item.conditions.length)return prefix+'请配置非默认分支的条件';
   if(item.conditions.some(row=>{
    const field=fields.find(field=>String(field.id)===row.field);
    return !field||!validValue(field,row.operator,row.value);
   }))return prefix+'分支条件的字段、判断符或值不完整';
  }
 }
 if(value.extra.timeout!=null&&(!Number.isInteger(value.extra.timeout)||value.extra.timeout<1))return '请配置有效的流程超时时长';
 if(checkBinding&&value.source==='reference'&&allFlows.some(row=>row.id!==value.id&&row.state==='已启用'&&row.source==='reference'&&row.system===value.system&&row.menu===value.menu))return '该系统菜单已绑定已启用流程';
 return '';
}

function compare(field,row,sample){
 const raw=sample[row.field];
 if(!validValue(field,row.operator,raw))throw new Error('字段「'+field.title+'」缺失或类型不匹配');
 const number=field.type==='数字';
 const left=number?Number(raw):String(raw);
 const right=number?Number(row.value):String(row.value);
 switch(row.operator){
  case '等于':return left===right;
  case '不等于':return left!==right;
  case '大于':return left>right;
  case '小于':return left<right;
  case '包含':return left.includes(right);
  default:throw new Error('判断符无效');
 }
}
function BranchPreview({node,fields,destinations,onClose}){
 const [sample,setSample]=useState({});
 const [result,setResult]=useState(null);
 function run(){
  try{
   const fallback=node.branches.find(item=>item.id===node.defaultBranch);
   let selected;
   for(const item of node.branches){
    if(!item.conditions.length)continue;
    const comparisons=item.conditions.map(row=>{
     const field=fields.find(field=>String(field.id)===row.field);
     if(!field||!validValue(field,row.operator,row.value))throw new Error('分支条件不完整');
     return compare(field,row,sample);
    });
    if(comparisons.reduce((match,current,index)=>item.conditions[index].join==='或'?match||current:match&&current)){
     selected=item;break;
    }
   }
   selected??=fallback;
   if(!selected)throw new Error('未命中且缺少默认分支');
   const destination=destinations.find(item=>item.value===selected.target);
   if(!destination)throw new Error('分支去向失效');
   setResult({message:(selected.name||'未命名分支')+' → '+destination.label});
  }catch(error){setResult({message:'计算异常：'+error.message,error:true});}
 }
 return <FormDialog compact title="预览分支走向" open onOk={run} okText="计算走向" onCancel={onClose} cancelText="关闭">
  <Form layout="vertical">{fields.filter(field=>node.branches.some(item=>item.conditions.some(row=>row.field===String(field.id)))).map(field=>
   <Text key={field.id} label={field.title} value={sample[field.id]} onChange={value=>setSample({...sample,[field.id]:value})}/>)}</Form>
  {result&&<Alert type={result.error?'error':'success'} message={result.message}/>}
 </FormDialog>;
}

function Branches({node,fields,destinations,patch,readonly}){
 const [preview,setPreview]=useState(false);
 const conditional=node.type==='条件分支';
 const branches=node.branches||[];
 const update=(id,changes)=>patch({branches:branches.map(item=>item.id===id?{...item,...changes}:item)});
 function remove(item){patch({branches:branches.filter(branch=>branch.id!==item.id),defaultBranch:node.defaultBranch===item.id?undefined:node.defaultBranch});}
 return <>
  <Collapse items={branches.map((item,index)=>({key:item.id,label:item.name||'分支 '+(index+1),children:<>
   <Text label="分支名称" value={item.name} onChange={name=>update(item.id,{name})}/>
   <FormSelect label="分支去向" items={destinations} value={item.target} onChange={target=>update(item.id,{target})}/>
   {conditional&&<><div className="prd-condition-list">{item.conditions.map((row,i)=>{
    const updateRow=changes=>update(item.id,{conditions:item.conditions.map(r=>r.id===row.id?{...r,...changes}:r)});
    return <Space key={row.id} wrap>
     {i>0&&<Picker label="条件关系" items={choices(['且','或'])} value={row.join} onChange={join=>updateRow({join})}/>}
     <Picker label="应用字段" items={fieldOptions(fields,row.field)} value={row.field} onChange={field=>updateRow({field,value:''})}/>
     <Picker label="判断符" items={choices(operators)} value={row.operator} onChange={operator=>updateRow({operator})}/>
     <Input aria-label="条件值" placeholder="条件值" value={row.value} onChange={e=>updateRow({value:e.target.value})} style={{width:120}}/>
     {!readonly&&<Button danger type="link" onClick={()=>update(item.id,{conditions:item.conditions.filter(r=>r.id!==row.id)})}>删除条件</Button>}
    </Space>;
   })}</div>{!readonly&&<Button onClick={()=>update(item.id,{conditions:[...item.conditions,condition()]})}>添加条件</Button>}</>}
   {!readonly&&<Button danger type="link" onClick={()=>remove(item)}>删除分支</Button>}
  </>}))}/>
  {!readonly&&<Button className="prd-flow-spaced" onClick={()=>patch({branches:[...branches,branch()]})}>添加分支</Button>}
  {conditional?<><FormSelect label="默认分支" items={branches.map((item,index)=>option(item.name||'分支 '+(index+1),item.id))}
   value={node.defaultBranch} onChange={defaultBranch=>patch({defaultBranch})} clear/>
   {!readonly&&<Button onClick={()=>setPreview(true)}>预览分支走向</Button>}</>:
   <><FormSelect label="汇合节点" items={destinations.filter(item=>item.value!=='next')} value={node.joinTarget} onChange={joinTarget=>patch({joinTarget})}/>
    <Alert type="info" message="所有并行分支完成后汇合，再进入后续节点。"/></>}
  {preview&&<BranchPreview node={node} fields={fields} destinations={destinations} onClose={()=>setPreview(false)}/>}
 </>;
}

const messageTemplates={
 '审批超时提醒':'审批节点已超时，请打开任务中心查看处理进度。',
 '审批催办通知':'您有待处理的审批任务，请尽快办理。',
};

function TimeoutSettings({node,fields,onClose,onSave,readonly}){
 const [value,setValue]=useState(()=>structuredClone(node.timeout||timeoutInitial()));
 const [candidate,setCandidate]=useState(actions[0]);
 const [error,setError]=useState('');
 const [preview,setPreview]=useState(null);
 const patch=changes=>setValue(current=>({...current,...changes}));
 const updateAction=(id,changes)=>patch({actions:value.actions.map(action=>action.id===id?{...action,...changes}:action)});
 const footer=readonly?<Button onClick={onClose}>关闭</Button>:<Space>
  {node.timeout&&<Button danger onClick={()=>onSave(null)}>清除配置</Button>}
  <Button onClick={onClose}>取消</Button>
  <Button type="primary" onClick={()=>{
   const invalid=timeoutIssue(value,fields);
   if(invalid){setError(invalid);return;}
   onSave(value);
  }}>确定</Button>
 </Space>;
 return <>
  <FormDialog title="节点超时设置" open onCancel={onClose} footer={footer}>
   {error&&<Alert className="prd-flow-spaced" type="error" message={error}/>}
   <Form layout="vertical" disabled={readonly}>
    <FormSelect label="超时触发时间" items={choices(['自定义时间','根据表单内字段'])} value={value.mode} onChange={mode=>patch({mode})}/>
    {value.mode==='根据表单内字段'?<FormSelect label="表单日期字段" items={fieldOptions(fields.filter(isDate),value.field)} value={value.field} onChange={field=>patch({field})}/>:
     <Form.Item label="到达节点后"><Space wrap>
      <InputNumber min={1} precision={0} aria-label="节点超时时长" value={value.amount} onChange={amount=>patch({amount})}/>
      <Picker label="时长单位" items={choices(['天','小时','分钟'])} value={value.unit} onChange={unit=>patch({unit})}/>
      <Input type="time" aria-label="指定触发时间" value={value.time} onChange={e=>patch({time:e.target.value})}/>
     </Space></Form.Item>}
    <FormSelect label="日期计算方式" items={choices(calendar)} value={value.calendar} onChange={calendar=>patch({calendar})}/>
    {value.actions.map(action=>{
     const update=changes=>updateAction(action.id,changes);
     return <Card size="small" key={action.id} className="prd-flow-spaced" title={action.type}
      extra={!readonly&&<Button type="link" danger onClick={()=>patch({actions:value.actions.filter(item=>item.id!==action.id)})}>删除动作</Button>}>
      {action.type==='自动转办'&&<Form.Item label="转办对象">{readonly?<Input value={action.person} disabled/>:<PersonnelInput label="转办对象" value={action.person} onChange={person=>update({person})}/>}</Form.Item>}
      {notify.includes(action.type)&&<>
       <FormSelect label="消息通知" items={choices(['引用消息模板','自定义消息'])} value={action.messageMode} onChange={messageMode=>update({messageMode})}/>
       {action.messageMode==='引用消息模板'?<>
        <FormSelect label="消息模板" items={choices(Object.keys(messageTemplates))} value={action.template} onChange={template=>update({template})}/>
        {action.template&&<Button disabled={false} onClick={()=>setPreview(action.template)}>预览消息模板</Button>}
       </>:<>
        <Text label="消息分类" value={action.category} onChange={category=>update({category})}/>
        <Text label="消息标题" value={action.title} onChange={title=>update({title})}/>
        <Form.Item label="消息内容"><Input.TextArea aria-label="消息内容" value={action.content||''} onChange={e=>update({content:e.target.value})}/></Form.Item>
       </>}
       <Checkbox checked={Boolean(action.repeat)} onChange={e=>update({repeat:e.target.checked})}>重复通知</Checkbox>
       {action.repeat&&<Form.Item label="每隔多少分钟"><InputNumber aria-label="重复通知间隔" min={1} precision={0} value={action.interval} onChange={interval=>update({interval})}/></Form.Item>}
      </>}
     </Card>;
    })}
    {!readonly&&<Space wrap><Picker label="超时动作类型" items={choices(actions.filter(type=>node.type!=='填写'||notify.includes(type)))} value={candidate} onChange={setCandidate}/>
     <Button onClick={()=>patch({actions:[...value.actions,actionInitial(candidate)]})}>添加动作</Button></Space>}
   </Form>
  </FormDialog>
  {preview&&<FormDialog compact title={preview} open footer={<Button onClick={()=>setPreview(null)}>关闭</Button>} onCancel={()=>setPreview(null)}>{messageTemplates[preview]}</FormDialog>}
 </>;
}

function NodeSettings({node,nodes,fields,patch,readonly,onClose,move}){
 const [timeout,setTimeoutOpen]=useState(false);
 const index=nodes.findIndex(item=>item.id===node.id);
 const approval=node.type==='审批';
 const filling=node.type==='填写';
 const personLabel=approval?'默认处理人':filling?'默认填写人':'默认抄送人';
 const sourceKinds={'从用户选择':'user','从用户组选择':'userGroup','从角色选择':'role','从部门选择':'department','从职位选择':'position'};
 const sourceKind=sourceKinds[node.assigneeSource]||'user';
 const flag=(label,key)=><Form.Item><Checkbox checked={Boolean(node[key])} onChange={e=>patch({[key]:e.target.checked})}>{label}</Checkbox></Form.Item>;
 return <Drawer title={node.type+'配置'} size={650} open onClose={onClose} mask={{closable:false}}>
  <Form layout="vertical" disabled={readonly}>
   <Text label="节点配置名称" value={node.name} onChange={name=>patch({name})}/>
   {approval&&<FormSelect label="审批类型" items={choices(['依次审批','或签','会签'])} value={node.sign||'或签'} onChange={sign=>patch({sign})}/>}
   {!readonly&&<Form.Item label="节点位置"><Space>
    <Button disabled={index===0} onClick={()=>move(index,-1)}>上移</Button>
    <Button disabled={index===nodes.length-1} onClick={()=>move(index,1)}>下移</Button>
   </Space></Form.Item>}
   {isBranch(node)?<Branches node={node} fields={fields} destinations={later(nodes,index)} patch={patch} readonly={readonly}/>:
    <>
     <FormSelect label="处理人来源" items={choices(approval?['从用户选择','从用户组选择','从角色选择','从部门选择','从职位选择']:['从用户选择'])}
      value={node.assigneeSource||'从用户选择'} onChange={assigneeSource=>patch({assigneeSource,assignee:''})}/>
     <Form.Item label={personLabel}>{readonly?<Input value={node.assignee} disabled/>:<PersonnelInput label={personLabel} kind={sourceKind} value={node.assignee} onChange={assignee=>patch({assignee})}/>}</Form.Item>
     {(approval||filling)&&<>
      <FormSelect label="处理人为空时" items={choices(['自动跳过','流程报异常','指定人员'])} value={node.emptyHandler||'自动跳过'} onChange={emptyHandler=>patch({emptyHandler})}/>
      {node.emptyHandler==='指定人员'&&<Form.Item label="备用处理人">{readonly?<Input value={node.backup} disabled/>:<PersonnelInput label="备用处理人" value={node.backup} onChange={backup=>patch({backup})}/>}</Form.Item>}
     </>}
     {approval&&<>
      <FormSelect label="处理人重复时" items={choices(['不跳过','跳过重复处理人','仅跳过相邻重复处理人'])} value={node.dedup||'不跳过'} onChange={dedup=>patch({dedup})}/>
      <Form.Item><Checkbox checked={node.feedbackEnabled!==false} onChange={event=>patch({feedbackEnabled:event.target.checked})}>处理人反馈</Checkbox></Form.Item>
      {node.feedbackEnabled!==false&&<Form.Item label="需填写反馈的操作"><Checkbox.Group options={['通过','驳回','撤回','作废']} value={node.feedback??['通过','驳回','撤回','作废']} onChange={feedback=>patch({feedback})}/></Form.Item>}
      {flag('转交','transfer')}{node.transfer&&<Text label="转交范围" value={node.transferScope??'工作区所有成员'} onChange={transferScope=>patch({transferScope})}/>}
      {flag('加签','addSigner')}{node.addSigner&&<>
       <FormSelect label="加签方式" items={choices(['前加签','后加签'])} value={node.signerMode||'后加签'} onChange={signerMode=>patch({signerMode})}/>
       <Text label="加签范围" value={node.signerScope??'工作区所有成员'} onChange={signerScope=>patch({signerScope})}/>
      </>}
      {flag('流程撤回','recall')}
      {flag('流程回退','rollback')}
      {node.rollback&&<FormSelect label="回退目标" items={earlier(nodes,index)} value={node.rollbackTarget} onChange={rollbackTarget=>patch({rollbackTarget})} clear/>}
      {node.rollback&&node.rollbackTarget&&!earlier(nodes,index).some(item=>item.value===node.rollbackTarget)&&
       <Alert type="warning" message="原回退目标已失效，请重新选择"/>}
     </>}
     {filling&&<Form.Item label="表单权限">
      {Object.keys(node.permissions||{}).some(id=>!fields.some(field=>String(field.id)===id))&&<Alert type="warning" message="表单权限中有失效字段"
       action={!readonly&&<Button size="small" onClick={()=>patch({permissions:Object.fromEntries(Object.entries(node.permissions).filter(([id])=>fields.some(field=>String(field.id)===id)))})}>清除失效字段</Button>}/>}
      <Table size="small" rowKey="id" pagination={false} dataSource={fields}
      columns={[{title:'表单字段',dataIndex:'title'},{title:'权限',render:(_,field)=><Picker label={field.title+'权限'} items={choices(['可编辑','只读','隐藏'])}
       value={node.permissions?.[field.id]||'只读'} onChange={permission=>patch({permissions:{...node.permissions,[field.id]:permission}})}/>}]} /></Form.Item>}
     {(approval||filling)&&<Form.Item label="超时设置"><Button disabled={readonly&&!node.timeout} onClick={()=>setTimeoutOpen(true)}>{node.timeout?'已设置':'请设置'}</Button></Form.Item>}
    </>}
  </Form>
  {timeout&&<TimeoutSettings node={node} fields={fields} readonly={readonly} onClose={()=>setTimeoutOpen(false)}
   onSave={timeout=>{patch({timeout});setTimeoutOpen(false);}}/>}
 </Drawer>;
}

const nodeLabel=type=>type.endsWith('分支')?type:type+'节点';

export default function FlowDesign({value,change,readonly}){
 const [opened,setOpened]=useState(null);
 const trigger=useRef(null);
 const [full,setFull]=useState(false);
 const [past,setPast]=useState([]);
 const [future,setFuture]=useState([]);
 const nodes=value.nodes;
 const active=nodes.find(node=>node.id===opened);
 const fields=nodeFields(value);
 function commit(next){
  setPast(items=>[...items,nodes]);
  setFuture([]);
  change({nodes:next});
 }
 function undo(){
  setFuture(items=>[nodes,...items]);
  change({nodes:past.at(-1)});
  setPast(items=>items.slice(0,-1));
 }
 function redo(){
  setPast(items=>[...items,nodes]);
  change({nodes:future[0]});
  setFuture(items=>items.slice(1));
 }
 function patch(id,changes){commit(nodes.map(node=>node.id===id?{...node,...changes}:node));}
 function move(index,delta){
  const next=[...nodes];
  [next[index],next[index+delta]]=[next[index+delta],next[index]];
  commit(next);
 }
 function copy(node,index){
  const clone=structuredClone(node);
  clone.id=makeId();clone.name=node.name+' 副本';
  commit([...nodes.slice(0,index+1),clone,...nodes.slice(index+1)]);
 }
 function add(type,index){
  const node={id:makeId(),type,name:type==='审批'?'未命名节点':nodeLabel(type),assignee:'',sign:'或签'};
  if(isBranch(node))node.branches=[branch(),branch()];
  commit([...nodes.slice(0,index+1),node,...nodes.slice(index+1)]);
  trigger.current=null;
  setOpened(node.id);
 }
 function insertion(index){
  return <Dropdown trigger={['click']} menu={{items:types.map(key=>({key,label:nodeLabel(key)})),onClick:({key})=>add(key,index)}}>
   <Button shape="circle" type="primary" size="small" icon={<PlusOutlined/>} aria-label="添加节点"/>
  </Dropdown>;
 }
 function openNode(event,node){
  if(event.target.closest('button'))return;
  trigger.current=event.currentTarget;
  setOpened(node.id);
 }
 return <section className={'eos-flow-designer '+(full?'eos-fullscreen':'')} aria-label="流程编排"
  onKeyDown={event=>{if(full&&event.key==='Escape')setFull(false);}}>
  <div className="eos-flow-tools">
   <Tag>流程配置{readonly?' · 只读':''}</Tag>
   {!readonly&&<Space>
    <Button aria-label="撤销" icon={<UndoOutlined/>} disabled={!past.length} onClick={undo}>撤销</Button>
    <Button aria-label="恢复" icon={<RedoOutlined/>} disabled={!future.length} onClick={redo}>恢复</Button>
   </Space>}
   <Button aria-label={full?'退出全屏':'全屏'} icon={<FullscreenOutlined/>} onClick={()=>setFull(!full)}>{full?'退出全屏':'全屏'}</Button>
  </div>
  <div className="eos-flow-canvas">
   <div className="eos-terminal start"><UserOutlined/> 流程发起</div>
   <div className="eos-connector"/>
   {!readonly&&insertion(-1)}
   {nodes.map((node,index)=><React.Fragment key={node.id}>
    {!readonly&&<div className="eos-connector"/>}
    <article className={'eos-node '+(node.id===opened?'selected':'')} tabIndex={0}
     aria-label={node.name} data-flow-node={node.id} onClick={event=>openNode(event,node)}
     onKeyDown={event=>{if(event.target===event.currentTarget&&['Enter',' '].includes(event.key)){event.preventDefault();trigger.current=event.currentTarget;setOpened(node.id);}}}>
     <header className={'node-'+nodeLabel(node.type)}>
      <span><ApartmentOutlined/> {nodeLabel(node.type)}</span>
      {!readonly&&<Space>
       <Button type="text" size="small" aria-label="复制节点" icon={<CopyOutlined/>} onClick={()=>copy(node,index)}/>
       <ConfirmBubble title="是否确认删除该节点？" okText="删除" cancelText="取消" onConfirm={()=>{
        commit(nodes.filter(item=>item.id!==node.id));
        if(opened===node.id)setOpened(null);
       }}><Button type="text" size="small" icon={<DeleteOutlined/>} aria-label="删除节点"/></ConfirmBubble>
      </Space>}
     </header>
     <strong>{node.name}</strong>
     <p>{isBranch(node)?(node.branches||[]).length+' 条路径'+(node.defaultBranch?' · 已设默认分支':''):node.assignee||'请选择处理人'}</p>
     {node.type==='审批'&&<span className="eos-muted">{node.sign||'或签'}</span>}
     {isBranch(node)&&<div className="eos-branches">{(node.branches||[]).map(item=>{
      const condition=item.conditions[0];
      const field=fields.find(entry=>String(entry.id)===condition?.field);
      return <span key={item.id}>{item.name||'未命名分支'}{field?' · '+field.title+condition.operator+condition.value:''}</span>;
     })}</div>}
    </article>
    <div className="eos-connector"/>
    {!readonly&&insertion(index)}
   </React.Fragment>)}
   {(!readonly||!nodes.length)&&<div className="eos-connector"/>}
   <div className="eos-terminal end">流程结束</div>
  </div>
  {active&&<NodeSettings key={active.id} node={active} nodes={nodes} fields={fields} patch={changes=>patch(active.id,changes)}
   readonly={readonly} move={move} onClose={()=>{
    const fallback=document.querySelector('[data-flow-node="'+CSS.escape(String(active.id))+'"]');
    const opener=trigger.current?.isConnected?trigger.current:fallback;
    setOpened(null);
    requestAnimationFrame(()=>opener?.focus());
   }}/>}
 </section>;
}
