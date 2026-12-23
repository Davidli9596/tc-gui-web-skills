import React,{useRef,useState} from 'react';
import {Button,Input} from 'antd';
import {Picker,selectorRows} from './selector-demo';

// Use the standard selector and its temporary selection contract. Values are local examples.
export default function PersonnelInput({value='',onChange,label,kind='user',placeholder='请输入工号或姓名'}){
 const [open,setOpen]=useState(false);
 const trigger=useRef(null);
 const names=String(value||'').split('、');
 const existing=selectorRows(kind).filter(row=>names.includes(row.name)||names.includes(`${row.key} ${row.name}`));
 function close(){setOpen(false);requestAnimationFrame(()=>trigger.current?.focus());}
 return <><div className="selector-field tc-person-field">
   <Input aria-label={label} placeholder={placeholder} value={value||''} onChange={event=>onChange?.(event.target.value)} />
   <Button type="text" className="selector-field-trigger" aria-label={'打开'+label+'选择器'} ref={trigger} icon={<img src="EllipsisOutlined.svg" width="16" height="16" alt=""/>} onClick={()=>setOpen(true)}/>
  </div>
  {open&&<Picker kind={kind} initial={existing} canSwitch={false} navigate={close} commit={rows=>{onChange?.(rows.map(row=>row.name).join('、'));close();}}/>}
 </>;
}
