import UnsavedConfirm from './unsaved-confirm';
import React,{useEffect,useRef,useState} from 'react';
import {Button,ConfigProvider,Dropdown,Form,Input,Modal,Pagination,Select,Steps,Table,Tag,message} from 'antd';
import Drawer from './shared-drawer';
import DateField from './date-field';
import zhCN from 'antd/locale/zh_CN';
import {PlusOutlined,SearchOutlined,ExclamationCircleFilled,UpOutlined,DownOutlined} from '@ant-design/icons';

const regions=['华东','华南','华北'];
const channels=['直营网点','经销商','电商'];
const statuses=['已启用','已停用'];
const kindOptions=[{key:'simple',label:'普通方案'},{key:'prices',label:'含商品价格明细'},{key:'steps',label:'分步配置方案'},{key:'grouped',label:'分组配置方案'},{key:'drawer-form',label:'抽屉 · 常规表单'},{key:'drawer-grouped',label:'抽屉 · 分模块表单与表格'}];
const pageSize=10;
const initial=Array.from({length:36},(_,i)=>({
  id:i+1, name:(i<3?['华东直营网点供价','华南商品分级价','华北渠道年度方案'][i]:`${['常规供价','渠道专享','区域协议'][i%3]}方案 ${i+1}`),
  region:regions[i%3],channel:channels[i%3],since:`2026-12-${String(i%28+1).padStart(2,'0')}`,
  status:statuses[i%2],kind:kindOptions[i%3].key,price:20+i
}));
const options=items=>items.map(value=>({label:value,value}));
export default function PricePlans(){
  return <ConfigProvider locale={zhCN} button={{autoInsertSpace:false}} theme={{token:{colorPrimary:'#3370ff',borderRadius:4,controlHeight:32}}}><Plans/></ConfigProvider>
}
function Plans(){
  const [records,setRecords]=useState(initial);
  const [filters,setFilters]=useState({});
  const [draftSearch,setDraftSearch]=useState('');
  const [keyword,setKeyword]=useState('');
  const [page,setPage]=useState(1);
  const [editor,setEditor]=useState(null);
  const [confirm,setConfirm]=useState(null);
  const [queryForm]=Form.useForm();
  const [api,holder]=message.useMessage();
  const matches=records.filter(row=>(!filters.name||row.name.includes(filters.name))&&(!filters.status||row.status===filters.status)
    &&(!filters.region||row.region===filters.region)&&(!filters.channel||row.channel===filters.channel)
    &&(!keyword||[row.name,row.region,row.channel].some(value=>value.includes(keyword))));
  const activePage=Math.min(page,Math.max(1,Math.ceil(matches.length/pageSize)));
  const inTab=editor?.kind==='steps'||editor?.kind==='grouped';
  const openNew=kind=>setEditor({kind});
  const save=(values)=>{
    const row={...editor,...values,name:values.name.trim()};
    if(records.some(existing=>existing.id!==row.id&&existing.name===row.name))
      return {field:'name',message:'方案名称已存在'};
    setRecords(prev=>row.id?prev.map(r=>r.id===row.id?row:r):[{...row,id:Math.max(0,...prev.map(r=>r.id))+1},...prev]);
    setEditor(null);api.success(editor.id?'保存成功':'新增成功');
  };
  function applyStatus(){
    setRecords(prev=>prev.map(row=>row.id===confirm.id?{...row,status:confirm.status==='已启用'?'已停用':'已启用'}:row));
    api.success(confirm.status==='已启用'?'方案已停用':'方案已启用');setConfirm(null);
  }
  const cols=[
    {title:'方案名称',dataIndex:'name'},
    {title:'适用范围',key:'range',render:(_,r)=>r.region+' · '+r.channel},
    {title:'生效时间',dataIndex:'since'},
    {title:'状态',dataIndex:'status',render:status=><Tag color={status==='已启用'?'green':'default'}>{status}</Tag>},
    {title:'操作',key:'actions',align:'left',className:'tc-table-actions',width:160,render:(_,r)=><div className="plan-row-actions"><Button type="link" onClick={()=>setEditor(r)}>编辑</Button><Button type="link" danger={r.status==='已启用'} onClick={()=>setConfirm(r)}>{r.status==='已启用'?'停用':'启用'}</Button></div>}
  ];
  return <><header className="plan-header"><b className="plan-brand">同驰</b><strong>PIM 商品中心</strong></header>
    <aside className="plan-sidebar"><div>价格管理</div><div className="plan-current">供价方案</div></aside>
    <main className="plan-work">{holder}
      <div className="plan-tabs"><span className={inTab?'':'active'}>供价方案</span>{inTab&&<span className="active">{editor.id?'编辑':'新增'}供价方案</span>}</div>
      {inTab?<PlanEditor key={editor.id??'new'} record={editor} close={()=>setEditor(null)} save={save}/>:<>
      <section className="plan-query" aria-label="查询区">
        <Form form={queryForm} layout="horizontal" className="plan-filter-form" onFinish={values=>{setFilters({...values,name:values.name?.trim()});setPage(1);}}>
          <Form.Item label="方案名称" name="name"><Input placeholder="请输入方案名称"/></Form.Item>
          <Form.Item label="方案状态" name="status"><Select allowClear options={options(statuses)} placeholder="请选择"/></Form.Item>
          <Form.Item label="适用区域" name="region"><Select allowClear options={options(regions)} placeholder="请选择"/></Form.Item>
          <Form.Item label="销售渠道" name="channel"><Select allowClear options={options(channels)} placeholder="请选择"/></Form.Item>
          <QueryButtons onReset={()=>{queryForm.resetFields();setFilters({});setDraftSearch('');setKeyword('');setPage(1)}}/>
        </Form>
      </section>
      <section className="plan-result" aria-label="供价方案结果">
        <div className="plan-toolbar">
          <Dropdown trigger={['click']} menu={{items:kindOptions,onClick:({key})=>openNew(key)}}><Button type="primary" icon={<PlusOutlined aria-hidden="true"/>}>新增</Button></Dropdown>
          <form onSubmit={e=>{e.preventDefault();setKeyword(draftSearch.trim());setPage(1)}}>
            <Input placeholder="请输入" aria-label="搜索当前结果" value={draftSearch} allowClear
              onChange={e=>{setDraftSearch(e.target.value);if(e.type==='click'){setKeyword('');setPage(1)}}}
              suffix={<Button type="text" htmlType="submit" aria-label="执行搜索" icon={<SearchOutlined/>}/>}/>
          </form>
        </div>
        <div className="plan-table"><Table rowKey="id" columns={cols} dataSource={matches.slice((activePage-1)*pageSize,activePage*pageSize)} pagination={false}
          locale={{emptyText:<div className="plan-empty"><img alt="" src={keyword||Object.values(filters).some(Boolean)?'no-results.svg':'empty-list.svg'}/><div>{keyword||Object.values(filters).some(Boolean)?'无搜索结果':'暂无数据'}</div></div>}}/></div>
        {matches.length>0&&<Pagination className="plan-pagination" current={activePage} showSizeChanger={false} pageSize={pageSize} total={matches.length} showTotal={total=>`共 ${total} 条`} onChange={setPage}/>}
      </section>
      {editor&&<PlanEditor key={editor.id??editor.kind} record={editor} close={()=>setEditor(null)} save={save}/>}
      </>}
      {confirm&&<Modal title={<span className="plan-confirm-title"><ExclamationCircleFilled/>操作确认</span>} width={440} closable={false} open mask={{closable:false}}
        okText={confirm.status==='已启用'?'确认停用':'确认启用'} cancelText="取消" onCancel={()=>setConfirm(null)} onOk={applyStatus}>
        <div className="plan-confirm-body">确认{confirm.status==='已启用'?'停用':'启用'}「{confirm.name}」吗？</div>
      </Modal>}
    </main></>
}
export function QueryButtons({onReset,extra,wide}){
  const formRef=React.useRef(null);
  useEffect(()=>{
    const group=formRef.current,form=group.parentElement;
    function position(){const field=[...form.querySelectorAll(":scope > .ant-form-item")].filter(item=>item.getClientRects().length).at(-1);if(!field)return;group.toggleAttribute('data-follow',Math.abs(field.getBoundingClientRect().top-group.getBoundingClientRect().top)<2);}
    const observer=new ResizeObserver(position);observer.observe(form);const mutations=new MutationObserver(position);mutations.observe(form,{subtree:true,attributes:true,attributeFilter:["class","hidden"]});position();return ()=>{observer.disconnect();mutations.disconnect()};
  },[]);
  return <div className={wide?"plan-query-actions wide":"plan-query-actions"} ref={formRef}>{extra}<Button type="primary" htmlType="submit">查询</Button><Button onClick={onReset}>重置</Button></div>
}
function PlanEditor({record,close,save}){
  const [form]=Form.useForm();
  const [step,setStep]=useState(0);
  const [collapsedGroups,setCollapsedGroups]=useState([]);
  const [leaving,setLeaving]=useState(false);
  const [submitting,setSubmitting]=useState(false);
  const saveInProgress=useRef(false);
  const [feedback,feedbackHolder]=message.useMessage();
  const {kind}=record;
  const stepping=kind==='steps';
  const grouped=kind==='grouped'||kind==='drawer-grouped';
  const drawer=kind==='prices'||kind==='drawer-form'||kind==='drawer-grouped';
  const hasTable=kind!=='simple'&&kind!=='drawer-form';
  const title=(record.id?'编辑':'新增')+'供价方案';
  const basicFields=['name','region','channel','since','status'];
  function focusError(name){
    if(!name)return;
    const priceField=(Array.isArray(name)?name[0]:name)==='price';
    if(stepping)setStep(priceField?1:0);
    if(grouped)setCollapsedGroups(current=>current.filter(key=>key!==(priceField?'price':'basic')));
    requestAnimationFrame(()=>form.scrollToField(name,{focus:true}));
  }
  async function finish(values){
    if(saveInProgress.current)return;
    saveInProgress.current=true;
    setSubmitting(true);
    try{
      const error=await save(values);
      if(!error)return;
      form.setFields([{name:error.field,errors:[error.message]}]);
      focusError(error.field);
    }catch{
      feedback.error('保存失败，请重试');
    }
    saveInProgress.current=false;
    setSubmitting(false);
  }
  async function nextStep(){
    try{await form.validateFields(basicFields);setStep(1);}
    catch(error){focusError(error.errorFields?.[0]?.name);}
  }
  function attemptClose(){
    if(saveInProgress.current)return;
    if(form.isFieldsTouched())setLeaving(true);else close();
  }
  function groupHeading(key,label){
    const collapsed=collapsedGroups.includes(key);
    return <h3 className="plan-group-title"><Button type="text" aria-expanded={!collapsed} aria-controls={'plan-group-'+key}
      onClick={()=>setCollapsedGroups(current=>collapsed?current.filter(item=>item!==key):[...current,key])}>
      {label}{collapsed?<DownOutlined/>:<UpOutlined/>}
    </Button></h3>;
  }
  const priceTable=<Table pagination={false} rowKey="sku" dataSource={[{sku:'SKU-1001',product:'标准周转箱'}]} columns={[
        {title:'商品编码',dataIndex:'sku'},{title:'商品名称',dataIndex:'product'},
        {title:'供价（元）',key:'price',render:()=> <Form.Item name="price" rules={[{required:true,message:'请输入供价'},{validator:(_,value)=>Number(value)>0?Promise.resolve():Promise.reject(new Error('供价必须大于 0'))}]}><Input aria-label="供价（元）" type="number" min="0.01" step="0.01"/></Form.Item>}
      ]}/>;
  const fields=<Form form={form} name="plan-editor" labelCol={{flex:'100px'}} wrapperCol={{flex:'auto'}} disabled={submitting}
    initialValues={{status:'已停用',...record}} onFinish={finish} onFinishFailed={({errorFields})=>focusError(errorFields[0]?.name)} className={"plan-editor-form plan-editor-"+kind}>
    {grouped&&groupHeading('basic','基础信息')}
    <div id="plan-group-basic" hidden={stepping&&step===1||grouped&&collapsedGroups.includes('basic')} className="plan-editor-grid">
      <Form.Item label="方案名称" name="name" rules={[{required:true,whitespace:true}]}><Input placeholder="请输入方案名称"/></Form.Item>
      <Form.Item label="适用区域" name="region" rules={[{required:true}]}><Select options={options(regions)}/></Form.Item>
      <Form.Item label="销售渠道" name="channel" rules={[{required:true}]}><Select options={options(channels)}/></Form.Item>
      <Form.Item label="生效日期" name="since" rules={[{required:true}]}><DateField/></Form.Item>
      <Form.Item label="状态" name="status" rules={[{required:true}]}><Select options={options(statuses)}/></Form.Item>
      <Form.Item label="备注" name="remark" className="full-line"><Input.TextArea rows={2}/></Form.Item>
    </div>
    {grouped&&groupHeading('price','商品价格明细')}
    {hasTable&&(kind==='prices'?
      <Form.Item label="商品价格明细" className="plan-price plan-price-field">{priceTable}</Form.Item>:
      <section id="plan-group-price" hidden={stepping&&step===0||grouped&&collapsedGroups.includes('price')}
        className="plan-price" aria-label="商品价格明细">
        {!grouped&&<h3>商品价格明细</h3>}{priceTable}
      </section>)}

  </Form>;
  const footer=<div className="plan-editor-actions"><Button onClick={attemptClose} disabled={submitting}>取消</Button>
    {stepping&&step===1&&<Button onClick={()=>setStep(0)} disabled={submitting}>上一步</Button>}
    {stepping&&step===0?<Button type="primary" onClick={nextStep}>下一步</Button>
      :<Button type="primary" loading={submitting} onClick={()=>form.submit()}>{record.id?'保存':'提交'}</Button>}</div>;
  const dirty=leaving&&<UnsavedConfirm onCancel={()=>setLeaving(false)} onDiscard={close}
    onSave={()=>{setLeaving(false);form.submit()}}/>;
  return <>{feedbackHolder}{kind==='simple'?<Modal title={title} open width={680} onCancel={attemptClose} footer={footer} mask={{closable:false}}
    styles={{container:{padding:0},header:{padding:'20px 20px 0',margin:0},body:{padding:20},footer:{padding:'0 20px 20px',margin:0}}}>{fields}</Modal>
    :drawer?<Drawer title={title} open size={kind==='drawer-form'?'min(680px,100vw)':'min(880px,100vw)'} mask={{closable:false}} onClose={attemptClose} footer={footer}
      styles={{body:{padding:20,background:'#fff'}}}>{fields}</Drawer>
      :<section className={'plan-step-page plan-create-steps'+(grouped?' plan-create-grouped':'')}>
        {!grouped&&<header><h2>{title}</h2></header>}
        <div className="plan-step-body">{stepping&&<Steps current={step} items={[{title:'基础信息'},{title:'商品价格'}]}/>}
          {fields}
        </div>{footer}
      </section>}{dirty}</>
}
