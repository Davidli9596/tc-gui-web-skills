import ListAction from './list-action';
import React,{useEffect,useRef,useState} from 'react';
import {Button,Checkbox,DatePicker,Descriptions,Dropdown,Empty,Form,Input,InputNumber,Radio,Select,Space,Table,Tabs,Tag,Timeline,message} from 'antd';
import QueryForm from './query-form';
import ListPagination from './list-pagination';
import FormDialog from './shared-form-dialog';
import TabEditor,{EditorMode} from './tab-editor';
import UnsavedConfirm from './unsaved-confirm';
import {ListToolbar} from './table-tools';
import {validateFieldConfiguration} from './form-field-validation';
import {Designer,ReferencePicker} from './approval-template-demo';
import {approvalReferenceCatalog,approvalReferenceValid} from './prd-reference-catalog';
import emptyContent from './empty-content.svg';
import PersonnelInput from './personnel-input';
import FlowDesign,{workflowIssue} from './prd-flow-design';

const categories=['费用类','人事类','采购类','权限类','通用类','销售类'];
const modules=['商品管理','财务管理','人事管理','仓储管理'];
const states=['草稿','已启用','已停用'];
const instanceStates=['草稿','审批中','已驳回','已撤销','待执行','执行中','已完成','已作废'];
const configTabs=['基础信息','表单设计','添加流程','拓展设置'];
const version='tc-prd-6949-alpha47:';
const stamp={草稿:'default',已启用:'green',已停用:'default',审批中:'processing',已通过:'success',已驳回:'error',已撤回:'default',已撤销:'default',待执行:'warning',执行中:'processing',已完成:'success',已作废:'error'};
const options=values=>values.map(value=>({label:value,value}));
const matches=(value,query)=>String(value??'').toLowerCase().includes(String(query??'').trim().toLowerCase());
const dateMatch=(value,range)=>!range?.some(Boolean)||Boolean(value&&(!range[0]||value.slice(0,10)>=range[0].format('YYYY-MM-DD'))&&(!range[1]||value.slice(0,10)<=range[1].format('YYYY-MM-DD')));
const select=(items,placeholder)=><Select allowClear options={options(items)} placeholder={placeholder}/>;
const date=()=> <DatePicker.RangePicker placeholder={['开始时间','结束时间']}/>;
const now=()=>new Date().toLocaleString('sv-SE');
const initial=()=>({name:'',category:'',module:'',source:'reference',system:'',menu:'',fields:[],formMeta:{},nodes:[],extra:{},state:'草稿'});
const makeField=(id,title,type)=>({id,title,label:title,type,description:'',placeholder:'',options:[],settings:{}});
const finance={...initial(),source:'manual',id:'T002',name:'财务集成审批模板',category:'销售类',module:'商品管理',state:'已启用',revision:1,creator:'Admin',created:'2026-11-26 09:00:00',updated:'2026-11-26 09:00:00',updater:'Admin',
 fields:[makeField(1,'出库单号','单行文字'),makeField(2,'计划出库日期','日期'),makeField(3,'财务核对说明','多行文字')],
 nodes:[{id:1,name:'销售主管审批',type:'审批',assignee:'销售主管',sign:'或签'},{id:2,name:'仓储发货确认',type:'审批',assignee:'仓储内勤',sign:'依次审批'}],
 extra:{finish:['通知发起人'],withdraw:['通知当前处理人'],days:'自然日',timeout:24,mark:true}};
const procurement={...finance,id:'T001',name:'标准采购审批模板',category:'采购类',source:'reference',system:'WMS 仓储管理',menu:'采购入库单',fields:[],nodes:[{id:1,name:'财务复核',type:'审批',assignee:'财务审核员',sign:'会签'}],extra:{finish:['通知所有审批人']}};
const seeds={templates:[procurement,finance,{...initial(),id:'T003',name:'费用模板草稿',creator:'Admin',created:'2026-11-26 08:30:00'},{...procurement,id:'T004',name:'历史采购模板',state:'已停用'}],flows:[
 {...procurement,id:'F001',name:'商品采购入库审批流',templateId:'T001',editOwner:'1312 小九'},
 {...finance,id:'F002',name:'销售出库审批流',templateId:'T002'},
 {...finance,id:'F003',name:'历史销售流程',state:'已停用'}]};
