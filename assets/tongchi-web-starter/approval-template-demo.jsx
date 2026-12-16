import React,{useState} from 'react';
import {Alert,Button,Empty,Form,Input,Radio,Select,Tabs,message} from 'antd';
import {AlignLeftOutlined,CalendarOutlined,CheckSquareOutlined,DownOutlined,FieldNumberOutlined,FontSizeOutlined,LinkOutlined,PaperClipOutlined,ScheduleOutlined,CheckCircleOutlined} from '@ant-design/icons';
import TabEditor from './tab-editor';
import emptyContent from './empty-content.svg';

const fieldTypes=[
  ['单行文字',FontSizeOutlined],['多行文字',AlignLeftOutlined],['数字',FieldNumberOutlined],
  ['链接',LinkOutlined],['日期',CalendarOutlined],['起止时间',ScheduleOutlined],
  ['单项选择',CheckCircleOutlined],['下拉选择',DownOutlined],['多项选择',CheckSquareOutlined],['附件上传',PaperClipOutlined],
];
const systems={'EOS 同驰云枢':['流程模板','流程实例'],'PIM 商品中台':['最大商品数申请单','新品引入申请单','调价申请单'],'WMS 仓储管理':['采购入库单','调拨出库单']};

function ReferencePicker() {
  const [system,setSystem]=useState('PIM 商品中台');
  const [menu,setMenu]=useState('');
  const [systemFilter,setSystemFilter]=useState('');
  const [menuFilter,setMenuFilter]=useState('');
  return <>
    <div className="tc-editor-reference">
      <section><h3>选择系统</h3><Input aria-label="搜索系统" placeholder="请输入系统名称" value={systemFilter} onChange={event=>setSystemFilter(event.target.value)}/>
        <div className="tc-editor-reference-list">{Object.keys(systems).filter(name=>name.includes(systemFilter)).map(name=><Button key={name} type={system===name?'primary':'text'} onClick={()=>{setSystem(name);setMenu('');setMenuFilter('')}}>{name}</Button>)}</div>
      </section>
      <section><h3>选择菜单</h3><Input aria-label="搜索菜单" placeholder="请输入菜单名称" value={menuFilter} onChange={event=>setMenuFilter(event.target.value)}/>
        <div className="tc-editor-reference-list">{systems[system].filter(name=>name.includes(menuFilter)).map(name=><Button key={name} type={menu===name?'primary':'text'} onClick={()=>setMenu(name)}>{name}</Button>)}</div>
      </section>
    </div>
    <Alert type="info" message={menu?`已选择 ${system} / ${menu}`:'请选择系统和菜单'}/>
  </>;
}

function Designer() {
  const [fields,setFields]=useState([]);
  const [selected,select]=useState(null);
  const field=fields.find(item=>item.id===selected);
  function add(type) {
    const id=crypto.randomUUID();
    setFields(current=>[...current,{id,title:type}]);
    select(id);
  }
  return <div className="tc-designer">
    <aside><h3>字段库</h3><div className="tc-designer-palette">{fieldTypes.map(([type,Icon])=><Button key={type} icon={<Icon aria-hidden="true"/>} onClick={()=>add(type)}>{type}</Button>)}</div></aside>
    <section className="tc-designer-canvas"><div className="tc-designer-paper"><h3>表单画布</h3>
      {fields.length?fields.map(item=><Button key={item.id} className="tc-designer-field" type={item.id===selected?'primary':'default'} onClick={()=>select(item.id)}>{item.title}</Button>):<Empty image={emptyContent} description="点击左侧字段开始设计"/>}
    </div></section>
    <aside><h3>字段属性</h3>{field?<Input aria-label="字段标题" value={field.title} onChange={event=>{const title=event.target.value;setFields(current=>current.map(item=>item.id===selected?{...item,title}:item))}}/>:<Empty image={emptyContent} description="请选择画布中的字段"/>}</aside>
  </div>;
}

export default function ApprovalTemplateDemo() {
  const [mode,setMode]=useState('reference');
  const [form]=Form.useForm();
  const defaults={name:'标准采购审批模板',category:'费用类',module:'商品进销存管理'};
  const [initialValues]=useState(()=>{
    try{return JSON.parse(localStorage.getItem('tc-approval-template-basic'))||defaults;}
    catch{return defaults;}
  });
  function saveBasic(values) {
    try {
      localStorage.setItem('tc-approval-template-basic',JSON.stringify(values));
      feedback.success('基础信息已保存');
    } catch {
      feedback.error('无法保存基础信息');
    }
  }
  const [feedback,holder]=message.useMessage();
  return <TabEditor title="流程模板-编辑" actions={<><Button onClick={()=>form.resetFields()}>重置基础信息</Button><Button type="primary" onClick={()=>form.submit()}>保存基础信息</Button></>}>
    {holder}
    <Tabs items={[
      {key:'basic',label:'基础信息',forceRender:true,children:<Form className="tc-editor-centered" form={form} initialValues={initialValues} onFinish={saveBasic}>
        <Form.Item name="name" label="模板名称" rules={[{required:true}]}><Input maxLength={80} showCount/></Form.Item>
        <Form.Item name="category" label="流程分类" rules={[{required:true}]}><Select options={[{value:'费用类'},{value:'采购类'}]}/></Form.Item>
        <Form.Item name="module" label="业务模块" rules={[{required:true}]}><Select options={[{value:'商品进销存管理'},{value:'仓储管理'}]}/></Form.Item>
      </Form>},
      {key:'design',label:'表单设计',children:<>
        <Radio.Group value={mode} onChange={event=>setMode(event.target.value)} options={[{label:'引用系统单据',value:'reference'},{label:'手动设计表单',value:'manual'}]}/>
        <div hidden={mode!=='reference'}><ReferencePicker/></div>
        <div hidden={mode!=='manual'}><Designer/></div>
      </>},
    ]}/>
  </TabEditor>;
}
