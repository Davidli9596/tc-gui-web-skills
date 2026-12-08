import UnsavedConfirm from './unsaved-confirm';
import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {createPortal} from 'react-dom';
import {Drawer as AntDrawer, DatePicker, Button, ConfigProvider, Empty, Form, Input, List, Modal, Pagination, Select, Table, Tabs, Tag, Tooltip, Tree, message} from 'antd';
import {ReadOnlyDetailDrawer} from './shared-drawer';
import zhCN from 'antd/locale/zh_CN';
import SelectorDemo from './selector-demo';
import PricePlans from './price-plans';
import PriceAdjustments from './price-adjustments';
import ProductChanges from './product-changes';
import FrameworkDemo from './framework-demo';
import ShipmentImport from './shipment-import';
import TableTools from './table-tools';
import eventsDownload from './运单事件.csv';
import {DownloadOutlined, LeftOutlined, PlusOutlined, RightOutlined, SearchOutlined, UploadOutlined} from '@ant-design/icons';


// Inspect component ancestry in the acceptance browser using the imported component references.
const acceptanceComponents={
  'eos-frame':FrameworkDemo,'ant-btn':Button,'ant-select':Select,'ant-input':Input,
  'ant-form':Form,'ant-table':Table,'ant-drawer':AntDrawer,'ant-modal':Modal,
  'ant-picker':DatePicker,'ant-pagination':Pagination,'ant-tree':Tree
};
window.tcComponentMounted=(element,component)=>{
  const expected=acceptanceComponents[component];
  if(!expected)return false;
  const fiberKey=Object.keys(element).find(key=>key.startsWith('__reactFiber$'));
  for(let fiber=element[fiberKey];fiber;fiber=fiber.return){
    if(fiber.type===expected||fiber.elementType===expected)return true;
  }
  return false;
};