function read(key,fallback){try{return JSON.parse(localStorage.getItem(version+key))??fallback;}catch{return fallback;}}
function useSaved(key,fallback){
 const [value,set]=useState(()=>read(key,fallback));
 useEffect(()=>{
  function reload(event){if(event.detail===key)set(read(key,fallback));}
  window.addEventListener('prd-data-change',reload);
  return ()=>window.removeEventListener('prd-data-change',reload);
 },[key,fallback]);
 function save(next){writeSaved(key,next);set(next);}
 return [value,save];
}
function writeSaved(key,value){
 localStorage.setItem(version+key,JSON.stringify(value));
 window.dispatchEvent(new CustomEvent('prd-data-change',{detail:key}));
}
const logRows=[
 {id:1,receive:'2026-12-01 09:00:00',operate:'2026-12-02 10:00:00',node:'财务复核',operator:'2688 韩雪',action:'通过',system:'推进下一节点'},
 {id:2,receive:'2026-12-02 09:00:00',operate:'',node:'仓储确认',operator:'2807 周强',action:'待处理',system:'发送待办提醒'},
 {id:3,receive:'2026-11-30 15:00:00',operate:'2026-11-30 15:00:00',node:'发起申请',operator:'3258 张三',action:'提交',system:'生成审批待办'},
];
const instances=['审批中','已完成','已驳回','已撤销','已作废','草稿','待执行','执行中'].map((state,i)=>({
 id:'INS-6949-00'+(i+1),name:i%2?'销售出库审批流':'商品采购入库审批流',template:i%2?finance.name:procurement.name,
 system:i%2?'OMP 统一订单（本地示例）':'WMS 仓储管理（06）',document:['采购入库单','销售出库单','生鲜采购入库单','门店出库单','历史采购入库单','草稿采购单','待执行采购单','执行中采购单'][i],
 code:'02026120100'+(i+1),revision:1,creator:i%2?'3264 李四':'3258 张三',started:'2026-11-'+(30-i)+' 14:00:00',
 current:['审批中','执行中','待执行'].includes(state)?(i?'财务复核、仓储确认':'仓储确认'):state==='草稿'?'—':'流程结束',handler:['审批中','执行中','待执行'].includes(state)?(i?'2688 韩雪、2807 周强':'2807 周强'):'—',state,age:state==='审批中'?'1 天 1 小时':state==='执行中'?'2 小时':state==='待执行'?'30 分钟':'—',ageMinutes:state==='审批中'?1500:state==='执行中'?120:state==='待执行'?30:0,
 logs:state==='草稿'?[]:i?logRows.filter(row=>row.operate).map(row=>({...row,action:row.id===1?state:row.action})):logRows,
}));
const column=(key,title,render)=>({key,dataIndex:key,title,render});
const colsConfig=kind=>[
 column('seq','序号',(_,row,i)=>i+1),column('name',kind+'名称'),column('category','流程分类'),column('module','业务模块'),
 column('revision','版本号',(value,row)=>row.state!=='草稿'&&value?'V'+value:'—'),column('state',kind+'状态',value=><Tag color={stamp[value]}>{value}</Tag>),
 column('creator','创建人'),column('created','创建时间'),column('updater','更新人'),column('updated','更新时间'),
];
const instanceCols=[column('seq','序号',(_,r,i)=>i+1),column('name','流程名称'),column('system','所属系统'),column('template','所属流程模板'),column('document','单据名称'),column('code','单据编码'),column('creator','发起人'),column('started','发起时间'),column('current','当前节点'),column('handler','当前处理人'),column('state','单据状态',value=><Tag color={stamp[value]}>{value}</Tag>),column('age','停留时长')];

