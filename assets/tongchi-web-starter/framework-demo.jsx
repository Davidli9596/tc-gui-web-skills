import ListPagination from './list-pagination';
import {businessApps} from './business-apps';
import frameworkLogo from './eos-header-logo.svg';
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {Button,ConfigProvider,DatePicker,Dropdown,Empty,Form,Input,Menu,Modal,Popover,Select,Switch,Table,Tabs,Tag,Tooltip,Tree} from 'antd';
import Drawer from './shared-drawer';
import ContentTree from './content-tree';
import DownloadCenter,{useExportDownloads} from './download-center';
import {AppstoreFilled,BellFilled,CalendarOutlined,CarryOutFilled,CloseOutlined,DatabaseOutlined,DollarOutlined,DownloadOutlined,DownOutlined,ExclamationCircleFilled,FileTextOutlined,FolderOutlined,InboxOutlined,LogoutOutlined,NotificationOutlined,ReloadOutlined,RightOutlined,MenuFoldOutlined,MenuUnfoldOutlined,MoreOutlined,SearchOutlined,StarFilled,StarOutlined,SkinOutlined,TruckOutlined,UnorderedListOutlined,UserOutlined} from '@ant-design/icons';
import InspectionPlans from './inspection-plans';
import DateField from './date-field';
import zhCN from 'antd/locale/zh_CN';
import SystemTabs from './system-tabs';
import {ListToolbar} from './table-tools';
import {QueryButtons} from './query-form';

const workbenchEntry=document.querySelector('#frameworkDemo')?.dataset.entry==='workbench';
const messageCategories=['全部','未读','系统通知','安全告警','业务消息',...(workbenchEntry?['门店管理','商品相关','仓储相关','系统工具','投诉相关','意见建议']:[])];
const taskCategories=['待处理','已处理','我发起','抄送我'];
const previewDate=workbenchEntry?'2026-12-22':'2025-02-17';
const previewTime=previewDate+' 15:22:59';
const previewSender=workbenchEntry?'2688 韩雪':'示例用户';
const withMetadata=entry=>({sender:previewSender,date:previewTime,...entry});
const matchesCategory=(entry,label)=>label==='全部'||(label==='未读'?entry.unread:entry.type===label);
const recordMetadata=(entry,isMessage)=>`${isMessage?'发布人':'发起人'}：${entry.sender}　${isMessage?'发布时间':'发起时间'}：${entry.date}`;
const messageColors={'安全告警':'red','系统通知':'blue','业务消息':'orange'};
const messagePreview=[
 ...(workbenchEntry?[{type:'门店管理',title:'华东区域门店叫货安排及节假日配送时间调整通知，请各门店负责人核对本周计划',summary:'请按调整后的时段确认叫货计划。',sender:'华东区域门店运营支持中心负责人 陈晓',date:'2026-12-22 08:17:03',unread:true},
 {type:'商品相关',title:'生鲜商品资料、类目归属及商品规格变更审核提醒',summary:'请核对商品信息。',unread:true},
 {type:'仓储相关',title:'仓储配送异常及跨区域补货任务通知',summary:'请核对配送安排。',unread:true},
 {type:'系统工具',title:'系统维护通知：审批中心及任务联动升级安排',summary:'升级期间请关注任务状态。',sender:'2688 韩雪',date:'2026-12-22 09:32:03',unread:true},
 {type:'投诉相关',title:'门店客户投诉处理进度提醒',summary:'请跟进处理结果。',unread:false},
 {type:'意见建议',title:'业务流程优化建议收集',summary:'请提交建议。',unread:false}]:[]),
 {type:'安全告警',title:'价格审批权限即将到期',summary:'请核对授权范围并更新相关审批权限。',unread:true},
 {type:'系统通知',title:'系统升级通知，请注意查收',summary:'升级期间部分业务入口将暂停服务，请提前完成处理。',details:['优化菜单检索和系统内导航。','更新任务处理与通知查询体验。','升级结束后可刷新页面并继续办理。'],unread:true},
 {type:'业务消息',system:'PIM',title:'商品资料审核提醒',summary:'有一批商品资料等待审核，请核对商品状态。',unread:true},
 {type:'业务消息',system:'CRM',title:'督导通知',summary:'督导记录已更新，请查看相关门店的跟进进度。',unread:true}
].map((entry,index)=>withMetadata({...entry,id:'MSG-'+(index+1)}));
const taskPreview=[
 ...(workbenchEntry?[{type:'待处理',system:'EOS',title:'蜀海供应链（上海）有限公司采购合同审批及供应商资质变更审核申请，请负责人核对附件与审批事项',summary:'采购审批待处理。',sender:'2688 韩雪',date:'2026-12-22 09:19:09',unread:true}]:[]),
 {type:'待处理',system:'CRM',title:'调价申请待审核',summary:'请核对供价方案及计划生效时间。',unread:true},
 {type:'待处理',system:'PIM',title:'商品资料待复核',summary:'请查看商品属性和附件是否完整。',unread:true},
 ...(workbenchEntry?[{type:'待处理',system:'TMS',title:'配送异常待复核',summary:'请核对配送异常记录。',unread:true}]:[]),
 {type:'已处理',title:'商品信息变更已审核',summary:'审核结果已发回申请人。'},
 {type:'我发起',title:'供价方案变更申请',summary:'申请已提交，等待审批。'},
 {type:'抄送我',title:'线路维护结果通知',summary:'线路维护结果已同步给相关人员。'}
,...(workbenchEntry?[
  {type:'待处理',system:'PIM',title:'新品上架申请待审核',summary:'请核对商品上架范围。',unread:true},
  {type:'待处理',system:'CRM',title:'门店促销方案待审核',summary:'请核对促销活动时间。',unread:true}
 ]:[])
].map((entry,index)=>withMetadata({system:'PIM',...entry,id:'EOS-250217-00'+(index+1)}));

function HeaderPreview({kind,onViewAll,messages}){
 const isMessage=kind==='messages';
 const categories=isMessage?messageCategories:taskCategories;
 const [category,setCategory]=useState(categories[0]);
 const entries=isMessage?messages:taskPreview;
 const rows=entries.filter(entry=>matchesCategory(entry,category));
 const count=label=>entries.filter(entry=>matchesCategory(entry,label)).length;
 return <section className="frame-header-preview" aria-label={isMessage?'消息预览':'待办预览'}>
   <div className="frame-preview-main">
     <div className="frame-preview-filters" role="group" aria-label="类别">
       {categories.map(label=><Button type="text" key={label} aria-pressed={category===label} onClick={()=>setCategory(label)}>
         {label}{['未读','安全告警','待处理','抄送我'].includes(label)&&<span className="frame-preview-count">{count(label)}</span>}
       </Button>)}
     </div>
     <div className="frame-preview-items">
       {rows.map(entry=><article key={entry.id} data-record-id={entry.id}>
         <div className="frame-preview-heading">
          {isMessage&&<Tag color={messageColors[entry.type]}>{entry.type}</Tag>}
          {entry.system&&<Tag color={entry.system==='PIM'?'orange':'blue'}>{entry.system}</Tag>}
          <strong>{entry.title}</strong>
          <span className={'frame-preview-dot'+(entry.unread?' unread':'')} aria-label={entry.unread?'未读':'已读'}/>
         </div>
         <p>{entry.summary}</p>
         <small>{recordMetadata(entry,isMessage)}</small>
       </article>)}
     </div>
   </div>
   <footer><Button type="link" onClick={()=>onViewAll(kind,category)}>查看全部 <RightOutlined/></Button></footer>
 </section>;
}

