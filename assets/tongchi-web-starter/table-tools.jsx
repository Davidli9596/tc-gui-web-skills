import React,{useEffect,useRef,useState} from 'react';
import {Button,Checkbox,Dropdown,Input,Popover,Tooltip} from 'antd';
import {CloseCircleFilled,ColumnHeightOutlined,FullscreenExitOutlined,FullscreenOutlined,HolderOutlined,SearchOutlined,SettingOutlined,VerticalLeftOutlined,VerticalRightOutlined} from '@ant-design/icons';

const shipmentColumns=[['status','运单状态'],['carrier','承运商'],['origin','始发地'],['destination','目的地']];
function ColumnPanel({columns,onApply,readPreferences}){
  const defaults=columns.map(([key,label])=>({key,label,visible:true,pin:null}));
  const [open,setOpen]=useState(false);
  const [saved,setSaved]=useState(defaults);
  function restorePreferences(preferences){
    const byKey=new Map(defaults.map(column=>[column.key,column]));
    const ordered=[];
    for(const preference of preferences){
      const column=byKey.get(preference.key);
      if(!column)continue;
      ordered.push({...column,visible:preference.visible,pin:preference.pin});
      byKey.delete(column.key);
    }
    return [...ordered,...byKey.values()];
  }
  const [draft,setDraft]=useState(defaults);
  const moving=useRef(null);
  const selected=draft.filter(col=>col.visible).length;
  const dirty=JSON.stringify(draft)!==JSON.stringify(defaults);
  function changeColumn(key,values){setDraft(current=>current.map(col=>col.key===key?{...col,...values}:col))}
  function reorder(from,to){
    if(from===to)return;
    setDraft(current=>{
      const list=[...current],index=list.findIndex(col=>col.key===from);
      if(index<0)return current;
      const target=list.findIndex(col=>col.key===to);
      const [moved]=list.splice(index,1);list.splice(target,0,moved);return list;
    });
  }
  function confirm(){setSaved(draft);onApply(draft);setOpen(false);}
  const panel=<div className="column-panel">
    <div className="column-panel-head"><Checkbox checked={selected===draft.length} indeterminate={selected>0&&selected<draft.length}
      onChange={event=>setDraft(draft.map(col=>({...col,visible:event.target.checked})))}>选择全部</Checkbox></div>
    <div className="column-panel-items">
      {draft.map((col,index)=><div className="column-panel-row" key={col.key} onDragOver={event=>event.preventDefault()}
        onDrop={event=>{event.preventDefault();reorder(moving.current,col.key);moving.current=null;}}>
        <Button type="text" className="column-grip" icon={<HolderOutlined/>} aria-label={'调整'+col.label+'列顺序'} draggable
          onDragStart={event=>{moving.current=col.key;event.dataTransfer.setData('text/plain',col.key);}}
          onDragEnd={()=>{moving.current=null;}}
          onKeyDown={event=>{const offset=event.key==='ArrowUp'?-1:event.key==='ArrowDown'?1:0;
            if(offset&&draft[index+offset]){event.preventDefault();reorder(col.key,draft[index+offset].key)}}}/>
        <Checkbox checked={col.visible} onChange={event=>changeColumn(col.key,{visible:event.target.checked})}>{col.label}</Checkbox>
        <Tooltip title="固定到左侧"><Button type="text" className="column-pin" aria-pressed={col.pin==='left'} aria-label={col.label+'固定在左侧'} icon={<VerticalRightOutlined/>}
          onClick={()=>changeColumn(col.key,{pin:col.pin==='left'?null:'left'})}/></Tooltip>
        <Tooltip title="固定到右侧"><Button type="text" className="column-pin" aria-pressed={col.pin==='right'} aria-label={col.label+'固定在右侧'} icon={<VerticalLeftOutlined/>}
          onClick={()=>changeColumn(col.key,{pin:col.pin==='right'?null:'right'})}/></Tooltip>
      </div>)}
    </div>
    <div className="column-panel-footer"><Button type="text" disabled={!dirty} onClick={()=>setDraft(defaults)}>恢复默认</Button>
      <Button onClick={()=>setOpen(false)}>取消</Button><Button type="primary" onClick={confirm}>确认</Button></div>
  </div>;
  return <Popover classNames={{container:'table-column-popover'}} placement="bottomRight" trigger="click" open={open}
    onOpenChange={next=>{if(next){const current=readPreferences?.();setDraft(current?restorePreferences(current):saved)}setOpen(next)}} content={panel}>
      <Tooltip title="列设置"><Button className="table-tool" type="text" aria-label="列设置" aria-expanded={open} icon={<SettingOutlined/>}/></Tooltip>
  </Popover>;
}
export function ListToolbar({actions, ...tools}){
  return <div className="plan-toolbar tc-list-toolbar" role="toolbar" aria-label="表格工具栏">
    <div className="tc-list-actions">{actions}</div>
    <TableTools {...tools}/>
  </div>;
}

