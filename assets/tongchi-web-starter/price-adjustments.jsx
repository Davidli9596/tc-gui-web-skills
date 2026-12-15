import ListPagination from './list-pagination';
import UnsavedConfirm from './unsaved-confirm';
import React,{useLayoutEffect,useRef,useState} from 'react';
import {Button,ConfigProvider,Dropdown,Form,Input,Modal,Select,Steps,Table,Tag,Timeline,message} from 'antd';
import Drawer from './shared-drawer';
import {CheckCircleFilled,CloseCircleFilled,DownOutlined,ExclamationCircleFilled,InfoCircleFilled,UpOutlined} from '@ant-design/icons';
import DateField from './date-field';
import zhCN from 'antd/locale/zh_CN';
import {QueryButtons} from './query-form';
import TableTools from './table-tools';
import SystemTabs from './system-tabs';

const statusAssets={
  草稿:{file:'draft',tone:'neutral'}, 审批中:{file:'in-review',tone:'info'},
  待执行:{file:'pending-execution',tone:'warning'}, 已通过:{file:'approved',tone:'success'},
  已驳回:{file:'rejected',tone:'error'}, 已撤销:{file:'withdrawn',tone:'neutral'},
  已作废:{file:'voided',tone:'error'}
};
const statuses=['草稿','审批中','已通过','已驳回','待执行','已撤销','已作废'];
function StatusTag({status}){
  return <Tag bordered={false} className={'workflow-status-tag tone-'+statusAssets[status].tone}>{status}</Tag>;
}
const schemes=['华东直营网点供价','华南商品分级价','华北渠道年度方案'];
const reasons=['进价变动','促销调整','年度协议更新'];
const pageSize=10;
const choices=items=>items.map(item=>({label:item,value:item}));
const records=Array.from({length:32},(_,i)=>({
  id:`TJ-${2026120301+i}`,scheme:schemes[i%3],reason:reasons[i%3],status:statuses[i%statuses.length],
  applied:`2026-12-${String(i%9+1).padStart(2,'0')}`,effective:`2026-12-${String(i%15+10).padStart(2,'0')}`,
  oldPrice:20+i,newPrice:22+i,approvalRole:i%7===1&&i%3!==2?'reviewer':'applicant',withdrawable:i%2===1&&i%3!==2,reviewable:i%7===1&&i%3!==2,editAllowed:i!==7
}));
const detailGroups=[
  {key:'base',label:'基础属性',head:'#fafafa',body:'#fff'},
  {key:'price',label:'价格信息',head:'#d8e5fa',body:'#f0f5fc'},
  {key:'scope',label:'执行范围',head:'#fae6d9',body:'#fcf4ee'},
  {key:'execution',label:'生效信息',head:'#fbf6dc',body:'#fdfaf0'}
];
const columnsDetail=[
  {title:'商品编码',dataIndex:'sku',group:'base',width:168},{title:'商品名称',dataIndex:'product',group:'base',width:200},
  {title:'调整前（元）',dataIndex:'oldPrice',group:'price',width:168},{title:'调整后（元）',dataIndex:'newPrice',group:'price',width:168},
  {title:'适用范围',dataIndex:'region',group:'scope',width:168},{title:'供价方案',dataIndex:'scheme',group:'scope',width:220},
  {title:'计划生效时间',dataIndex:'effective',group:'execution',width:180}
];
const detailSettings=columnsDetail.map(({dataIndex,title})=>[dataIndex,title]);
const workflowSettings=[['id','申请单号'],['scheme','供价方案'],['reason','调价原因'],['applied','申请时间'],['effective','计划生效时间'],['status','申请状态']];
function configureColumns(columns,preferences){
  if(!preferences.length)return columns;
  const available=new Map(columns.map(column=>[column.dataIndex,column]));
  const arranged=side=>preferences.filter(item=>item.visible&&item.pin===side).map(item=>{
    const column=available.get(item.key);
    return item.pin?{...column,width:column.width??145,fixed:item.pin}:column;
  });
  const protectedColumns=columns.filter(column=>!preferences.some(item=>item.key===column.dataIndex));
  return [...arranged('left'),...arranged(null),...arranged('right'),...protectedColumns];
}
function hasFixed(columns){return columns.some(column=>column.fixed);}
function GroupAnchors({groups,active,onSelect}){
  const bar=useRef(null),meter=useRef(null);
  const [limit,setLimit]=useState(groups.length);
  const groupKey=groups.map(group=>group.key).join(',');
  useLayoutEffect(()=>{
    if(!bar.current||!meter.current)return;
    function measure(){
      const width=bar.current.clientWidth;
      const widths=Array.from(meter.current.children,e=>e.getBoundingClientRect().width);
      const combined=widths.reduce((sum,w,i)=>sum+w+(i?4:0),0);
      if(combined<=width){setLimit(widths.length);return;}
      let remaining=width-36,shown=0;
      for(const w of widths){if(w>remaining)break;remaining-=w+4;shown++;}
      setLimit(shown);
    }
    const observer=new ResizeObserver(measure);
    observer.observe(bar.current);observer.observe(meter.current);measure();return ()=>observer.disconnect();
  },[groupKey]);
  if(!groups.length)return null;
  const visible=groups.slice(0,limit);
  const current=groups.find(group=>group.key===active);
  if(current&&visible.length&&!visible.includes(current))visible[visible.length-1]=current;
  const extra=groups.filter(group=>!visible.includes(group));
  return <div className="workflow-group-bar" ref={bar} aria-label="字段分类定位">
    <div className="workflow-group-meter" ref={meter} aria-hidden="true">
      {groups.map(group=><span className="workflow-group-chip" key={group.key}>{group.label}</span>)}
    </div>
    {visible.map(group=><button type="button" className="workflow-group-chip" key={group.key}
      style={{background:group.key==='base'?'#f2f2f2':group.head}} aria-pressed={active===group.key}
      onClick={()=>onSelect(group.key)}>{group.label}</button>)}
    {extra.length>0&&<Dropdown trigger={['click']} menu={{items:extra.map(group=>({key:group.key,label:<span className="workflow-group-menu-chip"
      style={{background:group.key==='base'?'#f2f2f2':group.head}}>{group.label}</span>})),onClick:({key})=>onSelect(key)}}>
      <Button type="text" aria-label="更多字段分类" className="workflow-group-more">…</Button>
    </Dropdown>}
  </div>
}
function DetailPriceTable({record}){
  const region=useRef(null),scrollArea=useRef(null);
  const [keyword,setKeyword]=useState('');
  const [preferences,setPreferences]=useState([]);
  const [active,setActive]=useState('base');
  const columns=configureColumns(columnsDetail,preferences).map(column=>{
    const group=detailGroups.find(item=>item.key===column.group);
    return {...column,onHeaderCell:()=>({'data-field-group':group.key,style:{background:group.head}}),
      onCell:()=>({style:{background:group.body}})};
  });
  const groups=detailGroups.filter(group=>columns.some(column=>column.group===group.key));
  const chosen=groups.some(group=>group.key===active)?active:groups[0]?.key;
  const all=[{sku:'SKU-1001',product:'标准周转箱',oldPrice:Number(record.oldPrice).toFixed(2),newPrice:Number(record.newPrice).toFixed(2),
    region:record.scheme.slice(0,2),scheme:record.scheme,effective:record.effective}];
  const rows=all.filter(row=>[row.sku,row.product].some(x=>x.toLowerCase().includes(keyword)));
  function locate(key){
    setActive(key);
    const pane=scrollArea.current.querySelector('.ant-table-content')||scrollArea.current;
    const header=pane.querySelector('th[data-field-group="'+key+'"]');
    if(!header)return;
    const currentOffset=header.getBoundingClientRect().left-pane.getBoundingClientRect().left+pane.scrollLeft;
    pane.scrollTo({left:currentOffset,behavior:'smooth'});
  }
  return <div className="workflow-table-region workflow-detail-region" ref={region}>
    <div className="plan-toolbar workflow-toolbar">
      {groups.length>0?<GroupAnchors groups={groups} active={chosen} onSelect={locate}/>:<span/>}
      <TableTools targetRef={region} columns={detailSettings} onColumns={setPreferences} onSearch={value=>setKeyword(value.trim().toLowerCase())}/></div>
    <div className="workflow-inner-table" ref={scrollArea}><Table className="workflow-detail-table" pagination={false} rowKey="sku" columns={columns}
      scroll={{x:columns.reduce((sum,column)=>sum+(column.width||0),0)||undefined}} dataSource={rows}
      locale={{emptyText:<div className="plan-empty"><img alt="" src="no-results.svg"/><div>无搜索结果</div></div>}}/></div>
  </div>
}