const inspectionEntry=location.pathname.endsWith('/skill-check.html');
const appKey=document.querySelector('#frameworkDemo')?.dataset.app;
if(appKey!==undefined&&!Object.hasOwn(businessApps,appKey))throw Error('业务未注册 '+appKey);
const app=businessApps[appKey];
const storageScope=(app?.system||'eos')+':'+(appKey==='eiam'?(sessionStorage.getItem('tc:eiam:role')||'演示管理员'):'demo');
const hintsKey='tc-tab-hints:'+storageScope;
const demoSystems={
 eos:{name:'EOS 同驰云枢',short:'EOS',groups:[
  {key:'workbench',label:'工作台',icon:<DatabaseOutlined/>},
  {key:'task',label:'任务中心',icon:<UnorderedListOutlined/>,children:[{key:'task-list',label:'任务列表'},{key:'supervision',label:'任务监管'}]},
  {key:'message',label:'消息中心',icon:<NotificationOutlined/>,children:[{key:'message-list',label:'消息列表'},{key:'message-template',label:'消息模板'},{key:'message-publish',label:'消息发布'},{key:'message-manage',label:'消息管理'}]},
  {key:'profile',label:'个人中心',icon:<UserOutlined/>}
 ]},
 pim:{name:'PIM 商品中台',short:'PIM',groups:[
  {key:'products',label:'成品库',icon:<InboxOutlined/>,children:[{key:'catalogue',label:'成品库列表'},{key:'change',label:'商品信息变更轨迹查询'}]},
  {key:'pricing',label:'价格管理',icon:<DollarOutlined/>,children:[{key:'price',label:'供价方案'},{key:'adjust',label:'调价申请单'},{key:'reference-price',label:'第三方参考价设置单'}]}
 ]},
 tms:{name:'TMS 运输管理',short:'TMS',groups:[
  {key:'base',label:'基础信息',icon:<FolderOutlined/>,children:[{key:'routing',label:'线路管理',children:[{key:'routes',label:'线路信息维护'},{key:'sites',label:'线路网点维护'}]}]},
  {key:'delivery',label:'配送管理',icon:<TruckOutlined/>,children:[{key:'shipments',label:'运单列表'},{key:'orders',label:'承运订单'},{key:'dispatch',label:'运输调度'},...(inspectionEntry?[{key:'inspection',label:'门店巡检方案'}]:[])]}
 ]}
};
const fromEiam=workbenchEntry&&new URLSearchParams(location.search).get('from')==='eiam';
const systems=fromEiam?{eos:demoSystems.eos}:app?{[app.system]:app}:demoSystems;
function leaves(items,path=[]){
 return items.flatMap(item=>item.children?leaves(item.children,[...path,item.key]):[path.length?{...item,path}:{...item,path:[]}]);
}
const menuPages=Object.fromEntries(Object.entries(systems).map(([code,item])=>[code,leaves(item.groups)]));
const allPages=Object.entries(menuPages).flatMap(([code,pages])=>pages.map(page=>({...page,system:code,key:code+':'+page.key,label:page.label})));
const byKey=key=>allPages.find(page=>page.key===key);
const demoMenuInformation={
 'pim:reference-price':{code:'223232',description:'维护并查询商品的第三方参考价格。'},
 'pim:price':{code:'223233',description:'查看和维护商品供价方案。'},
 'eos:workbench':{code:'223234',description:'从工作台访问常用业务应用。'},
 'eos:task-list':{code:'223235',description:'查看待处理、已处理、我发起和抄送我的任务。'},
 'eos:message-list':{code:'223236',description:'按分类、关键词和日期查找消息，查看通知详情。'},
 'eos:profile':{code:'223237',description:'查看个人账户信息和偏好设置。'},
 'eos:message-template':{code:'223238',description:'查看和维护消息模板。'},
 'eos:message-publish':{code:'223239',description:'配置发布内容、接收范围和发布时间。'},
 'eos:message-manage':{code:'223240',description:'查看和管理已发布的消息。'}
};
const demoSearchFields=['name','system','code'];
const initial=fromEiam?[{...byKey('eos:workbench'),title:'工作台',fixed:true}]:app?[]:['pim:reference-price','pim:price','eos:workbench','eos:task-list'].map(key=>({...byKey(key),title:byKey(key).label,fixed:key==='pim:reference-price'}));
const requestedRoute=new URLSearchParams(location.search).get('route');
const appRoute=app&&byKey(app.system+':'+(requestedRoute&&Object.hasOwn(app.pages,requestedRoute)?requestedRoute:app.defaultRoute));
const initialState=appRoute?{tabs:[{...appRoute,title:appRoute.label}],active:appRoute.key,recent:[appRoute.key]}:{tabs:initial,active:workbenchEntry?'eos:workbench':'eos:task-list',recent:workbenchEntry?['eos:workbench','eos:task-list','pim:price','pim:reference-price']:['eos:task-list','eos:workbench','pim:price','pim:reference-price']};
const entryParams=new URLSearchParams(location.search);
const shipmentEntry=entryParams.get('page')==='shipments';
const shipmentContentParams=new URLSearchParams({embedded:'1'});
for(const key of ['layout','tools']){
 const value=entryParams.get(key);
 if(value)shipmentContentParams.set(key,value);
}
const shipmentPage=byKey('tms:shipments');
const entryPage=inspectionEntry?byKey('tms:inspection'):shipmentPage;

const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};

