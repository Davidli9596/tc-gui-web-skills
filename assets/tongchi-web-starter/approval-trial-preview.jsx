import React,{useState} from 'react';
import {Alert,Button,Checkbox,DatePicker,Empty,Form,Input,InputNumber,Radio,Select,Upload} from 'antd';
import dayjs from 'dayjs';
import FormDialog from './shared-form-dialog';
import {compressFieldImage,formatFieldNumber,validateFieldConfiguration,validateFieldValue} from './form-field-validation';

function TrialControl({field,value,onChange,id}) {
  const settings=field.settings||{};
  const options=[...field.options.map(({id,label,color})=>({value:id,label:settings.colored&&color?<span style={{color}}>{label}</span>:label})),...(settings.other?[{value:'other',label:'其他'}]:[])];
  const other=Array.isArray(value)?value.includes('other'):value==='other';
  const choice=control=><>{control}{settings.other&&other&&<Input aria-label={field.title+'其他内容'} placeholder="请输入其他内容"/>}</>;
  const props={value,onChange,id,placeholder:field.placeholder||'请输入'};
  const format=settings.format||'YYYY-MM-DD';
  const dateProps={id,format,showTime:format.includes('HH'),onChange};
  switch(field.type) {
    case '多行文字': return <Input.TextArea {...props} rows={3}/>;
    case '链接': return <Input {...props} type="url"/>;
    case '数字': return <InputNumber {...props} stringMode formatter={(number,info)=>info.userTyping?info.input:formatFieldNumber(number,settings)} parser={number=>settings.numberStyle==='percent'&&number.includes('%')?String(Number(number.replace(/[%,\s]/g,''))/100):number.replace(/[¥,%\s]/g,'')}/>;
    case '日期': return <DatePicker {...dateProps} value={value?dayjs(value):null}/>;
    case '起止时间': return <DatePicker.RangePicker {...dateProps} value={value?.map(date=>dayjs(date))||null}/>;
    case '单项选择': return choice(<Radio.Group {...props} options={options} className={field.vertical?'tc-designer-vertical':undefined}/>);
    case '下拉选择': return choice(<Select aria-label={field.title} {...props} options={options}/>);
    case '多项选择': return choice(settings.dropdown?<Select aria-label={field.title} {...props} mode="multiple" options={options}/>:<Checkbox.Group {...props} options={options} className={field.vertical?'tc-designer-vertical':undefined}/>);
    case '附件上传': return <Upload beforeUpload={file=>compressFieldImage(file,settings)} customRequest={({onSuccess})=>onSuccess({})} fileList={value||[]} onChange={({fileList})=>onChange(fileList)}>
      <Button id={id}>选择文件</Button>
    </Upload>;
    default: return <Input {...props}/>;
  }
}

export default function TrialPreview({fields,onClose,existingValuesByField={}}) {
  const [form]=Form.useForm();
  const [passed,setPassed]=useState(false);
  const initialValues=Object.fromEntries(fields.map(field=>[field.id,field.settings?.defaultValue??field.settings?.files]));
  const [answers,setAnswers]=useState(initialValues);
  const rules=fields.flatMap(field=>field.settings?.logic?(field.settings.logicRules||[]).map(rule=>({...rule,source:field.id})):[]);
  const visible=fields.filter(field=>!field.hidden&&(!rules.some(rule=>rule.target===field.id)||rules.some(rule=>{
    if(rule.target!==field.id)return false;
    const answer=answers[rule.source];
    return Array.isArray(answer)?answer.includes(rule.option):answer===rule.option;
  })));
  return <FormDialog open title="试填预览" onCancel={onClose} cancelText="关闭" okText="验证填写"
    okButtonProps={{disabled:!visible.length}} onOk={()=>form.submit()} width={640} styles={{body:{maxHeight:'65vh',overflow:'auto'}}}>
    {visible.length?<Form form={form} layout="vertical" initialValues={initialValues} className="tc-trial-form"
      onValuesChange={(_,all)=>{setAnswers(all);setPassed(false);}} onFinish={()=>setPassed(true)}
      onFinishFailed={()=>setPassed(false)} scrollToFirstError={{focus:true}}>
      {visible.map(field=><Form.Item key={field.id} name={String(field.id)} label={field.title||field.type}
        required={field.required} extra={field.description}
        rules={[{validator:(_,value)=>{
          const error=validateFieldConfiguration({...field,settings:{...field.settings,defaultValue:undefined,files:undefined}})||validateFieldValue(field,value,{existingValues:existingValuesByField[field.id]||[]});
          return error?Promise.reject(new Error(error)):Promise.resolve();
        }}]}>
        <TrialControl field={field}/>
      </Form.Item>)}
      {passed&&<Alert type="success" message="试填校验通过"/>}
    </Form>:<Empty description="暂无可试填字段"/>}
  </FormDialog>;
}