function DataList({rows,fields,apply,columns,actions,sortable=[],filterable=[],defaultSort}){
 const [form]=Form.useForm();
 const [filters,setFilters]=useState({});
 const [keyword,setKeyword]=useState('');
 const [preferences,setPreferences]=useState(null);
 const [columnFilters,setColumnFilters]=useState({});
 const [searchReset,setSearchReset]=useState(0);
 const [sort,setSort]=useState(defaultSort?{key:defaultSort,order:'descend'}:{});
 const [page,setPage]=useState(1);
 const [pageSize,setPageSize]=useState(50);
 const target=useRef(null);
 const spec=columns.map(({key,title})=>[key,title]);
 const arranged=preferences?preferences.filter(p=>p.visible).map(p=>({...columns.find(c=>c.key===p.key),fixed:p.pin||undefined})):columns;
 const data=rows.filter(row=>apply(row,filters)&&(!keyword||columns.some(({key})=>matches(row[key],keyword))));
 if(sort.key&&sort.order){
  const direction=sort.order==='ascend'?1:-1;
  data.sort((left,right)=>(sort.key==='age'?left.ageMinutes-right.ageMinutes:String(left[sort.key]??'').localeCompare(String(right[sort.key]??''),'zh-CN',{numeric:sort.key!=='code'}))*direction);
 }
 const current=Math.min(page,Math.max(1,Math.ceil(data.length/pageSize)));
 const offset=(current-1)*pageSize;
 const pageRows=data.slice(offset,offset+pageSize);
 const pageColumns=arranged.map(col=>{
  if(col.key==='seq')return {...col,render:(_,row,index)=>index+1};
  const next={...col};
  if(sortable.includes(col.key))Object.assign(next,{sorter:true,sortOrder:sort.key===col.key?sort.order:null});
  if(filterable.includes(col.key))Object.assign(next,{
   filters:[...new Set(pageRows.flatMap(row=>['current','handler'].includes(col.key)?String(row[col.key]||'').split('、'):row[col.key]).filter(Boolean))].map(value=>({text:value,value})),
   filteredValue:columnFilters[col.key]||null,
   onFilter:(value,row)=>['current','handler'].includes(col.key)?String(row[col.key]||'').split('、').includes(value):row[col.key]===value,
  });
  return next;
 });

 return <div className="prd-list">
  <QueryForm form={form} fields={fields} onQuery={value=>{setFilters(value);setPage(1);}} onReset={()=>{setFilters({});setColumnFilters({});setKeyword('');setSearchReset(count=>count+1);setPage(1);}}/>
  <section className="results plan-result prd-results workflow-table-region" ref={target}>
   <ListToolbar columns={spec} actions={actions} targetRef={target} onSearch={value=>{setKeyword(value);setPage(1);}} searchReset={searchReset} onColumns={setPreferences}/>
   <Table rowKey="id" columns={pageColumns} dataSource={pageRows}
    className="tc-table-region" scroll={{x:'max-content'}} pagination={false}
    onChange={(_,filters,next,extra)=>{
     if(extra.action==='filter')setColumnFilters(filters);
     if(extra.action==='sort'){setSort(next.order?{key:next.columnKey,order:next.order}:{});setPage(1);}
    }}/>
   <ListPagination className="prd-pagination" aria-label="分页栏" current={current} pageSize={pageSize} total={data.length} showSizeChanger showQuickJumper
     pageSizeOptions={[10,20,50,100,300,500,1000]} showTotal={count=>'共 '+count+' 条'}
     onChange={(next,size)=>{setColumnFilters({});setPage(size===pageSize?next:1);setPageSize(size);}}/>
  </section>
 </div>;
}

function RowActions({row,edit,detail,transition,useTemplate}){
 const commands=row.state==='已启用'?(useTemplate?['选用','停用']:[]):row.state==='已停用'?['启用','删除']:[];
 return <Space size={12}>
  <Button type="link" size="small" onClick={edit}>编辑</Button><Button type="link" size="small" onClick={detail}>详情</Button>
  {row.state==='草稿'&&<Button type="link" danger size="small" onClick={()=>transition('删除')}>删除</Button>}
  {row.state==='已启用'&&!useTemplate&&<Button type="link" size="small" onClick={()=>transition('停用')}>停用</Button>}
  {commands.length>0&&<Dropdown trigger={['click']} menu={{items:commands.map(label=>({key:label,label,danger:label==='删除'})),onClick:({key})=>key==='选用'?useTemplate():transition(key)}}><Button type="link" size="small">更多</Button></Dropdown>}
 </Space>;
}

function CreateFlow({request,onClose,onCreate,afterClose}){
 const [mode,setMode]=useState(request?.id?'template':'blank');
 const [id,setId]=useState(request?.id);
 const [error,setError]=useState(false);
 const templates=read('templates',seeds.templates).filter(row=>row.state==='已启用');
 return <FormDialog compact title="新增流程" open={!request.closed} onCancel={onClose} afterClose={afterClose} okText="确定" cancelText="取消" onOk={()=>{
  const source=templates.find(row=>row.id===id);
  if(mode==='template'&&!source){setError(true);return;}
  onCreate(mode==='template'?source:null);
 }}>
  <Radio.Group value={mode} onChange={event=>{setMode(event.target.value);setError(false);}} className="prd-create-options">
   <Radio value="blank"><strong>空白创建</strong><span>从零开始手动配置审批节点与规则</span></Radio>
   <Radio value="template"><strong>选用流程模板</strong><span>从已启用的模板复制配置</span></Radio>
  </Radio.Group>
  {mode==='template'&&<Form layout="vertical"><Form.Item label="选择流程模板" required validateStatus={error?'error':undefined} help={error?'请选择流程模板':undefined}>
   <Select aria-label="选择流程模板" allowClear placeholder="请选择已启用的流程模板" value={id}
    options={templates.map(row=>({value:row.id,label:row.name}))} onChange={value=>{setId(value);setError(false);}}/>
  </Form.Item></Form>}
 </FormDialog>;
}