function useWindowWidth(){
 const [width,setWidth]=useState(()=>window.innerWidth);
 useEffect(()=>{const update=()=>setWidth(window.innerWidth);window.addEventListener('resize',update);return ()=>window.removeEventListener('resize',update)},[]);
 return width;
}
export default function FrameworkDemo({OverlayHost}){
 const [workspaceVersion,setWorkspaceVersion]=useState(0);
 const downloads=useExportDownloads({scope:storageScope,system:app?.name||"EOS 同驰云枢",
   failFirstExport:entryParams.get('exportDemo')==='failure',
   validityMs:entryParams.get('exportDemo')==='expiry'?5000:30*86400000
 });
 function resetWorkspace(){
   write('tc-eos-expanded',null);
   write('tc-eos-width',250);
   write('tc-eos-theme','white');
   write(hintsKey,false);
   setWorkspaceVersion(version=>version+1);
 }
 return <ConfigProvider getPopupContainer={()=>document.fullscreenElement||document.body} locale={zhCN} button={{autoInsertSpace:false}}
   theme={{token:{colorPrimary:'#3370ff',borderRadius:4,controlHeight:32},components:{Menu:{itemHeight:40,itemMarginInline:4,itemBorderRadius:4,itemSelectedBg:'#f0f7ff'}}}}><Framework key={workspaceVersion} onReset={resetWorkspace} openShipments={!app&&workspaceVersion===0&&(shipmentEntry||inspectionEntry)} downloads={downloads} OverlayHost={OverlayHost}/></ConfigProvider>
}
function Framework({onReset,openShipments,downloads,OverlayHost}){
 const width=useWindowWidth(),mobile=width<768;
 const [pref,setPref]=useState(()=>read('tc-eos-expanded',null));
 const [sidebarWidth,setSidebarWidth]=useState(()=>Math.max(200,Math.min(260,read('tc-eos-width',250))));
 const [mobileOpen,setMobileOpen]=useState(false);
 const [state,setState]=useState(()=>openShipments?{tabs:[...initial,{...entryPage,title:entryPage.label}],active:entryPage.key,recent:[entryPage.key,...initialState.recent]}:initialState);
 const [menuOpen,setMenuOpen]=useState(false);
 const [landing,setLanding]=useState({});
 const [readMessages,setReadMessages]=useState([]);
 const messages=messagePreview.map(entry=>({...entry,unread:entry.unread&&!readMessages.includes(entry.id)}));
 function markMessages(entries){
   setReadMessages(current=>[...new Set([...current,...entries.map(entry=>entry.id)])]);
 }

 const menuCloseTimer=useRef(null),menuOpener=useRef(null);
 function cancelMenuClose(){clearTimeout(menuCloseTimer.current);}
 function openMenu(event){
   cancelMenuClose();
   menuOpener.current=event.currentTarget;
   setHeaderPanel(null);
   setMenuOpen(true);
 }
 function scheduleMenuClose(event){
   if(event.pointerType==='touch')return;
   cancelMenuClose();
   menuCloseTimer.current=setTimeout(()=>setMenuOpen(false),220);
 }
 useEffect(()=>()=>clearTimeout(menuCloseTimer.current),[]);
 const [openKeys,setOpenKeys]=useState(appRoute?{[app.system]:appRoute.path}:{eos:['task'],...(inspectionEntry?{tms:['delivery']}: {})});
 const [flyout,setFlyout]=useState([]);
 const [tool,setTool]=useState(null);
 const shipmentFrame=useRef(null);
 const exportRows=useRef(downloads.exportShipments);
 exportRows.current=downloads.exportShipments;
 useEffect(()=>{
  function handleExport(event){
   if(event.source!==shipmentFrame.current?.contentWindow||event.data?.type!=='shipment-export'||!Array.isArray(event.data.rows))return;
   setTool('下载中心');
   exportRows.current(event.data.rows);
  }
  window.addEventListener('message',handleExport);
  return ()=>window.removeEventListener('message',handleExport);
 },[]);
 const [headerPanel,setHeaderPanel]=useState(null);
 const favoritesButton=useRef(null),favoritesPanel=useRef(null);
 const favoritesCloseTimer=useRef(null);
 function cancelFavoritesClose(){clearTimeout(favoritesCloseTimer.current);}
 function openFavorites(){
   cancelFavoritesClose();
   setMenuOpen(false);
   setHeaderPanel('favorites');
 }
 function scheduleFavoritesClose(event){
   if(event.pointerType==='touch')return;
   cancelFavoritesClose();
   favoritesCloseTimer.current=setTimeout(()=>{
     setHeaderPanel(current=>current==='favorites'?null:current);
   },220);
 }
 useEffect(()=>()=>clearTimeout(favoritesCloseTimer.current),[]);
 useEffect(()=>{
   if(headerPanel!=='favorites')return;
   function closeOutside(event){
     if(!favoritesPanel.current?.contains(event.target)&&!favoritesButton.current?.contains(event.target))setHeaderPanel(null);
   }
   document.addEventListener('pointerdown',closeOutside);
   return ()=>document.removeEventListener('pointerdown',closeOutside);
 },[headerPanel]);
 const [tabHints,setTabHints]=useState(()=>read(hintsKey,false));
 const [theme,setTheme]=useState(()=>read('tc-eos-theme','white'));
 const [logoutOpen,setLogoutOpen]=useState(false);
 const [resetOpen,setResetOpen]=useState(false);
 const [signedOut,setSignedOut]=useState(false);
 const [visits,setVisits]=useState(initialState.recent);
 const [favorites,setFavorites]=useState(()=>read('tc-eos-favorites',[]));
 const content=useRef(null);
 const expanded=mobile?false:pref===null?width>=1280:pref;
 const iconSidebar=!mobile&&!expanded;
 const {tabs,active}=state;
 const activePage=byKey(active)||byKey(tabs.find(tab=>tab.key===active)?.parentKey),system=activePage?.system||Object.keys(systems)[0];
 const activeMenu=activePage?.key.split(':')[1];
 function choose(key){
   if(fromEiam&&key==='eiam:users'){location.assign('index.html');return;}
   if(app?.workbench && key==='eos:workbench'){location.assign(app.workbench);return;}
   const existing=tabs.find(tab=>tab.key===key);
   if(existing?.parentKey){setState(old=>({...old,active:key,recent:[key,...old.recent.filter(id=>id!==key)]}));return;}
   const page=byKey(key);
   if(!page||(!tabs.some(tab=>tab.key===key)&&tabs.length>=100))return;
   setVisits(old=>[key,...old.filter(id=>id!==key)]);
   setState(old=>{
     if(!old.tabs.some(tab=>tab.key===key)&&old.tabs.length>=100)return old;
     return {tabs:old.tabs.some(tab=>tab.key===key)?old.tabs:[...old.tabs,{...page,title:page.label}],
       active:key,recent:[key,...old.recent.filter(id=>id!==key)]};
   });
   setOpenKeys(current=>({...current,[page.system]:[...new Set([...(current[page.system]||[]),...page.path])]}));setFlyout([]);setMenuOpen(false);setMobileOpen(false);setTool(null);
 }
 function openCenter(kind,category){
   const key=kind==='tasks'?'eos:task-list':'eos:message-list';
   setLanding(current=>({...current,[key]:{category}}));
   setHeaderPanel(null);
   choose(key);
 }
 function openWorkspaceTab(parentKey,page){
   const key=parentKey+':'+page.key;
   setState(old=>{
     const exists=old.tabs.some(tab=>tab.key===key);
     if(!exists&&old.tabs.length>=100)return old;
     const tab={key,parentKey,title:page.title,page};
     return {tabs:exists?old.tabs:[...old.tabs,tab],active:key,recent:[key,...old.recent.filter(id=>id!==key)]};
   });
 }
 const tabCloseGuards=useRef(new Map());
 async function closeMany(keys){
   for(const key of keys){
     if(tabs.find(tab=>tab.key===key)?.fixed)continue;
     const guard=tabCloseGuards.current.get(key);
     if(guard&&!(await guard()))return;
   }
   setState(old=>{
     const remove=new Set(keys.filter(key=>!old.tabs.find(tab=>tab.key===key)?.fixed));
     const tabs=old.tabs.filter(tab=>!remove.has(tab.key)),recent=old.recent.filter(key=>!remove.has(key));
     const parent=old.tabs.find(tab=>tab.key===old.active)?.parentKey;
     const active=remove.has(old.active)?(tabs.some(tab=>tab.key===parent)?parent:recent[0]||tabs[0]?.key||''):old.active;
     if(active&&active!==old.active)requestAnimationFrame(()=>document.querySelector('[data-system-tab="'+CSS.escape(active)+'"]')?.focus());
     return {tabs,recent,active};
   });
 }
 function toggle(){
   if(mobile){setMobileOpen(true);return;}
   setFlyout([]);setPref(!expanded);write('tc-eos-expanded',!expanded);
 }
 function reorderTabs(from,to){
   setState(old=>{
     const tabs=[...old.tabs],fromIndex=tabs.findIndex(tab=>tab.key===from),toIndex=tabs.findIndex(tab=>tab.key===to);
     if(fromIndex<0||toIndex<0||fromIndex===toIndex)return old;
     const [moved]=tabs.splice(fromIndex,1);tabs.splice(toIndex,0,moved);return {...old,tabs};
   });
 }
 function resize(event){
   if(event.type==='keydown'){
     const step=event.key==='ArrowLeft'?-4:event.key==='ArrowRight'?4:0;if(!step)return;event.preventDefault();
     const next=Math.max(200,Math.min(260,sidebarWidth+step));setSidebarWidth(next);write('tc-eos-width',next);return;
   }
   const start=event.clientX,base=sidebarWidth,el=event.currentTarget;el.setPointerCapture(event.pointerId);
   let next=base;
   const update=e=>{next=Math.max(200,Math.min(260,base+e.clientX-start));setSidebarWidth(next);};
   const finish=()=>{write('tc-eos-width',next);el.removeEventListener('pointermove',update);el.removeEventListener('pointerup',finish);el.removeEventListener('pointercancel',finish);};
   el.addEventListener('pointermove',update);el.addEventListener('pointerup',finish);el.addEventListener('pointercancel',finish);
 }
 function favorite(key){
   setFavorites(old=>{const next=old.includes(key)?old.filter(item=>item!==key):[...old,key];write('tc-eos-favorites',next);return next;});
 }
 async function fullscreen(){
   if(document.fullscreenElement){await document.exitFullscreen();return;}
   if(content.current.classList.contains('frame-content-expanded')){content.current.classList.remove('frame-content-expanded');return;}
   try{await content.current.requestFullscreen();}catch{content.current.classList.add('frame-content-expanded');}
 }
 function contextItems(tab){
   const i=tabs.findIndex(item=>item.key===tab.key);
   return [{key:'full',label:'内容全屏'},{key:'refresh',label:'刷新当前'},
     {key:'others',label:'关闭其他',disabled:!tabs.some(item=>item.key!==tab.key&&!item.fixed)},
     {key:'left',label:'关闭左侧',disabled:!tabs.slice(0,i).some(item=>!item.fixed)},
     {key:'right',label:'关闭右侧',disabled:!tabs.slice(i+1).some(item=>!item.fixed)},
     {key:'favorite',label:favorites.includes(tab.key)?'取消收藏':'加入收藏'}];
 }
 function context(tab,key){
   const index=tabs.findIndex(item=>item.key===tab.key);
   if(key==='left')closeMany(tabs.slice(0,index).map(item=>item.key));
   if(key==='right')closeMany(tabs.slice(index+1).map(item=>item.key));
   if(key==='others')closeMany(tabs.filter(item=>item.key!==tab.key).map(item=>item.key));
   if(key==='favorite')favorite(tab.key);
   if(key==='full'){choose(tab.key);fullscreen();}
   if(key==='refresh'){choose(tab.key);setState(old=>({...old,tabs:old.tabs.map(item=>item.key===tab.key?{...item,version:(item.version||0)+1}:item)}));}
 }
 const controls=<Menu key={system+(iconSidebar?'-icons':'-text')} mode="inline" inlineIndent={24} inlineCollapsed={iconSidebar} items={systems[system].groups}
   selectedKeys={activeMenu?[activeMenu]:[]} openKeys={iconSidebar?flyout:openKeys[system]||[]}
   onOpenChange={keys=>{
     if(iconSidebar)setFlyout(keys);
     else setOpenKeys(current=>({...current,[system]:keys}));
   }} onClick={event=>choose(system+':'+event.key)}/>;
 const favoritePages=favorites.map(byKey).filter(Boolean);
 const favoriteList=<section id="frame-favorite-list" ref={favoritesPanel} className="frame-favorite-list" aria-label="收藏菜单" onPointerEnter={cancelFavoritesClose} onPointerLeave={scheduleFavoritesClose}>
   {favoritePages.length===0&&<div className="frame-favorite-empty">
     <img src="empty-list.svg" alt=""/>
     <span role="status">暂无收藏菜单</span>
   </div>}
   {favoritePages.map(page=><div className="frame-favorite-row" key={page.key}>
     <button type="button" className="frame-favorite-link" onClick={()=>{choose(page.key);setHeaderPanel(null)}}>
       <span className="frame-favorite-name">{demoMenuInformation[page.key]?.code&&<span>{demoMenuInformation[page.key].code} </span>}{page.label}</span>
       <span className="frame-favorite-system">{systems[page.system].name}</span>
     </button>
     <Tooltip title="取消收藏"><Button className="frame-unfavorite" type="text" aria-label={'取消收藏 '+page.label} icon={<StarFilled/>} onClick={()=>{favorite(page.key);favoritesButton.current?.focus()}}/></Tooltip>
   </div>)}
 </section>;
 const userSettings=<div className="frame-user-settings" role="region" aria-label="用户设置">
   <Button type="text" onClick={()=>{choose(appKey==='eiam'?'eiam:profile':'eos:profile');setHeaderPanel(null)}}><span className="frame-setting-label"><UserOutlined/>个人中心</span></Button>
   <div className="frame-setting-row frame-theme-setting">
    <span className="frame-setting-label"><SkinOutlined/>导航主题</span>
    <div className="frame-theme-options" role="group" aria-label="导航主题">
     {[['white','经典白'],['blue','商务蓝']].map(([value,label])=><Button key={value} size="small" aria-pressed={theme===value}
      onClick={()=>{setTheme(value);write('tc-eos-theme',value)}}>{label}</Button>)}
    </div>
   </div>
   <div className="frame-setting-row"><span className="frame-setting-label"><FileTextOutlined/>标签页悬停提示</span><Switch size="small" aria-label="标签页悬停提示" checked={tabHints} onChange={value=>{setTabHints(value);write(hintsKey,value)}}/></div>
   <Button type="text" onClick={()=>{setHeaderPanel(null);setResetOpen(true)}}><span className="frame-setting-label"><ReloadOutlined/>重置工作区</span></Button>
   <Button type="text" onClick={()=>{setHeaderPanel(null);setLogoutOpen(true)}}><span className="frame-setting-label"><LogoutOutlined/>退出登录</span></Button>
 </div>;
 if(signedOut)return <div className="frame-signed-out"><Button type="primary" onClick={()=>setSignedOut(false)}>重新进入演示</Button></div>;
 return <div data-tc-system={system} className={'frame-demo eos-frame'+(theme==='blue'?' frame-business-blue':'')} onKeyDown={event=>{if(event.key==='Escape'&&headerPanel){if(headerPanel==='favorites')favoritesButton.current?.focus();setHeaderPanel(null)}}}>
  <header className="frame-top">
   {mobile&&<Button type="text" aria-label="打开全局导航" icon={<MenuUnfoldOutlined/>} onClick={toggle}/>}
   <button className="frame-brand-button" aria-label="工作台" onClick={()=>choose('eos:workbench')}><img data-tc-frame-logo src={frameworkLogo} alt=""/><strong>同驰云枢</strong></button>
   <button ref={favoritesButton} className="frame-favorites ant-btn ant-btn-text" type="button" aria-label="收藏"
    aria-expanded={headerPanel==='favorites'} aria-controls={headerPanel==='favorites'?'frame-favorite-list':undefined}
    onPointerEnter={event=>{if(event.pointerType!=='touch')openFavorites()}} onPointerLeave={scheduleFavoritesClose}
    onClick={openFavorites}>
    {favoritePages.length?<><StarFilled/><span className="frame-favorite-dot"/></>:<StarOutlined/>}
   </button>
   <strong className="frame-current-system" title={systems[system].name}>{systems[system].name}</strong>
   <Button className="frame-system-button" aria-expanded={menuOpen} onPointerEnter={event=>{if(event.pointerType!=='touch')openMenu(event)}} onPointerLeave={scheduleMenuClose} onClick={openMenu}>菜单导航 <DownOutlined/></Button>
   <div className="frame-flex"/>
   <Tooltip title="搜索" trigger={['hover','focus']} placement="bottom"><Button type="text" aria-label="全局搜索" aria-expanded={menuOpen} icon={<SearchOutlined/>} onClick={openMenu}/></Tooltip>
   <Tooltip title="工作台" trigger={['hover','focus']} placement="bottom"><Button type="text" className="frame-workbench-tool" aria-label="工作台入口" icon={<AppstoreFilled/>} onClick={()=>choose('eos:workbench')}/></Tooltip>
   {[['tasks','待办',<CarryOutFilled/>],['messages','消息',<BellFilled/>]].map(([key,label,icon])=>
    <Tooltip key={key} title={label} trigger={['hover','focus']} placement="bottom">
    <Popover trigger={['hover','click']} placement="bottomRight" arrow={false} open={headerPanel===key}
      onOpenChange={open=>{if(open)setMenuOpen(false);setHeaderPanel(current=>open?key:current===key?null:current)}}
      styles={{container:{padding:0}}} content={<HeaderPreview kind={key} onViewAll={openCenter} messages={messages}/>}>
     <Button type="text" className={key==='tasks'?'frame-task':undefined} aria-label={label} aria-expanded={headerPanel===key} icon={icon}/>
    </Popover></Tooltip>)}
   <Tooltip title="下载" trigger={['hover','focus']} placement="bottom"><Button type="text" className="frame-download" aria-label="下载" icon={<DownloadOutlined/>} onClick={()=>setTool('下载中心')}/></Tooltip>
   <Dropdown menu={{items:[{key:'task',label:'待办'},{key:'workbench',label:'工作台'},{key:'download',label:'下载'}],onClick:({key})=>{
     if(key==='task')openCenter('tasks','待处理');
     if(key==='workbench')choose('eos:workbench');
     if(key==='download')setTool('下载中心');
   }}} trigger={['click']}>
    <Button type="text" className="frame-more" aria-label="更多导航功能" icon={<MoreOutlined/>}/>
   </Dropdown>
   <Popover trigger="click" placement="bottomRight" open={headerPanel==='user'} onOpenChange={open=>setHeaderPanel(current=>open?'user':current==='user'?null:current)} content={userSettings} arrow={false}>
    <Tooltip title={headerPanel==='user'?null:'示例用户'} trigger={['hover','focus']} placement="bottom"><Button type="text" className="frame-user" aria-label="用户菜单" aria-expanded={headerPanel==='user'}><span className="frame-avatar">示</span><span className="frame-user-name">{appKey==='approval-prd'?'Admin':'示例用户'}</span></Button></Tooltip>
   </Popover>
  </header>
  {headerPanel==='favorites'&&favoriteList}
  {menuOpen&&<NavigationPanel searchFields={demoSearchFields} onPointerEnter={cancelMenuClose} onPointerLeave={scheduleMenuClose} recent={visits} clearRecent={()=>setVisits([])} removeRecent={key=>setVisits(old=>old.filter(id=>id!==key))} choose={choose} favorites={favorites} favorite={favorite} onClose={restoreFocus=>{setMenuOpen(false);if(restoreFocus)menuOpener.current?.focus()}}/>}
  <div className="frame-body">
   {!mobile&&<aside className={'frame-global'+(expanded?'':' collapsed')} aria-label="全局侧栏" style={{width:expanded?sidebarWidth:64}}>
     <div className="frame-global-menu">{controls}</div>
     <div className="frame-global-footer"><Tooltip title={expanded?'收起全局导航':'展开全局导航'}><Button type="text" aria-label={expanded?'收起全局导航':'展开全局导航'} icon={expanded?<MenuFoldOutlined/>:<MenuUnfoldOutlined/>} onClick={toggle}/></Tooltip></div>
     {expanded&&<div className="frame-resizer" role="separator" tabIndex={0} aria-label="调整全局侧栏宽度" aria-orientation="vertical"
      aria-valuemin={200} aria-valuemax={260} aria-valuenow={sidebarWidth} onPointerDown={resize} onKeyDown={resize}/>}
   </aside>}
   <main className="frame-workspace">
     <SystemTabs tabs={tabs} active={active} onActivate={choose} onClose={key=>closeMany([key])} contextItems={contextItems} onContext={context} onReorder={reorderTabs} showTitleTooltip={false} tabInformation={tabHints?tab=>appKey==='eiam'?{code:(JSON.parse(localStorage.getItem('tc:eiam:catalog')||'null')?.menus||[]).find(m=>m.system==='eiam'&&m.name===tab.title)?.code||(tab.key==='eiam:users'?'000001':undefined),description:'EIAM 身份权限 · '+tab.title}:demoMenuInformation[tab.key]||{description:'打开'+tab.title+'。'}:undefined}/>
     <div className="frame-content" ref={content}>
       {tabs.map(tab=><div key={tab.key+'-'+(tab.version||0)} className="frame-view" data-tc-route={tab.key} hidden={active!==tab.key}>
        {app?React.createElement(app.pages[(tab.parentKey||tab.key).slice(app.system.length+1)],{route:(tab.parentKey||tab.key).slice(app.system.length+1),workspacePage:tab.page,hints:tabHints,setHints:value=>{setTabHints(value);write(hintsKey,value)},openRoute:choose,openWorkspaceTab:page=>openWorkspaceTab(tab.parentKey||tab.key,page),closeWorkspaceTab:()=>closeMany([tab.key]),registerCloseGuard:guard=>{if(guard)tabCloseGuards.current.set(tab.key,guard);else tabCloseGuards.current.delete(tab.key)},onExport:(rows,spec)=>{setTool('下载中心');downloads.exportShipments(rows,{...spec,system:app.name})}}):tab.key==='eos:task-list'?<TaskList landing={landing[tab.key]}/>:tab.key==='eos:message-list'?<MessageCenter landing={landing[tab.key]} messages={messages} markMessages={markMessages}/>:tab.key==='eos:workbench'?<Workbench openCenter={openCenter} choose={choose} messages={messages}/>:tab.key==='tms:routes'?<RoutesPreview/>:tab.key==='tms:inspection'?<InspectionPlans/>:tab.key==='tms:shipments'?<iframe ref={shipmentFrame} className="frame-shipment-content" title="运单工作区" src={`tms-shipments.html?${shipmentContentParams}`}/>:<div className="frame-module"><strong>{tab.title}</strong><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="导航样板页面"/></div>}
       </div>)}
       {!active&&<div className="frame-module frame-no-route"><Button type="primary" onClick={openMenu}>打开菜单导航</Button></div>}
     </div>
   </main>
  </div>
  {mobile&&<Drawer title="全局导航" placement="left" size={240} open={mobileOpen} onClose={()=>setMobileOpen(false)} styles={{body:{padding:0}}}>{controls}</Drawer>}
  <OverlayHost shipmentFrame={shipmentFrame}/>
  <DownloadCenter open={Boolean(tool)} onClose={()=>setTool(null)} jobs={downloads.jobs} onCancelJob={downloads.cancel} onRetryExport={downloads.exportShipments}
   failFirstDownload={entryParams.get('exportDemo')==='failure'}/>
  <Modal title={<span className="plan-confirm-title"><ExclamationCircleFilled aria-hidden="true"/>重置工作区</span>} width={440} closable={false} mask={{closable:false}} open={resetOpen} okText="重置" cancelText="取消" onCancel={()=>setResetOpen(false)} onOk={onReset}>
    <div className="plan-confirm-body">将恢复初始侧栏、导航偏好、页签和最近访问菜单。收藏会保留。</div>
  </Modal>
  <Modal title="退出登录" open={logoutOpen} okText="退出登录" onCancel={()=>setLogoutOpen(false)} onOk={()=>{setLogoutOpen(false);setSignedOut(true)}}>确定退出当前演示会话吗？</Modal>
 </div>
}

