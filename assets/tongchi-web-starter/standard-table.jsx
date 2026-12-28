import React from 'react';
import {Table} from 'antd';

export function displayValue(value) {
 if(value==null || typeof value==='string'&&!value.trim()) return '-';
 return typeof value==='boolean'?String(value):value;
}
function prepare(column){
 if(column.children)return {...column,children:column.children.map(prepare)};
 if(column.title==='操作')return {...column,className:[column.className,'tc-table-actions'].filter(Boolean).join(' '),
 render:(...args)=><div className="tc-row-links">{column.render(...args)}</div>};
 if(column.dataIndex==null&&!column.render)return column;
 return {...column,render:(value,...args)=>displayValue(column.render?column.render(value,...args):value)};
}
export default function StandardTable({columns,...props}){
 const paging=props.pagination;
 return <Table {...props} className={['tc-table-region',props.className].filter(Boolean).join(' ')}
   pagination={paging===false?false:{...paging,hideOnSinglePage:true}} columns={columns.map(prepare)}/>;
}
