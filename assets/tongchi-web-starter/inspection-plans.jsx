import React,{useLayoutEffect,useRef,useState} from 'react';
import {Button,Descriptions,Empty,Form,Input,Pagination,Select,Table,Tag,Tooltip} from 'antd';
import {PlusOutlined} from '@ant-design/icons';
import Drawer, {ReadOnlyDetailDrawer} from './shared-drawer';
import UnsavedConfirm from './unsaved-confirm';
import DateField from './date-field';
import {Picker} from './selector-demo';
import {QueryButtons} from './price-plans';
import TableTools from './table-tools';

const statuses=['已启用','已停用'];
const options=statuses.map(value=>({value}));
const pageSize=50;
const sampleChecks=[{key:'CHK-1',name:'消防通道畅通',category:'安全管理'}];
const initial=Array.from({length:56},(_,index)=>({
  id:'XC-'+String(1001+index),
  name:['华东门店安全巡检','华南门店陈列巡检','总部季度运营巡检','新店开业前检查'][index%4]+' '+String(index+1).padStart(2,'0'),
  status:statuses[index%5===4?1:0],date:'2026-12-'+String(index%28+1).padStart(2,'0'),
  checks:sampleChecks
}));
const defaults={name:'',date:'',status:'已停用',remark:'',checks:[]};
const checkColumns=[
  {title:'编码',dataIndex:'key',width:112},
  {title:'名称',dataIndex:'name'},
  {title:'检查分类',dataIndex:'category'}
];

export default function InspectionPlans(){
  const [queryForm]=Form.useForm();
  const [records,setRecords]=useState(initial);
  const [filters,setFilters]=useState({});
  const [page,setPage]=useState(1);
  const [keyword,setKeyword]=useState('');
  const [columnPreferences,setColumnPreferences]=useState(null);
  const next=useRef(1057);
  const [drawer,setDrawer]=useState(null);
  const [height,setHeight]=useState(240);
  const tableFrame=useRef(null),result=useRef(null);
  const matchesFilter=row=>(!filters.name||row.name.includes(filters.name))&&(!filters.status||row.status===filters.status)&&
    (!keyword||[row.id,row.name,row.date,row.status].some(value=>value.toLowerCase().includes(keyword)));
  const matches=records.filter(matchesFilter);
  function resetQuery(){
    queryForm.resetFields();setFilters({});setKeyword('');setPage(1);
    document.dispatchEvent(new Event('reset-toolbar-search'));
  }
  const paginated=matches.length>=50;
  const rows=paginated?matches.slice((page-1)*pageSize,page*pageSize):matches;
  useLayoutEffect(()=>{
    const node=tableFrame.current;
    const measure=()=>setHeight(Math.max(48,node.clientHeight-48));
    const observer=new ResizeObserver(measure);
    observer.observe(node);measure();
    return ()=>observer.disconnect();
  },[]);
  function open(mode,record,trigger){setDrawer({mode,record,trigger})}
  function close(){
    const trigger=drawer.trigger;
    setDrawer(null);
    requestAnimationFrame(()=>(trigger?.isConnected?trigger:tableFrame.current)?.focus({preventScroll:true}));
  }
  function save(values){
    const name=values.name.trim();
    if(records.some(row=>row.name===name&&row.id!==drawer.record?.id))return '方案名称已存在';
    const record={...values,name,id:drawer.record?.id??'XC-'+next.current++};
    setRecords(current=>drawer.record?current.map(row=>row.id===record.id?record:row):[record,...current]);
    const nextCount=records.filter(row=>row.id!==record.id&&matchesFilter(row)).length+Number(matchesFilter(record));
    setPage(current=>Math.min(current,Math.max(1,Math.ceil(nextCount/pageSize))));
    close();window.demoAnt.notify(drawer.record?'保存成功':'新增成功','success');
  }
  const businessColumns=[
    {title:'方案编号',dataIndex:'id',width:130,render:(id,row)=><Button type="link" size="small" data-tc-detail-trigger onClick={event=>open('detail',row,event.currentTarget)}>{id}</Button>},
    {title:'方案名称',dataIndex:'name',ellipsis:true},
    {title:'生效日期',dataIndex:'date',width:136},
    {title:'检查项',key:'checks',width:96,render:(_,row)=>row.checks.length+' 项'},
    {title:'状态',dataIndex:'status',width:100,render:value=><Tag color={value==='已启用'?'success':'default'}>{value}</Tag>}
  ];
  const columnKey=column=>column.dataIndex??column.key;
  const byKey=new Map(businessColumns.map(column=>[columnKey(column),column]));
  const visible=columnPreferences?columnPreferences.filter(column=>column.visible)
    .map(({key,pin})=>({...byKey.get(key),fixed:pin||undefined})):businessColumns;
  const actions={title:'操作',key:'actions',className:'tc-table-actions',width:80,fixed:'right',
    render:(_,row)=><Button type="link" size="small" onClick={event=>open('edit',row,event.currentTarget)}>编辑</Button>};
  const columns=[...visible,...(visible.every(column=>column.fixed)?[{key:'spacer',title:''}]:[]),actions];
  return <main className="inspection-plans">
    <section className="plan-query" aria-label="查询区">
      <Form form={queryForm} name="inspection-query" layout="horizontal" className="plan-filter-form" onFinish={values=>{setFilters({...values,name:values.name?.trim()});setPage(1)}}>
        <Form.Item label="方案名称" name="name"><Input placeholder="请输入方案名称"/></Form.Item>
        <Form.Item label="方案状态" name="status"><Select allowClear options={options} placeholder="全部"/></Form.Item>
        <QueryButtons onReset={resetQuery}/>
      </Form>
    </section>
    <section className="plan-result inspection-result" aria-label="巡检方案结果" ref={result}>
      <div className="plan-toolbar"><Button type="primary" icon={<PlusOutlined aria-hidden="true"/>} onClick={event=>open('new',null,event.currentTarget)}>新增</Button>
        <TableTools targetRef={result} columns={businessColumns.map(column=>[columnKey(column),column.title])}
          onSearch={value=>{setKeyword(value.trim().toLowerCase());setPage(1)}} onColumns={setColumnPreferences}/>
      </div>
      <div className={'inspection-table'+(!rows.length?' is-empty':'')} ref={tableFrame} tabIndex={-1}>
        <Table rowKey="id" columns={columns} dataSource={rows} pagination={false} scroll={{x:730,y:height}} locale={{emptyText:<span/>}}/>
        {!rows.length&&<div className="inspection-empty"><Empty image="no-results.svg" description="无搜索结果"><Button type="link" onClick={resetQuery}>清空筛选</Button></Empty></div>}
      </div>
      {paginated&&<Pagination className="plan-pagination" current={page} pageSize={pageSize} total={matches.length} showSizeChanger={false} showTotal={total=>`共 ${total} 条`} onChange={setPage}/>}
    </section>
    {drawer?.mode==='detail'&&<ReadOnlyDetailDrawer title="巡检方案详情" open size="min(760px, 100vw)" onClose={close}
      styles={{body:{padding:20}}} mask={{closable:false}}>
      <Descriptions className="inspection-detail-fields" column={{xs:1,sm:2}} items={[{key:'name',label:'方案名称',children:drawer.record.name},{key:'date',label:'生效日期',children:drawer.record.date},{key:'status',label:'状态',children:drawer.record.status},{key:'remark',label:'备注',children:drawer.record.remark||'-'}]}/>
      <h3 className="inspection-section-title">检查项</h3>
      <Table size="small" rowKey="key" columns={checkColumns} dataSource={drawer.record.checks} pagination={false}/>
    </ReadOnlyDetailDrawer>}
    {drawer&&drawer.mode!=='detail'&&<InspectionEditor record={drawer.record} close={close} save={save}/>}
  </main>;
}