function RecentMenus({recent,choose,clearRecent,removeRecent}){
 const track=useRef(null);
 const [visibleCount,setVisibleCount]=useState(recent.length);
 useLayoutEffect(()=>{
   const container=track.current;
   function measure(){
     const items=Array.from(container.children);
     const limit=items.findIndex(item=>item.offsetTop>=72);
     setVisibleCount(limit<0?items.length:limit);
   }
   measure();
   const observer=new ResizeObserver(measure);
   observer.observe(container);
   return ()=>observer.disconnect();
 },[recent]);
 return <div className="eos-menu-recent">
   <header><strong>最近访问菜单</strong>{recent.length>0&&<Button type="text" onClick={clearRecent}>清空</Button>}</header>
   <div ref={track}>{recent.map((key,index)=><span className="eos-menu-recent-item" key={key} inert={index>=visibleCount}>
      <Button onClick={()=>choose(key)}>{byKey(key)?.label}</Button>
      <Button aria-label={'移除最近访问 '+byKey(key)?.label} type="text" icon={<CloseOutlined/>} onClick={()=>removeRecent(key)}/>
   </span>)}</div>
 </div>;
}

function NavigationPanel({searchFields=['name'],recent,clearRecent,removeRecent,choose,favorites,favorite,onClose,onPointerEnter,onPointerLeave}){
 const [input,setInput]=useState(''),[query,setQuery]=useState(''),[composing,setComposing]=useState(false),[index,setIndex]=useState(0);
 const [section,setSection]=useState(Object.keys(systems)[0]);
 const pane=useRef(null),scroll=useRef(null);
 const matches=query?allPages.filter(page=>{
   const system=systems[page.system];
   const fields={name:page.label,system:system.short+' '+system.name,code:demoMenuInformation[page.key]?.code};
   return searchFields.some(field=>fields[field]?.toLowerCase().includes(query.toLowerCase()));
 }):[];
 useEffect(()=>{if(composing)return;const timer=setTimeout(()=>{setQuery(input.trim());setIndex(0);},200);return ()=>clearTimeout(timer)},[input,composing]);
 useLayoutEffect(()=>{
   const key=event=>{if(event.key==='Escape')onClose(true);};
   const outside=event=>{if(!pane.current?.contains(event.target)&&!event.target.closest('.frame-system-button,[aria-label=全局搜索]'))onClose(false);};
   document.addEventListener('keydown',key);document.addEventListener('mousedown',outside);
   return ()=>{document.removeEventListener('keydown',key);document.removeEventListener('mousedown',outside)};
 },[onClose]);
 function menuFavorite(key,label){
   const saved=favorites.includes(key),action=saved?'取消收藏':'收藏';
   return <Tooltip title={action}><Button className="eos-menu-favorite" type="text" aria-label={action+' '+label}
    aria-pressed={saved} icon={saved?<StarFilled/>:<StarOutlined/>} onClick={()=>favorite(key)}/></Tooltip>;
 }
 function menuTile(key,label,standalone=false){
   return <div className="eos-menu-tile" key={key}>
    <Button type={standalone?'link':'text'} title={label} onClick={()=>choose(key)}>{label}</Button>
    {menuFavorite(key,label)}
   </div>;
 }
 function jump(anchor){
   const container=scroll.current;
   const target=container.querySelector(`[data-menu-anchor="${anchor}"]`);
   if(!target)return;
   container.scrollTo({top:container.scrollTop+target.getBoundingClientRect().top-container.getBoundingClientRect().top,behavior:'smooth'});
   setSection(anchor);
 }
 return <section className="eos-menu-panel" aria-label="菜单导航" ref={pane} onPointerEnter={onPointerEnter} onPointerLeave={onPointerLeave}>
  <div className={'eos-menu-main'+(query&&!matches.length?' eos-menu-no-results':'')} ref={scroll}>
   <Input variant="borderless" prefix={<SearchOutlined/>} autoFocus placeholder="请输入关键词搜索" value={input}
     onCompositionStart={()=>setComposing(true)} onCompositionEnd={()=>setComposing(false)} onChange={e=>setInput(e.target.value)}
     onKeyDown={event=>{if(composing||event.nativeEvent.isComposing||!matches.length||query!==input.trim())return;if(event.key==='Enter')choose(matches[index].key);
       if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();
         const next=(index+matches.length+(event.key==='ArrowDown'?1:-1))%matches.length;
         setIndex(next);
         scroll.current.querySelectorAll('.eos-menu-search-results>div')[next]?.scrollIntoView({block:'nearest'});
       }}}/>
   {query?<div className="eos-menu-search-results">{matches.map((page,i)=><div key={page.key} className={i===index?'active':''} onMouseEnter={()=>setIndex(i)}>
      <Button type="text" onClick={()=>choose(page.key)}>{systems[page.system].short} · {page.label}{/^\d+$/.test(query)&&demoMenuInformation[page.key]?.code?' · '+demoMenuInformation[page.key].code:''}</Button>
      {menuFavorite(page.key,page.label)}
    </div>)}{!matches.length&&<section className="frame-menu-empty" role="status"><img src="no-results.svg" alt=""/><span>无搜索结果</span></section>}</div>:<>
    <RecentMenus recent={recent} choose={choose} clearRecent={clearRecent} removeRecent={removeRecent}/>
    {Object.entries(systems).map(([code,item])=><section className={section===code?'eos-menu-system is-located':'eos-menu-system'} data-system-block={code} data-menu-anchor={code} key={code}>
      <h3><Tag className="eos-menu-system-badge" color={code==='eos'?'blue':code==='pim'?'orange':'cyan'}>{item.short}</Tag>{item.name}</h3>
      {item.groups.map(group=><div className={section===code+':'+group.key?'eos-menu-category is-located':'eos-menu-category'}
        data-menu-anchor={code+':'+group.key} key={group.key}>
        {group.children?<strong>{group.label}</strong>:menuTile(code+':'+group.key,group.label,true)}
        {group.children&&<div className="eos-menu-grid">{leaves(group.children).map(page=>menuTile(code+':'+page.key,page.label))}</div>}
      </div>)}
    </section>)}
   </>}
  </div>
  {!query&&<aside className="eos-menu-index" aria-label="导航面板系统定位">{Object.entries(systems).map(([code,item])=><div key={code}>
   <Button className={section===code?'active':''} type="text" aria-current={section===code?'location':undefined} onClick={()=>jump(code)}>{item.name}</Button>
   {item.groups.map(group=><Button key={group.key} type="text" className={'eos-menu-index-group'+(section===code+':'+group.key?' active':'')}
    aria-current={section===code+':'+group.key?'location':undefined} onClick={()=>jump(code+':'+group.key)}>{group.label}</Button>)}
  </div>)}</aside>}
 </section>
}

