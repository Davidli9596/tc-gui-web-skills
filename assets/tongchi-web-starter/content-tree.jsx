import React,{useState} from 'react';
import {Button,ConfigProvider,Empty,Input,Tree} from 'antd';
import {SearchOutlined} from '@ant-design/icons';

const treeTheme={components:{Tree:{titleHeight:32}}};

function branchKeys(nodes){
 return nodes.flatMap(node=>node.children?.length?[node.key,...branchKeys(node.children)]:[]);
}
function filterNodes(nodes,query){
 return nodes.flatMap(node=>{
  const keywords=[node.key,node.title,node.code,node.searchText].filter(Boolean).join(' ').toLowerCase();
  if(keywords.includes(query))return [node];
  const children=filterNodes(node.children||[],query);
  return children.length?[{...node,children}]:[];
 });
}

export default function ContentTree({nodes,selectedKey,onSelect,searchLabel='搜索树节点',initialExpanded=branchKeys(nodes)}){
 const [search,setSearch]=useState('');
 const [expanded,setExpanded]=useState(initialExpanded);
 const [searchExpanded,setSearchExpanded]=useState(null);
 const query=search.trim().toLowerCase();
 const visible=query?filterNodes(nodes,query):nodes;
 const all=branchKeys(visible);
 const current=query?(searchExpanded??all):expanded;
 const changeExpanded=query?setSearchExpanded:setExpanded;
 const fullyExpanded=all.length>0&&all.every(key=>current.includes(key));
 return <div className="tc-content-tree" data-tc-content-tree>
  <div className="tc-content-tree-tools">
   <Input aria-label={searchLabel} placeholder="请输入代码或名称" value={search} allowClear
     suffix={<SearchOutlined aria-hidden="true"/>} onChange={event=>{setSearch(event.target.value);setSearchExpanded(null)}}/>
   <Button className="tc-content-tree-toggle" aria-label={fullyExpanded?'收起全部':'展开全部'}
     disabled={!all.length} onClick={()=>changeExpanded(fullyExpanded?[]:all)}><span>展开<br/>收起</span></Button>
  </div>
  <div className="tc-content-tree-body">
   {visible.length?<ConfigProvider theme={treeTheme}>
    <Tree blockNode virtual={false} treeData={visible} selectedKeys={[selectedKey]} expandedKeys={current}
     onExpand={changeExpanded} onSelect={keys=>{if(keys.length)onSelect(keys[0])}}/>
   </ConfigProvider>:<Empty image="no-results.svg" description="无搜索结果"/>}
  </div>
 </div>;
}
