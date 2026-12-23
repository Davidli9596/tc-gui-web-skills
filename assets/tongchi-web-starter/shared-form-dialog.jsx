import React from 'react';
import {Modal} from 'antd';

export default function FormDialog({styles, ...props}){
 return <Modal {...props} centered
  width="min(clamp(680px, 42vw, 960px), calc(100vw - var(--tc-dialog-inset)))"
  rootClassName="tc-form-dialog" mask={{closable:false}}
  styles={{
   mask:{backgroundColor:'rgba(0, 0, 0, 0.5)'},
   container:{padding:0,display:'flex',flexDirection:'column',maxHeight:'min(clamp(480px, 45vw, 600px), calc(100dvh - 40px))'},
   header:{margin:0,padding:'16px 20px',flex:'none'},
   body:{padding:20,overflow:'auto',minHeight:0},
   footer:{margin:0,padding:'8px 20px',display:'flex',justifyContent:'flex-end',gap:8,flex:'none'},
   ...styles,
  }}/>;
}
