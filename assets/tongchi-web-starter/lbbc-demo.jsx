import ListAction from './list-action';
import React,{useMemo,useRef,useState} from 'react';
import {Button,Descriptions,Input,Select,Table,Tag,Space,Modal,Form,Switch,Tabs,Tree,DatePicker,InputNumber,Checkbox,Radio,message,Tooltip} from 'antd';
import {PlusOutlined,SearchOutlined,ReloadOutlined,EyeOutlined,EditOutlined,DeleteOutlined,UploadOutlined,DownloadOutlined,ApartmentOutlined,TagsOutlined,CarOutlined,InboxOutlined,ShopOutlined,SettingOutlined,FileTextOutlined} from '@ant-design/icons';
import {ListToolbar} from './table-tools';
import ListPagination from './list-pagination';
import Empty from 'antd/es/empty';
import ContentTree from './content-tree';
import QueryForm from './query-form';
import {ReadOnlyDetailDrawer} from './shared-drawer';
import FormDialog from './shared-form-dialog';
import UnsavedConfirm from './unsaved-confirm';

const catalogs=[{title:'全部类目',key:'all',children:[{title:'生鲜食品',key:'fresh',children:[{title:'蔬菜水果',key:'produce'},{title:'肉禽蛋品',key:'meat'}]},{title:'家居日用',key:'home',children:[{title:'厨房用品',key:'kitchen'}]}]}];
const initial=[
 {key:'1',code:'SP-10001',name:'有机西红柿',category:'生鲜食品 / 蔬菜水果',goods:'HP-20031 有机番茄 500g',owner:'陈晓',sku:2,skuCode:'SKU-40012',sales:1286,sort:980,status:'上架',selling:'在售',tag:'应季推荐'},
 {key:'2',code:'SP-10002',name:'云南蓝莓',category:'生鲜食品 / 蔬菜水果',goods:'HP-20105 蓝莓鲜果',owner:'李娜',sku:1,skuCode:'SKU-40025',sales:963,sort:860,status:'上架',selling:'在售',tag:'新品上市'},
 {key:'3',code:'SP-10003',name:'原切牛排家庭装',category:'生鲜食品 / 肉禽蛋品',goods:'HP-20342 谷饲牛排',owner:'王晨',sku:3,skuCode:'SKU-40103',sales:532,sort:720,status:'下架',selling:'即将开售',tag:'-'},
 {key:'4',code:'SP-10004',name:'轻量保温杯',category:'家居日用 / 厨房用品',goods:'HP-20881 不锈钢保温杯',owner:'陈晓',sku:2,skuCode:'SKU-40128',sales:419,sort:650,status:'上架',selling:'在售',tag:'热销'},
];
const productPageSize=50;
const getProducts=()=>new URLSearchParams(location.search).get('pagination-fixture')==='1'
 ?Array.from({length:51},(_,index)=>({...initial[index%initial.length],key:'test-'+index,code:'TEST-'+String(index+1).padStart(3,'0'),name:index===50?'验收独立记录':'验收同组 '+String(index+1).padStart(2,'0')}))
 :initial;