export default function TableTools({targetRef,searchOnly=false,initialKeyword='',initialDensity='standard',onSearch=value=>window.searchShipments(value),
  columns=shipmentColumns,readColumnPreferences,onColumns=value=>window.applyShipmentColumns(value)}={}){
  const [keyword,setKeyword]=useState(initialKeyword);
  const [applied,setApplied]=useState(initialKeyword);
  const [density,setDensity]=useState(initialDensity);
  const [fullscreen,setFullscreen]=useState(false);
  const group=()=>targetRef?.current||document.querySelector('.results');
  useEffect(()=>{
    const region=group();
    if(region)region.dataset.density=initialDensity;
    const sync=()=>setFullscreen(Boolean((group()&&document.fullscreenElement===group())||group()?.classList.contains('table-expanded')));
    const reset=()=>{setKeyword('');setApplied('')};
    document.addEventListener('fullscreenchange',sync);
    document.addEventListener('reset-toolbar-search',reset);
    return ()=>{document.removeEventListener('fullscreenchange',sync);document.removeEventListener('reset-toolbar-search',reset)};
  },[]);
  function search(value){setApplied(value.trim());onSearch(value);}
  async function toggleFullscreen(){
    const region=group();
    if(!region)return;
    if(document.fullscreenElement){await document.exitFullscreen();return;}
    if(region.classList.contains('table-expanded')){region.classList.remove('table-expanded');setFullscreen(false);return;}
    try{await region.requestFullscreen();}catch{region.classList.add('table-expanded');setFullscreen(true);}
  }
  function chooseDensity(key){setDensity(key);const region=group();if(region)region.dataset.density=key}
  return <div className="table-tools">
    <form aria-label="快速搜索" className="toolbar-search" onSubmit={event=>{event.preventDefault();search(keyword)}}>
      <Input placeholder="请输入" aria-label="搜索当前结果" value={keyword} onChange={event=>setKeyword(event.target.value)}
        suffix={<span className="search-icons">
          {(keyword||applied)&&<Button type="text" htmlType="button" aria-label="清空关键词" icon={<CloseCircleFilled/>} onClick={()=>{setKeyword('');search('');}}/>}
          <Button type="text" htmlType="submit" aria-label="执行搜索" icon={<SearchOutlined/>}/>
        </span>}/>
    </form>
    {!searchOnly&&<>
    <Tooltip title={fullscreen?'退出全屏':'全屏'}>
      <Button className="table-tool" type="text" aria-label={fullscreen?'退出全屏':'全屏'} icon={fullscreen?<FullscreenExitOutlined/>:<FullscreenOutlined/>} onClick={toggleFullscreen}/>
    </Tooltip>
    <Dropdown trigger={['click']} menu={{selectable:true,selectedKeys:[density],items:[{key:'standard',label:'标准'},{key:'comfortable',label:'舒适'},{key:'spacious',label:'宽松'}],onClick:({key})=>chooseDensity(key)}}>
      <Tooltip title="行密度"><Button className="table-tool" type="text" aria-label="行密度" icon={<ColumnHeightOutlined/>}/></Tooltip>
    </Dropdown>
    <ColumnPanel columns={columns} onApply={onColumns} readPreferences={readColumnPreferences}/>
    </>}
  </div>;
}