const subscribers=new Set();
let model={};
function change(values){model={...model,...values}; for(const fn of subscribers)fn(model)}
const embeddedShipment=window.parent!==window&&new URLSearchParams(location.search).get('embedded')==='1';
const localActions={};
function showOverlay(kind,config){
  if(!embeddedShipment||kind==='preview'){
    change({[kind]:config});
    return;
  }
  const {save,onOk,onSecondary,trigger,...data}=config||{};
  localActions[kind]={save,onOk,onSecondary,trigger:trigger||document.activeElement};
  window.parent.postMessage({type:'shipment-overlay',kind,config:config?data:null},'*');
}
window.demoAnt={
  create(config){showOverlay('create',config)},
  detail(config){showOverlay('detail',config)},
  confirm(config){showOverlay('confirm',config)},
  preview(config){showOverlay('preview',config)},
  notify(content,type){
    if(embeddedShipment)window.parent.postMessage({type:'shipment-notice',content,status:type},'*');
    else change({notice:{content,type}});
  }
};
if(embeddedShipment)window.addEventListener('message',event=>{
  if(event.source!==window.parent||event.data?.type!=='shipment-command')return;
  const {kind,action,id,payload}=event.data;
  if(!['create','detail','confirm','import'].includes(kind))return;
  const handlers=localActions[kind];
  if(action==='focus'){
    const target=handlers?.trigger;
    (target?.isConnected?target:document.getElementById('shipmentTable'))?.focus({preventScroll:true});
    return;
  }
  try{
    let result;
    if(kind==='import'&&action==='validate')result=window.validateShipmentImport(payload);
    else if(kind==='import'&&action==='commit')result=window.commitShipmentImport(payload);
    else if(['save','onOk','onSecondary'].includes(action))result=handlers?.[action]?.(payload);
    if(id)window.parent.postMessage({type:'shipment-result',id,result},'*');
  }catch{
    if(id)window.parent.postMessage({type:'shipment-result',id,error:'操作失败，请重试'},'*');
  }
});
const css='antd-main';
function FormDialog({config}){
  const [form]=Form.useForm();
  const [saving,setSaving]=useState(false);
  const attemptLeave=()=>{
    if(saving)return;
    if(Object.values(form.getFieldsValue()).some(value=>String(value??'').trim())) {
      change({confirm:{functional:true,onSecondary:()=>{change({confirm:null,create:null});config.restoreFocus?.()},onOk:()=>{change({confirm:null});form.submit()}}});
    }else {change({create:null});config.restoreFocus?.()}
  };
  return <Modal title="新增运单" open={true} closable onCancel={attemptLeave} mask={{closable:false}} keyboard rootClassName={css} width={680} styles={{container:{padding:0},header:{padding:'20px 20px 0',margin:0},body:{padding:20},footer:{padding:'0 20px 20px',margin:0}}} footer={<><Button onClick={attemptLeave}>取消</Button><Button type="primary" loading={saving} onClick={()=>form.submit()}>提交</Button></>}>
    <Form form={form} layout="horizontal" labelAlign="right" labelCol={{flex:'100px'}} wrapperCol={{flex:'auto'}} scrollToFirstError={{focus:true}} onFinish={async values=>{
      if(saving)return;
      setSaving(true);
      try{
        const error=await config.save(values);
        if(error)throw new Error(error);
        change({create:null});config.restoreFocus?.();
      }catch(error){form.setFields([{name:'id',errors:[error.message]}]);form.scrollToField('id',{focus:true});}
      finally{setSaving(false)}
    }}>
      {config.fields.map(([name,label])=><Form.Item key={name} name={name} label={label} rules={name==='remark'?[]:[{required:true,whitespace:true,message:'请填写'+label}]}>
        {name==='remark'?<Input.TextArea rows={2}/>:<Input placeholder={name==='id'?'如 YD-1300':undefined}/>}
      </Form.Item>)}
    </Form>
  </Modal>;
}
function DetailDrawer({config}){
  const pane=useRef(null), content=useRef(null);
  const [hasAnchor,setAnchor]=useState(false);
  useLayoutEffect(()=>{
    let frame,observer;
    function attach(){
      const outer=pane.current,inner=content.current;
      if(!outer||!inner){frame=requestAnimationFrame(attach);return;}
      const evaluate=()=>setAnchor(Boolean(config.anchorEligible&&inner.scrollHeight>outer.clientHeight+1));
      observer=new ResizeObserver(evaluate);
      observer.observe(outer);observer.observe(inner);evaluate();
    }
    attach();
    return ()=>{cancelAnimationFrame(frame);observer?.disconnect()};
  },[config]);
  function action(e){
    const link=e.target.closest('[data-anchor]');
    if(link){e.preventDefault();document.getElementById(link.dataset.anchor)?.scrollIntoView({block:'start'});}
  }
  const close=()=>{
    change({detail:null});
    config.restoreFocus?.();
    if(!config.trigger)return;
    requestAnimationFrame(()=>{
      const trigger=config.trigger;
      const source=trigger.isConnected&&!trigger.disabled&&trigger.getClientRects().length?trigger:null;
      (source||document.getElementById('shipmentTable'))?.focus({preventScroll:true});
    });
  };
  return <ReadOnlyDetailDrawer title={config.title} open={true} onClose={close}
    styles={{body:{padding:0,overflow:'hidden'}}}
    mask={{closable:false}} size="min(880px, 100vw)" rootClassName="antd-demo-drawer">
    <div className="antd-detail-viewport" ref={pane} onClick={action}>
      <div className={'antd-detail-layout'+(hasAnchor?' with-anchors':'')}>
        {hasAnchor&&<nav className="antd-anchor" aria-label="详情锚点">{config.groups.map(([id,label])=><a key={id} data-anchor={'detail-'+id} href={'#detail-'+id}>{label}</a>)}</nav>}
        <article ref={content} className="antd-details">
          <div className="detail-static" dangerouslySetInnerHTML={{__html:config.html}}/>
          {config.photos&&<section id="detail-media">
            <h3>运单附件</h3>
            <Tabs key={config.title} items={[
              {key:'credentials',label:`运输凭证（${config.photos.length}）`,children:<div className="thumbs">
                {config.photos.map((src,index)=><button key={src} className="thumb" aria-label={`预览凭证 ${index+1}`}
                  onClick={event=>window.demoAnt.preview({paths:config.photos,start:index,trigger:event.currentTarget})}>
                  <img src={src} alt=""/>
                </button>)}
              </div>},
              {key:'files',label:'文件附件（3）',children:<div className="attachment-grid">
                <button type="button" className="attachment-card attachment-image" aria-label="预览附件图片"
                  onClick={event=>window.demoAnt.preview({paths:config.photos.slice(0,1),start:0,trigger:event.currentTarget})}>
                  <img src={config.photos[0]} alt=""/>
                </button>
                <a className="attachment-card attachment-file" href="运单回执.pdf" target="_blank" rel="noopener noreferrer"
                  aria-label="预览 运单回执.pdf（新标签页）">
                  <span className="attachment-format attachment-format-pdf">PDF</span>
                  <span className="attachment-name">运单回执.pdf</span>
                  <span className="attachment-size">1.6 KB</span>
                </a>
                <a className="attachment-card attachment-file" href={eventsDownload} download="运单事件.csv" aria-label="下载 运单事件.csv">
                  <span className="attachment-format">CSV</span>
                  <span className="attachment-name">运单事件.csv</span>
                  <span className="attachment-size">39 B</span>
                </a>
              </div>},
              {key:'other',label:'其他附件（0）',children:<div className="detail-attachment-empty" role="status">
                <img src="empty-list.svg" alt=""/><span>暂无附件</span>
              </div>}
            ]}/>
          </section>}
        </article>
      </div>
    </div>
  </ReadOnlyDetailDrawer>;
}
function Preview({config}){
  const [photo,setPhoto]=useState(config.start);
  const close=()=>{change({preview:null});requestAnimationFrame(()=>config.trigger?.focus())};
  return <Modal title="附件预览" open={true} onCancel={close} mask={{closable:false}} footer={config.paths.length>1?<><Button onClick={()=>setPhoto((photo+config.paths.length-1)%config.paths.length)}>上一张</Button><span className="photo-count">{photo+1} / {config.paths.length}</span><Button onClick={()=>setPhoto((photo+1)%config.paths.length)}>下一张</Button></>:null}>
    <img className="large-photo" src={config.paths[photo]} alt="模拟运单凭证"/>
  </Modal>;
}
const branches=[{key:'all',title:'全部',children:[
  {key:'0000',title:'0000 同驰物流',children:[
    {key:'east',title:'华东线路',children:[
      {key:'SH',code:'110101',title:'110101 上海线路'},
      {key:'HZ',code:'110102',title:'110102 杭州线路'},
      {key:'SZ',code:'110103',title:'110103 苏州线路'}
    ]}
  ]}
]}];
const treeBranches=['all','0000','east'];
const products=[
  {key:'all',title:'全部商品'},
  {key:'SKU-1001',title:'标准周转箱',code:'SKU-1001'},
  {key:'SKU-1002',title:'缠绕膜',code:'SKU-1002'},
  {key:'SKU-1003',title:'防震气泡袋',code:'SKU-1003'}
];
function SplitNavigator({mode}){
  const tree=mode==='tree';
  const [selected,setSelected]=useState('all');
  const [expanded,setExpanded]=useState(treeBranches);
  const [search,setSearch]=useState('');
  const [collapsed,setCollapsed]=useState(false);
  const query=search.trim().toLowerCase();
  const matches=item=>[item.key,item.title,item.code??''].some(value=>value.toLowerCase().includes(query));
  function filter(items){return items.flatMap(item=>{
    if(matches(item))return [item];
    const children=item.children?filter(item.children):[];
    return children.length?[{...item,children}]:[];
  })}
  function pick(key){if(!key||key===selected)return;setSelected(key);window.changeShipmentScope(mode,key);}
  function toggle(){document.querySelector('.split-layout').classList.toggle('navigation-collapsed',!collapsed);setCollapsed(!collapsed);}
  const fullyExpanded=treeBranches.every(key=>expanded.includes(key));
  const items=tree?filter(branches):products.filter(matches);
  return <div className="split-nav-inner">
    <Tooltip title={collapsed?'展开左侧栏':'收起左侧栏'}>
      <Button className="split-nav-handle" type="text" size="small" onClick={toggle} aria-label={collapsed?'展开左侧栏':'收起左侧栏'} icon={collapsed?<RightOutlined/>:<LeftOutlined/>}/>
    </Tooltip>
    {!collapsed&&<>
      <div className="split-nav-tools">
        <Input aria-label={tree?'搜索线路':'搜索商品'} placeholder={tree?'请输入代码或名称':'搜索商品名称或编码'} value={search} allowClear suffix={<SearchOutlined/>}
          onChange={e=>{setSearch(e.target.value);if(tree&&e.target.value)setExpanded(treeBranches);}}/>
        {tree&&<Button className="split-tree-toggle" aria-label={fullyExpanded?'收起全部':'展开全部'} onClick={()=>setExpanded(fullyExpanded?[]:treeBranches)}><span>展开<br/>收起</span></Button>}
      </div>
      <div className="split-nav-content">
        {!items.length?<Empty className="split-nav-empty" image="no-results.svg" description={<span role="status">无搜索结果</span>}/>
          :tree?<Tree blockNode treeData={items} selectedKeys={[selected]} expandedKeys={expanded} onExpand={setExpanded} onSelect={keys=>pick(keys[0])}/>
          :<List dataSource={items} renderItem={item=><List.Item><Button type="text" aria-pressed={item.key===selected} onClick={()=>pick(item.key)}>
            <span className="split-product-name">{item.title}</span>{item.code&&<span className="split-product-code">{item.code}</span>}
          </Button></List.Item>}/>}
      </div>
    </>}
  </div>
}
function BatchDelete(){
  const [enabled,setEnabled]=useState(false);
  useEffect(()=>{
    const update=event=>setEnabled(event.detail);
    document.addEventListener('batch-eligibility',update);
    return ()=>document.removeEventListener('batch-eligibility',update);
  },[]);
  return <Button id="batch" type="default" danger disabled={!enabled} onClick={()=>window.openBatchDelete()}>批量删除</Button>;
}
function ShipmentStatusSelect(props){
  return <Select options={[
    {value:'',label:'全部'},{value:'运输中',label:'运输中'},{value:'已签收',label:'已签收'}
  ]} {...props}/>;
}
function ShipmentStatusColumnFilter({value}){
  return <ShipmentStatusSelect aria-label="按运单状态筛选" size="small" value={value}
    onChange={next=>window.filterShipmentStatusColumn(next)}/>;
}
function ShipmentQuery(){
  const [form]=Form.useForm();
  const actions=useRef(null);
  useLayoutEffect(()=>{
    const area=actions.current.closest('form');
    const align=()=>{
      const last=[...area.querySelectorAll('.shipment-query-item')].at(-1);
      actions.current.toggleAttribute('data-follow',Math.abs(last.offsetTop-actions.current.offsetTop)<2);
    };
    const observer=new ResizeObserver(align);
    observer.observe(area);
    align();
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    const reset=()=>form.setFieldsValue({carrier:'',status:''});
    document.addEventListener('reset-shipment-query',reset);
    return ()=>document.removeEventListener('reset-shipment-query',reset);
  },[form]);
  return <Form id="query" form={form} initialValues={{carrier:'',status:''}} onFinish={values=>window.applyShipmentQuery(values)}>
    <div className="shipment-query-item">
      <label htmlFor="carrier">承运商</label>
      <Form.Item name="carrier" noStyle><Input id="carrier" placeholder="请输入承运商"/></Form.Item>
    </div>
    <div className="shipment-query-item">
      <label htmlFor="filter">运单状态</label>
      <Form.Item name="status" noStyle><ShipmentStatusSelect id="filter"/></Form.Item>
    </div>
    <div className="query-actions" ref={actions}><Button type="primary" htmlType="submit">查询</Button><Button id="reset" onClick={()=>window.resetShipmentQuery()}>重置</Button></div>
  </Form>;
}
function ShipmentColumnResize({column}){
  const drag=useRef(null);
  const {key,label,width,min}=column;
  return <span role="separator" tabIndex={0} className="column-resize" aria-orientation="vertical"
    aria-label={`调整${label}列宽`} aria-valuemin={min} aria-valuenow={width}
    onPointerDown={event=>{
      if(event.button!==0)return;
      event.preventDefault();
      event.currentTarget.focus();
      drag.current={x:event.clientX,width};
      event.currentTarget.setPointerCapture(event.pointerId);
    }}
    onPointerMove={event=>{if(drag.current)window.resizeShipmentColumn(key,drag.current.width+event.clientX-drag.current.x)}}
    onLostPointerCapture={()=>{if(drag.current){drag.current=null;window.saveShipmentWidths()}}}
    onKeyDown={event=>{
      const step={ArrowLeft:-8,ArrowRight:8}[event.key];
      if(!step)return;
      event.preventDefault();
      window.resizeShipmentColumn(key,width+step);
      window.saveShipmentWidths();
    }}/>;
}
function ShipmentTable(){
  const [data,setData]=useState(()=>window.shipmentTableData);
  const [height,setHeight]=useState(48);
  const frame=useRef(null);
  useEffect(()=>{
    const update=()=>setData(window.shipmentTableData);
    document.addEventListener('shipment-table',update);
    update();
    return ()=>document.removeEventListener('shipment-table',update);
  },[]);
  useLayoutEffect(()=>{
    const host=frame.current.parentElement;
    const measure=()=>setHeight(Math.max(48,host.clientHeight-48));
    const observer=new ResizeObserver(measure);
    observer.observe(host);
    measure();
    return ()=>observer.disconnect();
  },[]);
  const split=!!document.documentElement.dataset.layout;
  function header(key,label){
    if(!split||!['id','carrier'].includes(key))return label;
    const index=data.sort.findIndex(item=>item.key===key);
    const direction=data.sort[index]?.direction;
    return <Button type="text" className="scope-sort" aria-label={`按${label}排序`}
      aria-description={direction?`${direction==='ascending'?'升序':'降序'}，优先级 ${index+1}`:undefined}
      onClick={()=>window.sortShipmentColumn(key)}>
      {label} <span aria-hidden="true" className={direction?'is-active':undefined}>{{ascending:'↑',descending:'↓'}[direction]||'↕'}</span>
    </Button>;
  }
  const shipmentLink=(record,label)=><Button type="link" data-detail={record.id} onClick={event=>window.showShipmentDetail(record.id,event.currentTarget)}>{label}</Button>;
  const visibleColumns=data?.columns.filter(column=>column.visible!==false)||[];
  const businessColumns=visibleColumns.map(column=>({
    key:column.key,dataIndex:column.key,width:column.width,fixed:column.pin||undefined,
    title:<>{header(column.key,column.label)}{split&&column.key==='status'&&<span className="shipment-status-column-filter"><ShipmentStatusColumnFilter value={data.statusFilter}/></span>}<ShipmentColumnResize column={column}/></>,
    onHeaderCell:()=>({'data-col':column.key,'data-pinned':column.pin||undefined,'aria-sort':data.sort[0]?.key===column.key?data.sort[0].direction:undefined}),
    onCell:()=>({'data-col':column.key,'data-pinned':column.pin||undefined}),
    render:value=>column.key==='status'?<Tag color="success">{value}</Tag>:value??'-',
  }));
  const idColumn={key:'id',title:data?header('id','运单编号'):'运单编号',
    onHeaderCell:()=>({'aria-sort':data?.sort[0]?.key==='id'?data.sort[0].direction:undefined}),
    render:(_,record)=>shipmentLink(record,record.id)};
  const columns=[...businessColumns.filter(column=>column.fixed==='left'),idColumn,
    ...businessColumns.filter(column=>column.fixed!=='left'),
    {key:'action',title:'操作',width:80,fixed:'right',className:'tc-table-actions',render:(_,record)=>shipmentLink(record,'查看')}];
  return <div ref={frame} style={{'--shipment-body-height':`${height}px`}}>
    <Table size="small" tableLayout="fixed" rowKey="id" dataSource={data?.rows||[]} columns={columns} pagination={false}
      scroll={{x:48+144+80+visibleColumns.reduce((sum,column)=>sum+column.width,0),y:height}}
      rowSelection={{fixed:'start',columnWidth:48,selectedRowKeys:data?.selected||[],preserveSelectedRowKeys:true,
        onChange:keys=>window.selectShipments(keys),
        getCheckboxProps:record=>({'aria-label':`选择 ${record.id}`,'data-select':record.id}),
        getTitleCheckboxProps:()=>({'aria-label':'选中当前页'})}}
      locale={{emptyText:<Empty image={data?.searching?'no-results.svg':'empty-list.svg'}
        description={<span id="emptyText" role="status">{data?.searching?'无搜索结果':'暂无数据'}</span>}>
          {data?.searching&&<Button type="link" onClick={()=>window.clearShipmentFilters()}>清空筛选</Button>}
        </Empty>}}/>
  </div>;
}
function ShipmentPagination(){
  const [pagination,setPagination]=useState(()=>window.shipmentPagination);
  useEffect(()=>{
    const update=()=>setPagination(window.shipmentPagination);
    document.addEventListener('shipment-pagination',update);
    update();
    return ()=>document.removeEventListener('shipment-pagination',update);
  },[]);
  if(!pagination||pagination.total<50)return null;
  return <Pagination current={pagination.page} pageSize={pagination.size} total={pagination.total}
    showTotal={total=>`共 ${total} 条`} showSizeChanger
    pageSizeOptions={[10,20,50,100,300,500,1000]} onChange={(page,size)=>window.changeShipmentPage(page,size)}/>;
}
function App(){
  const [ui,setUi]=useState(model);
  useEffect(()=>{subscribers.add(setUi);return ()=>subscribers.delete(setUi)},[]);
  const {notice}=ui;
  const [messageApi,messageHolder]=message.useMessage();
  useEffect(()=>{if(notice)messageApi.open({...notice,key:'shipment-feedback'});},[notice,messageApi]);
  return <ConfigProvider getPopupContainer={()=>document.fullscreenElement||document.body} locale={zhCN} button={{autoInsertSpace:false}} theme={{token:{colorPrimary:'#3370ff',borderRadius:4,controlHeight:32}}}>
    {messageHolder}
    {createPortal(<ShipmentQuery/>,document.querySelector('.query'))}
    {createPortal(<ShipmentPagination/>,document.getElementById('pagination'))}
    {createPortal(<ShipmentTable/>,document.getElementById('shipmentTable'))}
    <div className="group">
      <Button id="add" type="primary" icon={<PlusOutlined/>} onClick={()=>window.openShipmentCreate()}>新增</Button>
      <Button aria-label="导入" icon={<DownloadOutlined/>} onClick={()=>showOverlay('import',{})}>导入</Button>
      <Button aria-label="导出" icon={<UploadOutlined/>} onClick={()=>window.exportShipments()}>导出</Button>
    </div>
    {document.getElementById("splitNav")&&createPortal(<SplitNavigator mode={document.documentElement.dataset.layout}/>,document.getElementById("splitNav"))}
    {createPortal(<BatchDelete/>,document.getElementById("batchSlot"))}
    {document.documentElement.dataset.tools!=='none'&&createPortal(<TableTools searchOnly={document.documentElement.dataset.tools==='search'} readColumnPreferences={()=>window.getShipmentColumnPreferences?.()}/>,document.getElementById("tableTools"))}
    <ShipmentOverlayContent ui={ui}/>
  </ConfigProvider>
}
function ShipmentOverlayContent({ui}){
  const {create,detail,confirm,preview,import:importConfig}=ui;
  function closeConfirm(){change({confirm:null});confirm.restoreFocus?.()}
  return <>
    {importConfig&&<ShipmentImport config={importConfig} onClose={()=>{change({import:null});importConfig.restoreFocus?.()}}/>}
    {create&&<FormDialog config={create}/>}
    {detail&&<DetailDrawer config={detail}/>}
    {preview&&<Preview config={preview}/>}
    {confirm&&(confirm.functional?<UnsavedConfirm onCancel={()=>change({confirm:null})}
      onDiscard={confirm.onSecondary} onSave={confirm.onOk}/>:<Modal title={confirm.title}
      open={true} onCancel={closeConfirm} mask={{closable:false}}
      footer={<><Button onClick={closeConfirm}>取消</Button>{confirm.secondary&&<Button onClick={confirm.onSecondary}>{confirm.secondary}</Button>}<Button type="primary" danger={confirm.danger} onClick={confirm.onOk}>{confirm.ok}</Button></>}>
      {confirm.text}
    </Modal>)}
  </>;
}
function FrameShipmentOverlays({shipmentFrame}){
  const [ui,setUi]=useState(model);
  const [messageApi,holder]=message.useMessage();
  useEffect(()=>{subscribers.add(setUi);return ()=>subscribers.delete(setUi)},[]);
  useEffect(()=>{if(ui.notice)messageApi.open({...ui.notice,key:'shipment-feedback'})},[ui.notice,messageApi]);
  useEffect(()=>{
    let sequence=0;
    const pending=new Map();
    function receive(event){
      const source=shipmentFrame.current?.contentWindow;
      if(!source||event.source!==source)return;
      const data=event.data;
      if(data?.type==='shipment-result'){
        const finish=pending.get(data.id);
        finish?.(data);
        return;
      }
      if(data?.type==='shipment-notice'){
        change({notice:{content:data.content,type:data.status}});
        return;
      }
      if(data?.type!=='shipment-overlay'||!['create','detail','confirm','import'].includes(data.kind))return;
      const {kind,config}=data;
      const send=(action,payload,id)=>source.postMessage({type:'shipment-command',kind,action,payload,id},'*');
      function request(action,payload){
        return new Promise((resolve,reject)=>{
          const id=++sequence;
          const timer=setTimeout(()=>pending.get(id)?.({error:'运单页面响应超时，请重试'}),5000);
          pending.set(id,({result,error})=>{
            clearTimeout(timer);pending.delete(id);
            if(error)reject(new Error(error));
            else resolve(result);
          });
          send(action,payload,id);
        });
      }
      change({[kind]:config?{...config,
        restoreFocus:()=>requestAnimationFrame(()=>send('focus')),
        save:values=>request('save',values),
        onOk:()=>{change({confirm:null});send('onOk')},
        onSecondary:()=>{change({confirm:null});send('onSecondary')},
        validate:rows=>request('validate',rows),
        commit:rows=>request('commit',rows)
      }:null});
    }
    window.addEventListener('message',receive);
    return ()=>{
      window.removeEventListener('message',receive);
      for(const finish of pending.values())finish({error:'运单页面已关闭'});
    };
  },[shipmentFrame]);
  return <>{holder}<ShipmentOverlayContent ui={ui}/></>;
}
const pricePlans=document.getElementById('pricePlans');
const priceAdjustments=document.getElementById('priceAdjustments');
const productChanges=document.getElementById('productChanges');
const frameworkDemo=document.getElementById('frameworkDemo');
const selectorDemo=document.getElementById('selectorDemo');
if(selectorDemo)createRoot(selectorDemo).render(<SelectorDemo/>);
else if(frameworkDemo)createRoot(frameworkDemo).render(<FrameworkDemo OverlayHost={FrameShipmentOverlays}/>);
else if(productChanges)createRoot(productChanges).render(<ProductChanges/>);
else if(priceAdjustments)createRoot(priceAdjustments).render(<PriceAdjustments/>);
else if(pricePlans)createRoot(pricePlans).render(<PricePlans/>);
else createRoot(document.getElementById('antComponents')).render(<App/>);
