import ListPagination from './list-pagination';
import React,{useLayoutEffect,useRef,useState} from 'react';
import {Button,Descriptions,Empty,Form,Input,Modal,Select,Space,Table,Tag} from 'antd';
import {DownloadOutlined,PlusOutlined,UploadOutlined} from '@ant-design/icons';
import ConfirmBubble from './confirm-bubble';
import SelectionCount from './selection-count';
import QueryForm from './query-form';
import TableTools from './table-tools';
import {ReadOnlyDetailDrawer} from './shared-drawer';
import ShipmentImport from './shipment-import';

const fields=[
 {key:'name',label:'客户名称'},
 {key:'status',label:'客户状态',options:['合作中','跟进中','已暂停']},
 {key:'region',label:'所属区域',options:['华东大区','华南大区','华北大区']},
 {key:'owner',label:'客户负责人',options:['李伟','王芳','张敏']},
];
const seed=Array.from({length:56},(_,i)=>({
 id:'KH-'+(10001+i),name:['悦邻便利','嘉禾生活','优选商贸','星火餐饮'][i%4]+' '+(i+1),
 status:fields[1].options[i%3],region:fields[2].options[Math.floor(i/3)%3],owner:fields[3].options[Math.floor(i/5)%3],
}));
const workbook={
 name:'客户导入',
 columns:fields.map(({key,label,options})=>({field:key,title:label,options,width:160})),
 example:['示例客户','合作中','华东大区','李伟'],
};
function validateImport(rows){
 return rows.map(row=>{
  const invalid=fields.find(({key,options})=>!String(row[key]??'').trim()||(options&&!options.includes(row[key])));
  return {...row,error:invalid?`请填写有效的${invalid.label}`:''};
 });
}

