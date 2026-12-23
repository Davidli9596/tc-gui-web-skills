import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Button,Checkbox,DatePicker,Empty,Form,Input,InputNumber,Modal,Radio,Select,Tabs,Upload,message} from 'antd';
import {AlignLeftOutlined,CopyOutlined,DeleteOutlined,HolderOutlined,CalendarOutlined,CheckSquareOutlined,DownOutlined,FieldNumberOutlined,FontSizeOutlined,LinkOutlined,PaperClipOutlined,ScheduleOutlined,CheckCircleOutlined} from '@ant-design/icons';
import dayjs from 'dayjs';
import TrialPreview from './approval-trial-preview';
import UnsavedConfirm from './unsaved-confirm';
import TabEditor,{EditorMode} from './tab-editor';
import FormDialog from './shared-form-dialog';
import emptyContent from './empty-content.svg';

const fieldTypes=[
  ['单行文字',FontSizeOutlined],['多行文字',AlignLeftOutlined],['数字',FieldNumberOutlined],
  ['链接',LinkOutlined],['日期',CalendarOutlined],['起止时间',ScheduleOutlined],
  ['单项选择',CheckCircleOutlined],['下拉选择',DownOutlined],['多项选择',CheckSquareOutlined],['附件上传',PaperClipOutlined],
];
export const systems={'EOS 同驰云枢':['流程模板','流程实例'],'PIM 商品中台':['最大商品数申请单','新品引入申请单','商品关键信息变更申请','商品封存申请','商品淘汰申请','老品新开申请','调价申请单','第三方参考价设置单','社会商品维护单','供价反馈单'],'WMS 仓储管理':['采购入库单','调拨出库单']};

const referenceLabel=({name,code})=>code?`${name}（${code}）`:name;
const defaultReferenceCatalog=Object.entries(systems).map(([name,menus])=>({name,menus:menus.map(name=>({name}))}));
export function ReferencePicker({system,menu,onChange,catalog=defaultReferenceCatalog}) {
  const [systemFilter,setSystemFilter]=useState('');
  const [menuFilter,setMenuFilter]=useState('');
  const selected=catalog.find(item=>item.name===system);
  const selectedMenu=selected?.menus.find(item=>item.name===menu);
  const search=({name,code},term)=>`${name} ${code||''}`.toLowerCase().includes(term.trim().toLowerCase());
  return <div className="tc-editor-reference">
    <section><h3>选择系统</h3><Input aria-label="搜索系统" placeholder="请输入系统标识或名称" value={systemFilter} onChange={event=>setSystemFilter(event.target.value)}/>
      <div className="tc-editor-reference-list">{catalog.filter(item=>search(item,systemFilter)).map(item=><Button key={item.name} type="text" aria-label={item.name} aria-pressed={system===item.name} onClick={()=>{onChange({system:item.name,menu:''});setMenuFilter('')}}>{referenceLabel(item)}</Button>)}</div>
    </section>
    <section><h3>选择菜单{selectedMenu&&<span className="tc-reference-selected"> · 已选择 {referenceLabel(selectedMenu)}</span>}</h3><Input aria-label="搜索菜单" placeholder="请输入菜单编码或名称" value={menuFilter} onChange={event=>setMenuFilter(event.target.value)}/>
      <div className="tc-editor-reference-list">{(selected?.menus||[]).filter(item=>search(item,menuFilter)).map(item=><Button key={item.name} type="text" aria-label={item.name} aria-pressed={menu===item.name} onClick={()=>onChange({system,menu:item.name})}>{referenceLabel(item)}</Button>)}</div>
    </section>
  </div>;
}

const fieldDragType='application/x-tongchi-field';
const moveDragType='application/x-tongchi-field-id';
const choiceTypes=new Set(['单项选择','下拉选择','多项选择']);
const textTypes=new Set(['单行文字','多行文字']);
const dateTypes=new Set(['日期','起止时间']);
const dateFormats=[{label:'年-月-日',value:'YYYY-MM-DD'},{label:'年-月-日 时:分',value:'YYYY-MM-DD HH:mm'}];
const dateValue=value=>value?dayjs(value):null;
export const optionValues=field=>[
  ...field.options.map(({id,label,color})=>({label:field.settings?.colored&&color?<span style={{color}}>{label||'未命名选项'}</span>:label||'未命名选项',value:id})),
  ...(field.settings?.other?[{label:'其他',value:'other'}]:[]),
];