const configData={
 '商品类目':[['生鲜食品','基础类目','一级','显示','陈晓','2026-12-16 16:22'],['蔬菜水果','基础类目','二级','显示','李娜','2026-12-15 14:08'],['家电12大类','聚合类目','一级','显示','王晨','2026-12-14 11:30']],
 '商品标签':[['应季推荐','商品标签','权重 90','长期有效','显示','陈晓'],['新品上市','商品标签','权重 80','长期有效','显示','李娜'],['品质优选','氛围标签','—','指定周期','显示','王晨']],
 '售后模板':[['基础售后模板','关联商品 28','陈晓','2026-12-14 10:20'],['生鲜售后模板','关联商品 16','李娜','2026-12-12 15:42']],
 '货品池':[['HP-20031','有机番茄 500g','生鲜食品','优鲜农业','2','SKU-20031-A','正常','3'],['HP-20105','云南蓝莓鲜果','生鲜食品','云岭果业','1','SKU-20105-A','正常','1'],['HP-20342','谷饲原切牛排','生鲜食品','牧场直供','3','SKU-20342-A','正常','2']],
 '饭卡商品池':[['规则-园区员工','滨江科技园','12 个','38 个','2026-12-16 09:30'],['规则-企业福利','华东研发中心','8 个','26 个','2026-12-15 16:18']],
 '搜索同义词':[['番茄；西红柿；洋柿子','陈晓','2026-12-13 10:32','李娜','2026-12-16 09:10'],['蓝莓；越橘','王晨','2026-12-12 16:20','王晨','2026-12-12 16:20']],
 '运费设置':[['同城配送模板','默认','上海市、浙江省','其他地区','48','陈晓'],['生鲜冷链模板','—','上海市、江苏省','其他地区','22','李娜']],
 '可配送区域设置':[['华东可配送','上海、江苏、浙江、安徽','35','陈晓'],['全国可配送','全国 31 个省级行政区','12','李娜']]
};
const colDefs={
 '商品类目':['类目名称','类目类型','类目级别','显示状态','最新操作人','最新操作时间'],
 '商品标签':['标签名称','标签类型','权重','生效时间','显示状态','最新操作人'],
 '售后模板':['模板名称','关联商品数','最新操作人','最新操作时间'],
 '货品池':['商品编码','商品名称','商品类目','默认供应商','SKU数量','SKU编码','生命周期','电商商品数'],
 '饭卡商品池':['名称','饭卡单位','指定基础类目','指定商品','最新操作时间'],
 '搜索同义词':['同义词组','创建人','创建时间','更新人','更新时间'],
 '运费设置':['模板名称','默认模板','包邮地区','买家付运费地区','关联商品数','最新操作人'],
 '可配送区域设置':['模板名称','可配送区域摘要','关联商品数','最新操作人']
};
const titleFor=(s)=>s==='售后模板'?'售后模板':s;
function ModuleConfig({module,openForm,onDetail}){
 const [rows,setRows]=useState(()=> (configData[module]||[]).map((cells,i)=>({key:i,...Object.fromEntries((colDefs[module]||[]).map((c,j)=>[c,cells[j]||'—']))})));
 const [query,setQuery]=useState('');
 const [page,setPage]=useState(1);
 const [columnPreferences,setColumnPreferences]=useState(null);
 const result=useRef(null);
 const removeRow=row=>{const linked=Number(String(row['关联商品数']||'').match(/\d+/)?.[0]||0);if(linked>0&&['售后模板','运费设置','可配送区域设置'].includes(module)){message.error(`该记录关联${linked}个商品，请先解除关联`);return;}Modal.confirm({title:`删除${module}`,content:'确认删除所选记录？',okText:'删除',okButtonProps:{danger:true},cancelText:'取消',onOk:()=>{setRows(current=>current.filter(item=>item.key!==row.key));message.success('已删除')}});};
 const visibleRows=useMemo(()=>rows.filter(row=>!query||Object.values(row).some(value=>String(value).toLowerCase().includes(query.toLowerCase()))),[rows,query]);
 const cols=(colDefs[module]||[]).map(title=>({title,dataIndex:title,key:title,ellipsis:true,render:value=>title.includes('状态')?<Tag color={value==='显示'||value==='生效中'?'green':'default'}>{value}</Tag>:title==='默认模板'&&value==='默认'?<Tag color="red">默认</Tag>:title==='关联商品数'?<Button type="link" size="small" onClick={()=>onDetail(`${module}关联商品`)}>{value}</Button>:value}));
 cols.push({title:'操作',key:'action',width:132,className:'tc-table-actions',render:(_,row)=><Space size={12}><a onClick={()=>openForm('编辑'+module,row)}>编辑</a><a className="danger-link" onClick={()=>removeRow(row)}>删除</a></Space>});
 const currentPage=Math.min(page,Math.max(1,Math.ceil(visibleRows.length/productPageSize)));
 const shownColumns=columnPreferences?columnPreferences.filter(item=>item.visible).map(item=>({...cols.find(col=>col.key===item.key),fixed:item.pin||undefined})):cols;
 return <section className="module-list"><div className="query-panel"><div className="query-field"><span>{module==='搜索同义词'?'同义词':module==='售后模板'?'模板名称':module==='商品类目'?'类目名称':'名称'}</span><Input value={query} onChange={e=>{setQuery(e.target.value);setPage(1)}} placeholder="请输入"/></div>{module==='商品类目'&&<><div className="query-field"><span>类目类型</span><Select defaultValue="全部" options={['全部','基础类目','聚合类目'].map(x=>({label:x,value:x}))}/></div><div className="query-field"><span>状态</span><Select defaultValue="全部" options={['全部','显示','隐藏'].map(x=>({label:x,value:x}))}/></div></>}<Space><Button type="primary" icon={<SearchOutlined/>}>查询</Button><Button icon={<ReloadOutlined/>} onClick={()=>{setQuery('');setPage(1)}}>重置</Button></Space></div><div className="plan-result module-results workflow-table-region" ref={result}><ListToolbar targetRef={result} actions={<Space><Button type="primary" icon={<PlusOutlined/>} onClick={()=>openForm('新增'+module)}>{module==='商品列表'?'新建电商商品':`新增${module}`}</Button>{['商品标签','售后模板','运费设置','可配送区域设置'].includes(module)&&<Button onClick={()=>onDetail(module+'关联商品')}>关联商品</Button>}</Space>} onSearch={value=>{setQuery(value);setPage(1)}} columns={cols.map(({title,key})=>[key,title])} onColumns={setColumnPreferences}/><Table className="tc-table-region" size="small" rowKey="key" dataSource={visibleRows.slice((currentPage-1)*productPageSize,currentPage*productPageSize)} columns={shownColumns} pagination={false} locale={{emptyText:<Empty image="empty-list.svg" description="暂无数据"/>}}/><ListPagination current={currentPage} total={visibleRows.length} pageSize={productPageSize} showSizeChanger={false} onChange={setPage} showTotal={total=>'共 '+total+' 条'}/></div></section>
}
const categoryCodes={fresh:'10001',produce:'10011',meat:'10012',home:'20001',kitchen:'20011'};
const codedTree=nodes=>nodes.map(node=>({...node,code:categoryCodes[node.key],children:node.children&&codedTree(node.children)}));
function CategoryTree({selected,onSelect}){
 return <aside className="tree-card lbbc-category-pane" aria-label="商品类目树">
  <ContentTree nodes={codedTree(catalogs)} selectedKey={selected} onSelect={onSelect} searchLabel="搜索类目编码或名称"/>
 </aside>;
}
const goodsFields=[
 {key:'q',label:'商品编码/名称',render:()=> <Input allowClear placeholder="请输入编码或名称"/>},
 {key:'sku',label:'SKU编码'},{key:'goods',label:'关联货品'},
 {key:'owner',label:'采购内勤',options:['陈晓','李娜','王晨']},
 {key:'status',label:'上架状态',options:['全部','上架','下架']},
 {key:'selling',label:'售卖状态',options:['全部','在售','即将开售','已售罄','未开售']},
];
const includes=(value,query)=>String(value??'').toLowerCase().includes(String(query??'').trim().toLowerCase());
function ProductList({openForm,onDetail,onExport,data,setData}){
 const [form]=Form.useForm();
 const [category,setCategory]=useState('all');
 const [filters,setFilters]=useState({});
 const [keyword,setKeyword]=useState('');
 const [page,setPage]=useState(1);
 const [preferences,setPreferences]=useState(null);
 const target=useRef(null);
 const title={fresh:'生鲜食品',produce:'蔬菜水果',meat:'肉禽蛋品',home:'家居日用',kitchen:'厨房用品'};
 const filtered=data.filter(row=>includes(row.code+' '+row.name,filters.q)&&includes(row.skuCode,filters.sku)&&
  includes(row.goods,filters.goods)&&(!filters.owner||row.owner===filters.owner)&&
  (!filters.status||filters.status==='全部'||row.status===filters.status)&&
  (!filters.selling||filters.selling==='全部'||row.selling===filters.selling)&&
  (category==='all'||includes(row.category,title[category]))&&
  (!keyword||[row.code,row.name,row.category,row.skuCode,row.goods,row.owner].some(value=>includes(value,keyword))));
 const applyEdit=(values,record)=>{setData(current=>record?current.map(item=>item.key===record.key?{...item,...values}:item):[...current,{key:String(Date.now()),code:`SP-${String(10000+current.length+1)}`,sku:1,sales:0,status:'下架',selling:'未开售',...values}]);};
 const deleteProduct=record=>Modal.confirm({title:'删除商品',keyboard:true,mask:{closable:false},styles:{mask:{backgroundColor:'rgba(0, 0, 0, 0.5)'}},content:`确认删除「${record.name}」？删除后商品将从列表移除。`,okText:'删除',okButtonProps:{danger:true},cancelText:'取消',onOk:()=>{setData(current=>current.filter(item=>item.key!==record.key));message.success('商品已删除')}});
 const cols=[{title:'商品信息',key:'info',width:245,className:'tc-image-cell',render:(_,r)=><div className="product-info"><div className="product-thumb tc-table-thumbnail">{r.name.slice(0,1)}</div><div><a className="product-name" onClick={()=>onDetail(r.name)}>{r.name}</a><div className="muted">{r.code}</div></div></div>},{title:'商品类目',dataIndex:'category',width:180,ellipsis:true},{title:'关联货品',dataIndex:'goods',width:210,ellipsis:true},{title:'采购内勤',dataIndex:'owner',width:92},{title:'SKU数量',dataIndex:'sku',width:80,align:'center'},{title:'SKU编码',dataIndex:'skuCode',width:120},{title:'销量',dataIndex:'sales',width:80,align:'right'},{title:'排序',dataIndex:'sort',width:76,align:'right'},{title:'上架状态',dataIndex:'status',width:90,render:v=><Tag color={v==='上架'?'green':'default'}>{v}</Tag>},{title:'售卖状态',dataIndex:'selling',width:98,render:v=><Tag color={v==='在售'?'blue':v==='即将开售'?'orange':'default'}>{v}</Tag>},{title:'操作',key:'act',width:150,fixed:'right',className:'tc-table-actions',render:(_,r)=><Space size={12}><Button type="link" className="lbbc-row-action" data-tc-detail-trigger onClick={()=>onDetail(r.name)}>查看</Button><Button type="link" className="lbbc-row-action" onClick={()=>openForm('编辑商品',r)}>编辑</Button><Button type="link" danger className="lbbc-row-action" onClick={()=>deleteProduct(r)}>删除</Button></Space>}];
 const spec=cols.map(col=>[col.key||col.dataIndex,col.title]);
 const visible=preferences?preferences.filter(item=>item.visible).map(item=>{
  const col=cols.find(col=>(col.key||col.dataIndex)===item.key);
  return {...col,fixed:item.pin||col.fixed};
 }):cols;
 const current=Math.min(page,Math.max(1,Math.ceil(filtered.length/productPageSize)));
 const exportColumns=[['code','商品编码'],['name','商品名称'],['category','商品类目'],['goods','关联货品'],['owner','采购内勤'],['skuCode','SKU编码'],['sales','销量'],['status','上架状态'],['selling','售卖状态']];
 return <div className="split-layout lbbc-goods-workspace">
  <CategoryTree selected={category} onSelect={key=>{setCategory(key);setPage(1);}}/>
  <div className="product-main">
   <QueryForm form={form} fields={goodsFields} onQuery={value=>{setFilters(value);setPage(1);}}
    onReset={()=>{setFilters({});setCategory('all');setPage(1);}}/>
   <section className="plan-result lbbc-goods-results workflow-table-region tc-image-rows" ref={target}>
    <ListToolbar targetRef={target} initialDensity="spacious" actions={<Space>
     <ListAction kind="create" type="primary" onClick={()=>openForm('新建电商商品')}>新建电商商品</ListAction>
     <ListAction kind="export" onClick={()=>onExport?.(filtered,{name:'商品列表.csv',columns:exportColumns})}>数据导出</ListAction>
    </Space>} onSearch={value=>{setKeyword(value);setPage(1);}} columns={spec} onColumns={setPreferences}/>
    <Table className="tc-table-region lbbc-goods-table" size="small" rowKey="key" dataSource={filtered.slice((current-1)*productPageSize,current*productPageSize)} columns={visible}
      scroll={{x:1390}} pagination={false} locale={{emptyText:<Empty image="empty-list.svg" description="暂无数据"/>}}/>
    <ListPagination className="lbbc-goods-pagination" current={current} pageSize={productPageSize} total={filtered.length}
     onChange={setPage} showSizeChanger={false} showTotal={total=>'共 '+total+' 条'}/>
   </section>
  </div>
 </div>
}
function CatalogPage({openForm,onDetail}){const [key,setKey]=useState('fresh');const info={fresh:['基础类目','一级','—','10001','生鲜食品','1','生鲜分类','10%','支持','口感、产地','显示','陈晓','2026-12-16 16:22'],produce:['基础类目','二级','生鲜食品','10011','蔬菜水果','2','生鲜分类','8%','支持','新鲜度、产地','显示','李娜','2026-12-15 14:08'],home:['聚合类目','一级','—','20001','家电12大类','3','家电12大类','—','不支持','—','显示','王晨','2026-12-14 11:30']}[key]||['基础类目','三级','蔬菜水果','10012','叶菜','1','生鲜分类','8%','支持','新鲜度','显示','李娜','2026-12-14 09:12'];return <div className="split-layout catalog-layout lbbc-goods-workspace"><CategoryTree selected={key} onSelect={next=>setKey(next==='all'?'fresh':next)}/><div className="catalog-info"><div className="detail-header"><div><h3>类目信息</h3><span className="muted">点击左侧类目查看详细信息</span></div><Space><Button onClick={()=>openForm('编辑类目',{name:info[4],code:info[3],type:info[0],level:info[1],parent:info[2]==='—'?undefined:info[2],sort:Number(info[5]),attrs:[info[6]],status:info[10]})}>编辑</Button><Button danger onClick={()=>onDetail('确认删除')}>删除</Button></Space></div><div className="detail-grid">{['类目类型','类目级别','上级类目','类目编码','类目名称','排序','类目属性','可得积分比例','饭卡支付','商品评价维度','显示状态','最新操作人','最新操作时间'].map((x,i)=><div className="detail-item" key={x}><label>{x}</label><span>{info[i]}</span></div>)}</div><div className="catalog-bottom"><span className="muted">类目下商品排序</span><Button onClick={()=>message.info('已切换商品手动排序模式')}>调整商品顺序</Button></div></div></div>}
function FormModal({visible,onClose,onSave,title,record,afterClose}){const [form]=Form.useForm();const [dirty,setDirty]=useState(false);const [confirm,setConfirm]=useState(false);
 function close(){setDirty(false);setConfirm(false);form.resetFields();onClose();}
 function cancel(){if(dirty)setConfirm(true);else close();}
 const isProduct=title?.includes('商品')&&!title?.includes('标签')&&!title?.includes('货品池')&&!title?.includes('饭卡');const isCategory=title?.includes('类目');return <><FormDialog title={title} open={visible} onCancel={cancel} afterClose={afterClose} onOk={()=>form.submit()} okText="保存" cancelText="取消" destroyOnHidden><Form form={form} clearOnDestroy onValuesChange={()=>setDirty(true)} onFinishFailed={()=>setConfirm(false)} scrollToFirstError={{focus:true}} layout="horizontal" labelAlign="right" labelWrap className="lbbc-basic-form" labelCol={{flex:'120px'}} wrapperCol={{flex:'1 1 0'}} initialValues={{name:record?.name||'',code:record?.code||'系统自动生成',type:record?.type||'基础类目',level:record?.level||'一级',parent:record?.parent,attrs:record?.attrs||[],status:record?.status||(isProduct?'下架':'显示'),weight:record?.weight??80,category:record?.category||'生鲜食品 / 蔬菜水果',goods:record?.goods||'',owner:record?.owner||'陈晓',skuCode:record?.skuCode||'',sort:record?.sort||1}} onFinish={values=>{setDirty(false);setConfirm(false);onSave({...values,key:record?.key,name:values.name,status:values.status||record?.status||'下架'});form.resetFields()}}><div className="form-grid">{isProduct?<><Form.Item label="商品名称" name="name" rules={[{required:true,message:'请输入商品名称'}]}><Input aria-label="商品名称" maxLength={60}/></Form.Item><Form.Item label="商品编码" name="code"><Input disabled/></Form.Item><Form.Item label="商品类目" name="category" rules={[{required:true,message:'请选择商品类目'}]}><Select options={['生鲜食品 / 蔬菜水果','生鲜食品 / 肉禽蛋品','家居日用 / 厨房用品'].map(v=>({label:v,value:v}))}/></Form.Item><Form.Item label="关联货品" name="goods" rules={[{required:true,message:'请选择关联货品'}]}><Select showSearch options={initial.map(v=>({label:v.goods,value:v.goods}))}/></Form.Item><Form.Item label="采购内勤" name="owner"><Select options={['陈晓','李娜','王晨'].map(v=>({label:v,value:v}))}/></Form.Item><Form.Item label="SKU编码" name="skuCode"><Input placeholder="请输入 SKU 编码"/></Form.Item><Form.Item label="排序" name="sort"><InputNumber min={0} style={{width:'100%'}}/></Form.Item><Form.Item label="上架状态" name="status"><Select options={['上架','下架'].map(v=>({label:v,value:v}))}/></Form.Item></>:<><Form.Item label={isCategory?'类目名称':'名称'} name="name" rules={[{required:true,message:'请输入名称'}]}><Input placeholder="请输入名称" maxLength={50}/></Form.Item><Form.Item label="编码" name="code"><Input disabled/></Form.Item><Form.Item label="类型" name="type"><Select options={['基础类目','聚合类目'].map(v=>({label:v,value:v}))}/></Form.Item><Form.Item label="级别" name="level"><Select options={['一级','二级','三级'].map(v=>({label:v,value:v}))}/></Form.Item><Form.Item label="上级类目" name="parent"><Select allowClear placeholder="请选择上级类目" options={['生鲜食品','蔬菜水果','家居日用'].map(v=>({label:v,value:v}))}/></Form.Item><Form.Item label="排序" name="sort"><InputNumber min={1} style={{width:'100%'}} placeholder="请输入正整数"/></Form.Item><Form.Item label="权重" name="weight"><InputNumber min={0} max={100} style={{width:'100%'}}/></Form.Item><Form.Item label="显示状态" name="status"><Select options={['显示','隐藏'].map(v=>({label:v,value:v}))}/></Form.Item><Form.Item label="有效期" name="period" className="form-wide"><Radio.Group options={['长期有效','指定时间范围'].map(v=>({label:v,value:v}))}/></Form.Item><Form.Item label="指定时间" name="range" className="form-wide"><DatePicker.RangePicker style={{width:'100%'}}/></Form.Item><Form.Item label="类目属性" name="attrs" className="form-wide"><Checkbox.Group options={['生鲜分类','家电12大类']}/></Form.Item><Form.Item label="图片/样式" name="image"><Button icon={<UploadOutlined/>}>选择图片</Button></Form.Item><Form.Item label="配送/类目说明" name="desc" className="form-wide"><Input.TextArea rows={2} placeholder="请输入补充说明"/></Form.Item></>}</div></Form></FormDialog>{confirm&&<UnsavedConfirm onCancel={()=>setConfirm(false)} onDiscard={close} onSave={()=>form.submit()}/>}</>}