function SystemTag({system}){
 return system?<Tag color={system==='PIM'?'orange':'blue'}>{system}</Tag>:null;
}
function MessageTag({entry}){
 return <><Tag color={messageColors[entry.type]}>{entry.type}</Tag><SystemTag system={entry.system}/></>;
}
function MessageFiles({entry}){
 if(!entry.details)return null;
 const text=[entry.title,entry.summary,...entry.details].join('\n');
 return <div className="frame-message-files"><Button icon={<FileTextOutlined/>} href={'data:text/plain;charset=utf-8,'+encodeURIComponent(text)} download="版本更新说明.txt">版本更新说明.txt <DownloadOutlined/></Button></div>;
}
function MessageCenter({landing,messages,markMessages}){
 const [category,setCategory]=useState(landing?.category||'全部'),[detail,setDetail]=useState(null);
 const [treeFilter,setTreeFilter]=useState(''),[query,setQuery]=useState(''),[dateRange,setDateRange]=useState(null),[expandedKeys,setExpandedKeys]=useState(['categories','业务消息']);
 useEffect(()=>{if(landing){setCategory(landing.category);setDetail(null);setQuery('');setDateRange(null);setTreeFilter('');}},[landing]);
 const isUnread=entry=>entry.unread;
 const [from,to]=dateRange?.map(date=>date?.format('YYYY-MM-DD'))||[];
 const rows=messages.filter(entry=>(matchesCategory(entry,category)||entry.system===category)&&
  (entry.title+entry.summary).includes(query.trim())&&(!from||entry.date.slice(0,10)>=from)&&(!to||entry.date.slice(0,10)<=to));
 const open=(entry,neighbors=rows)=>{setDetail({entry,neighbors});markMessages([entry]);};
 if(detail){
  const {entry,neighbors}=detail,index=neighbors.indexOf(entry);
  return <div className="frame-message-detail">
   <header><Button type="text" onClick={()=>setDetail(null)}>‹ 消息列表 / 通知详情页</Button><div>
    <Button disabled={index<=0} onClick={()=>open(neighbors[index-1],neighbors)}>上一条</Button>
    <Button disabled={index>=neighbors.length-1} onClick={()=>open(neighbors[index+1],neighbors)}>下一条</Button>
   </div></header>
   <article><h2>{entry.title}</h2><div className="frame-message-meta"><MessageTag entry={entry}/>{recordMetadata(entry,true)}</div>
    <p>{entry.summary}</p>{entry.details&&<><strong>更新概要</strong><ol>{entry.details.map(line=><li key={line}>{line}</li>)}</ol></>}
    <MessageFiles entry={entry}/>
   </article>
  </div>;
 }
 const branches=messageCategories.slice(2).filter(label=>label.includes(treeFilter)||label==='业务消息'&&['PIM','CRM'].some(item=>item.includes(treeFilter)));
 return <div className="frame-message-center">
   <aside className="frame-message-tree" aria-label="消息分类">
    <div className="frame-message-tree-tools">
      <Input suffix={<SearchOutlined/>} aria-label="搜索消息分类" placeholder="请输入关键词" value={treeFilter}
       onChange={e=>{setTreeFilter(e.target.value);if(e.target.value)setExpandedKeys(['categories','业务消息']);}}/>
      <Button className="frame-message-tree-toggle" aria-label="展开收起分类" title="展开或收起全部分类"
       onClick={()=>setExpandedKeys(expandedKeys.length?[]:['categories','业务消息'])}><span>展开<br/>收起</span></Button>
    </div>
    {['全部','未读'].map(label=><Button key={label} type="text" aria-pressed={category===label} onClick={()=>setCategory(label)}>{label}</Button>)}
    <Tree blockNode expandedKeys={expandedKeys} onExpand={setExpandedKeys} selectedKeys={[category]} onSelect={keys=>setCategory(keys[0]==='categories'||!keys.length?'全部':keys[0])}
     treeData={[{key:'categories',title:'全部分类',children:branches.map(label=>({key:label,title:label,children:label==='业务消息'?['PIM','CRM'].filter(item=>label.includes(treeFilter)||item.includes(treeFilter)).map(item=>({key:item,title:item})):undefined}))}]}/>
   </aside>
   <section className="frame-message-results" aria-label="消息列表">
    <div className="frame-message-query">
      <Input allowClear suffix={<SearchOutlined/>} aria-label="搜索消息" placeholder="请输入关键词" value={query} onChange={e=>setQuery(e.target.value)}/>
      <div className="frame-message-query-actions">
        <DatePicker.RangePicker variant="borderless" className="frame-message-range" value={dateRange} onChange={setDateRange}
         placeholder={['开始时间','结束时间']} prefix={<CalendarOutlined/>} suffixIcon={null} separator="–"/>
        <Button type="link" disabled={!messages.some(isUnread)} onClick={()=>markMessages(messages)}>全部标记已读</Button>
      </div>
    </div>
    <div className="frame-message-scroll">{rows.map(entry=><article key={entry.id} data-record-id={entry.id}>
     <button className="frame-notice-open" onClick={()=>open(entry)}><MessageTag entry={entry}/><strong>{entry.title}</strong><span className={'frame-preview-dot'+(isUnread(entry)?' unread':'')}/></button>
     <p>{entry.summary}</p><MessageFiles entry={entry}/><small>{recordMetadata(entry,true)}</small>
    </article>)}{!rows.length&&<div className="frame-menu-empty"><img src={query||dateRange?'no-results.svg':'empty-list.svg'} alt=""/>{query||dateRange?'无搜索结果':'暂无消息'}</div>}</div>
   </section>
 </div>;
}

