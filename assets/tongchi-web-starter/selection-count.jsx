import React from 'react';
import {InfoCircleFilled} from '@ant-design/icons';

export default function SelectionCount({count}){
 return <span className="tc-selection-status" role="status" data-tc-selection-count={count}>
  {count>0&&<span className="tc-selection-count"><InfoCircleFilled aria-hidden="true"/>已选 {count} 条</span>}
 </span>;
}