export function LbbcRoutePage({route='product-list',onExport}){const routeNames={'product-list':'商品列表','product-category':'商品类目','product-tags':'商品标签','after-sale':'售后模板','goods-pool':'货品池','meal-card-pool':'饭卡商品池','synonyms':'搜索同义词','shipping':'运费设置','delivery-area':'可配送区域设置'};const active=routeNames[route]||'商品列表';const [modal,setModal]=useState(null),[detail,showDetail]=useState(null),[productRows,setProductRows]=useState(getProducts);const [tab,setTab]=useState(active==='可配送区域设置'?'可配送区域设置':'商品标签');const trigger=useRef(null);
 const remember=()=>{trigger.current=document.activeElement;};
 const restore=()=>{if(trigger.current?.isConnected)trigger.current.focus();};
 const setDetail=value=>{if(value)remember();showDetail(value);};
 const openForm=(title,row)=>{remember();setModal({title,row});};const shownProduct=active==='商品列表'?productRows.find(row=>row.name===detail):null;return <div className="lbbc-page"><div className="work-content">{active==='商品列表'?<ProductList openForm={openForm} onDetail={setDetail} onExport={onExport} data={productRows} setData={setProductRows}/>:active==='商品类目'?<CatalogPage openForm={openForm} onDetail={setDetail}/>:active==='商品标签'?<><Tabs activeKey={tab} onChange={setTab} items={[{key:'商品标签',label:'商品标签'},{key:'氛围标签',label:'氛围标签'}]}/><div className="hint">注：{tab==='商品标签'?'若有系统标签将优先展示系统标签，根据权重配置，商城最多展示两个标签':'氛围标签将展示在商品橱窗图上'}</div><ModuleConfig module="商品标签" openForm={openForm} onDetail={setDetail}/></>:active==='运费设置'||active==='可配送区域设置'?<><Tabs activeKey={active} onChange={key=>{setTab(key);if(key!==active)location.hash='#'+(key==='运费设置'?'shipping':'delivery-area')}} items={[{key:'运费设置',label:'运费设置'},{key:'可配送区域设置',label:'可配送区域设置'}]}/><ModuleConfig module={active} openForm={openForm} onDetail={setDetail}/></>:<ModuleConfig module={active} openForm={openForm} onDetail={setDetail}/>}</div><FormModal afterClose={restore} visible={!!modal} title={modal?.title} record={modal?.row} onClose={()=>setModal(null)} onSave={values=>{if(modal?.title?.includes('商品')&&!modal?.title?.includes('标签')&&!modal?.title?.includes('货品池')&&!modal?.title?.includes('饭卡'))setProductRows(current=>modal.row?current.map(row=>row.key===modal.row.key?{...row,...values}:row):[...current,{...values,key:String(Date.now()),sku:1,sales:0,selling:'未开售'}]);setModal(null);message.success('已保存更改')}}/><ReadOnlyDetailDrawer mask={{closable:false}} afterOpenChange={open=>{if(!open)restore();}} title={detail||''} open={!!detail&&detail!=='确认删除'} onClose={()=>setDetail(null)} size={760}>{shownProduct?<Descriptions className="lbbc-product-detail" column={1} items={[
   ['商品编码','code'],['商品名称','name'],['商品类目','category'],['关联货品','goods'],['采购内勤','owner'],
   ['SKU编码','skuCode'],['SKU数量','sku'],['上架状态','status'],['售卖状态','selling'],
  ].map(([label,key])=>({key,label,children:shownProduct[key]??'—'}))}/>:<div className="drawer-demo"><div className="drawer-metric"><b>关联商品信息</b><span>以下内容为演示数据，可执行查询、选择和移除操作。</span></div><Input placeholder="商品编码 / 商品名称" prefix={<SearchOutlined/>} style={{maxWidth:360,marginBottom:16}}/><Table size="small" pagination={false} rowKey="code" dataSource={initial.slice(0,3).map(r=>({code:r.code,name:r.name,category:r.category,status:r.status}))} columns={[{title:'商品信息',dataIndex:'name',render:(value,row)=><div><b>{value}</b><div className="muted">{row.code}</div></div>},{title:'商品类目',dataIndex:'category'},{title:'上架状态',dataIndex:'status',render:value=><Tag color={value==='上架'?'green':'default'}>{value}</Tag>},{title:'操作',render:()=> <a onClick={()=>message.success('已移除关联')}>移除</a>}]}/></div>}</ReadOnlyDetailDrawer><FormDialog title="确认删除" afterClose={restore} open={detail==='确认删除'} onCancel={()=>setDetail(null)} onOk={()=>{setDetail(null);message.success('已删除')}} okText="确认删除" okButtonProps={{danger:true}} cancelText="取消">删除当前记录后，关联数据可能同步解除。该操作不可逆，确认继续吗？</FormDialog></div>}