const subsystemCards=fromEiam?[
 ['EOS','同驰云枢','#7a37e5','eos:workbench'],['EIAM','身份权限','#55bfb8','eiam:users'],
 ['CRM','客户管理','#4169ef'],['SRM','供应商管理','#e68c3a'],['PIM','商品中台','#e68c3a'],['PMS','促销管理','#4169ef'],
 ['OMP','统一订单','#89a0ef'],['WMS','仓库管理','#71c768'],['TMS','运输管理','#d63b8e'],['CSW','客服工作台','#55bfb8'],
 ['FMS','财务中台','#ed8789',null,'建设中'],['LBBCBP','萝卜白菜筑界','#e45b38',null,'建设中']
]:[
 ['PIM','商品中台','#e68c3a','pim:catalogue'],['EOS','同驰云枢','#7a37e5','eos:workbench'],['TMS','运输管理','#d63b8e','tms:routes'],
 ['CRM','客户关系','#4169ef'],['EIAM','身份权限','#55bfb8'],['LBBP','供应链策略','#e45b38'],['WMS','仓储管理','#71c768'],
 ['FMS','财务中台','#ed8789',null,'建设中'],['OMP','统一订单','#89a0ef',null,'建设中']
];
function Workbench({openCenter,choose,messages}){
 return <div className="frame-workbench">
  <div className="frame-workbench-lists">
   <WorkbenchList kind="tasks" title="任务列表" openCenter={openCenter}/>
   <WorkbenchList kind="messages" title="消息列表" openCenter={openCenter} messages={messages}/>
  </div>
  <section className="frame-subsystems"><h3>子系统中枢</h3><div className="frame-subsystem-grid">
   {subsystemCards.map(([code,label,color,key,status])=><Tooltip key={code} title={!key?(status?'该系统正在建设中，敬请期待':'暂无访问权限，请联系信息IT专员开通'):null}>
    <span><button type="button" disabled={!key} onClick={()=>choose(key)} className="frame-subsystem-card">
     <span className="frame-subsystem-icon" style={{backgroundColor:color}}>{code}</span>
     <span><strong>{code} {label}</strong><small>{label}业务入口</small></span>
     {status&&<Tag color="orange">{status}</Tag>}
    </button></span>
   </Tooltip>)}
  </div></section>
 </div>;
}
function WorkbenchList({kind,title,openCenter,messages}){
 const isMessage=kind==='messages',entries=isMessage?messages:taskPreview;
 const options=isMessage?messageCategories:taskCategories;
 const [category,setCategory]=useState(options[0]);
 const filter=matchesCategory;
 const matches=entries.filter(entry=>filter(entry,category));
 return <section className="frame-workbench-list" data-summary-total={matches.length}>
  <header><h3>{title}</h3><Button type="link" onClick={()=>openCenter(kind,category)}>查看更多 <RightOutlined/></Button></header>
  <div className="frame-workbench-categories">{options.map(label=><Button size="small" key={label} type={category===label?'primary':'text'} aria-pressed={category===label} onClick={()=>setCategory(label)}>{label} ({entries.filter(entry=>filter(entry,label)).length})</Button>)}</div>
  {matches.slice(0,5).map(entry=><article key={entry.id} data-record-id={entry.id}>
    <div>{isMessage?<MessageTag entry={entry}/>:<SystemTag system={entry.system}/>}<strong>{entry.title}</strong></div>
    <small>{recordMetadata(entry,isMessage)}</small>
  </article>)}
 </section>;
}

