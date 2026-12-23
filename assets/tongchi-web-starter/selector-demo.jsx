import ListPagination from './list-pagination';
import QueryForm from './query-form';
import ConfirmBubble from './confirm-bubble';
import brandLogos from './selector-brand-logos';
import UnsavedConfirm from './unsaved-confirm';
import React,{useState} from 'react';
import {Button,ConfigProvider,Dropdown,Form,Input,Modal,Select,Segmented,Space,Table,Tag,Tooltip,Tree} from 'antd';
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
// Local approval configuration dictionaries. Production identities are resolved by EIAM.
scenarios.userGroup={title:'选择用户组',description:'用户组表格与已选',result:'table',width:880,
 rows:[{key:'UG-01',name:'采购业务组'},{key:'UG-02',name:'财务复核组'}]};
scenarios.role={title:'选择角色',description:'角色表格与已选',result:'table',width:880,
 rows:[{key:'ROLE-01',name:'采购审批人'},{key:'ROLE-02',name:'财务审核员'}]};
export function selectorRows(kind){return scenarios[kind]?.rows||[];}
const categoryRows=[
 {key:'01',name:'香烟',level:1},
 {key:'0101',name:'国产香烟',level:2,parent:'01'},
 {key:'010101',name:'国产卷烟',level:3,parent:'0101'},
 {key:'0102',name:'进口香烟',level:2,parent:'01'},
 {key:'010201',name:'进口卷烟',level:3,parent:'0102'},
 {key:'0103',name:'电子烟',level:2,parent:'01'},
 {key:'010301',name:'一次性电子烟',level:3,parent:'0103'},
 {key:'010302',name:'电子烟套装',level:3,parent:'0103'},
];
const categoryLabel=row=>`(${row.key}) ${row.name}`;
Object.assign(scenarios.category,{rows:categoryRows,selectedTitle:'已选类目',display:categoryLabel,treeHierarchy:true});
scenarios.categoryLeaf={...scenarios.category,description:'仅支持三级类目选择',leafOnly:true};
const byCodeName=(label,placeholder='请输入编码或名称')=>({key:'keyword',label,placeholder,fields:['key','name']});
const mapRows=(scenario,extend)=>scenario.rows=scenario.rows.map((row,index)=>({...row,...extend(row,index)}));
Object.assign(scenarios.brand,{
 selectedTitle:'已选品牌',display:row=>row.key+' '+row.name,
 filters:[byCodeName('商品品牌'),{key:'supplierCode',label:'供应商代码',select:true}],
 fields:[['sequence','序号'],['logo','品牌LOGO'],['key','品牌编码'],['name','品牌名称'],['supplier','供应商名称']],
});
mapRows(scenarios.brand,(_,index)=>({sequence:index+1,logo:brandLogos[index],supplierCode:index%2?'0000600007':'0000600006',
 supplier:index%2?'0000600007 华东鲜食供应链管理有限公司':'0000600006 内蒙古伊利实业集团股份有限公司'}));
Object.assign(scenarios.supplier,{
 selectedTitle:'已选供应商',display:row=>row.key+' '+row.name,
 filters:[byCodeName('编码或名称'),{key:'buyer',label:'采购员',select:true},{key:'status',label:'状态',select:true}],
 fields:[['sequence','序号'],['key','供应商编码'],['name','供应商名称'],['status','状态'],['purchaser','采购商'],['buyer','采购员'],['cooperation','合作方式']],
});
mapRows(scenarios.supplier,(row,index)=>({sequence:index+1,status:index===2?'暂停合作':'正常合作',
 purchaser:row.name,buyer:index===2?'3301 陈晓':'3324 李万伟',cooperation:index===2?'代销型':'经销型'}));
Object.assign(scenarios.user,{
 categoryTitle:'全部用户',selectedTitle:'已选用户',display:row=>row.key+' '+row.name,
 filters:[{...byCodeName('','请输入工号或姓名')}],
 fields:[['sequence','序号'],['key','工号'],['name','姓名'],['gender','性别'],['userType','用户类别'],['company','所属公司'],['userCategory','所属类别']],
});
mapRows(scenarios.user,(_,index)=>({sequence:index+1,gender:index%2?'女':'男',userType:'正式员工',
 company:'浙江同驰软件科技有限公司',userCategory:'0301后勤'}));

