import React,{useLayoutEffect,useRef,useState} from 'react';
import {Button,Dropdown,Popover,Tooltip} from 'antd';
import {CheckOutlined,CloseOutlined,CopyOutlined,LeftOutlined,RightOutlined} from '@ant-design/icons';

function TabInformation({code,description}){
 const [feedback,setFeedback]=useState('');
 const timer=useRef(null);
 useLayoutEffect(()=>()=>clearTimeout(timer.current),[]);
 async function copy(){
  try{
   await navigator.clipboard.writeText(code);
   setFeedback('复制成功');
  }catch{
   setFeedback('复制失败');
  }
  clearTimeout(timer.current);
  timer.current=setTimeout(()=>setFeedback(''),1800);
 }
 return <div className="system-tab-information">
  {code&&<div className="system-tab-code">
   <span>编码：<strong>{code}</strong></span>
   <Tooltip title={feedback||'复制'} trigger={['hover','focus']}><Button type="text" aria-label="复制菜单编码"
    icon={feedback==='复制成功'?<CheckOutlined className="system-tab-copy-success"/>:<CopyOutlined/>} onClick={copy}/></Tooltip>
   <span className="system-tab-copy-status" role="status">{feedback}</span>
  </div>}
  {description&&<div className="system-tab-description">{description}</div>}
 </div>;
}

export default function SystemTabs({tabs,active,onActivate,onClose,onRefresh,contextItems,onContext,onReorder,showTitleTooltip=true,tabInformation}){
 const track=useRef(null),dragging=useRef(null);
 const [dragged,setDragged]=useState(null);
 const [bounds,setBounds]=useState({left:false,right:false});
 function update(){
  const view=track.current;
  if(view)setBounds({left:view.scrollLeft>1,right:view.scrollLeft+view.clientWidth<view.scrollWidth-1});
 }
 useLayoutEffect(()=>{
  const view=track.current;
  function revealActive(){
   const tab=view.querySelector('.system-tab.active');
   if(tab){
    const card=tab.getBoundingClientRect(),viewport=view.getBoundingClientRect();
    if(card.width>viewport.width||card.left<viewport.left)view.scrollLeft+=card.left-viewport.left;
    else if(card.right>viewport.right)view.scrollLeft+=card.right-viewport.right;
   }
   update();
  }
  revealActive();
  const observer=new ResizeObserver(revealActive);
  observer.observe(view);
  observer.observe(view.firstElementChild);
  return ()=>observer.disconnect();
 },[active,tabs]);
 function arrowKey(event,key){
  if(!['ArrowLeft','ArrowRight'].includes(event.key))return;
  const index=tabs.findIndex(tab=>tab.key===key)+(event.key==='ArrowLeft'?-1:1);
  const target=tabs[index];
  if(target){event.preventDefault();if(event.altKey&&onReorder){onReorder(key,target.key);return;}track.current.querySelector('[data-system-tab="'+CSS.escape(target.key)+'"]')?.focus();}
 }
 function shift(direction){track.current.scrollBy({left:direction*track.current.clientWidth,behavior:'smooth'});}
 return <nav className="system-tabs" aria-label="系统页签">
   <Button type="text" className="system-tabs-arrow" aria-label="向左滚动页签" disabled={!bounds.left} icon={<LeftOutlined/>} onClick={()=>shift(-1)}/>
   <div className="system-tabs-viewport" ref={track} onScroll={update} onWheel={event=>{if(event.deltaY&&track.current.scrollWidth>track.current.clientWidth)track.current.scrollLeft+=event.deltaY}}><div className="system-tabs-track">
   {tabs.map(tab=>{
     const label=<Button type="text" className="system-tab-label" data-system-tab={tab.key} aria-current={active===tab.key?'page':undefined}
       onClick={()=>onActivate(tab.key)} onKeyDown={event=>arrowKey(event,tab.key)}>{tab.title}</Button>;
     const info=tabInformation?.(tab);
     const controls=<div className={'system-tab'+(active===tab.key?' active':'')+(dragged===tab.key?' dragging':'')}
       draggable={Boolean(onReorder)} onDragStart={event=>{if(!onReorder)return;dragging.current=tab.key;setDragged(tab.key);event.dataTransfer.setData('text/plain',tab.key);}}
       onDragOver={event=>{if(dragging.current)event.preventDefault();}}
       onDrop={event=>{event.preventDefault();if(dragging.current&&dragging.current!==tab.key)onReorder?.(dragging.current,tab.key);dragging.current=null;setDragged(null);}}
       onDragEnd={()=>{dragging.current=null;setDragged(null);}}>
       {info&&(info.code||info.description)?
         <Popover trigger={['hover','focus']} placement="bottomLeft" mouseEnterDelay={0.2} mouseLeaveDelay={0.2} destroyOnHidden
          content={<TabInformation code={info.code} description={info.description}/>}>{label}</Popover>
         :<Tooltip title={showTitleTooltip?tab.title:null}>{label}</Tooltip>}
       {!tab.fixed&&<Button type="text" className="system-tab-close" icon={<CloseOutlined/>} aria-label={'关闭页签 '+tab.title} onClick={()=>onClose(tab.key)}/>}
     </div>;
     return <Dropdown key={tab.key} trigger={['contextMenu']} menu={{items:contextItems?contextItems(tab):[{key:'refresh',label:'刷新当前'}],
      onClick:({key})=>onContext?onContext(tab,key):onRefresh(tab.key)}}>{controls}</Dropdown>;
   })}
   </div></div>
   <Button type="text" className="system-tabs-arrow" aria-label="向右滚动页签" disabled={!bounds.right} icon={<RightOutlined/>} onClick={()=>shift(1)}/>
 </nav>
}