function EntryForm({value,change,readonly,kind}){
 if(readonly)return <Descriptions bordered size="small" column={2} items={[
  [kind+'名称',value.name],['流程分类',value.category],['业务模块',value.module],['版本号',value.state!=='草稿'&&value.revision?'V'+value.revision:'—'],
  [kind+'状态',value.state],['创建人',value.creator],['创建时间',value.created],['更新人',value.updater],['更新时间',value.updated],
 ].map(([label,children])=>({key:label,label,children:children||'—'}))}/>;
 return <Form layout="horizontal" labelAlign="right" labelWrap className="tc-editor-centered prd-entry-form" labelCol={{flex:'112px'}} wrapperCol={{flex:'1 1 0'}}>
  <Form.Item label={kind+'名称'} required><Input aria-label={kind+'名称'} placeholder={'请输入'+kind+'名称'} value={value.name} onChange={e=>change({name:e.target.value})}/></Form.Item>
  <Form.Item label="流程分类" required><Select aria-label="流程分类" placeholder="请选择流程分类" options={options(categories)} value={value.category||undefined} onChange={category=>change({category})}/></Form.Item>
  <Form.Item label="业务模块" required><Select aria-label="业务模块" placeholder="请选择业务模块" options={options(modules)} value={value.module||undefined} onChange={module=>change({module})}/></Form.Item>
 </Form>;
}

function FormConfig({value,change,readonly}){
 const [next,setNext]=useState(null);
 const FormRegion=readonly?React.Fragment:EditorMode;
 const clearSource=mode=>change({source:mode,system:'',menu:'',fields:[],formMeta:{}});
 function source(mode){
  if(mode===value.source)return;
  if(value.source==='manual'?(value.fields.length||Object.values(value.formMeta||{}).some(Boolean)):value.system&&value.menu)setNext(mode);
  else clearSource(mode);
 }
 return <>
  {readonly?<p>表单来源 {value.source==='manual'?'手动设计表单':'引用系统单据'}</p>:
   <Radio.Group value={value.source} onChange={e=>source(e.target.value)} className="prd-source">
    <Radio value="reference">引用系统单据</Radio><Radio value="manual">手动设计表单</Radio>
   </Radio.Group>}
  <FormRegion>{value.source==='manual'?(readonly?
   <><Descriptions size="small" bordered items={[{key:'name',label:'表单名称',children:value.formMeta?.name||'—'},{key:'system',label:'所属系统',children:value.formMeta?.system||'—'},{key:'description',label:'表单说明',children:value.formMeta?.description||'—'}]}/><Table pagination={false} rowKey="id" columns={[column('title','字段名称'),column('type','字段类型'),column('description','字段说明'),column('placeholder','占位提示'),column('required','必填',v=>v?'是':'否'),column('hidden','隐藏',v=>v?'是':'否'),column('settings','属性配置',(_,row)=><div className="prd-history-value">{JSON.stringify({...row.settings,选项:row.options?.map(item=>item.label)})}</div>)]} dataSource={value.fields}/></>:
   <Designer fields={value.fields} setFields={update=>change({fields:typeof update==='function'?update(value.fields):update})} meta={value.formMeta} systemOptions={approvalReferenceCatalog.map(({name,code})=>({value:name,label:`${name}（${code}）`}))} numberStyles={[{label:'数字',value:'decimal'},{label:'金额',value:'decimal-amount'}]} onMetaChange={patch=>change({formMeta:{...value.formMeta,...patch}})}/>):
   readonly?<Descriptions bordered items={[{key:'system',label:'所属系统',children:value.system||'—'},{key:'menu',label:'业务单据',children:value.menu||'—'}]}/>:
   <ReferencePicker system={value.system} menu={value.menu} onChange={change} catalog={approvalReferenceCatalog}/>}</FormRegion>
  <FormDialog compact title="切换表单来源" open={Boolean(next)} onCancel={()=>setNext(null)} okText="确认切换" cancelText="取消"
   onOk={()=>{clearSource(next);setNext(null);}}>切换后将清空当前表单配置。</FormDialog>
 </>;
}

function ExtraConfig({value,change,readonly}){
 const extra=value.extra;
 const update=(key,setting)=>change({extra:{...extra,[key]:setting}});
 const notice=(key,label,items,fallback=[]) => <Form.Item label={label}><Checkbox.Group options={items} value={extra[key]??fallback} onChange={values=>update(key,values)}/></Form.Item>;
 return <Form layout="vertical" disabled={readonly} className="prd-fields">
  {notice('finish','流程结束后通知',['通知发起人','通知所有审批人'],['通知发起人'])}
  {notice('exception','流程异常通知',['通知发起人','自定义选择'])}
  {(extra.exception||[]).includes('自定义选择')&&<Form.Item label="异常通知对象"><Select aria-label="异常通知对象" mode="tags" value={extra.exceptionPeople||[]} onChange={people=>update('exceptionPeople',people)}/></Form.Item>}
  {notice('withdraw','发起人撤回通知',['通知当前处理人'],['通知当前处理人'])}
  <Form.Item label="处理人排除设置"><Select aria-label="处理人排除设置" mode="tags" value={extra.excluded||[]} onChange={people=>update('excluded',people)}/></Form.Item>
  {notice('dedup','审批去重',['发起人与审批人相同时自动跳过','同一审批人多次出现时自动去重'])}
  <Form.Item label="日期计算方式"><Select value={extra.days||'自然日'} options={options(['自然日','工作日（周一至周五）','法定工作日'])} onChange={days=>update('days',days)}/></Form.Item>
  <Form.Item label="超时条件"><Space><span>当前审批任务停留</span><InputNumber aria-label="超时时长" min={1} value={extra.timeout} onChange={timeout=>update('timeout',timeout)}/><Select aria-label="流程超时单位" value={extra.timeoutUnit||'小时'} options={options(['分钟','小时','天'])} onChange={timeoutUnit=>update('timeoutUnit',timeoutUnit)} style={{width:96}}/></Space></Form.Item>
  <Form.Item><Checkbox checked={extra.mark!==false} onChange={e=>update('mark',e.target.checked)}>流程标记为超时</Checkbox></Form.Item>
  <Form.Item label="流程超时动作"><Select aria-label="流程超时动作" allowClear value={extra.timeoutAction} options={options(['消息提醒'])} onChange={action=>update('timeoutAction',action)}/></Form.Item>
 </Form>;
}