const codeName=row=>row.key+' '+row.name;
Object.assign(scenarios.department,{single:false,treeHierarchy:true,root:'0 全部',selectedTitle:'已选部门',
 treePlaceholder:'请输入关键字搜索',display:codeName,rows:[
  {key:'00',name:'总经办'},{key:'01',name:'渠道中心'},{key:'02',name:'前台中心'},
  {key:'0201',name:'建店部',parent:'02'},{key:'0204',name:'运营部',parent:'02'},
  {key:'020402',name:'华东运营部',parent:'0204'},
 ]});
Object.assign(scenarios.position,{treeHierarchy:true,hideRoot:true,selectedTitle:'已选职位',
 treePlaceholder:'请输入关键字搜索',display:codeName,secondary:row=>row.organizationPath,rows:[
  {key:'00',name:'总经办',folder:true},{key:'246',name:'总经理',parent:'00',organizationPath:'总经办'},
  {key:'01',name:'渠道中心',folder:true},{key:'050',name:'渠道中心总监',parent:'01',organizationPath:'渠道中心'},
  {key:'0101',name:'左邻右舍',parent:'01',folder:true},
  {key:'106',name:'区域承揽商',parent:'0101',organizationPath:'渠道中心-左邻右舍'},
  {key:'063',name:'督导',parent:'0101',organizationPath:'渠道中心-左邻右舍'},
 ]});
Object.assign(scenarios.permission,{width:880,hideRoot:true,selectedTitle:'已选权限点',secondary:row=>row.key,
 treePlaceholder:'请输入权限点名称或编码',
 rows:['查看数据字典','新增/编辑数据字典','导出数据字典','查看权限点','删除权限点','关联权限'].map((name,i)=>({key:'eiam:gen:'+String(i+1).padStart(3,'0'),name}))});
Object.assign(scenarios.region,{treeHierarchy:true,cascade:true,root:'全选',selectedTitle:'已选区域',treePlaceholder:'请输入关键词',rows:[
 {key:'area-a',name:'左邻右舍'},{key:'area-a-1',name:'左衢南',parent:'area-a'},
 {key:'area-a-2',name:'左江山',parent:'area-a'},{key:'area-a-2-1',name:'左江山塔陈片',parent:'area-a-2'},
 {key:'area-b',name:'生活驿站'},{key:'area-b-1',name:'生江山',parent:'area-b'},
 ]});
Object.assign(scenarios.product,{
 selectedTitle:'已选商品',secondary:row=>row.sku,
 filters:[{...byCodeName('综合查询','请输入'),fields:['key','name','sku','spu','barcode']},
  {key:'permission',label:'隐藏无权限商品',select:true,options:['全部','隐藏']},
  {key:'excludedCategory',label:'隐藏类目商品',select:true,options:categories,multiple:true},
  {key:'lifecycle',label:'生命周期',select:true,multiple:true},
  {key:'supplier',label:'供应商'}],
 fields:[['sequence','序号'],['spu','成品spu编码'],['name','商品名称'],['sku','成品sku编码'],['spec','规格值'],['barcode','条码'],['supplier','供应商'],['lifecycle','生命周期'],['price','商品供价(元)'],['retail','建议零售价(元)']],
});
mapRows(scenarios.product,(row,i)=>({sequence:i+1,spu:String(1000001+i).padStart(8,'0'),sku:String(1030111+i).padStart(8,'0'),
 spec:'30g / 盒',barcode:String(6953957900616+i),supplier:i%2?'华东鲜食供应链管理有限公司':'浙江同驰软件科技有限公司',
 lifecycle:['导入期','成长期','成熟期'][i%3],price:'¥ 5.000',retail:'¥ 20.000',accessible:i%5!==4}));
Object.assign(scenarios.stores,{selectedTitle:'已选门店',
 scopes:[{key:'organization',label:'按组织架构'},{key:'tag',label:'按门店标签'}],
 filters:[{...byCodeName('','请输入店号或店名')}],fields:[['name','门店名称'],['grade','分类'],['status','经营状态']],
 display:codeName,showCodeInName:true,showPickedStatus:true,
});
mapRows(scenarios.stores,(_,i)=>({grade:['A+','B+','C+','A+'][i],status:['正常营业','未开业','关闭','业务暂停'][i]}));