function FieldPreview({field}) {
  const placeholder=field.placeholder||'待填写';
  const options=optionValues(field);
  const settings=field.settings||{};
  const format=settings.format||dateFormats[0].value;
  const datetime=format.includes('HH');
  const defaults=settings.defaultValue;
  const inputProps={disabled:true,placeholder,value:defaults||''};
  const number=defaults==null||defaults===''?'':Number(defaults).toLocaleString('zh-CN',{
    style:settings.numberStyle==='decimal-amount'?'decimal':settings.numberStyle||'decimal',useGrouping:!!settings.grouping,
    minimumFractionDigits:Math.min(settings.minDecimals||0,settings.decimals??0),maximumFractionDigits:settings.decimals??0,
  });
  const numberText=(settings.showAmount||settings.numberStyle==='decimal-amount')&&number?'¥ '+number:number;
  switch(field.type) {
    case '多行文字': return <Input.TextArea {...inputProps} rows={3}/>;
    case '数字': return <InputNumber disabled placeholder={placeholder} value={defaults??null} formatter={()=>numberText}/>;
    case '链接': return <Input type="url" {...inputProps} prefix={<LinkOutlined/>}/>;
    case '日期': return <DatePicker disabled format={format} showTime={datetime} value={dateValue(defaults)}/>;
    case '起止时间': return <DatePicker.RangePicker disabled format={format} showTime={datetime} value={defaults?.map(dateValue)||null}/>;
    case '单项选择': return <Radio.Group disabled value={defaults} options={options} className={field.vertical?'tc-designer-vertical':undefined}/>;
    case '下拉选择': return <Select disabled value={defaults} placeholder={field.placeholder||'请选择'} options={options}/>;
    case '多项选择': return settings.dropdown?<Select disabled mode="multiple" value={defaults} options={options} placeholder={placeholder}/>:<Checkbox.Group disabled value={defaults} options={options} className={field.vertical?'tc-designer-vertical':undefined}/>;
    case '附件上传': return <Upload disabled><Button disabled icon={<PaperClipOutlined/>}>上传附件</Button></Upload>;
    default: return <Input {...inputProps}/>;
  }
}