export default function PriceAdjustments(){
  return <ConfigProvider getPopupContainer={()=>document.fullscreenElement||document.body} locale={zhCN} button={{autoInsertSpace:false}} theme={{token:{colorPrimary:'#3370ff',colorTextDisabled:'rgba(0, 0, 0, 0.25)',borderRadius:4,controlHeight:32}}}><Adjustments/></ConfigProvider>
}

function Adjustments(){
  const [data,setData]=useState(records);
  const [filters,setFilters]=useState({});
  const [page,setPage]=useState(1);
  const [keyword,setKeyword]=useState('');
  const tableRegion=useRef(null);
  const [preferences,setPreferences]=useState([]);
  const [workspace,setWorkspace]=useState({tabs:[{key:'list',kind:'list',title:'调价申请单',fixed:true}],active:'list',recent:['list']});
  const {tabs,active,recent}=workspace;
  const detailCounter=useRef(0),focusRequest=useRef(null),editorHandles=useRef(new Map()),saveIntents=useRef(new Map());
  const [decision,setDecision]=useState(null);
  const makeActive=(state,key)=>({...state,active:key,recent:[key,...state.recent.filter(id=>id!==key)]});
  const activate=key=>setWorkspace(state=>makeActive(state,key));
  function openDetail(id){
    const key='detail-'+ ++detailCounter.current;
    setWorkspace(state=>{
      const existing=state.tabs.find(tab=>tab.kind==='detail'&&tab.recordId===id);
      if(existing)return makeActive(state,existing.key);
      if(state.tabs.length>=100)return state;
      return makeActive({...state,tabs:[...state.tabs,{key,kind:'detail',recordId:id,sourceId:id,title:id+' · 详情'}]},key);
    });
  }
  function openEditor(row){
    const key='edit-'+row.id;
    setWorkspace(state=>{
      if(state.tabs.some(tab=>tab.key===key))return makeActive(state,key);
      if(state.tabs.length>=100)return state;
      return makeActive({...state,tabs:[...state.tabs,{key,kind:'edit',recordId:row.id,sourceId:row.id,title:row.id+' · 编辑'}]},key);
    });
  }
  function moveDetail(key,id){
    setWorkspace(state=>{
      const existing=state.tabs.find(tab=>tab.kind==='detail'&&tab.recordId===id);
      if(existing)return makeActive(state,existing.key);
      return makeActive({...state,tabs:state.tabs.map(tab=>tab.key===key?{...tab,recordId:id,title:id+' · 详情'}:tab)},key);
    });
  }
  function closeTab(key){
    const tab=tabs.find(item=>item.key===key);
    if(!tab||tab.fixed)return;
    const remaining=recent.filter(id=>id!==key);
    if(active===key)focusRequest.current={key:remaining[0]||'list',sourceId:tab.sourceId};
    setWorkspace(state=>({...state,tabs:state.tabs.filter(item=>item.key!==key),
      recent:state.recent.filter(id=>id!==key),active:state.active===key?(remaining[0]||'list'):state.active}));
  }
  function refreshTab(key){
    setWorkspace(state=>({...state,tabs:state.tabs.map(tab=>tab.key===key?{...tab,version:(tab.version||0)+1}:tab)}));
  }
  function requestTabAction(key,intent){
    if(editorHandles.current.get(key)?.dirty()){setDecision({key,intent});return;}
    if(intent==='close')closeTab(key);else refreshTab(key);
  }
  function closeBatch(keys,activateKey){
    setWorkspace(state=>{
      const tabs=state.tabs.filter(tab=>!keys.includes(tab.key));
      const recent=state.recent.filter(key=>!keys.includes(key));
      const active=activateKey||(keys.includes(state.active)?recent[0]||'list':state.active);
      return makeActive({...state,tabs,recent},active);
    });
  }
  function requestBatchClose(tab){
    const targets=tabs.filter(item=>!item.fixed&&item.key!==tab.key);
    const dirty=targets.filter(item=>editorHandles.current.get(item.key)?.dirty());
    if(dirty.length)setDecision({targets,dirty});
    else closeBatch(targets.map(item=>item.key));
  }
  async function resolveBatch(choice,{targets,dirty}){
    if(choice==='cancel')return;
    if(choice==='discard'){closeBatch(targets.map(tab=>tab.key));return;}
    const results=await Promise.allSettled(dirty.map(tab=>editorHandles.current.get(tab.key).validate()));
    const values=new Map(),failures=[];
    results.forEach((result,index)=>{
      const tab=dirty[index];
      if(result.status==='fulfilled')values.set(tab.recordId,result.value);
      else failures.push({tab,error:result.reason});
    });
    setData(current=>current.map(row=>values.has(row.id)?{...row,...values.get(row.id)}:row));
    const first=failures[0];
    closeBatch(targets.filter(tab=>!failures.some(failure=>failure.tab.key===tab.key)).map(tab=>tab.key),first?.tab.key);
    if(first){
      const field=first.error?.errorFields?.[0]?.name;
      if(field)requestAnimationFrame(()=>editorHandles.current.get(first.tab.key)?.focus(field));
    }
  }
  function resolveDecision(choice){
    const {key,intent}=decision;setDecision(null);
    if(decision.targets){void resolveBatch(choice,decision);return;}
    if(choice==='cancel')return;
    if(choice==='save'){saveIntents.current.set(key,intent);activate(key);editorHandles.current.get(key)?.submit();return;}
    if(intent==='close')closeTab(key);else refreshTab(key);
  }
  useLayoutEffect(()=>{
    const request=focusRequest.current;
    if(!request||active!==request.key)return;
    focusRequest.current=null;
    const origin=request.key==='list'&&request.sourceId
      ?document.querySelector('[data-origin-detail="'+CSS.escape(request.sourceId)+'"]'):null;
    const scroller=origin?.closest('.plan-table');
    if(origin&&scroller){
      const box=origin.getBoundingClientRect(),area=scroller.getBoundingClientRect();
      const top=area.top+(scroller.querySelector('thead')?.getBoundingClientRect().height||0);
      if(box.width&&box.top>=top&&box.bottom<=area.bottom&&box.left>=area.left&&box.right<=area.right){origin.focus({preventScroll:true});return;}
    }
    document.querySelector('[data-system-tab="'+CSS.escape(request.key)+'"]')?.focus({preventScroll:true});
  },[active]);
  const [action,setAction]=useState(null);
  const [api,holder]=message.useMessage();

  const matching=data.filter(row=>(!filters.id||row.id.includes(filters.id))&&['scheme','reason','status','applied','effective'].every(key=>!filters[key]||row[key]===filters[key])
    &&(!keyword||[row.id,row.scheme,row.reason].some(value=>value.includes(keyword))));
  const pageIndex=Math.min(page,Math.max(1,Math.ceil(matching.length/pageSize)));
  const hasSearch=Boolean(keyword||Object.values(filters).some(Boolean));

  function reset(){setFilters({});setKeyword('');document.dispatchEvent(new Event('reset-toolbar-search'));setPage(1);}
  function transition(){
    const active=data.find(row=>row.id===action.row.id);
    if(!active||(action.type==='提交'?active.status!=='草稿'||active.approvalRole!=='applicant':
      active.status!=='审批中'||active.approvalRole!=='applicant'||!active.withdrawable)){setAction(null);return;}
    const next=action.type==='提交'?'审批中':'已撤销';
    const changes=data.map(row=>row.id===action.row.id?{...row,status:next,withdrawable:next==='审批中',reviewable:false,eventReason:next==='已撤销'?'申请人主动撤回':undefined}:row);
    const nextCount=matching.length+(filters.status&&matching.some(row=>row.id===action.row.id)?Number(next===filters.status)-1:0);
    setData(changes);
    setPage(Math.min(pageIndex,Math.max(1,Math.ceil(nextCount/pageSize))));setAction(null);api.success(action.type+'成功');
  }
  function review(current,next,reason){
    if(current?.status!=='审批中'||current.approvalRole!=='reviewer'||!current.reviewable)return;
    const updated=data.map(row=>row.id===current.id?{...row,status:next,eventReason:reason,reviewable:false,withdrawable:false}:row);
    setData(updated);
    const nextCount=matching.length+(filters.status&&matching.some(row=>row.id===current.id)?Number(next===filters.status)-1:0);
    setPage(Math.min(pageIndex,Math.max(1,Math.ceil(nextCount/pageSize))));api.success(next==='已通过'?'审批通过':'申请已驳回');
  }
  const baseColumns=[
    {title:'申请单号',dataIndex:'id',render:(id)=><Button type="link" onClick={()=>openDetail(id)}>{id}</Button>},
    {title:'供价方案',dataIndex:'scheme'},{title:'调价原因',dataIndex:'reason'},
    {title:'申请时间',dataIndex:'applied'},{title:'计划生效时间',dataIndex:'effective'},
    {title:'申请状态',dataIndex:'status',render:status=><StatusTag status={status}/>},
    {title:'操作',key:'operations',align:'left',className:'tc-table-actions',width:170,render:(_,row)=><div className="plan-row-actions">
      <Button type="link" data-origin-detail={row.id} onClick={()=>openDetail(row.id)}>详情</Button>
      <Button type="link" disabled={row.status!=='草稿'||!row.editAllowed} onClick={()=>openEditor(row)}>编辑</Button>
      </div>}
  ];
  const columns=configureColumns(baseColumns,preferences);
  return <><header className="plan-header"><b className="plan-brand">同驰</b><strong>PIM 商品中心</strong></header>
    <aside className="plan-sidebar"><div>价格管理</div><div className="plan-current">调价申请单</div></aside>
    <main className="plan-work">{holder}
      <SystemTabs tabs={tabs} active={active} onActivate={activate}
        onClose={key=>requestTabAction(key,'close')}
        contextItems={()=>[{key:'refresh',label:'刷新当前'},{key:'close-others',label:'关闭其他页签'}]}
        onContext={(tab,key)=>key==='refresh'?requestTabAction(tab.key,'refresh'):requestBatchClose(tab)}/>
      <div className="workflow-tab-panel" hidden={active!=='list'} key={tabs[0].version||0}>
        <WorkflowQuery initialFilters={filters} onSubmit={values=>{setFilters({...values,id:values.id?.trim()});setPage(1)}} onReset={reset}/>
        <section className="plan-result workflow-table-region" aria-label="调价申请结果" ref={tableRegion}>
          <div className="plan-toolbar workflow-toolbar"><TableTools targetRef={tableRegion} initialKeyword={keyword} columns={workflowSettings}
            onColumns={setPreferences} onSearch={value=>{setKeyword(value.trim());setPage(1)}}/></div>
          <div className="plan-table workflow-table"><Table rowKey="id" columns={columns} dataSource={matching.slice((pageIndex-1)*pageSize,pageIndex*pageSize)} pagination={false}
            scroll={hasFixed(columns)?{x:870}:undefined}
            locale={{emptyText:<div className="plan-empty"><img alt="" src={hasSearch?'no-results.svg':'empty-list.svg'}/><div>{hasSearch?'无搜索结果':'暂无数据'}</div></div>}}/></div>
          {matching.length>0&&<ListPagination className="plan-pagination" current={pageIndex} showSizeChanger={false} pageSize={pageSize}
            total={matching.length} showTotal={n=>`共 ${n} 条`} onChange={setPage}/>}
        </section>
      </div>
      {tabs.filter(tab=>tab.kind!=='list').map(tab=>{
        const current=data.find(row=>row.id===tab.recordId);
        const index=matching.findIndex(row=>row.id===tab.recordId);
        if(!current)return null;
        return <div className="workflow-tab-panel" key={tab.key} hidden={active!==tab.key}>
          {tab.kind==='detail'?<ApplicationDetail key={current.id+'-'+(tab.version||0)} record={current}
            previous={index>0?()=>moveDetail(tab.key,matching[index-1].id):null}
            next={index>=0&&index<matching.length-1?()=>moveDetail(tab.key,matching[index+1].id):null}
            onReview={(next,reason)=>review(current,next,reason)} onProcess={type=>setAction({type,row:current})}/>
            :<DraftEditor key={tab.version||0} record={current} register={handle=>{if(handle)editorHandles.current.set(tab.key,handle);else editorHandles.current.delete(tab.key);}}
              onFailure={()=>saveIntents.current.delete(tab.key)} close={()=>requestTabAction(tab.key,'close')} save={values=>{
                setData(data.map(row=>row.id===current.id?{...row,...values}:row));setPage(pageIndex);api.success('草稿已保存');
                const intent=saveIntents.current.get(tab.key);saveIntents.current.delete(tab.key);
                if(intent==='refresh')refreshTab(tab.key);else closeTab(tab.key);
              }}/>}
        </div>
      })}
      {decision&&<UnsavedConfirm onCancel={()=>resolveDecision('cancel')}
        onDiscard={()=>resolveDecision('discard')} onSave={()=>resolveDecision('save')}>
        {decision.dirty&&<ul>{decision.dirty.map(tab=><li key={tab.key}>{tab.title}</li>)}</ul>}
      </UnsavedConfirm>}
      {action&&<Modal title={<span className="plan-confirm-title"><ExclamationCircleFilled/>操作确认</span>}
        width={440} closable={false} open mask={{closable:false}} okText={'确认'+action.type} cancelText="取消" onCancel={()=>setAction(null)} onOk={transition}>
        <div className="plan-confirm-body">确认{action.type}调价申请单「{action.row.id}」吗？</div>
      </Modal>}
    </main></>
}