const taskFields=[['name','任务名称'],['id','任务单号'],['system','所属系统'],['module','业务模块'],['starter','发起人'],['date','发起时间']];
const taskColumns=[{title:'序号',dataIndex:'index',width:64},...taskFields.map(([id,title])=>({title,dataIndex:id})),{title:'待处理时长',dataIndex:'duration'},{title:'操作',dataIndex:'actions',align:'left',className:'tc-table-actions',width:100}];
function TaskList({landing}){
 const [form]=Form.useForm();
 const [type,setType]=useState(landing?.category||'待处理');
 const region=useRef(null);
 const [columns,setColumns]=useState(taskColumns);
 const [filters,setFilters]=useState({}),[keyword,setKeyword]=useState(''),[page,setPage]=useState(1),[size,setSize]=useState(50);
 const [detail,setDetail]=useState(null);
 useEffect(()=>{if(landing){setType(landing.category);setPage(1);setDetail(null);setFilters({});setKeyword('');form.resetFields();document.dispatchEvent(new Event('reset-toolbar-search'));}},[form,landing]);
 const rows=taskPreview.map((entry,index)=>({...entry,index:index+1,name:entry.title,system:entry.system.toLowerCase(),module:'商品资料',starter:entry.sender,duration:'3天'}))
  .filter(row=>row.type===type&&Object.entries(filters).every(([key,value])=>!value||String(row[key]).includes(value))&&Object.values(row).some(value=>String(value).includes(keyword)));
 const searched=!!keyword||Object.values(filters).some(Boolean);
 const visibleColumns=columns.map(column=>column.dataIndex==='actions'?{...column,render:(_,row)=><Button type="link" onClick={()=>setDetail(row)}>{type==='待处理'?'处理':'查看'}</Button>}:column.dataIndex==='system'?{...column,render:key=>demoSystems[key]?.name||(key==='crm'?'CRM 客户关系':key.toUpperCase())}:column);

 function changeColumns(prefs){const collect=side=>prefs.filter(p=>p.visible&&p.pin===side).map(p=>({...taskColumns.find(col=>col.dataIndex===p.key),fixed:p.pin||undefined,width:145}));
   setColumns([taskColumns[0],...collect('left'),...collect(null),...collect('right'),...taskColumns.slice(-2)]);}
 return <div className="frame-task-content">
  <section className="frame-task-filters">
   <Tabs className="frame-task-tabs" activeKey={type} items={['待处理','已处理','我发起','抄送我'].map(label=>({key:label,label}))} onChange={key=>{setType(key);setPage(1);setFilters({});form.resetFields()}}/>
   <Form form={form} className="tc-query-grid" onFinish={values=>{setFilters(values);setPage(1)}}>
    {taskFields.map(([name,label])=><Form.Item key={name} name={name} label={label}>{name==='system'?<Select allowClear placeholder="请选择所属系统" options={[...Object.entries(systems).map(([id,data])=>({value:id,label:data.name})),{value:'crm',label:'CRM 客户关系'}]}/>:name==='date'?<DateField/>:<Input placeholder={'请输入'+label}/>}</Form.Item>)}
    <QueryButtons onReset={()=>{form.resetFields();setFilters({});setKeyword('');setPage(1);document.dispatchEvent(new Event('reset-toolbar-search'))}}/>
   </Form>
  </section>
  <section ref={region} className="frame-task-results workflow-table-region">
   <ListToolbar targetRef={region} columns={taskFields} onColumns={changeColumns} onSearch={value=>{setKeyword(value.trim());setPage(1)}}/>
   <Table className="frame-task-table" rowKey="id" columns={visibleColumns} dataSource={rows.slice((page-1)*size,page*size)} pagination={false} scroll={columns.some(c=>c.fixed)?{x:1200}:undefined}
     locale={{emptyText:<div className="plan-empty"><img alt="" src={searched?'no-results.svg':'empty-list.svg'}/><span>{searched?'无搜索结果':'暂无数据'}</span></div>}}/>
   <ListPagination className="frame-task-preview" current={page} pageSize={size} total={rows.length} showSizeChanger showQuickJumper pageSizeOptions={[20,50,100]} showTotal={total=>'共计 '+total+' 条数据'} onChange={(next,nextSize)=>{setSize(nextSize);setPage(nextSize===size?next:1)}}/>
  </section>
  <Drawer title={detail?.name} open={!!detail} onClose={()=>setDetail(null)}><p>{detail?.summary}</p><p>{detail?.id}</p></Drawer>
 </div>
}