function CheckField({value=[],onChange,...inputProps}){
  const [picking,setPicking]=useState(false);
  return <>
    <div className="inspection-picker">
      <Select {...inputProps} aria-label="已选检查项" mode="multiple" open={false} showSearch={false}
        suffixIcon={null} placeholder="请选择检查项" maxTagCount="responsive" value={value.map(item=>item.key)}
        options={value.map(item=>({value:item.key,label:item.name}))}
        maxTagPlaceholder={omitted=><Tooltip title={omitted.map(item=>item.label).join('、')}><span tabIndex={0}>+{omitted.length}</span></Tooltip>}
        onDeselect={key=>onChange(value.filter(item=>item.key!==key))}/>
      <Button type="text" className="selector-field-trigger" aria-label="打开选择检查项" icon={<img src="EllipsisOutlined.svg" width="16" height="16" alt=""/>} onClick={()=>setPicking(true)}/>
    </div>
    <Table className="inspection-check-table" size="small" rowKey="key" columns={checkColumns}
      dataSource={value} pagination={false} scroll={{x:360}}
      locale={{emptyText:<Empty image="empty-list.svg" description="暂无数据"/>}}/>
    {picking&&<Picker kind="check" initial={value} canSwitch={false} navigate={()=>setPicking(false)} commit={rows=>{onChange(rows);setPicking(false)}}/>}
  </>;
}

function InspectionEditor({record,close,save}){
  const [form]=Form.useForm();
  const [confirm,setConfirm]=useState(false);
  const baseline={...defaults,...record};
  function exit(){
    const values=form.getFieldsValue();
    const changed=Object.keys(defaults).some(key=>JSON.stringify(values[key]??defaults[key])!==JSON.stringify(baseline[key]));
    if(changed)setConfirm(true);else close();
  }
  return <Drawer title={record?'编辑巡检方案':'新增巡检方案'} open size="min(860px, 100vw)" onClose={exit} mask={{closable:false}}
    styles={{body:{padding:20,background:'#fff'},footer:{textAlign:'right'}}}
    footer={<><Button onClick={exit}>取消</Button><Button type="primary" onClick={()=>form.submit()} style={{marginInlineStart:8}}>提交</Button></>}>
    <Form form={form} name="inspection-editor" className="inspection-editor" layout="horizontal" initialValues={baseline} labelCol={{flex:'100px'}} wrapperCol={{flex:'auto'}}
      scrollToFirstError={{focus:true}} onFinish={values=>{const error=save(values);if(error){form.setFields([{name:'name',errors:[error]}]);form.scrollToField('name',{focus:true})}}}>
      <h3 className="inspection-section-title">基础信息</h3>
      <Form.Item name="name" label="方案名称" rules={[{required:true,whitespace:true,message:'请输入方案名称'}]}><Input placeholder="请输入方案名称"/></Form.Item>
      <Form.Item name="date" label="生效日期" rules={[{required:true,message:'请选择生效日期'}]}><DateField/></Form.Item>
      <Form.Item name="status" label="状态"><Select options={options}/></Form.Item>
      <Form.Item name="remark" label="备注"><Input.TextArea rows={2}/></Form.Item>
      <h3 className="inspection-section-title">检查项明细</h3>
      <Form.Item name="checks" label="检查项" rules={[{type:'array',required:true,min:1,message:'至少选择 1 个检查项'}]}><CheckField/></Form.Item>
    </Form>
    {confirm&&<UnsavedConfirm onCancel={()=>setConfirm(false)} onDiscard={close} onSave={()=>{setConfirm(false);form.submit()}}/>}
  </Drawer>;
}
