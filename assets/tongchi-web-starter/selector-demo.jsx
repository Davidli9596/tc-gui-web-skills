import UnsavedConfirm from './unsaved-confirm';
import React,{useState} from 'react';
import {Button,ConfigProvider,Dropdown,Input,Modal,Pagination,Popconfirm,Select,Segmented,Space,Table,Tag,Tooltip,Tree} from 'antd';
import {SearchOutlined,SwapOutlined,FullscreenOutlined,FullscreenExitOutlined,CloseCircleOutlined,ExclamationCircleFilled} from '@ant-design/icons';
import zhCN from 'antd/locale/zh_CN';

const heightsByWidth={
 480:'clamp(280px,30vw,420px)',
 680:'clamp(480px,45vw,600px)',
 880:'clamp(580px,55vw,720px)',
 1080:'clamp(680px,65vw,840px)',
 1280:'clamp(680px,75vw,960px)'
};
const categories=['电子香','糖巧果冻','休闲食品'];
const scenarios={
 category:{title:'选择类目',description:'类目树＋已选',result:'tree',width:680,rows:categories.map((name,index)=>({key:String(index),name,category:name,disabled:index===2}))},
 brand:{title:'选择品牌',description:'结果表格＋已选',result:'table',width:1080,rows:['同驰精选','晨光生活','山野优选','好味食品','清禾','禾田','蓝湾'].map((name,index)=>({key:'BR-'+(101+index),name,disabled:index===6}))},
 product:{title:'选择商品',description:'分类树＋结果表格＋已选',result:'table',categoryTree:true,width:1280,rows:Array.from({length:18},(_,index)=>({key:'SKU-'+(1001+index),name:['薄荷糖','果味软糖','烘焙饼干'][index%3]+' '+(index+1),category:categories[index%3]}))},
 department:{title:'选择部门',description:'组织树单选＋已选',result:'tree',single:true,width:680,root:'组织架构',
  rows:[{key:'DEP-01',name:'商品管理部',group:'总部'},{key:'DEP-02',name:'财务部',group:'总部'},{key:'DEP-03',name:'华东运营部',group:'区域中心'}]},
 supplier:{title:'选择供应商',description:'长文本表格＋已选',result:'table',width:1280,pickedWidth:280,
  rows:['华东鲜食供应链管理有限公司','华南地区综合商品采购与仓储配送服务有限公司','沿海冷链配送有限公司'].map((name,index)=>({key:'SUP-'+(101+index),name}))},
 stores:{title:'选择覆盖门店',description:'按门店标签／按组织架构＋表格＋已选',result:'table',categoryTree:true,width:1280,
  scopes:[{key:'tag',label:'按门店标签'},{key:'organization',label:'按组织架构'}],
  rows:[{key:'ST-101',name:'西湖旗舰店',tag:'旗舰店',organization:'华东运营部'},{key:'ST-102',name:'翠苑社区店',tag:'社区店',organization:'华东运营部'},{key:'ST-103',name:'南山社区店',tag:'社区店',organization:'华南运营部'},{key:'ST-104',name:'滨海旗舰店',tag:'旗舰店',organization:'华南运营部'}]}
,
 user:{title:'选择用户',description:'部门树＋用户表格＋已选',result:'table',categoryTree:true,categoryTitle:'全部部门',scopeLabel:'部门',width:1280,
  rows:['陈晓','方宁','马悦','林涛','王琳','邓青','李文'].map((name,index)=>({key:String(3301+index),name,category:['商品管理部','财务部','华东运营部'][index%3]}))},
 position:{title:'选择职位',description:'职位树＋已选',result:'tree',width:680,root:'全部职位',
  rows:['区域运营主管','门店店长','商品采购专员','财务审核员'].map((name,index)=>({key:'POS-'+(index+1),name}))},
 permission:{title:'关联权限点',description:'权限树＋已关联',result:'tree',width:680,root:'全部权限点',selectedTitle:'已关联',
  rows:['查看商品','编辑商品','查看运单','导出运单','审核调价'].map((name,index)=>({key:'PERM-'+(index+1),name}))},
 region:{title:'选择区域',description:'区域树＋已选',result:'tree',width:680,root:'全部区域',
  rows:['浙江省','江苏省','上海市','广东省'].map((name,index)=>({key:'REG-'+(index+1),name}))},
 tag:{title:'选择标签',description:'标签树＋已选',result:'tree',width:680,root:'全部标签',
  rows:['旗舰店','社区店','新开门店','支持冷链','重点运营'].map((name,index)=>({key:'TAG-'+(index+1),name}))},
 check:{title:'选择检查项',description:'分类树＋检查项表格＋已选',result:'table',categoryTree:true,categoryTitle:'全部检查分类',scopeLabel:'检查分类',width:1280,categoryWidth:240,
  rows:['消防通道畅通','收银台整洁','冷柜温度达标','商品价签准确','门店标识完好','清洁记录完整','临期商品检查'].map((name,index)=>({key:'CHK-'+(index+1),name,category:['安全管理','服务规范','商品管理'][index%3]}))}

};
export default function SelectorDemo(){
 const [kind,setKind]=useState(null);
 const [saved,setSaved]=useState({});
 return <ConfigProvider locale={zhCN} button={{autoInsertSpace:false}} theme={{token:{colorPrimary:'#3370ff'}}}>
  <main className="selector-demo"><h1>业务选择器</h1>
   <div className="selector-launchers">{Object.entries(scenarios).map(([key,scenario])=><section key={key}>
    <h2>{scenario.title}</h2>
    <p>{scenario.description}</p>
    <div className="selector-field">
     <Select mode="multiple" aria-label={scenario.title} open={false} showSearch={false} suffixIcon={null} placeholder="请选择"
      options={scenario.rows.map(row=>({value:row.key,label:row.name}))}
      value={(saved[key]||[]).map(row=>row.key)} maxTagCount="responsive" maxTagTextLength={18}
      maxTagPlaceholder={omitted=><Tooltip title={<div className="selector-overflow-tags">
       {omitted.map(({value})=><Tag key={value}>{scenario.rows.find(row=>row.key===value)?.name}</Tag>)}
      </div>}><span tabIndex={0}>+{omitted.length}</span></Tooltip>}
      onOpenChange={open=>{if(open)setKind(key)}}
      onDeselect={value=>setSaved(current=>({...current,[key]:current[key].filter(row=>row.key!==value)}))}/>
     <Button type="text" className="selector-field-trigger" aria-label={'打开'+scenario.title} icon={<img src="EllipsisOutlined.svg" width="16" height="16" alt=""/>} onClick={()=>setKind(key)}/>
    </div>
   </section>)}</div>
   {kind&&<Picker key={kind} kind={kind} initial={saved[kind]||[]} navigate={setKind}
    commit={(rows,destination=null)=>{setSaved(current=>({...current,[kind]:rows}));setKind(destination)}}/>}
  </main>
 </ConfigProvider>;
}
function SelectorEmpty({search=false,selected=false}){
 return <div className="selector-empty" role="status">
  <img src={search?'no-results.svg':'empty-list.svg'} alt=""/>
  <span>{selected?'暂无已选项':search?'无搜索结果':'暂无数据'}</span>
 </div>;
}
export function Picker({kind,initial,navigate,commit,canSwitch=true}){
 const {title,width,rows,result,categoryTree,single,root,scopes,categoryTitle,scopeLabel,selectedTitle,pickedWidth=220,categoryWidth=260}=scenarios[kind];
 const [picked,setPicked]=useState(initial.map(row=>row.key));
 const [query,setQuery]=useState('');
 const [draft,setDraft]=useState('');
 const [fullscreen,setFullscreen]=useState(false);
 const [scope,setScope]=useState('全部');
 const [scopeMode,setScopeMode]=useState(scopes?.[0].key||'category');
 const [page,setPage]=useState(1);
 const [pendingExit,setPendingExit]=useState(null);
 const [categoriesOpen,setCategoriesOpen]=useState(false);
 const [invalidKeys,setInvalidKeys]=useState([]);
 const simulateInvalid=kind==='product'&&new URLSearchParams(location.search).get('selectionDemo')==='invalid';
 function validateAndCommit(destination){
  const invalid=chosen.filter(row=>row.disabled||(simulateInvalid&&row.key==='SKU-1001')).map(row=>row.key);
  setInvalidKeys(invalid);
  if(invalid.length){setPendingExit(null);return}
  commit(chosen,destination);
 }
 const chosen=picked.map(key=>rows.find(row=>row.key===key)).filter(Boolean);
 const matches=rows.filter(row=>(scope==='全部'||row[scopeMode]===scope)&&(row.name+row.key).includes(query.trim()));
 const scopeNames=[...new Set(rows.map(row=>row[scopeMode]).filter(Boolean))];
 const renderName=row=><>{row.name}{row.disabled&&<Tag className="selector-status-tag">已停用</Tag>}</>;
 const treeLeaves=matches.map(row=>({key:row.key,title:renderName(row),disabled:row.disabled}));
 const candidateTree=single?[...new Set(matches.map(row=>row.group))].map(group=>({
   key:group,title:group,selectable:false,children:treeLeaves.filter(leaf=>matches.some(row=>row.key===leaf.key&&row.group===group))
 })):treeLeaves;
 function requestExit(destination=null){
  const changed=picked.length!==initial.length||initial.some(row=>!picked.includes(row.key));
  if(changed)setPendingExit({destination});
  else navigate(destination);
 }
 const switchOptions=Object.entries(scenarios).filter(([key])=>key!==kind)
  .map(([key,scenario])=>({key,label:scenario.title}));
 return <>
  <Modal open centered={!fullscreen} style={{'--selector-height':heightsByWidth[width],'--picked-width':`clamp(200px,${pickedWidth}px,320px)`,'--category-width':`${categoryWidth}px`}} title={<div className="selector-title">{title}<Space size={4}>
   {canSwitch&&<Dropdown menu={{items:switchOptions,onClick:({key})=>requestExit(key)}} trigger={['click']}>
    <Button type="text" icon={<SwapOutlined/>} aria-label="切换选择器"/>
   </Dropdown>}
   <Button type="text" aria-label={fullscreen?'退出全屏':'全屏'} icon={fullscreen?<FullscreenExitOutlined/>:<FullscreenOutlined/>} onClick={()=>setFullscreen(value=>!value)}/>
   </Space></div>} width={fullscreen?'100vw':width} onCancel={()=>requestExit()} mask={{closable:false}}
   className={'selector-modal'+(fullscreen?' selector-fullscreen':'')} footer={<Space><Button onClick={()=>requestExit()}>取消</Button><Button type="primary" onClick={()=>validateAndCommit()}>确定</Button></Space>}>
   <div className={'selector-panels'+(categoryTree?' three':'')}>
    {categoryTree&&<aside id="selector-categories" aria-label="选择分类" className={'selector-category'+(categoriesOpen?' is-open':'')}>{scopes&&<Segmented
     options={scopes.map(item=>({value:item.key,label:item.label}))} value={scopeMode}
     onChange={value=>{setScopeMode(value);setScope('全部');setPage(1)}}/>}<Tree blockNode defaultExpandAll selectedKeys={[scope]}
     onSelect={keys=>{if(keys.length){setScope(keys[0]);setPage(1)}setCategoriesOpen(false)}}
     treeData={[{title:categoryTitle||(scopes?'全部门店':'全部类目'),key:'全部',children:scopeNames.map(name=>({key:name,title:name}))}]}/></aside>}
    <section className="selector-results">
     {result==='tree'?<Input allowClear suffix={<SearchOutlined/>} placeholder="请输入名称或编码" value={query} onChange={event=>{setQuery(event.target.value);setPage(1)}}/>:
       <form className="selector-query" onSubmit={event=>{event.preventDefault();setQuery(draft);setPage(1)}}>
        {categoryTree&&<Button className="selector-category-trigger" aria-controls="selector-categories"
          aria-expanded={categoriesOpen} onClick={()=>setCategoriesOpen(open=>!open)}>分类</Button>}
        <label>名称／编码 <Input allowClear placeholder="请输入名称或编码" value={draft} onChange={event=>setDraft(event.target.value)}/></label>
        <Button type="primary" htmlType="submit">查询</Button><Button onClick={()=>{setDraft('');setQuery('');setPage(1)}}>重置</Button>
       </form>}
     {result==='tree'?<div className="selector-tree">{matches.length?<Tree blockNode checkable={!single} selectable={!!single} defaultExpandAll checkedKeys={picked} selectedKeys={picked}
       onSelect={keys=>{if(single)setPicked(keys)}}
       onCheck={keys=>setPicked(current=>[...current.filter(key=>!matches.some(row=>row.key===key)),...keys.filter(key=>key!=='all')])}
       treeData={[{key:'all',title:root||'全部类目',selectable:false,children:candidateTree}]}/>:<SelectorEmpty search={!!query.trim()}/>}</div>:
      <><div className={'selector-table-scroll'+(!matches.length?' is-empty':'')}><Table size="small" rowKey="key" dataSource={matches.slice((page-1)*6,page*6)}
       locale={{emptyText:<SelectorEmpty search={!!query.trim()||scope!=='全部'}/>}}
       columns={[{title:'编码',dataIndex:'key'},{title:'名称',dataIndex:'name',render:(_,row)=>renderName(row)},...(categoryTree?[{title:scopeLabel||(scopes?'当前分组':'类目'),dataIndex:scopeMode}]:[])]}
       rowSelection={{selectedRowKeys:picked,preserveSelectedRowKeys:true,getCheckboxProps:row=>({disabled:row.disabled}),onChange:setPicked}}
       pagination={false}/></div>
      {matches.length>0&&<Pagination className="selector-pagination" current={page} pageSize={6} total={matches.length} onChange={setPage} showSizeChanger={false}/>}</>}
    </section>
    <aside className="selector-picked" aria-label="已选"><header><strong>{selectedTitle||'已选'}（{chosen.length}）</strong><Popconfirm title="确定要清空吗？" placement="top" okText="确认" cancelText="取消"
      icon={<ExclamationCircleFilled style={{color:'#f28830'}}/>} disabled={!chosen.length} onConfirm={()=>setPicked([])}>
      <Button type="link" disabled={!chosen.length}>清空</Button>
     </Popconfirm></header>
     <div className="selector-picked-body">
      {chosen.some(row=>invalidKeys.includes(row.key))&&<p role="status">请移除失效项后再次确认。</p>}
      {chosen.length?chosen.map(row=><div className="selector-chip" key={row.key}><span>{row.name}{invalidKeys.includes(row.key)&&<Tag color="error">已失效，请移除</Tag>}</span><Button type="text" aria-label={'移除 '+row.name} icon={<CloseCircleOutlined/>} onClick={()=>setPicked(picked.filter(key=>key!==row.key))}/></div>):
      <SelectorEmpty selected/>}</div>
    </aside>
   </div>
  </Modal>
  {pendingExit&&<UnsavedConfirm onCancel={()=>setPendingExit(null)}
   onDiscard={()=>navigate(pendingExit.destination)} onSave={()=>validateAndCommit(pendingExit.destination)}/>}
 </>;
}