function WorkflowQuery({initialFilters,onSubmit,onReset}){
  const [form]=Form.useForm();
  const query=useRef(null);
  const [count,setCount]=useState(4);
  const [collapsed,setCollapsed]=useState(false);
  useLayoutEffect(()=>{
    const element=query.current;
    function resize(){const width=element.clientWidth;setCount(Math.max(1,Math.min(5,Math.floor((width-12)/362))));}
    const observer=new ResizeObserver(resize);observer.observe(element);resize();return ()=>observer.disconnect();
  },[]);
  const expandable=Math.ceil(6/count)>=3;
  const hidden=index=>expandable&&collapsed&&index>=count;
  return <section className="plan-query" aria-label="查询区" ref={query}>
    <Form form={form} preserve initialValues={initialFilters} layout="horizontal" className="tc-query-grid" onFinish={onSubmit}>
      <Form.Item label="申请单号" name="id" hidden={hidden(0)}><Input placeholder="请输入申请单号"/></Form.Item>
      <Form.Item label="供价方案" name="scheme" hidden={hidden(1)}><Select allowClear options={choices(schemes)} placeholder="请选择"/></Form.Item>
      <Form.Item label="调价原因" name="reason" hidden={hidden(2)}><Select allowClear options={choices(reasons)} placeholder="请选择"/></Form.Item>
      <Form.Item label="申请状态" name="status" hidden={hidden(3)}><Select allowClear options={choices(statuses)} placeholder="请选择"/></Form.Item>
      <Form.Item label="申请时间" name="applied" hidden={hidden(4)}><DateField/></Form.Item>
      <Form.Item label="计划生效时间" name="effective" hidden={hidden(5)}><DateField/></Form.Item>
      <QueryButtons extra={expandable?<Button type="link" onClick={()=>setCollapsed(!collapsed)}>{collapsed?'展开':'收起'}</Button>:null}
        onReset={()=>{form.resetFields();form.setFieldsValue({id:undefined,scheme:undefined,reason:undefined,status:undefined,applied:undefined,effective:undefined});onReset()}}/>
    </Form>
  </section>
}
function DraftEditor({record,save,close,register,onFailure}){
  const [form]=Form.useForm();
  const mount=useRef(register);
  useLayoutEffect(()=>{
    const endpoint=mount.current;
    endpoint({dirty:()=>form.isFieldsTouched(),submit:()=>form.submit(),validate:()=>form.validateFields(),focus:field=>form.scrollToField(field,{focus:true})});
    return ()=>endpoint(null);
  },[form]);
  return <section className="plan-step-page">
    <header><h2>{'编辑调价申请单 · '+record.id}</h2></header><div className="plan-step-body">
    <Form name={record.id} form={form} initialValues={record} onFinish={save} onFinishFailed={onFailure} labelCol={{flex:'112px'}} wrapperCol={{flex:'auto'}} scrollToFirstError={{focus:true}} className="plan-editor-form">
      <Form.Item label="供价方案" name="scheme" rules={[{required:true}]}><Select options={choices(schemes)}/></Form.Item>
      <Form.Item label="调价原因" name="reason" rules={[{required:true}]}><Select options={choices(reasons)}/></Form.Item>
      <Form.Item label="计划生效时间" name="effective" rules={[{required:true}]}><DateField/></Form.Item>
      <Form.Item label="调整后供价" name="newPrice" rules={[{required:true},{validator:(_,value)=>Number(value)>0?Promise.resolve():Promise.reject(new Error('请输入大于 0 的供价'))}]}><Input type="number" min=".01" step=".01"/></Form.Item>
    </Form>
    </div><footer className="workflow-approval-footer"><Button onClick={close}>取消</Button><Button type="primary" onClick={()=>form.submit()}>保存</Button></footer>
  </section>
}
function InfoSection({title,children}){
  const [open,setOpen]=useState(true);
  return <section className="workflow-section workflow-card">
    <h3><Button type="text" className="workflow-card-toggle" aria-expanded={open} onClick={()=>setOpen(!open)}>
      <span>{title}</span>{open?<UpOutlined/>:<DownOutlined/>}</Button></h3>
    {open&&<div className="workflow-card-content">{children}</div>}
  </section>
}
function ApprovalHistory({record,open,onClose}){
  const final=['已通过','已驳回','已撤销'].includes(record.status);
  const events=[{role:'申请人',name:'示例申请人',time:record.applied+' 09:30',action:record.status==='草稿'?'保存草稿':'提交申请',color:'blue'}];
  if(final)events.push({role:record.status==='已撤销'?'撤回人':'审批人',name:record.status==='已撤销'?'示例申请人':'示例审批人',
    time:record.applied+' 10:30',action:record.status,reason:record.eventReason,
    color:{已通过:'green',已驳回:'red',已撤销:'gray'}[record.status]});
  for(const [index,role] of ['品类初审','价格复核','财务审核','执行确认'].entries()){
    events.push({role,name:'示例处理人 '+(index+1),color:index===0&&record.status==='审批中'?'blue':'gray',
      action:index===0&&record.status==='审批中'?'待处理':undefined});
  }
  return <Drawer title="审批详情" rootClassName="workflow-history-drawer" destroyOnHidden size="min(680px,100vw)" open={open} onClose={onClose} mask={{closable:true}}
    styles={{body:{paddingTop:12}}}>
    <Timeline items={events.map((event,index)=>({color:event.color,key:index,content:<div className="approval-event">
      <span>{event.role}：{event.name}</span>{event.time&&<time>{event.time}</time>}
      {event.action&&<div className="approval-event-action">执行操作：{event.action}</div>}
      {event.reason&&<div className="approval-event-action">原因：{event.reason}</div>}
    </div>}))}/>
  </Drawer>
}
function ApplicationDetail({record,previous,next,onReview,onProcess}){
  const [history,setHistory]=useState(false);
  const [approval,setApproval]=useState(null);
  const [reasonForm]=Form.useForm();
  const canReview=record.status==='审批中'&&record.approvalRole==='reviewer'&&record.reviewable;
  const canWithdraw=record.status==='审批中'&&record.approvalRole==='applicant'&&record.withdrawable;
  const canSubmit=record.status==='草稿'&&record.approvalRole==='applicant';
  const current={草稿:0,审批中:1,待执行:4,已通过:4,已驳回:1,已撤销:1,已作废:4}[record.status];
  const stageStatus=record.status==='已通过'?'finish':['已驳回','已作废'].includes(record.status)?'error':record.status==='已撤销'?'wait':'process';
  const outcome={
    已通过:{tone:'success',role:'审批人',name:'示例审批人',icon:<CheckCircleFilled/>},
    已驳回:{tone:'error',role:'驳回人',name:'示例审批人',reason:record.eventReason||'供价依据需补充',icon:<CloseCircleFilled/>},
    已撤销:{tone:'neutral',role:'撤回人',name:'示例申请人',reason:record.eventReason||'申请人主动撤回',icon:<ExclamationCircleFilled/>}
  }[record.status];
  const summary=outcome||{tone:'info',role:'提交人',name:'示例申请人',icon:<InfoCircleFilled/>};
  const approve=()=>{setApproval(null);onReview('已通过')};
  return <section className="plan-step-page workflow-detail">
    <header className="workflow-fixed-title">
      <div className="workflow-title-actions"><h2>{record.id}</h2>
        <Button type="link" disabled={!previous} onClick={previous}>上一单</Button><Button type="link" disabled={!next} onClick={next}>下一单</Button></div>
      <img className="workflow-stamp" src={'workflow-status/'+statusAssets[record.status].file+'.svg'} alt={record.status}/>
    </header>
    <div className="plan-step-body workflow-scroll">
      <section className="workflow-section workflow-progress" aria-label="流程进度">
        <Steps size="small" progressDot current={current} status={stageStatus}
          items={(record.status==='草稿'?['草稿','品类初审','价格复核','财务审核','执行确认']:['提交申请','品类初审','价格复核','财务审核','执行确认']).map(title=>({title}))}/>
      </section>
      {record.status!=='草稿'&&<section aria-label="审批状态摘要" className={'workflow-banner tone-'+summary.tone}>
        <span className="workflow-banner-icon">{summary.icon}</span><div className="workflow-banner-text">
          <div>{summary.role}：{summary.name} <time>{record.applied} {outcome?'10:30':'09:30'}</time></div>
          {summary.reason&&<div className="workflow-banner-reason">{summary.role==='驳回人'?'驳回原因':'撤回原因'}：{summary.reason}</div>}
        </div><Button size="small" type="primary" onClick={()=>setHistory(true)}>审批详情</Button>
      </section>}
      <InfoSection title="基础信息"><dl>
        <div><dt>供价方案</dt><dd>{record.scheme}</dd></div><div><dt>调价原因</dt><dd>{record.reason}</dd></div>
        <div><dt>申请时间</dt><dd>{record.applied}</dd></div><div><dt>计划生效时间</dt><dd>{record.effective}</dd></div>
      </dl></InfoSection>
      <InfoSection title="商品信息"><DetailPriceTable record={record}/></InfoSection>
    </div>
    {(canReview||canWithdraw||canSubmit)&&<footer className="workflow-approval-footer" aria-label="流程操作">
      {canSubmit&&<Button type="primary" onClick={()=>onProcess('提交')}>提交</Button>}
      {canWithdraw&&<Button onClick={()=>onProcess('撤回')}>撤回</Button>}
      {canReview&&<><Button type="primary" danger onClick={()=>{reasonForm.resetFields();setApproval('reject')}}>驳回</Button>
        <Button type="primary" className="workflow-approve-button" onClick={()=>setApproval('approve')}>通过</Button></>}
    </footer>}
    <ApprovalHistory record={record} open={history} onClose={()=>setHistory(false)}/>
    {approval==='approve'&&<Modal title={<span className="plan-confirm-title"><ExclamationCircleFilled/>操作提示</span>} open closable={false} width={440}
      mask={{closable:false}} onCancel={()=>setApproval(null)} footer={<><Button onClick={()=>setApproval(null)}>取消</Button><Button type="primary" className="workflow-approve-button" onClick={approve}>通过</Button></>}>
      <div className="plan-confirm-body">您确定通过该申请吗？</div>
    </Modal>}
    {approval==='reject'&&<Modal title="驳回原因" open width={480} mask={{closable:false}}
      onCancel={()=>setApproval(null)} styles={{container:{padding:0},header:{padding:'20px 20px 0',margin:0},body:{padding:20},footer:{padding:'0 20px 20px',margin:0}}}
      footer={<><Button onClick={()=>setApproval(null)}>取消</Button><Button type="primary" danger onClick={()=>reasonForm.submit()}>驳回</Button></>}>
      <Form form={reasonForm} onFinish={({reason})=>{setApproval(null);onReview('已驳回',reason.trim())}}>
        <Form.Item name="reason" rules={[{validator:(_,value)=>{const length=Array.from((value||'').trim()).length;return length>=5&&length<=300?Promise.resolve():Promise.reject(new Error('请输入 5–300 个字符的驳回原因'))}}]}>
          <Input.TextArea aria-label="驳回原因" placeholder="请输入驳回原因（最少5个字）" rows={5} showCount maxLength={300}/>
        </Form.Item>
      </Form>
    </Modal>}
  </section>
}
