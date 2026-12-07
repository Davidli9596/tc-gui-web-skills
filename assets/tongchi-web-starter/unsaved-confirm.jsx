import React from 'react';
import {Button,Modal} from 'antd';
import {ExclamationCircleFilled} from '@ant-design/icons';

export default function UnsavedConfirm({onCancel,onDiscard,onSave,children}){
 return <Modal open width={440} zIndex={1100} closable={false} mask={{closable:false}}
   rootClassName="functional-confirm" onCancel={onCancel}
   styles={{container:{padding:24,borderRadius:10},body:{paddingInlineStart:36,marginTop:10},footer:{marginTop:22}}}
   title={<span style={{display:'flex',alignItems:'center',gap:14}}>
    <ExclamationCircleFilled aria-hidden="true" style={{fontSize:22,color:'#f28830'}}/>操作确认
   </span>}
   footer={<><Button onClick={onCancel}>取消</Button><Button onClick={onDiscard}>不保存</Button><Button type="primary" onClick={onSave}>保存</Button></>}>
   当前页有数据修改未保存，是否需要保存？
   {children}
 </Modal>;
}