function activationIssue(value,kind){
 const invalid=[
  [!value.name.trim(),'请输入'+kind+'名称','0'],[!value.category,'请选择流程分类','0'],[!value.module,'请选择业务模块','0'],
  [value.source==='reference'&&!approvalReferenceValid(value.system,value.menu),'请选择有效的系统和单据','1'],
  [value.source==='manual'&&(!value.fields.length||value.fields.some(field=>!field.title?.trim())),'请完善表单字段','1'],
 ].find(([failed])=>failed);
 if(invalid)return {tab:invalid[2],message:invalid[1]};
 for(const field of value.fields){
  const fieldIssue=validateFieldConfiguration(field);
  if(fieldIssue)return {tab:'1',message:field.title+'：'+fieldIssue};
  const settings=field.settings||{},validOptions=new Set([...field.options.map(option=>option.id),...(settings.other?['other']:[])]);
  if(settings.logic&&(settings.logicRules||[]).some(rule=>!validOptions.has(rule.option)||!value.fields.some(item=>item.id===rule.target&&item.id!==field.id)))return {tab:'1',message:'请完善'+field.title+'的逻辑联动规则'};
 }
 if((value.extra.exception||[]).includes('自定义选择')&&!value.extra.exceptionPeople?.length)return {tab:'3',message:'请选择异常通知对象'};
 if(value.extra.timeoutAction&&!value.extra.timeout)return {tab:'3',message:'请设置流程超时时长'};
 const problem=workflowIssue(value,read('flows',seeds.flows),kind==='流程');
 return problem?{tab:problem.includes('系统菜单')?'1':problem.includes('流程超时')?'3':'2',message:problem}:null;
}

function ConfigEditor({tab,close,save,openEdit,kind,registerCloseGuard}){
 const [value,setValue]=useState(()=>structuredClone(tab.value));
 const [active,selectTab]=useState('0');

 const readonly=tab.mode==='detail';
 const dirty=useRef(false);
 const [exit,setExit]=useState(null);
 useEffect(()=>{
  registerCloseGuard?.(()=>!dirty.current||new Promise(resolve=>setExit(()=>resolve)));
  return ()=>registerCloseGuard?.(null);
 },[registerCloseGuard]);
 function resolveExit(shouldClose){
  setExit(null);
  if(shouldClose)dirty.current=false;
  exit(shouldClose);
 }
 function change(patch){setValue(current=>({...current,...patch}));dirty.current=true;}
 function submit(enable){
  if(enable){
   const invalid=activationIssue(value,kind);
   if(invalid){selectTab(invalid.tab);message.error(invalid.message);return;}
  }
  save(value,enable,tab.asFlow);dirty.current=false;close();
 }
 const content=[<EntryForm {...{value,change,readonly,kind}}/>,<FormConfig {...{value,change,readonly}}/>,
  <FlowDesign {...{value,change,readonly}}/>,<ExtraConfig {...{value,change,readonly}}/>];
 const panes=<Tabs activeKey={active} onChange={selectTab} items={configTabs.map((label,i)=>({label,key:String(i),children:content[i]}))}/>;
 if(readonly)return <div className="prd-editor">
  <div className="prd-detail-head">{kind==='流程'&&<Button onClick={close}>返回列表</Button>}<strong>{value.name}</strong>
   <Button onClick={()=>openEdit(value)}>{kind==='流程'?'编辑审批配置':'编辑'}</Button></div>
  {panes}
 </div>;
 return <>
  <TabEditor title={tab.title} actions={<>
   <Button onClick={close}>取消</Button><Button onClick={()=>submit(false)}>保存</Button>
   <Button type="primary" onClick={()=>submit(true)}>保存并启用</Button>
  </>}>{panes}</TabEditor>
  {exit&&<UnsavedConfirm onCancel={()=>resolveExit(false)} onDiscard={()=>resolveExit(true)}
   onSave={()=>{save(value,false,tab.asFlow);resolveExit(true);}}/>}
 </>;
}

