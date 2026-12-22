import React from 'react';
import {Drawer as AntDrawer} from 'antd';

const headerLayout={height:48,minHeight:48,boxSizing:'border-box',paddingBlock:0,flexShrink:0};

export default function Drawer({styles, ...props}){
 return <AntDrawer {...props} closable={{placement:'end'}}
   styles={{
     ...styles,
     mask:{backgroundColor:'rgba(0, 0, 0, 0.5)',...styles?.mask},
     header:{paddingInline:20,...styles?.header,...headerLayout,marginBottom:12},
     body:{padding:20,minHeight:0,overflow:'auto',...styles?.body},
     footer:{display:'flex',justifyContent:'flex-end',gap:8,padding:'8px 20px',...styles?.footer},
   }}/>;
}

export function ReadOnlyDetailDrawer({children, ...props}){
 return <Drawer {...props} footer={null}>{children}</Drawer>;
}