Object.assign(scenarios.check,{
 selectedTitle:'已选检查项',secondary:row=>`${row.category} ${row.score}分`,
 filters:[{key:'title',label:'检查项标题',placeholder:'请输入',fields:['name']},{key:'category',label:'检查项分类',select:true}],
 fields:[
  ['category','检查项分类'],['name','检查项标题'],['content','检查项内容'],['score','分值'],
  ['stores','适用门店'],['optional','可选不适用'],['rectify','不合格整改'],['deadline','整改期限'],
  ['handling','违约处理'],['fineRule','违约金收取规则'],['fine','违约处理金额'],
  ['storeRewardRecovery','回收门店分类奖励'],['scaleExit','退出规模店'],['scaleRewardRecovery','回收规模店奖励'],
  ['downgrade','不合格分类降为'],['jointRegion','连带处理区域'],['regionalFine','区域违约处理金额'],
  ['regionalRewardRecovery','回收区域分类奖励'],
 ],
});
mapRows(scenarios.check,(_,i)=>({content:i===0?'检查消防通道是否畅通':'按检查项要求核对并记录结果',score:5,
 stores:i===0?'全部门店':'A+ / B+',optional:'是',rectify:'是',deadline:'3天',
 handling:i%2?'警告':'收取违约金',fineRule:i%2?'—':'按次',fine:i%2?'—':'¥ 20.00',
 storeRewardRecovery:'—',scaleExit:'—',scaleRewardRecovery:'—',downgrade:'—',jointRegion:'—',regionalFine:'—',regionalRewardRecovery:'—',
}));
mapRows(scenarios.stores,(row,i)=>({region:['左江山','左衢南','生衢南','生江山'][i],tag:[row.grade,i%2?'商圈二':'商圈一']}));
scenarios.stores.modeFields={organization:scenarios.stores.fields,tag:[['name','门店名称'],['region','所属区域'],['status','经营状态']]};

function displayRow(scenario,row){return row?(scenario.display?.(row)??row.name):'';}
function filterMatch(row,filter,value){
 if(!value)return true;
 if(filter.key==='permission')return value!=='隐藏'||row.accessible;
 if(filter.key==='excludedCategory')return !value.includes(row.category);
 if(Array.isArray(value))return !value.length||value.includes(row[filter.key]);
 if(filter.select)return row[filter.key]===value;
 return (filter.fields||[filter.key]).some(key=>String(row[key]??'').toLowerCase().includes(value.toLowerCase().trim()));
}