const routes=[
 {code:'110101',city:'上海',type:'当日达',status:'启用'},{code:'110102',city:'杭州',type:'次日达',status:'启用'},
 {code:'110103',city:'苏州',type:'当日达',status:'停用'},{code:'110104',city:'上海',type:'次日达',status:'启用'}
];
const routeMenu=[{key:'all',title:'全部线路',children:[{key:'east',title:'华东线路',children:['上海','杭州','苏州'].map(city=>({key:city,title:city+'线路',searchText:routes.filter(route=>route.city===city).map(route=>route.code).join(' ')}))}]}];
function RoutesPreview(){
 const [scope,setScope]=useState('all');
 const [collapsed,setCollapsed]=useState(false);
 const [term,setTerm]=useState('');
 const [filter,setFilter]=useState('');
 const cols=[{title:'线路编码',dataIndex:'code'},{title:'线路名称',dataIndex:'city',render:city=>city+'线路'},{title:'配送方式',dataIndex:'type'},
  {title:'状态',dataIndex:'status',render:value=><Tag color={value==='启用'?'green':'default'}>{value}</Tag>}];
 return <div className="frame-routes">
  <aside className="frame-route-tree" aria-label="业务线路树" style={{width:collapsed?1:220}}>
   {!collapsed&&<ContentTree nodes={routeMenu} selectedKey={scope} onSelect={setScope} searchLabel="搜索线路"/>}
   <Button type="text" className="frame-tree-handle" aria-label={collapsed?'展开业务线路树':'收起业务线路树'} onClick={()=>setCollapsed(!collapsed)}>{collapsed?'›':'‹'}</Button>
  </aside>
  <div className="frame-routes-right">
   <form className="frame-route-query" onSubmit={event=>{event.preventDefault();setFilter(term.trim())}}><div className="frame-route-query-field"><label htmlFor="route-keyword">线路关键词</label><Input id="route-keyword" placeholder="请输入代码或名称" value={term} onChange={e=>setTerm(e.target.value)}/></div><Button type="primary" htmlType="submit">查询</Button></form>
   <div className="frame-route-table"><Table rowKey="code" pagination={false} columns={cols} dataSource={routes.filter(row=>(['all','east'].includes(scope)||row.city===scope)&&(row.city.includes(filter)||row.code.includes(filter)))}/></div>
  </div>
 </div>
}