function TypeSettings({field,onChange,numberStyles}) {
  const settings=field.settings||{};
  const set=(key,value)=>onChange({settings:{...settings,[key]:value}});
  const flag=(key,label)=><Checkbox checked={!!settings[key]} onChange={event=>set(key,event.target.checked)}>{label}</Checkbox>;
  const numeric=(key,label,max)=><label className="tc-designer-setting">{label}
    <InputNumber aria-label={label} min={0} max={max} value={settings[key]} onChange={value=>set(key,value)}/>
  </label>;
  const range=(label,flagKey,min,max)=><div className="tc-designer-setting-group">
    {flag(flagKey,label)}
    {settings[flagKey]&&<div className="tc-designer-range">{numeric(min,'最小值')}{numeric(max,'最大值')}</div>}
  </div>;
  const defaultValue=settings.defaultValue;
  const setDefault=value=>set('defaultValue',value);
  const format=settings.format||dateFormats[0].value;
  let defaultControl;
  if(choiceTypes.has(field.type)) {
    defaultControl=<Select aria-label="默认内容" allowClear mode={field.type==='多项选择'?'multiple':undefined}
      value={defaultValue} options={optionValues(field)} onChange={setDefault}/>;
  } else if(dateTypes.has(field.type)) {
    const props={format,showTime:format.includes('HH')};
    defaultControl=field.type==='日期'
      ? <DatePicker {...props} aria-label="默认内容" value={dateValue(defaultValue)} onChange={value=>setDefault(value?.toISOString())}/>
      : <DatePicker.RangePicker {...props} value={defaultValue?.map(dateValue)||null}
        onChange={values=>setDefault(values?.map(value=>value?.toISOString()))}/>;
  } else if(field.type==='数字') {
    defaultControl=<InputNumber aria-label="默认内容" value={defaultValue} onChange={setDefault}/>;
  } else if(field.type==='附件上传') {
    defaultControl=<Upload beforeUpload={file=>{
      const allowed=(settings.fileTypes||'').split(',').map(type=>type.trim().toLowerCase()).filter(Boolean);
      if(file.size>(settings.maxMB??20)*1024*1024||
        (settings.limitTypes&&allowed.length&&!allowed.some(type=>file.name.toLowerCase().endsWith(type))))return Upload.LIST_IGNORE;
      return false;
    }} maxCount={settings.limitCount?settings.maxFiles:undefined}
      accept={settings.limitTypes?settings.fileTypes:undefined} fileList={settings.files||[]}
      onChange={({fileList})=>set('files',fileList)}>
      <Button icon={<PaperClipOutlined/>}>选择默认附件</Button>
    </Upload>;
  } else {
    const Control=field.type==='多行文字'?Input.TextArea:Input;
    defaultControl=<Control aria-label="默认内容" value={defaultValue||''} onChange={event=>setDefault(event.target.value)}/>;
  }
  return <>
    {['单行文字','链接'].includes(field.type)&&flag('unique','不允许重复值')}
    {textTypes.has(field.type)&&range('限制字数','limitLength','minLength','maxLength')}
    {field.type==='数字'&&<>
      {range('限制数值范围','limitRange','min','max')}
      <Form.Item label="显示格式"><Select aria-label="数字样式" value={settings.numberStyle||'decimal'}
        options={numberStyles} onChange={value=>set('numberStyle',value)}/></Form.Item>
      {flag('grouping','显示千位分隔符')}
      <div className="tc-designer-range">{numeric('decimals','最多小数位',20)}{numeric('minDecimals','最少小数位',20)}</div>
      {flag('showAmount','显示金额')}
    </>}
    {dateTypes.has(field.type)&&<Form.Item label="显示格式"><Select aria-label="日期格式" value={format} options={dateFormats} onChange={value=>set('format',value)}/></Form.Item>}
    {field.type==='多项选择'&&<>
      {range('限制选项','limitChoices','minChoices','maxChoices')}
      <Radio.Group aria-label="展示方式" value={settings.dropdown?'下拉':'平铺'} options={['平铺','下拉']} onChange={event=>set('dropdown',event.target.value==='下拉')}/>
    </>}
    {field.type==='附件上传'&&<>
      <label className="tc-designer-setting">上传文件最大体积（MB）<InputNumber min={1} value={settings.maxMB??20} onChange={value=>set('maxMB',value)}/></label>
      {flag('compressImages','自动压缩图片')}
      {flag('limitCount','限制文件个数')}
      {settings.limitCount&&numeric('maxFiles','最多文件数')}
      {flag('limitTypes','限制文件类型')}
      {settings.limitTypes&&<Input aria-label="文件类型" placeholder=".pdf,.png" value={settings.fileTypes||''} onChange={event=>set('fileTypes',event.target.value)}/>}
    </>}
    <Form.Item label="默认内容">{defaultControl}</Form.Item>
  </>;
}