export default function SelectorDemo(){
 const [kind,setKind]=useState(null);
 const [saved,setSaved]=useState({});
 return <ConfigProvider locale={zhCN} button={{autoInsertSpace:false}} theme={{token:{colorPrimary:'#3370ff'}}}>
  <main className="selector-demo"><h1>业务选择器</h1>
   <div className="selector-launchers">{Object.entries(scenarios).map(([key,scenario])=><section key={key}>
    <h2>{scenario.title}</h2>
    <p>{scenario.description}</p>
    <div className="selector-field">
     <Select mode="multiple" aria-label={scenario.leafOnly?'选择类目（仅三级）':scenario.title} open={false} showSearch={false} suffixIcon={null} placeholder="请选择"
      options={scenario.rows.map(row=>({value:row.key,label:displayRow(scenario,row)}))}
      value={(saved[key]||[]).map(row=>row.key)} maxTagCount="responsive" maxTagTextLength={18}
      maxTagPlaceholder={omitted=><Tooltip title={<div className="selector-overflow-tags">
       {omitted.map(({value})=><Tag key={value}>{displayRow(scenario,scenario.rows.find(row=>row.key===value))}</Tag>)}
      </div>}><span tabIndex={0}>+{omitted.length}</span></Tooltip>}
      onOpenChange={open=>{if(open)setKind(key)}}
      onDeselect={value=>setSaved(current=>({...current,[key]:current[key].filter(row=>row.key!==value)}))}/>
     <Button type="text" className="selector-field-trigger" aria-label={'打开'+scenario.title+(scenario.leafOnly?'（仅三级）':'')} icon={<img src="EllipsisOutlined.svg" width="16" height="16" alt=""/>} onClick={()=>setKind(key)}/>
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
 const scenario=scenarios[kind];
 const {title,width,rows,result,categoryTree,single,root,scopes,categoryTitle,scopeLabel,selectedTitle,pickedWidth=220,categoryWidth=260}=scenario;
 const [picked,setPicked]=useState(initial.map(row=>row.key));
 const [query,setQuery]=useState('');
 const [queryForm]=Form.useForm();
 const [submitted,setSubmitted]=useState({});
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
 const filters=scenario.filters||[byCodeName('名称／编码','请输入名称或编码')];
 const matches=rows.filter(row=>(scope==='全部'||(Array.isArray(row[scopeMode])?row[scopeMode].includes(scope):row[scopeMode]===scope))&&
  (result==='tree'?(row.name+row.key).toLowerCase().includes(query.trim().toLowerCase()):
    filters.every(filter=>filterMatch(row,filter,submitted[filter.key]))));
 const scopeNames=[...new Set(rows.flatMap(row=>row[scopeMode]||[]))];
 const pageSize=50;
 const paginated=matches.length>pageSize;
 const tableRows=paginated?matches.slice((page-1)*pageSize,page*pageSize):matches;
 const tableFields=scenario.modeFields?.[scopeMode]||scenario.fields;
 const renderName=row=><>{scenario.treeHierarchy||scenario.showCodeInName?displayRow(scenario,row):row.name}{row.disabled&&<Tag className="selector-status-tag">已停用</Tag>}</>;
 const treeLeaves=matches.map(row=>({key:row.key,title:kind==='permission'?<span className="selector-permission-label">{row.name}<small>{row.key}</small></span>:renderName(row),disabled:row.disabled}));
 const categoryKeys=new Set(matches.map(row=>row.key));
 if(scenario.treeHierarchy&&query.trim()){
  for(const row of [...rows].reverse())if(categoryKeys.has(row.key)&&row.parent)categoryKeys.add(row.parent);
 }
 function categoryNodes(parent){
  return rows.filter(row=>row.parent===parent&&categoryKeys.has(row.key)).map(row=>({
   key:row.key,title:renderName(row),disableCheckbox:row.folder||(scenario.leafOnly&&row.level!==3),
   children:categoryNodes(row.key),
  }));
 }
 const candidateTree=scenario.treeHierarchy?categoryNodes(undefined):single?[...new Set(matches.map(row=>row.group))].map(group=>({
   key:group,title:group,selectable:false,children:treeLeaves.filter(leaf=>matches.some(row=>row.key===leaf.key&&row.group===group))
 })):treeLeaves;
 function requestExit(destination=null){
  const changed=picked.length!==initial.length||initial.some(row=>!picked.includes(row.key));
  if(changed)setPendingExit({destination});
  else navigate(destination);
 }
 const switchOptions=Object.entries(scenarios).filter(([key])=>key!==kind)
  .map(([key,scenario])=>({key,label:scenario.title+(scenario.leafOnly?'（仅三级）':'')}));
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
     treeData={kind==='stores'&&scopeMode==='tag'?
       [{key:'store-class',title:'门店分类',selectable:false,children:scopeNames.filter(name=>!name.startsWith('商圈')).map(name=>({key:name,title:name}))},
        {key:'business-district',title:'门店商圈',selectable:false,children:scopeNames.filter(name=>name.startsWith('商圈')).map(name=>({key:name,title:name}))}]:
       [{title:categoryTitle||(scopes?'全部门店':'全部类目'),key:'全部',children:scopeNames.map(name=>({key:name,title:name}))}]}/></aside>}
    <section className="selector-results">
     {result==='tree'?<Input allowClear suffix={<SearchOutlined/>} placeholder={scenario.treePlaceholder||(scenario.treeHierarchy?'请输入编码或名称':'请输入名称或编码')} value={query} onChange={event=>{setQuery(event.target.value);setPage(1)}}/>:
       <>
        {categoryTree&&<Button className="selector-category-trigger" aria-controls="selector-categories"
          aria-expanded={categoriesOpen} onClick={()=>setCategoriesOpen(open=>!open)}>分类</Button>}
        <QueryForm form={queryForm} name={`selector-${kind}`} fields={filters.map(filter=>({
          key:filter.key,label:filter.label||undefined,render:()=>filter.select?
            <Select aria-label={filter.label} allowClear placeholder="请选择" mode={filter.multiple?'multiple':undefined}
              options={(filter.options||[...new Set(rows.map(row=>row[filter.key]).filter(Boolean))]).map(value=>({value}))}/>:
            <Input aria-label={filter.label||filter.placeholder} allowClear placeholder={filter.placeholder||'请输入'+filter.label}/>,
         }))} onQuery={values=>{setSubmitted(values);setPage(1)}} onReset={()=>{setSubmitted({});setPage(1)}}/>
       </>}
     {result==='tree'?<div className="selector-tree">{matches.length?<Tree blockNode checkable={!single} checkStrictly={scenario.treeHierarchy&&!scenario.cascade} selectable={!!single} defaultExpandAll checkedKeys={picked} selectedKeys={picked}
       onSelect={keys=>{if(single)setPicked(keys)}}
       onCheck={keys=>setPicked(current=>[...current.filter(key=>!matches.some(row=>row.key===key)),...(Array.isArray(keys)?keys:keys.checked).filter(key=>key!=='all'&&(!scenario.leafOnly||rows.some(row=>row.key===key&&row.level===3)))])}
       treeData={scenario.hideRoot?candidateTree:[{key:'all',title:root||(scenario.treeHierarchy?'全部':'全部类目'),disableCheckbox:scenario.treeHierarchy&&!scenario.cascade,selectable:false,children:candidateTree}]}/>:<SelectorEmpty search={!!query.trim()}/>}</div>:
      <><div className={'selector-table-scroll'+(!matches.length?' is-empty':'')}><Table size="small" rowKey="key" dataSource={tableRows}
       locale={{emptyText:<SelectorEmpty search={Object.values(submitted).some(Boolean)||scope!=='全部'}/>}}
       scroll={tableFields?{x:'max-content'}:undefined}
       columns={tableFields?tableFields.map(([dataIndex,title])=>({title,dataIndex,render:dataIndex==='name'?(_,row)=>renderName(row):dataIndex==='logo'?(value,row)=><img className="selector-brand-logo" src={value} alt={row.name+'品牌标志'}/>:scenario.showPickedStatus&&dataIndex==='status'?value=><Tag>{value}</Tag>:undefined})):[{title:'编码',dataIndex:'key'},{title:'名称',dataIndex:'name',render:(_,row)=>renderName(row)},...(categoryTree?[{title:scopeLabel||(scopes?'当前分组':'类目'),dataIndex:scopeMode}]:[])]}
       rowSelection={{selectedRowKeys:picked,preserveSelectedRowKeys:true,getCheckboxProps:row=>({disabled:row.disabled}),onChange:setPicked}}
       pagination={false}/></div>
      {paginated&&<ListPagination className="selector-pagination" current={page} pageSize={pageSize} total={matches.length} onChange={setPage} showSizeChanger={false}/>}</>}
    </section>
    <aside className="selector-picked" aria-label="已选"><header><strong>{selectedTitle||'已选'}（{chosen.length}）</strong><ConfirmBubble title="确定要清空吗？" placement="top" okText="确认" cancelText="取消"
      icon={<ExclamationCircleFilled style={{color:'#f28830'}}/>} disabled={!chosen.length} onConfirm={()=>setPicked([])}>
      <Button type="link" disabled={!chosen.length}>清空</Button>
     </ConfirmBubble></header>
     <div className="selector-picked-body">
      {chosen.some(row=>invalidKeys.includes(row.key))&&<p role="status">请移除失效项后再次确认。</p>}
      {chosen.length?chosen.map(row=><div className="selector-chip" key={row.key}><span>{displayRow(scenario,row)}{scenario.secondary?.(row)&&<small className="selector-picked-meta">{scenario.secondary(row)}</small>}{scenario.showPickedStatus&&<Tag>{row.status}</Tag>}{invalidKeys.includes(row.key)&&<Tag color="error">已失效，请移除</Tag>}</span><Button type="text" aria-label={'移除 '+row.name} icon={<CloseCircleOutlined/>} onClick={()=>setPicked(picked.filter(key=>key!==row.key))}/></div>):
      <SelectorEmpty selected/>}</div>
    </aside>
   </div>
  </Modal>
  {pendingExit&&<UnsavedConfirm onCancel={()=>setPendingExit(null)}
   onDiscard={()=>navigate(pendingExit.destination)} onSave={()=>validateAndCommit(pendingExit.destination)}/>}
 </>;
}
