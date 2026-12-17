import React,{useRef,useState} from 'react';
import {Alert,Button,Descriptions,Form,Input} from 'antd';
import Drawer from './shared-drawer';

const stamps=new Map([['草稿','draft'],['审批中','in-review'],['待执行','pending-execution'],['已通过','approved'],['已驳回','rejected'],
  ['已撤回','recalled'],['已撤销','withdrawn'],['已作废','voided']]);

export default function ApprovalDetailDrawer({record,canReview=false,onReview,onClose}) {
  const [form]=Form.useForm();
  const [pending,setPending]=useState(null);
  const [error,setError]=useState('');
  const busy=useRef(false);
  const stamp=stamps.get(record.status);
  const reviewable=record.status==='审批中'&&canReview===true;
  async function submit(decision) {
    if(!reviewable||busy.current)return;
    busy.current=true;
    setPending(decision);
    setError('');
    try{
      const {opinion}=await form.validateFields();
      await onReview(decision,(opinion||'').trim());
      form.resetFields();
    }catch(error){
      if(!error.errorFields)setError('提交审批失败，请重试。');
    }finally{
      busy.current=false;
      setPending(null);
    }
  }
  return <Drawer open title={record.title} size="min(720px, 100vw)" onClose={onClose}
    styles={{body:{padding:20},footer:{padding:'8px 20px'}}}
    footer={reviewable&&<div className="tc-approval-drawer-actions">
      <Button danger type="primary" loading={pending==='已驳回'} disabled={pending==='已通过'} onClick={()=>submit('已驳回')}>驳回</Button>
      <Button type="primary" className="workflow-approve-button" loading={pending==='已通过'} disabled={pending==='已驳回'} onClick={()=>submit('已通过')}>通过</Button>
    </div>}>
    <div className="tc-approval-drawer-body">
      <div className="tc-approval-drawer-summary">
        <Alert showIcon type={record.status==='审批中'?'warning':'info'} title="审批流转记录" description={record.history}/>
        {stamp&&<img className="tc-approval-drawer-stamp" src={'workflow-status/'+stamp+'.svg'} alt={record.status}/>}
      </div>
      <Descriptions bordered size="small" column={1} items={record.details}/>
      {reviewable&&<Form form={form} layout="vertical">
        <Form.Item label="审批意见" name="opinion" rules={[{required:true,whitespace:true,message:'请输入审批意见'}]}>
          <Input.TextArea rows={4} maxLength={300} showCount/>
        </Form.Item>
      </Form>}
      {error&&<Alert type="error" showIcon title={error}/>}
    </div>
  </Drawer>;
}
