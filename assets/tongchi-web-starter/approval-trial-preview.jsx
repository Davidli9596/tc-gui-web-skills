import React,{useState} from 'react';
import {Alert,Button,Checkbox,DatePicker,Empty,Form,Input,InputNumber,Radio,Select,Upload} from 'antd';
import dayjs from 'dayjs';
import FormDialog from './shared-form-dialog';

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
    case '数字': return <InputNumber {...props}/>;
    case '日期': return <DatePicker {...dateProps} value={value?dayjs(value):null}/>;
    case '起止时间': return <DatePicker.RangePicker {...dateProps} value={value?.map(date=>dayjs(date))||null}/>;
    case '单项选择': return choice(<Radio.Group {...props} options={options} className={field.vertical?'tc-designer-vertical':undefined}/>);
    case '下拉选择': return choice(<Select {...props} options={options}/>);
    case '多项选择': return choice(settings.dropdown?<Select {...props} mode="multiple" options={options}/>:<Checkbox.Group {...props} options={options} className={field.vertical?'tc-designer-vertical':undefined}/>);
    case '附件上传': return <Upload beforeUpload={()=>false} fileList={value||[]} onChange={({fileList})=>onChange(fileList)}>
      <Button id={id}>选择文件</Button>
    </Upload>;
    default: return <Input {...props}/>;
  }
}

function validateTrialValue(field,value) {
  const blank=value==null||value===''||(Array.isArray(value)&&value.length===0)||typeof value==='string'&&!value.trim();
  if(blank)return field.required?'请填写此字段':null;
  const settings=field.settings||{};
  const outside=(number,min,max)=>(min!=null&&number<min)||(max!=null&&number>max);
  if(settings.limitLength&&outside(Array.from(value).length,settings.minLength,settings.maxLength))return '字数超出允许范围';
  if(settings.limitRange&&outside(value,settings.min,settings.max))return '数值超出允许范围';
  if(settings.limitChoices&&outside(value.length,settings.minChoices,settings.maxChoices))return '所选数量超出允许范围';
  if(field.type==='附件上传') {
    if(settings.limitCount&&settings.maxFiles!=null&&value.length>settings.maxFiles)return '附件数量超过上限';
    if(value.some(file=>(file.size??0)>(settings.maxMB??20)*1024*1024))return '附件体积超过上限';
    const extensions=(settings.fileTypes||'').toLowerCase().split(',').map(ext=>ext.trim()).filter(Boolean);
    if(settings.limitTypes&&extensions.length&&value.some(file=>!extensions.some(ext=>file.name.toLowerCase().endsWith(ext))))return '附件类型不在允许范围内';
  }
  return null;
}

export default function TrialPreview({fields,onClose}) {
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
          const error=validateTrialValue(field,value);
          return error?Promise.reject(new Error(error)):Promise.resolve();
        }}]}>
        <TrialControl field={field}/>
      </Form.Item>)}
      {passed&&<Alert type="success" message="试填校验通过"/>}
    </Form>:<Empty description="暂无可试填字段"/>}
  </FormDialog>;
}