function historyEntry(name,action,before,after){
 const summary=value=>value?JSON.stringify({
  名称:value.name,状态:value.state,分类:value.category,模块:value.module,
  版本:value.revision,表单来源:value.source,所属系统:value.system,单据:value.menu,表单信息:value.formMeta,字段:value.fields,节点:value.nodes,拓展设置:value.extra
 }):'—';
 return {id:crypto.randomUUID(),name,action,before:summary(before),after:summary(after),time:now(),operator:'Admin'};
}

function ConfigPage({template=false,workspacePage,openWorkspaceTab,closeWorkspaceTab,registerCloseGuard}){
 const key=template?'templates':'flows';
 const kind=template?'模板':'流程';
 const title='流程'+(template?'模板':'管理');
 const [rows,setRows]=useSaved(key,seeds[key]);
 const [history,setHistory]=useSaved(key+'-log',[]);
 const [modal,request]=useState(null);
 const createTrigger=useRef(null);
 const [decision,setDecision]=useState(null);
 const [occupied,setOccupied]=useState(null);
 const [takeover,setTakeover]=useState(false);
 const [editCode,setEditCode]=useState('');

 function log(name,action,before,after){
  setHistory([historyEntry(name,action,before,after),...history]);
 }
 function openEditor(mode,row){
  if(!template&&mode==='edit'&&row?.editOwner&&row.editOwner!=='Admin'){
   setOccupied(row);setTakeover(false);setEditCode('');
   return;
  }

  const value=row||initial();
  openWorkspaceTab({key:mode+(row?.id||'new'),mode,title:title+'-'+({new:'新增',edit:'编辑',detail:'详情'}[mode]),value});
 }
 function create(source){
  request(null);
  const value=source?{...structuredClone(source),id:undefined,state:'草稿',revision:undefined,templateId:source.id}:initial();
  openWorkspaceTab({key:'new-'+(source?.id||'blank'),mode:'new',title:title+'-新增',value});
 }
 function save(value,enable,asFlow){
  if(asFlow){
   const flowRows=read('flows',seeds.flows);
   const state=enable?'已启用':'草稿';
   const next={...value,id:crypto.randomUUID(),state,revision:enable?1:undefined,creator:'Admin',updater:'Admin',created:now(),updated:now()};
   writeSaved('flows',[next,...flowRows]);
   writeSaved('flows-log',[historyEntry(next.name,'新建',null,next),...read('flows-log',[])]);
   message.success(enable?'保存并启用成功':'草稿保存成功');
   return;
  }
  const old=rows.find(row=>row.id===value.id);
  const state=enable?'已启用':'草稿';
  const next={...value,id:value.id||crypto.randomUUID(),state,revision:enable?(old?.revision||0)+1:old?.revision,
   creator:old?.creator||'Admin',created:old?.created||now(),updated:now(),updater:'Admin'};
  setRows(old?rows.map(row=>row.id===next.id?next:row):[next,...rows]);
  log(next.name,old?'编辑':'新建',old,next);
  message.success(enable?'保存并启用成功':'草稿保存成功');
 }
 function confirmTransition(){
  const {row,action}=decision;
  if(action==='启用'){
   const invalid=activationIssue(row,kind);
   if(invalid){message.error(invalid.message);return;}
  }
  const state=action==='启用'?'已启用':'已停用';
  const next={...row,state,revision:action==='启用'?(row.revision||0)+1:row.revision,updated:now(),updater:'Admin'};
  setRows(action==='删除'?rows.filter(item=>item.id!==row.id):rows.map(item=>item.id===row.id?next:item));
  log(row.name,action,row,action==='删除'?null:next);
  setDecision(null);
  message.success(action+'成功');
 }
 const fields=[{key:'name',label:kind+'名称'},{key:'category',label:'流程分类',options:categories},{key:'module',label:'业务模块',options:modules},
  {key:'state',label:kind+'状态',options:states},{key:'creator',label:'创建人',...(template?{render:()=> <PersonnelInput label="创建人"/>}:{})},{key:'created',label:'创建时间',render:date}];
 const columns=[...colsConfig(kind),{...column('action','操作',(_,row)=><RowActions row={row}
  edit={()=>openEditor('edit',row)} detail={()=>openEditor('detail',row)}
  transition={action=>setDecision({row,action})} useTemplate={template?()=>request({id:row.id}):undefined}/>),fixed:'right',className:'tc-table-actions'}];
 const action=<Space><ListAction kind="create" type="primary" onClick={event=>{if(template)openEditor('new');else{createTrigger.current=event.currentTarget;request({});}}}>新增</ListAction>
  <Button onClick={()=>openWorkspaceTab({key:'history',mode:'history',title:title+'-变更记录'})}>变更记录</Button></Space>;
 const list=<DataList sortable={['name','created','updated']} filterable={['category','module','state','creator','updater']} defaultSort="created" columns={columns} rows={rows} fields={fields} actions={action} apply={(row,f)=>matches(row.name,f.name)&&personMatch(row.creator,f.creator)&&
  ['category','module','state'].every(key=>!f[key]||f[key]===row[key])&&dateMatch(row.created,f.created)}/>;
 const tab=workspacePage;
 return <>{!tab?list:tab.mode==='history'?
  <DataList sortable={['name','time']} filterable={['operator','action']} defaultSort="time" columns={[column('seq','序号',(_,row,i)=>i+1),column('name',kind+'名称'),column('operator','操作人'),column('time','更新时间'),
    column('action','变更类型'),column('before','变更前',value=><div className="prd-history-value">{value}</div>),
    column('after','变更后',value=><div className="prd-history-value">{value}</div>)]}
   rows={history} fields={[{key:'name',label:kind+'名称'},{key:'operator',label:'操作人'},
    {key:'action',label:'变更类型',render:()=> <Select allowClear placeholder="全部" options={options(template?['新建','编辑','删除']:['新建','编辑'])}/>},{key:'details',label:'变更前后'},
    {key:'time',label:'更新时间',render:date}]}
   apply={(row,f)=>matches(row.name,f.name)&&personMatch(row.operator,f.operator)&&(!f.action||row.action===f.action)&&
    (matches(row.before,f.details)||matches(row.after,f.details))&&dateMatch(row.time,f.time)}/>:
  <ConfigEditor key={tab.key} tab={tab} save={save} kind={tab.asFlow?'流程':kind} close={closeWorkspaceTab} registerCloseGuard={registerCloseGuard} openEdit={row=>openEditor('edit',row)}/>}
  {occupied&&<FormDialog compact title={takeover?'确认继续编辑？':'正在编辑该流程'} open
   onCancel={()=>setOccupied(null)} cancelText={takeover?'取消':'退出编辑'}
   okText={takeover?'确定':'编辑流程'} okButtonProps={{disabled:takeover&&editCode!=='EDIT'}}
   onOk={()=>{
    if(!takeover){setTakeover(true);return;}
    if(editCode!=='EDIT')return;
    const row={...occupied,editOwner:null};
    setRows(rows.map(item=>item.id===row.id?row:item));
    setOccupied(null);
    openEditor('edit',row);
   }}>
   {!takeover&&<p>{occupied.editOwner} 正在编辑流程</p>}
   <p>继续编辑会使当前编辑人退出，其未保存的修改将丢失。</p>
   {takeover&&<Input aria-label="输入 EDIT 确认" placeholder="请输入 EDIT" value={editCode} onChange={event=>setEditCode(event.target.value)}/>}
  </FormDialog>}
  {decision&&<FormDialog compact title={decision.action+kind} open
   okText={decision.action} okButtonProps={{danger:decision.action==='删除'}} cancelText="取消"
   onCancel={()=>setDecision(null)} onOk={confirmTransition}>
   {decision.action==='删除'?'删除后不可恢复，确认删除「'+decision.row.name+'」？':decision.action==='停用'?(template?'停用后不再作为可选模板，已创建的流程不受影响。确认停用？':'停用后不再接收新发起的审批，已有实例继续运行。确认停用？'):'确认'+decision.action+'「'+decision.row.name+'」？'}
  </FormDialog>}
  {modal&&<CreateFlow request={modal} onClose={()=>request({...modal,closed:true})}
   afterClose={()=>{request(current=>current?.closed?null:current);if(createTrigger.current?.isConnected)createTrigger.current.focus();}}
   onCreate={source=>{
   if(!template){create(source);return;}
   request(null);
   openWorkspaceTab({key:'use-'+source.id,mode:'new',asFlow:true,title:'流程管理-新增',value:{...structuredClone(source),id:undefined,templateId:source.id,state:'草稿'}});
  }}/>}
 </>;
}
export function TemplatePage(props){return <ConfigPage {...props} template/>;}
export function FlowPage(props){return <ConfigPage {...props}/>;}