function FieldProperties({field,onChange,fields,numberStyles}) {
  const [batch,setBatch]=useState(null);
  const [dragOption,setDragOption]=useState(null);
  const settings=field.settings||{};
  const configure=(key,value)=>onChange({settings:{...settings,[key]:value}});
  function moveOption(target){
    if(dragOption===null||dragOption===target)return;
    const options=[...field.options];
    const [moved]=options.splice(options.findIndex(option=>option.id===dragOption),1);
    options.splice(options.findIndex(option=>option.id===target),0,moved);
    onChange({options});setDragOption(null);
  }
  return <Form layout="vertical" className="tc-designer-properties">
    <Form.Item label="字段标题" htmlFor="designer-title"><Input id="designer-title" value={field.title} onChange={event=>onChange({title:event.target.value})}/></Form.Item>
    <Form.Item label="字段说明" htmlFor="designer-description"><Input.TextArea id="designer-description" value={field.description} onChange={event=>onChange({description:event.target.value})}/></Form.Item>
    {<Form.Item label="占位提示" htmlFor="designer-placeholder">
      <Input id="designer-placeholder" value={field.placeholder} onChange={event=>onChange({placeholder:event.target.value})}/>
    </Form.Item>}
    {choiceTypes.has(field.type)&&<fieldset className="tc-designer-options">
      <legend>选项内容</legend>
      {field.options.map((option,index)=><div className="tc-designer-option" key={option.id} onDragOver={event=>{event.preventDefault();}} onDrop={event=>{event.preventDefault();moveOption(option.id);}}>
        {<span draggable title="拖动选项排序" onDragStart={event=>{setDragOption(option.id);event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',String(option.id));}} onDragEnd={()=>setDragOption(null)}><HolderOutlined/></span>}
        <Input aria-label={'选项 '+(index+1)} value={option.label} onChange={event=>{
          const label=event.target.value;
          onChange({options:field.options.map(item=>item.id===option.id?{...item,label}:item)});
        }}/>
        {settings.colored&&<input type="color" aria-label={'选项颜色 '+(index+1)} value={option.color||'#3370ff'} onChange={event=>onChange({options:field.options.map(item=>item.id===option.id?{...item,color:event.target.value}:item)})}/>}
        <Button type="text" aria-label={'删除选项 '+(index+1)} icon={<DeleteOutlined/>} disabled={field.options.length===1}
          onClick={()=>{const rules=(settings.logicRules||[]).filter(rule=>rule.option!==option.id);const def=settings.defaultValue;onChange({options:field.options.filter(item=>item.id!==option.id),settings:{...settings,logicRules:rules,defaultValue:Array.isArray(def)?def.filter(value=>value!==option.id):def===option.id?undefined:def}})}}/>
      </div>)}
      <Button type="dashed" block onClick={()=>{
        const id=Math.max(...field.options.map(item=>item.id))+1;
        onChange({options:[...field.options,{id,label:'选项 '+id}]});
      }}>添加新选项</Button>
      <Button type="link" onClick={()=>setBatch(field.options.map(option=>option.label).join('\n'))}>批量编辑</Button>
      <FormDialog compact open={batch!==null} title="批量编辑选项" onCancel={()=>setBatch(null)} onOk={()=>{
        const labels=batch.split(/\r?\n/).map(label=>label.trim()).filter(Boolean);
        if(labels.length)onChange({options:labels.map((label,index)=>({id:index+1,label})),settings:{...field.settings,defaultValue:undefined,logicRules:[]}});
        setBatch(null);
      }}>
        <Input.TextArea aria-label="每行一个选项" rows={5} value={batch||''} onChange={event=>setBatch(event.target.value)}/>
      </FormDialog>
      {<>
        <Checkbox checked={!!settings.colored} onChange={event=>configure('colored',event.target.checked)}>彩色选项</Checkbox>
        <Checkbox checked={!!settings.other} onChange={event=>configure('other',event.target.checked)}>添加其他</Checkbox>
        <Checkbox checked={!!settings.logic} onChange={event=>configure('logic',event.target.checked)}>逻辑表单</Checkbox>
        {settings.logic&&<>
          {(settings.logicRules||[]).map((rule,index)=><div className="tc-designer-logic" key={index}>
            <Select aria-label={'逻辑选项 '+(index+1)} placeholder="选择选项" value={rule.option} options={optionValues(field)} onChange={option=>configure('logicRules',settings.logicRules.map((item,i)=>i===index?{...item,option}:item))}/>
            <Select aria-label={'联动字段 '+(index+1)} placeholder="显示字段" value={rule.target} options={fields.filter(item=>item.id!==field.id).map(item=>({value:item.id,label:item.title}))} onChange={target=>configure('logicRules',settings.logicRules.map((item,i)=>i===index?{...item,target}:item))}/>
            <Button type="text" aria-label={'删除逻辑 '+(index+1)} icon={<DeleteOutlined/>} onClick={()=>configure('logicRules',settings.logicRules.filter((_,i)=>i!==index))}/>
          </div>)}
          <Button onClick={()=>configure('logicRules',[...(settings.logicRules||[]),{}])}>添加联动规则</Button>
        </>}
      </>}
      {field.type!=='下拉选择'&&<Radio.Group className="tc-designer-layout" aria-label="选项排布"
        value={field.vertical?'vertical':'horizontal'} onChange={event=>onChange({vertical:event.target.value==='vertical'})}
        options={[{label:'横向排布',value:'horizontal'},{label:'竖向排布',value:'vertical'}]}/>}
    </fieldset>}
    <Checkbox checked={field.required} onChange={event=>onChange({required:event.target.checked})}>必填</Checkbox>
    <Checkbox checked={!!field.hidden} onChange={event=>onChange({hidden:event.target.checked})}>在表单中隐藏</Checkbox>
    <TypeSettings field={field} onChange={onChange} numberStyles={numberStyles}/>
  </Form>;
}

const defaultNumberStyles=[{label:'数字',value:'decimal'},{label:'金额',value:'decimal-amount'},{label:'百分比',value:'percent'}];
export function Designer({fields,setFields,meta,onMetaChange,systemOptions=[],numberStyles=defaultNumberStyles}) {
  const [review,setReview]=useState(false);
  const [selected,select]=useState(null);
  const [dragging,setDragging]=useState(false);
  const nextId=useRef(Math.max(0,...fields.map(field=>field.id)));
  const [insertion,setInsertion]=useState(null);
  const canvas=useRef(null);
  const locate=useRef(null);
  useLayoutEffect(()=>{
    if(locate.current===null)return;
    canvas.current.querySelector(`[data-field-id="${locate.current}"]`)?.scrollIntoView({block:'nearest'});
    locate.current=null;
  },[fields]);
  function selectAndLocate(id) {
    locate.current=id;
    select(id);
  }
  function insertionAt(y) {
    const cards=[...canvas.current.querySelectorAll('[data-field-id]')];
    const index=cards.findIndex(card=>{
      const {top,height}=card.getBoundingClientRect();
      return y<top+height/2;
    });
    return index<0?cards.length:index;
  }
  function endDrag() {
    setDragging(false);
    setInsertion(null);
  }
  const field=fields.find(item=>item.id===selected);

  function add(type,index=fields.length) {
    if(!fieldTypes.some(([name])=>name===type))return;
    const id=++nextId.current;
    const item={id,type,title:type,required:false,description:'',placeholder:'',options:[{id:1,label:'选项一'},{id:2,label:'选项二'},...(choiceTypes.has(type)?[{id:3,label:'选项三'}]:[])]};
    setFields(current=>[...current.slice(0,index),item,...current.slice(index)]);
    selectAndLocate(id);
  }

  function update(changes) {
    setFields(current=>current.map(item=>item.id===selected?{...item,...changes}:item));
  }

  function duplicate(item) {
    const id=++nextId.current;
    const index=fields.findIndex(field=>field.id===item.id);
    setFields([...fields.slice(0,index+1),{...item,id},...fields.slice(index+1)]);
    selectAndLocate(id);
  }

  function remove(item) {
    const index=fields.findIndex(field=>field.id===item.id);
    const remaining=fields.filter(field=>field.id!==item.id).map(field=>field.settings?.logicRules?{...field,settings:{...field.settings,logicRules:field.settings.logicRules.filter(rule=>rule.target!==item.id)}}:field);
    setFields(remaining);
    if(selected===item.id)select((remaining[index]||remaining[index-1])?.id??null);
  }

  return <div className="tc-designer">
    <aside><h3>字段库</h3><div className="tc-designer-palette">
      {fieldTypes.map(([type,Icon])=><Button key={type} icon={<Icon aria-hidden="true"/>} draggable
        onDragStart={event=>{
          event.dataTransfer.setData(fieldDragType,type);
          event.dataTransfer.effectAllowed='copy';
          setDragging(true);
        }}
        onDragEnd={endDrag} onClick={()=>add(type)}>{type}</Button>)}
    </div></aside>
    <section ref={canvas} aria-label="表单画布" className={'tc-designer-canvas'+(dragging?' is-dragging':'')}
      onDragOver={event=>{
        const moving=event.dataTransfer.types.includes(moveDragType);
        if(!moving&&!event.dataTransfer.types.includes(fieldDragType))return;
        event.preventDefault();
        event.dataTransfer.dropEffect=moving?'move':'copy';
        setInsertion(insertionAt(event.clientY));
      }}
      onDrop={event=>{
        const type=event.dataTransfer.getData(fieldDragType);
        const id=Number(event.dataTransfer.getData(moveDragType));
        if(!type&&!id)return;
        event.preventDefault();
        const index=insertionAt(event.clientY);
        if(type)add(type,index);
        else {
          const from=fields.findIndex(item=>item.id===id);
          if(from>=0) {
            const updated=fields.filter(item=>item.id!==id);
            updated.splice(index>from?index-1:index,0,fields[from]);
            setFields(updated);
            selectAndLocate(id);
          }
        }
        endDrag();
      }}>
      <div className="tc-designer-paper"><h3>表单画布</h3>
        {onMetaChange&&<Form layout="horizontal" labelCol={{flex:'84px'}} wrapperCol={{flex:'1'}} className="tc-designer-meta">
          <Form.Item label="表单名称"><Input aria-label="表单名称" value={meta?.name||''} onChange={event=>onMetaChange({name:event.target.value})}/></Form.Item>
          <Form.Item label="所属系统"><Select aria-label="表单所属系统" value={meta?.system||undefined} options={systemOptions} onChange={system=>onMetaChange({system})}/></Form.Item>
          <Form.Item label="表单说明"><Input.TextArea aria-label="表单说明" autoSize={{minRows:1,maxRows:3}} value={meta?.description||''} onChange={event=>onMetaChange({description:event.target.value})}/></Form.Item>
          <Button onClick={()=>setReview(true)}>试填预览</Button>
        </Form>}
        {review&&<TrialPreview fields={fields} onClose={()=>setReview(false)}/>}

        {fields.length?fields.map((item,index)=><article key={item.id} className="tc-designer-field" data-field-id={item.id} data-insert-before={insertion===index} data-insert-after={insertion===fields.length&&index===fields.length-1} data-selected={item.id===selected} onClick={()=>select(item.id)}>
          <div className="tc-designer-field-header"><button type="button" className="tc-designer-field-title" aria-pressed={item.id===selected}>
            {item.required&&<span className="tc-designer-required" aria-label="必填">*</span>}
            {item.title||item.type}{item.hidden&&<span className="tc-designer-hidden">已隐藏</span>}
          </button>
          <div>
            <span className="tc-designer-drag-handle" title="拖动排序" draggable
              onDragStart={event=>{
                event.dataTransfer.setData(moveDragType,String(item.id));
                event.dataTransfer.effectAllowed='move';
                setDragging(true);
              }} onDragEnd={endDrag}><HolderOutlined/></span>
            <Button type="text" size="small" icon={<CopyOutlined/>} aria-label="复制字段"
              onClick={event=>{event.stopPropagation();duplicate(item)}}/>
            <Button type="text" size="small" icon={<DeleteOutlined/>} aria-label="删除字段"
              onClick={event=>{event.stopPropagation();remove(item)}}/>
          </div></div>
          {item.description&&<div className="tc-designer-field-description">{item.description}</div>}
          {!item.hidden&&<div className="tc-designer-preview"><FieldPreview field={item}/></div>}
        </article>):<Empty image={emptyContent} description="点击左侧字段，或拖入画布开始设计"/>}
      </div>
    </section>
    <aside><h3>字段属性</h3>{field?<FieldProperties key={field.id} field={field} onChange={update} fields={fields} numberStyles={numberStyles}/>:<Empty image={emptyContent} description="请选择画布中的字段"/>}</aside>
  </div>;
}

const draftKey='tc-approval-template-draft';
const basicDefaults={name:'标准采购审批模板',category:'费用类',module:'商品进销存管理'};

function loadDraft() {
  try {
    return JSON.parse(localStorage.getItem(draftKey))||
      {basic:JSON.parse(localStorage.getItem('tc-approval-template-basic'))||basicDefaults};
  } catch {
    return {basic:basicDefaults};
  }
}

export default function ApprovalTemplateDemo({registerCloseGuard}) {
  const [initial]=useState(loadDraft);
  const [mode,setMode]=useState(initial.mode||'reference');
  const [tab,setTab]=useState(initial.tab||'basic');
  const [reference,setReference]=useState(initial.reference||{system:'PIM 商品中台',menu:''});
  const [fields,setFields]=useState(initial.fields||[]);
  const [dirty,setDirty]=useState(false);
  const [review,setReview]=useState(false);
  const [pendingClose,setPendingClose]=useState(null);
  const [form]=Form.useForm();
  const [feedback,holder]=message.useMessage();
  function saveDraft() {
    try {
      const savedFields=fields.map(field=>field.settings?.files?{...field,settings:{...field.settings,
        files:field.settings.files.map(({uid,name,size,type})=>({uid,name,size,type}))}}:field);
      localStorage.setItem(draftKey,JSON.stringify({basic:form.getFieldsValue(true),mode,tab,reference,fields:savedFields}));
      setDirty(false);
      feedback.success('草稿已保存');
      return true;
    } catch {
      feedback.error('无法保存草稿');
      return false;
    }
  }
  useEffect(()=>{
    registerCloseGuard?.(()=>dirty?new Promise(resolve=>setPendingClose(()=>resolve)):true);
    return ()=>registerCloseGuard?.(null);
  },[dirty,registerCloseGuard]);
  useEffect(()=>{
    if(!dirty)return;
    const confirm=event=>{event.preventDefault();event.returnValue='';};
    window.addEventListener('beforeunload',confirm);
    return ()=>window.removeEventListener('beforeunload',confirm);
  },[dirty]);
  function finishClose(close) {
    pendingClose(close);
    setPendingClose(null);
  }
  return <TabEditor title="流程模板-编辑" actions={<>
    <Button onClick={()=>setReview(true)}>试填预览</Button>
    <Button type="primary" onClick={saveDraft}>保存草稿</Button>
  </>}>
    {holder}
    {pendingClose&&<UnsavedConfirm onCancel={()=>finishClose(false)} onDiscard={()=>finishClose(true)}
      onSave={()=>{if(saveDraft())finishClose(true)}}/>}
    {review&&<TrialPreview fields={mode==='manual'?fields:[]} onClose={()=>setReview(false)}/>}
    <Tabs activeKey={tab} onChange={setTab} items={[
      {key:'basic',label:'基础信息',forceRender:true,children:<Form className="tc-editor-centered" form={form} initialValues={initial.basic} onValuesChange={()=>setDirty(true)}>
        <Form.Item name="name" label="模板名称" rules={[{required:true}]}><Input maxLength={80} showCount/></Form.Item>
        <Form.Item name="category" label="流程分类" rules={[{required:true}]}><Select options={[{value:'费用类'},{value:'采购类'}]}/></Form.Item>
        <Form.Item name="module" label="业务模块" rules={[{required:true}]}><Select options={[{value:'商品进销存管理'},{value:'仓储管理'}]}/></Form.Item>
      </Form>},
      {key:'design',label:'表单设计',children:<>
        <Radio.Group value={mode} onChange={event=>{setMode(event.target.value);setDirty(true)}} options={[{label:'引用系统单据',value:'reference'},{label:'手动设计表单',value:'manual'}]}/>
        <EditorMode hidden={mode!=='reference'}><ReferencePicker {...reference} onChange={next=>{setReference(next);setDirty(true)}}/></EditorMode>
        <EditorMode hidden={mode!=='manual'}><Designer fields={fields} setFields={next=>{setFields(next);setDirty(true)}}/></EditorMode>
      </>},
    ]}/>
  </TabEditor>;
}
