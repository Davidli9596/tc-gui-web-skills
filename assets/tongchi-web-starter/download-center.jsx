import {fileName,visibleJobs} from './export-policy.mjs';
import XLSX from './vendor/xlsx.full.min.js';
import ListPagination from './list-pagination';
import React,{useEffect,useRef,useState} from 'react';
import {Input,Select,Alert,Button,Empty,List,Progress,message} from 'antd';
import {CloseCircleOutlined,DownloadOutlined,FileExcelFilled,LoadingOutlined} from '@ant-design/icons';
import Drawer from './shared-drawer';

const shipmentExport={name:"运单.csv",columns:[["id","运单编号"],["status","状态"],["carrier","承运商"]]};

export function useExportDownloads({scope,system,validityMs=30*86400000,failFirstExport=false}={}){
 const [jobs,setJobs]=useState([]);
 const nextId=useRef(Date.now());
 const db=useRef(null);
 useEffect(()=>{
  if(!scope||!globalThis.indexedDB)return;
  const request=indexedDB.open('tc-downloads:'+scope,1);
  request.onupgradeneeded=()=>request.result.createObjectStore('files',{keyPath:'id'});
  request.onsuccess=()=>{
   db.current=request.result;
   const store=db.current.transaction('files','readwrite').objectStore('files');
   const all=store.getAll();
   all.onsuccess=()=>{
    const active=all.result.filter(job=>job.expiresAt>Date.now());
    for(const job of all.result)if(job.expiresAt<=Date.now())store.delete(job.id);
    setJobs(prev=>[...prev,...active.reverse().filter(job=>!prev.some(j=>j.id===job.id))]);
   };
  };
  return ()=>db.current?.close();
 },[]);
 useEffect(()=>{
  if(!db.current)return;
  for(const job of jobs){
   if(job.expired)db.current.transaction('files','readwrite').objectStore('files').delete(job.id);
   else if(job.file&&!job.restored){
    const {id,name,spec,completedAt,expiresAt,file}=job;
    db.current.transaction('files','readwrite').objectStore('files').put({id,name,spec,completedAt,expiresAt,file,restored:true});
   }
  }
 },[jobs]);
 const tasks=useRef(new Map());
 function cancel(id){tasks.current.get(id)?.abort();setJobs(current=>current.filter(job=>job.id!==id))}
 useEffect(()=>{
  if(!validityMs)return;
  const timer=setInterval(()=>{
   setJobs(current=>current.some(job=>job.file&&job.expiresAt<=Date.now())?
     current.map(job=>job.file&&job.expiresAt<=Date.now()?{...job,file:null,expired:true}:job):current);
  },250);
  return ()=>clearInterval(timer);
 },[validityMs]);
 async function exportShipments(rows,spec=shipmentExport){
  const id=++nextId.current;
  const task=new AbortController();
  tasks.current.set(id,task);
  const update=values=>setJobs(current=>current.map(job=>job.id===id?{...job,...values}:job));
  setJobs(current=>[{id,name:fileName(spec.name),progress:0,rows,spec:{...spec,system:spec.system||system}},...current]);
  try{
   const csv=['\uFEFF'+spec.columns.map(([,title])=>title).join(',')];
   const workbookRows=spec.format==='xlsx'?[spec.columns.map(([,title])=>title)]:null;
   const batchSize=Math.max(1,Math.ceil(rows.length/5));
   const pause=()=>new Promise(resolve=>setTimeout(resolve,240));
   await pause();
   if(failFirstExport&&id===1)throw new Error('演示导出服务暂时不可用');
   for(let offset=0;offset<rows.length;offset+=batchSize){
    if(task.signal.aborted)return;
    const batch=rows.slice(offset,offset+batchSize);
    if(workbookRows)workbookRows.push(...batch.map(row=>spec.columns.map(([field])=>row[field]??'')));
    else csv.push(...batch.map(row=>spec.columns.map(([field])=>row[field]??'')
      .map(value=>'"'+String(value).replaceAll('"','""')+'"').join(',')));
    update({progress:Math.min(99,Math.floor((offset+batch.length)/rows.length*100))});
    await pause();
   }
   if(task.signal.aborted)return;
   update({completedAt:new Date(),expiresAt:validityMs?Date.now()+validityMs:undefined,progress:100,file:workbookRows?new Blob([XLSX.write({
     SheetNames:['导出'],Sheets:{导出:XLSX.utils.aoa_to_sheet(workbookRows)}
    },{bookType:'xlsx',type:'array'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}):
    new Blob([csv.join('\n')],{type:'text/csv;charset=utf-8'})});
  }catch(error){update({failed:error.message||'生成文件失败'})}
  finally{tasks.current.delete(id)}
 }
 return {jobs,exportShipments,cancel};
}

function download(job){
 const url=URL.createObjectURL(job.file);
 const link=document.createElement('a');
 link.href=url;
 link.download=job.name;
 link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

const pageSize=4;
const dateFormat=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai',dateStyle:'short',timeStyle:'medium'});
function fileSize(bytes){
 return bytes<1024?`${bytes} B`:bytes<1024*1024?`${(bytes/1024).toFixed(1)} KB`:`${(bytes/1024/1024).toFixed(1)} MB`;
}

export default function DownloadCenter({open,onClose,jobs:history=[],onCancelJob,onRetryExport,failFirstDownload=false}){
 const [term,find]=useState(''),[source,setSource]=useState();
 const jobs=visibleJobs(history,source,term);
 const [page,setPage]=useState(1);
 const [downloading,setDownloading]=useState(null);
 const [failedDownload,setFailedDownload]=useState(null);
 const downloadAttempted=useRef(false);
 const [feedback,holder]=message.useMessage();
 const current=Math.min(page,Math.max(1,Math.ceil(jobs.length/pageSize)));
 async function handleDownload(job){
  setDownloading(job.id);
  try{
   if(job.expiresAt&&job.expiresAt<=Date.now()){feedback.warning('文件已过期');return}
   if(failFirstDownload&&!downloadAttempted.current){
    downloadAttempted.current=true;
    throw new Error('演示下载失败');
   }
   download(job);
   setFailedDownload(null);
   await new Promise(resolve=>setTimeout(resolve,240));
   feedback.success({content:`「${job.name}」已交给浏览器下载`,duration:3});
  }catch{setFailedDownload(job.id);feedback.error('下载失败，请重试')}
  finally{setDownloading(null)}
 }
 return <Drawer title="导出记录" open={open} size="min(680px,100vw)" onClose={onClose}
   styles={{body:{display:'flex',flexDirection:'column',minHeight:0,padding:0}}}>
  {holder}
  <Alert className="download-record-notice" type="warning" showIcon banner
    title="文件有效期 30 天，到期自动清理，请及时下载。"/>
  <div style={{display:'flex',gap:12,padding:12}}><Input placeholder="请输入文件名称" allowClear onChange={e=>{find(e.target.value);setPage(1)}}/><Select style={{minWidth:160}} placeholder="全部系统" allowClear options={[...new Set(history.filter(j=>!j.expired).map(j=>j.spec.system))].map(value=>({value}))} onChange={v=>{setSource(v);setPage(1)}}/></div>
  <div className="download-record-body">
   {jobs.length?<List split={false} dataSource={jobs.slice((current-1)*pageSize,current*pageSize)}
    renderItem={job=><List.Item className="download-record-card" key={job.id}>
     <span className="download-record-icon"><FileExcelFilled aria-hidden="true"/></span>
     <div className="download-record-meta">
      <strong title={job.name}>{job.name}</strong>
      {job.failed?<span role="status">导出失败 · {job.failed}</span>:job.expired?
       <span role="status">已过期</span>:job.file?
       <time dateTime={job.completedAt.toISOString()}>{dateFormat.format(job.completedAt)}</time>:
       <Progress size="small" percent={job.progress} aria-label="导出中"
         strokeColor={{from:'#1677ff',to:'#52c41a'}}/>}
     </div>
     <div className="download-record-actions">
      {job.file?<><span className="download-record-size">文件大小：{fileSize(job.file.size)}</span>
       {downloading===job.id?<span className="download-record-processing" role="status"><LoadingOutlined/> 下载处理中…</span>:
        <Button aria-label={failedDownload===job.id?'重试下载':'下载'} type="primary" icon={<DownloadOutlined/>} disabled={downloading!==null} onClick={()=>handleDownload(job)}>{failedDownload===job.id?'重试下载':'下载'}</Button>}
       </>:(job.failed||job.expired)?onRetryExport&&<Button onClick={()=>{setPage(1);onRetryExport(job.rows,job.spec)}}>重新导出</Button>:<Button aria-label="取消" icon={<CloseCircleOutlined/>} onClick={()=>onCancelJob(job.id)}>取消</Button>}
     </div>
    </List.Item>}/>:<Empty image="empty-list.svg" description={<span role="status">暂无下载记录</span>}/>}
  </div>
  {jobs.length>0&&<ListPagination className="download-record-pagination" size="small" current={current}
    total={jobs.length} pageSize={pageSize} showSizeChanger={false} onChange={setPage}/>}
 </Drawer>;
}
