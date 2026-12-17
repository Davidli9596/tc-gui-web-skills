import React,{useState} from 'react';
import {Button,Table} from 'antd';
import ApprovalDetailDrawer from './approval-detail-drawer';

const number='FL-250217-001';
export default function ApprovalDetailDemo(){
  const [view,setView]=useState(null);
  const [status,setStatus]=useState('审批中');
  const [opinion,setOpinion]=useState('');
  const details=[['流程编号',number],['流程名称','采购申请审批'],['流程模板','标准采购审批模板'],
    ['发起人','张敏'],['所属部门','采购部'],['发起时间','2025-02-17 10:26'],['流程状态',status],
    ['当前节点',status==='审批中'?'部门负责人':'已结束'],['申请金额','¥ 28,600']];
  return <section className="plan-result">
    <div className="plan-table"><Table rowKey="id" pagination={false} dataSource={[{id:number,name:'采购申请审批',status}]}
      columns={[{title:'流程编号',dataIndex:'id'},{title:'流程名称',dataIndex:'name'},{title:'状态',dataIndex:'status'},
        {title:'操作',render:()=> <><Button type="link" onClick={()=>setView('review')}>查看详情</Button>
          <Button type="link" onClick={()=>setView('readonly')}>无审批权限查看</Button></>}]}/></div>
    {view&&<ApprovalDetailDrawer onClose={()=>setView(null)} canReview={view==='review'}
      record={{title:number+' · 采购申请审批',status,details:details.map(([label,children])=>({key:label,label,children})),
        history:status==='审批中'?'张敏于 2025-02-17 发起申请，当前节点等待审批。':status+' · '+opinion}}
      onReview={(decision,reason)=>{setOpinion(reason);setStatus(decision)}}/>}
  </section>;
}