export default function Customers({onExport}){
 const [query]=Form.useForm(), [editor]=Form.useForm();
 const [records,setRecords]=useState(seed), [filters,setFilters]=useState({}), [keyword,setKeyword]=useState('');
 const [page,setPage]=useState(1), [size,setSize]=useState(50), [height,setHeight]=useState(240);
 const [detail,setDetail]=useState(null), [editing,setEditing]=useState(null), [importing,setImporting]=useState(false);
 const [selected,setSelected]=useState([]);
 const [deleteId,setDeleteId]=useState(null), [preferences,setPreferences]=useState(null);
 const result=useRef(null), table=useRef(null), next=useRef(10057);
 const allocateId=()=>`KH-${next.current++}`;
 const results=records.filter(row=>Object.entries(filters).every(([key,value])=>!value||
  (key==='name'?row.name.toLowerCase().includes(value.trim().toLowerCase()):row[key]===value))&&
  (!keyword||Object.values(row).some(value=>value.toLowerCase().includes(keyword))));
 const current=Math.min(page,Math.max(1,Math.ceil(results.length/size))), paginated=results.length>size;
 const rows=paginated?results.slice((current-1)*size,current*size):results;
 useLayoutEffect(()=>{
  const node=table.current;
  const measure=()=>{if(node.clientHeight)setHeight(Math.max(48,node.clientHeight-48))};
  const observer=new ResizeObserver(measure);observer.observe(node);measure();
  return ()=>observer.disconnect();
 },[]);
 function reset(){query.resetFields();setFilters({});setKeyword('');setPage(1);document.dispatchEvent(new Event('reset-toolbar-search'));}
 function save(values){
  const row={...values,name:values.name.trim(),id:editing.id||allocateId()};
  setRecords(old=>editing.id?old.map(item=>item.id===row.id?row:item):[row,...old]);
  setEditing(null);setPage(1);
 }
 const dataColumns=[
  {title:'客户编号',dataIndex:'id',width:140,render:(id,row)=><Button data-tc-detail-trigger type="link" size="small" onClick={()=>setDetail(row)}>{id}</Button>},
  ...fields.map(({key,label})=>({title:label,dataIndex:key,render:key==='status'?value=><Tag color={value==='合作中'?'success':value==='跟进中'?'processing':'default'}>{value}</Tag>:undefined})),
 ];
 const columns=preferences?preferences.filter(item=>item.visible).map(({key,pin})=>({...dataColumns.find(c=>c.dataIndex===key),fixed:pin||undefined})):dataColumns;
 const actions={title:'操作',key:'actions',width:112,fixed:'right',className:'tc-table-actions',render:(_,row)=><Space size={8}>
  <Button type="link" size="small" onClick={()=>setEditing(row)}>编辑</Button>
  <ConfirmBubble title="是否确认删除？" placement="topRight" open={deleteId===row.id} onOpenChange={open=>setDeleteId(open?row.id:null)} okText="删除" cancelText="取消" okButtonProps={{danger:true}}
   onConfirm={()=>{setRecords(old=>old.filter(item=>item.id!==row.id));setSelected(old=>old.filter(key=>key!==row.id));setDeleteId(null)}}>
   <Button type="link" size="small" danger>删除</Button>
  </ConfirmBubble>
 </Space>};
 return <main className="inspection-plans">
  <QueryForm form={query} name="crm-query" fields={fields} onQuery={values=>{setFilters(values);setPage(1)}} onReset={reset}/>
  <section ref={result} className="plan-result inspection-result" aria-label="客户列表结果">
   <div className="plan-toolbar">
    <Space size={8}>
     <Button type="primary" icon={<PlusOutlined aria-hidden="true"/>} onClick={()=>setEditing({})}>新增</Button>
     <Button icon={<DownloadOutlined aria-hidden="true"/>} onClick={()=>setImporting(true)}>导入</Button>
     <Button icon={<UploadOutlined aria-hidden="true"/>} onClick={()=>onExport(results,{name:'客户列表.csv',columns:[['id','客户编号'],...fields.map(({key,label})=>[key,label])]})}>导出</Button>
     <SelectionCount count={selected.length}/>
    </Space>
    <TableTools targetRef={result} columns={dataColumns.map(c=>[c.dataIndex,c.title])} onColumns={setPreferences} onSearch={value=>{setKeyword(value.trim().toLowerCase());setPage(1)}}/>
   </div>
   <div ref={table} className={'inspection-table'+(!rows.length?' is-empty':'')}>
    <Table rowKey="id" size="small" dataSource={rows} columns={[...columns,...(columns.every(column=>column.fixed)?[{key:'spacer',title:''}]:[]),actions]} pagination={false} rowSelection={{selectedRowKeys:selected,onChange:setSelected,preserveSelectedRowKeys:true}}
     rowClassName={row=>row.id===deleteId?'tc-row-delete-pending':''} scroll={{x:730,y:height}} locale={{emptyText:<span/>}}/>
    {!rows.length&&<div className="inspection-empty"><Empty image="no-results.svg" description="无搜索结果"><Button type="link" onClick={reset}>清空筛选</Button></Empty></div>}
   </div>
   {paginated&&<ListPagination className="plan-pagination" current={current} pageSize={size} total={results.length} showTotal={n=>`共 ${n} 条`}
    showSizeChanger pageSizeOptions={[10,20,50,100,300,500,1000]} onChange={(p,s)=>{setPage(s===size?p:1);setSize(s)}}/>}
  </section>
  {detail&&<ReadOnlyDetailDrawer title="客户详情" open size="min(680px, 100vw)" styles={{body:{padding:20}}} onClose={()=>setDetail(null)}>
   <Descriptions className="tc-detail-fields inspection-detail-fields" column={1} colon={false} items={[{key:'id',label:'客户编号'},...fields].map(({key,label})=>({key,label:<span className="tc-detail-label-text">{label}:</span>,children:detail[key]}))}/>
  </ReadOnlyDetailDrawer>}
  {editing&&<Modal title={editing.id?'编辑客户':'新增客户'} open width={600} onCancel={()=>setEditing(null)} onOk={()=>editor.submit()} okText="保存" cancelText="取消"
   styles={{body:{paddingBlock:20},footer:{display:'flex',justifyContent:'flex-end',gap:8}}}>
   <Form form={editor} clearOnDestroy initialValues={editing} layout="horizontal" labelCol={{flex:'112px'}} onFinish={save}>
    {fields.map(({key,label,options})=><Form.Item key={key} name={key} label={label} rules={[{required:true,whitespace:true}]}>
     {options?<Select options={options.map(value=>({value}))}/>:<Input/>}
    </Form.Item>)}
   </Form>
  </Modal>}
  {importing&&<ShipmentImport onClose={()=>setImporting(false)} config={{scope:'crm-customers',workbook,validate:validateImport,commit(rows){
   const checked=validateImport(rows);
   const accepted=checked.filter(row=>!row.error).map(row=>({...row,id:allocateId()}));
   setRecords(old=>[...accepted,...old]);setPage(1);
   return checked.map(row=>({...row,imported:!row.error,importFailed:Boolean(row.error)}));
  }}}/>}
 </main>;
}
