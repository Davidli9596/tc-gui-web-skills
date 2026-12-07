import React,{useState} from 'react';
import {ConfigProvider,Select,Switch,Table,Tooltip} from 'antd';
import zhCN from 'antd/locale/zh_CN';

const logs=[
  {id:'CHG-20261203-01',operator:'示例运营员',time:'2026-12-03 14:20',fields:[
    {key:'name',label:'商品名称',before:'小号标准周转箱',after:'小号加厚周转箱'},
    {key:'sku',label:'商品编码',before:'SKU-1001',after:'SKU-1001'},
    {key:'brand',label:'品牌',before:null,after:'同驰优选'},
    {key:'old-code',label:'旧版商品编码',before:'BOX-S-2024',after:null},
    {key:'stock',label:'安全库存',before:0,after:20},
    {key:'storage',label:'储存说明',
      before:'商品应存放在阴凉干燥的室内环境中，避免阳光直射。堆叠时底部保持平整，避免将产品放在有水渍的地面上。',
      after:'商品应存放在阴凉干燥的室内环境中，避免阳光直射。堆叠前检查箱体是否完整，单组堆叠不超过五层，且远离货架边缘。'},
    {key:'sale',label:'允许销售',before:'是',after:'是'}
  ]},
  {id:'CHG-20261202-01',operator:'示例商品专员',time:'2026-12-02 09:45',fields:[
    {key:'sku',label:'商品编码',before:'SKU-1001',after:'SKU-1001'},
    {key:'box',label:'包装规格',before:'10 件 / 箱',after:'12 件 / 箱'},
    {key:'weight',label:'净重',before:'1.20 kg',after:'1.20 kg'}
  ]}
];
const missing=value=>value===null||value===undefined||value==='';
const changed=field=>(missing(field.before)?null:field.before)!==(missing(field.after)?null:field.after);

function Value({field,side}){
 const raw=field[side];
 const text=missing(raw)?'-':String(raw);
 const tone=changed(field)&&!missing(raw)?side:'';
 if(text==='-')return <span>-</span>;
 const value=<span className={'comparison-value'+(tone?' comparison-'+tone:'')} tabIndex={text.length>28?0:undefined}>{text}</span>;
 return text.length>28?<Tooltip title={text} placement="topLeft">{value}</Tooltip>:value;
}

export default function ProductChanges(){
 const [id,setId]=useState(logs[0].id);
 const [showAll,setShowAll]=useState(false);
 const log=logs.find(item=>item.id===id);
 const rows=log.fields.filter(field=>showAll||changed(field));
 const columns=[
   {title:'字段名称',dataIndex:'label',width:'22%'},
   {title:'变更前',key:'before',width:'39%',render:(_,field)=><Value field={field} side="before"/>},
   {title:'变更后',key:'after',width:'39%',render:(_,field)=><Value field={field} side="after"/>}
 ];
 return <ConfigProvider locale={zhCN} theme={{token:{colorPrimary:'#3370ff',borderRadius:4,controlHeight:32}}}>
   <header className="plan-header"><b className="plan-brand">同驰</b><strong>PIM 商品中心</strong></header>
   <aside className="plan-sidebar"><div>商品管理</div><div className="plan-current">变更轨迹</div></aside>
   <main className="plan-work">
     <div className="plan-tabs"><span className="active">商品信息变更轨迹</span></div>
     <section className="comparison-summary" aria-label="变更记录摘要">
       <strong>SKU-1001 · 周转箱</strong>
       <div className="comparison-record"><label htmlFor="change-record">变更记录</label>
         <Select id="change-record" value={id} onChange={setId} options={logs.map(item=>({value:item.id,label:item.id}))}/>
       </div>
       <span>操作人：{log.operator}</span><span>变更时间：<time>{log.time}</time></span>
     </section>
     <section className="plan-result comparison-result" aria-label="商品字段变更对照">
       <div className="plan-toolbar comparison-toolbar">
         <label htmlFor="show-all-fields"><Switch id="show-all-fields" checked={showAll} onChange={setShowAll}/> 显示全部字段</label>
       </div>
       <div className="plan-table comparison-table"><Table rowKey="key" columns={columns} dataSource={rows} pagination={false} tableLayout="fixed"
         onRow={field=>typeof field.before==='string'&&field.before.length>28||typeof field.after==='string'&&field.after.length>28?{className:'comparison-long-row'}:{}}
         locale={{emptyText:<div className="plan-empty"><img alt="" src="empty-list.svg"/><span>暂无变更</span></div>}}/></div>
     </section>
   </main>
 </ConfigProvider>
}
