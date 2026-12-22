import React,{useState} from 'react';
import {Button,Table} from 'antd';
import ApprovalDetailDrawer from './approval-detail-drawer';

const number='FL-250217-001';
export default function ApprovalDetailDemo(){
  const [view,setView]=useState(null);
  const [status,setStatus]=useState('审批中');
  const [opinion,setOpinion]=useState('');
  const rows=[{id:number,name:'采购申请审批',status},
    ...['草稿','待执行','已通过','已驳回','已撤回','已撤销','已作废'].map((state,index)=>({id:'FL-250217-00'+(index+2),name:'采购申请审批',status:state}))];
  const current=rows.find(row=>row.id===view?.id);
  const currentStatus=current?.status;
  const details=[['流程编号',current?.id],['流程名称','采购申请审批'],['流程模板','标准采购审批模板'],
    ['发起人','张敏'],['所属部门','采购部'],['发起时间','2025-02-17 10:26'],['流程状态',currentStatus],
    ['当前节点',currentStatus==='审批中'?'部门负责人':currentStatus==='草稿'?'未提交':currentStatus==='待执行'?'等待执行':'已结束'],['申请金额','¥ 28,600']];
  return <section className="plan-result">
    <div className="plan-table"><Table rowKey="id" pagination={false} dataSource={rows}
      columns={[{title:'流程编号',dataIndex:'id'},{title:'流程名称',dataIndex:'name'},{title:'状态',dataIndex:'status'},
        {title:'操作',className:'tc-table-actions',render:(_,row)=> <><Button type="link" onClick={()=>setView({id:row.id,canReview:true})}>查看详情</Button>
          <Button type="link" onClick={()=>setView({id:row.id,canReview:false})}>无审批权限查看</Button></>}]}/></div>
    {view&&<ApprovalDetailDrawer onClose={()=>setView(null)} canReview={view.canReview}
      record={{title:current.id+' · 采购申请审批',status:currentStatus,details:details.map(([label,children])=>({key:label,label,children})),
        history:currentStatus==='审批中'?'张敏于 2025-02-17 发起申请，当前节点等待审批。':current.id===number&&opinion?currentStatus+' · '+opinion:currentStatus}}
      onReview={(decision,reason)=>{setOpinion(reason);setStatus(decision)}}/>}
  </section>;
}