function InstanceDetail({row}){
 const info=[['实例编号',row.id],['配置版本','V'+row.revision],['流程名称',row.name],['所属流程模板',row.template],['所属系统',row.system],['单据名称',row.document],['单据编码',row.code],['发起人',row.creator],['发起时间',row.started],['当前节点',row.current],['当前处理人',row.handler],['单据状态',row.state]];
 const trail=[...row.logs].sort((a,b)=>a.receive.localeCompare(b.receive));
 const empty=description=><Empty image={emptyContent} description={description}/>;
 const stampFiles={草稿:'draft',审批中:'in-review',待执行:'pending-execution',已驳回:'rejected',已撤销:'withdrawn',已作废:'voided'};
 const duration=item=>{if(!item.operate)return '—';const minutes=Math.max(0,Math.round((new Date(item.operate.replace(' ','T'))-new Date(item.receive.replace(' ','T')))/60000));return Math.floor(minutes/60)+' 小时 '+minutes%60+' 分钟';};
 const headers=[column('receive','接收时间',value=>value||'—'),column('operate','操作时间',value=>value||'—'),column('node','节点名称'),column('operator','操作人'),column('action','操作'),column('system','系统操作')];
 return <div className="prd-editor">
  <div className="prd-detail-head"><strong>{row.id}</strong><Tag color={stamp[row.state]}>{row.state}</Tag>{stampFiles[row.state]&&<img className="prd-instance-stamp" src={'workflow-status/'+stampFiles[row.state]+'.svg'} alt=""/>}</div>
  <Tabs items={[
   {key:'basic',label:'基本信息',children:<><h3>单据信息快照</h3><Descriptions bordered column={2} size="small" items={info.map(([label,children])=>({key:label,label,children}))}/></>},
   {key:'record',label:'审批记录',children:<><h3>审批轨迹（{trail.length} 个节点）</h3>{trail.length?<Timeline items={trail.map(item=>({children:<div className="prd-record-card"><header><strong>{item.node}</strong><Tag color={item.operate?'success':'processing'}>{item.operate?'已完成':'待处理'}</Tag><span className="prd-record-duration">{duration(item)}</span></header><p>{item.operator} · {item.action} · {item.operate||'—'}</p></div>}))}/>:empty('暂无审批记录')}</>},
   {key:'forecast',label:'流程预估',children:trail.length?<Table rowKey="id" pagination={false} dataSource={trail.map((item,i)=>({...item,number:i+1,type:i?'审批':'发起',sign:i?'或签':'—',next:trail[i+1]?.node||'流程结束',status:item.operate?'已完成':'处理中'}))}
    columns={[column('number','序号'),column('type','节点类型'),column('node','节点名称'),column('operator','默认处理人'),column('sign','流转方式'),column('next','流向'),column('status','节点状态')]}/>:empty('暂无流程预估')},
   {key:'diagram',label:'流程图',children:trail.length?<section className="eos-flow-canvas prd-instance-diagram"><div className="eos-terminal start">发起申请</div>
    {trail.filter(item=>item.node!=='发起申请').map(item=><React.Fragment key={item.id}><div className="eos-connector"/><article className="eos-node prd-readonly-node"><header><strong>{item.node}</strong><Tag color={item.operate?'success':'processing'}>{item.operate?'已完成':'待处理'}</Tag></header><p>{item.operator} · {item.action}</p></article></React.Fragment>)}
    <div className="eos-connector"/><div className="eos-terminal end">流程结束</div></section>:empty('暂无流程图')},
   {key:'logs',label:'流程日志',children:<DataList sortable={['receive','operate']} filterable={['node','operator','action']} columns={headers} rows={row.logs}
    fields={[{key:'receive',label:'接收时间',render:date},{key:'node',label:'节点名称',options:trail.map(item=>item.node)},{key:'operator',label:'操作人'}]}
    apply={(item,f)=>dateMatch(item.receive,f.receive)&&(!f.node||f.node===item.node)&&personMatch(item.operator,f.operator)}/>},
  ]}/>
 </div>;
}
function personMatch(value,query){
 const term=query?.trim();
 return !term||term.split('、').some(part=>/^\d+$/.test(part)?value?.split(' ')[0]===part:matches(value,part));
}
export function InstancePage({workspacePage,openWorkspaceTab}){
 const fields=[{key:'name',label:'流程名称',options:[...new Set(instances.map(row=>row.name))]},
  {key:'system',label:'所属系统',options:[...new Set(instances.map(row=>row.system))]},
  {key:'document',label:'单据名称'},{key:'state',label:'单据状态',options:instanceStates},
  {key:'creator',label:'发起人'},{key:'started',label:'发起时间',render:date}];
 const columns=[...instanceCols,{...column('action','操作',(_,row)=><Button type="link" onClick={()=>openWorkspaceTab({key:row.id,title:'流程实例-详情',value:row})}>详情</Button>),className:'tc-table-actions'}];
 const list=<DataList sortable={['name','document','code','started','age']} filterable={['system','template','creator','current','handler','state']} defaultSort="started" columns={columns} rows={instances} fields={fields} apply={(row,f)=>matches(row.document,f.document)&&personMatch(row.creator,f.creator)&&
  ['name','system','state'].every(key=>!f[key]||f[key]===row[key])&&dateMatch(row.started,f.started)}/>;
 return workspacePage?<InstanceDetail row={workspacePage.value}/>:list;
}
