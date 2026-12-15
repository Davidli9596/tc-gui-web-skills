import React from 'react';
import {Button, ConfigProvider, Form, Input, Select} from 'antd';

const actionTheme={
 token:{colorPrimary:'#1677ff',colorTextLightSolid:'#ffffff',controlHeight:32,borderRadius:4},
 components:{Button:{defaultBg:'#ffffff',defaultBorderColor:'#d9d9d9',defaultColor:'#1f1f1f'}},
};

export function QueryActions({onReset}){
 return <ConfigProvider theme={actionTheme} button={{autoInsertSpace:false}}>
  <Button type="primary" htmlType="submit">查询</Button>
  <Button type="default" htmlType="button" onClick={onReset}>重置</Button>
 </ConfigProvider>;
}

export function QueryButtons({onReset, extra}){
 return <div className="tc-query-grid-actions">
  {extra}
  <QueryActions onReset={onReset}/>
 </div>;
}

export default function QueryForm({form, fields, onQuery, onReset, name}){
 return <section className="plan-query" aria-label="查询区">
  <Form form={form} name={name} layout="horizontal" className="tc-query-grid" onFinish={onQuery}>
   {fields.map(({key,label,options,render})=><Form.Item key={key} name={key} label={label}>
    {render?render():options?<Select allowClear options={options.map(value=>({value}))} placeholder={'请选择'+label}/>:<Input allowClear placeholder={'请输入'+label}/>}
   </Form.Item>)}
   <QueryButtons onReset={()=>{form.resetFields();onReset()}}/>
  </Form>
 </section>;
}
