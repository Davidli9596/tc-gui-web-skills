import {QueryButtons} from './query-form';
import ListPagination from './list-pagination';
import React,{useRef,useState,useSyncExternalStore} from 'react';
import {Button,DatePicker,Empty,Form,Input,Progress,Select,Space,Table,Tag,Upload} from 'antd';
import {ArrowLeftOutlined,CloudUploadOutlined,CloseCircleFilled,ExclamationCircleFilled,FileExcelFilled,FileTextFilled} from '@ant-design/icons';
import Drawer from './shared-drawer';
import UnsavedConfirm from './unsaved-confirm';
import {checkWorkbookFile,downloadWorkbookTemplate,readWorkbook,shipmentWorkbook} from './shipment-workbook';

const pageSize=10;
const statusColors={'已导入':'success','部分导入':'warning','导入失败':'error'};

let history=[];
let nextId=0;
const historyListeners=new Set();
function subscribeHistory(listener){
  historyListeners.add(listener);
  return ()=>historyListeners.delete(listener);
}
const getHistory=()=>history;

export default function ShipmentImport({config,onClose}){
  const records=useSyncExternalStore(subscribeHistory,getHistory);
  const {workbook=shipmentWorkbook,scope='shipments'}=config;
  const [record,setRecord]=useState(null);
  const [uploading,setUploading]=useState(null);
  const [uploadError,setUploadError]=useState(null);
  const [saving,setSaving]=useState(false);
  const [detailError,setDetailError]=useState('');
  const [leave,setLeave]=useState(null);
  const [page,setPage]=useState(1);
  const [query,setQuery]=useState('');
  const [dates,setDates]=useState(null);
  const [filter,setFilter]=useState({});
  const [rowPage,setRowPage]=useState(1);
  const [activeRow,setActiveRow]=useState(null);
  const readerRef=useRef(null);
  const fileInput=useRef(null);
  const hasFilter=Boolean(filter.name||filter.start||filter.end);
  const filtered=records.filter(entry=>entry.scope===scope&&entry.name.toLowerCase().includes(filter.name||'')&&
    (!filter.start||entry.date>=filter.start)&&(!filter.end||entry.date<=filter.end));

  function store(entry){
    const exists=history.some(item=>item.id===entry.id);
    history=exists?history.map(item=>item.id===entry.id?entry:item):[entry,...history];
    historyListeners.forEach(listener=>listener());
  }
  function search(){
    setFilter({name:query.trim().toLowerCase(),start:dates?.[0]?.startOf('day').valueOf(),end:dates?.[1]?.endOf('day').valueOf()});
    setPage(1);
  }
  function resetSearch(){setQuery('');setDates(null);setFilter({});setPage(1)}
  async function upload(file){
    if(readerRef.current)return Upload.LIST_IGNORE;
    setUploadError(null);
    const job={reader:new FileReader()};
    try{
      checkWorkbookFile(file);
      readerRef.current=job;
      setUploading({name:file.name,percent:0});
      const buffer=await new Promise((resolve,reject)=>{
        const reader=job.reader;
        reader.onprogress=event=>{
          if(event.lengthComputable)setUploading({name:file.name,percent:Math.min(90,Math.round(event.loaded/event.total*90))});
        };
        reader.onload=()=>resolve(reader.result);
        reader.onerror=()=>reject(new Error('无法读取文件，请重新选择'));
        reader.onabort=()=>resolve(null);
        reader.readAsArrayBuffer(file);
      });
      if(!buffer||readerRef.current!==job)return Upload.LIST_IGNORE;
      setUploading({name:file.name,percent:95});
      const parsed=readWorkbook(buffer,file.name,workbook);
      const rows=await config.validate(parsed);
      if(readerRef.current===job){
        store({id:++nextId,scope,name:file.name,date:Date.now(),status:'未导入',rows});
        resetSearch();
        window.demoAnt.notify('上传成功，可在导入记录查询','success');
      }
    }catch(failure){
      if(!readerRef.current||readerRef.current===job)setUploadError({name:file.name,message:failure.message});
    }finally{
      if(readerRef.current===job){readerRef.current=null;setUploading(null);}
    }
    return Upload.LIST_IGNORE;
  }
  function cancelUpload(){
    const job=readerRef.current;
    if(!job)return;
    job.reader.abort();
    readerRef.current=null;setUploading(null);
  }
  function edit(key,field,value){
    setRecord(current=>({...current,dirty:true,rows:current.rows.map(row=>row.key===key?{...row,[field]:value}:row)}));
  }
  async function process(submit,onSuccess){
    setSaving(true);setDetailError('');
    try{
      const pending=record.rows.filter(row=>!row.imported);
      const checked=submit?await config.commit(pending):await config.validate(pending);
      const byKey=new Map(checked.map(row=>[row.key,row]));
      const rows=record.rows.map(row=>({...row,...byKey.get(row.key)}));
      const count=rows.filter(row=>row.imported).length;
      const complete=count===rows.length;
      const status=complete?'已导入':count?'部分导入':submit?'导入失败':record.status;
      const updated={...record,dirty:false,rows,status};
      store(updated);setRecord(complete?null:updated);
      if(complete)onSuccess?.();
      if(submit&&!complete)setDetailError('请修正失败的数据行后重新导入');
    }catch(failure){setDetailError(failure.message)}
    finally{setSaving(false)}
  }
  function attemptLeave(action){
    if(saving)return;
    if(record?.dirty)setLeave(()=>action);
    else action();
  }
  function openRecord(entry){
    setDetailError('');setActiveRow(null);setRowPage(1);setRecord(entry);
  }
  const editable=Boolean(record&&record.status!=='已导入');
  const errors=record?.rows.filter(row=>row.error)||[];
  return <Drawer title={record?<Space><Button type="text" aria-label="返回记录" icon={<ArrowLeftOutlined/>} onClick={()=>attemptLeave(()=>setRecord(null))}/>{record.name}</Space>:'批量导入'}
    open onClose={()=>attemptLeave(onClose)} size={record?'min(1240px, 100vw)':'min(1080px, 100vw)'} mask={{closable:false}}
    rootClassName="shipment-import-drawer" styles={{body:{display:'flex',flexDirection:'column',padding:20,overflow:'auto'}}}
    footer={editable&&<Space style={{display:'flex',justifyContent:'flex-end'}}>
      <Button disabled={saving} onClick={()=>attemptLeave(()=>setRecord(null))}>返回记录</Button>
      <Button disabled={saving} onClick={()=>process(false)}>重新校验</Button>
      <Button loading={saving} type="primary" onClick={()=>process(true)}>{record.status==='未导入'?'提交导入':'重新导入'}</Button>
    </Space>}>
    {record?<div className="shipment-import-detail">
      {!!errors.length&&<aside className="shipment-import-warnings">
        <strong><ExclamationCircleFilled/> 操作警告</strong>
        {errors.map(row=><Button key={row.key} type="link" aria-current={activeRow===row.key||undefined}
          onClick={()=>{setRowPage(Math.floor(record.rows.indexOf(row)/pageSize)+1);setActiveRow(row.key);requestAnimationFrame(()=>document.querySelector('.shipment-import-detail tr[data-row-key="'+row.key+'"]')?.scrollIntoView({block:'nearest'}))}}>
          第 {row.key} 行：{row.error}</Button>)}
      </aside>}
      <div className="shipment-import-detail-main">
        {detailError&&<div role="alert" className="shipment-import-error">{detailError}</div>}
        <div className="shipment-import-detail-scroll"><Table size="small" rowKey="key" dataSource={record.rows.slice((rowPage-1)*pageSize,rowPage*pageSize)} pagination={false}
          rowClassName={row=>[row.error?'shipment-import-invalid':'',activeRow===row.key?'shipment-import-active':''].join(' ')} columns={[
            {title:'序号',dataIndex:'key',width:65},
            {title:'导入状态',width:105,render:(_,row)=><Tag color={row.imported?'success':row.error||row.importFailed?'error':'default'}>{row.imported?'已导入':row.importFailed?'导入失败':row.error?'校验失败':'未导入'}</Tag>},
            ...workbook.columns.map(({field,title,options,width})=>({title,dataIndex:field,width,render:(value,row)=>row.imported?value:options
              ?<Select disabled={saving} aria-label={title} style={{width:'100%'}} value={value||undefined} options={[...new Set([...options,value].filter(Boolean))].map(option=>({value:option}))} onChange={next=>edit(row.key,field,next)}/>
              :<Input disabled={saving} aria-label={title} value={value} onChange={event=>edit(row.key,field,event.target.value)}/>})),
          ]}/></div>
        <ListPagination className="shipment-import-pages" current={rowPage} pageSize={pageSize} total={record.rows.length}
          showSizeChanger={false} showTotal={total=>`共计 ${total} 条数据`} onChange={setRowPage}/>
      </div>
    </div>:<>
      <section className="shipment-import-upload">
        <h3>导入</h3>
        <div className="shipment-import-template">上传前请先按 Excel 模板中的格式编辑内容
          <Button type="link" icon={<FileExcelFilled/>} onClick={()=>downloadWorkbookTemplate(workbook)}>下载Excel模板</Button>
        </div>
        <input type="file" accept=".xls,.xlsx" hidden ref={fileInput} onChange={event=>{
          const [file]=event.target.files;event.target.value='';if(file)upload(file);
        }}/>
        <Upload.Dragger className="shipment-import-drop" accept=".xls,.xlsx" multiple={false}
          hasControlInside openFileDialogOnClick={false} disabled={Boolean(uploading)} beforeUpload={upload} showUploadList={false}>
          <div className={'shipment-import-file-icon'+(uploadError?' has-error':'')} aria-hidden="true">
            <FileTextFilled/>{uploadError?<CloseCircleFilled/>:<CloudUploadOutlined/>}
          </div>
          {uploading?<><div>{uploading.name}</div>
            <div className="shipment-import-hint" role="status">正在上传，您可关闭当前弹框，稍候可在导入记录查看结果
              <Progress type="circle" size={16} percent={uploading.percent} showInfo={false}/><span className="shipment-import-percent">{uploading.percent}%</span>
            </div>
            <Button type="link" onClick={cancelUpload}>取消上传</Button></>:uploadError?<><div>{uploadError.name}</div>
            <div role="alert" className="shipment-import-error">{uploadError.message}</div>
            <Button onClick={()=>fileInput.current.click()}>重新选择</Button></>:<>
            <div>将文件拖拽至此区域，或 <Button type="link" onClick={()=>fileInput.current.click()}>点击添加</Button></div>
            <div className="shipment-import-hint">支持 .xls、.xlsx 格式，限 5 MB 以内，数据行不可超出 1 万条。</div>
          </>}
        </Upload.Dragger>
      </section>
      <section className="shipment-import-history">
        <h3>导入记录</h3>
        <div className="shipment-import-filters">
          <Form className="tc-query-grid" onFinish={search}>
            <Form.Item label="文件名" htmlFor="import-file-name">
              <Input id="import-file-name" aria-label="文件名" placeholder="请输入文件名" allowClear value={query} onChange={event=>setQuery(event.target.value)}/>
            </Form.Item>
            <Form.Item label="上传时间"><DatePicker.RangePicker value={dates} onChange={setDates}/></Form.Item>
            <QueryButtons onReset={resetSearch}/>
          </Form>
        </div>
        <div className={'shipment-import-records'+(filtered.length?'':' is-empty')}><Table size="small" pagination={false} rowKey="id" locale={{emptyText:<span/>}}
          dataSource={filtered.slice((page-1)*pageSize,page*pageSize)} columns={[
            {title:'文件名称',dataIndex:'name',ellipsis:true},
            {title:'上传时间',dataIndex:'date',width:174,render:value=>new Date(value).toLocaleString('zh-CN',{hour12:false})},
            {title:'创建人',width:96,render:()=>'示例用户'},
            {title:'导入状态',dataIndex:'status',width:98,render:value=><Tag color={statusColors[value]||'default'}>{value}</Tag>},
            {title:'导入结果',width:156,render:(_,entry)=>{
              const failed=entry.rows.filter(row=>entry.status==='未导入'?row.error:row.importFailed).length;
              const imported=entry.rows.filter(row=>row.imported).length;
              if(entry.status==='未导入')return `通过 ${entry.rows.length-failed} 条，失败 ${failed} 条`;
              return <>{imported>0&&<span>成功 {imported} 条</span>}{imported>0&&failed>0?'，':''}{failed>0&&<span>失败 {failed} 条</span>}</>;
            }},
            {title:'操作',key:'action',width:72,render:(_,entry)=><Button type="link" onClick={()=>openRecord(entry)}>查看</Button>}
          ]}/>{!filtered.length&&<div className="shipment-import-empty"><Empty image={hasFilter?'no-results.svg':'empty-list.svg'}
            description={hasFilter?'无搜索结果':'暂无数据'}>
            {hasFilter&&<Button type="link" onClick={resetSearch}>清空筛选</Button>}
          </Empty></div>}</div>
        {filtered.length>0&&<ListPagination className="shipment-import-pages" current={page} pageSize={pageSize} total={filtered.length}
          showSizeChanger={false} showTotal={total=>`共计 ${total} 条数据`} onChange={setPage}/>}
      </section>
    </>}
    {leave&&<UnsavedConfirm onCancel={()=>setLeave(null)} onDiscard={()=>{const action=leave;setLeave(null);action()}}
      onSave={()=>{const action=leave;setLeave(null);process(true,action)}}/>}
  </Drawer>;
}
