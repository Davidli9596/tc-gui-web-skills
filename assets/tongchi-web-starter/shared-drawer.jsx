import React from 'react';
import {Drawer as AntDrawer} from 'antd';

const headerLayout={height:48,minHeight:48,boxSizing:'border-box',paddingBlock:0,flexShrink:0};

export default function Drawer({styles, ...props}){
 return <AntDrawer {...props} closable={{placement:'end'}}
   styles={{...styles,header:{...styles?.header,...headerLayout}}}/>;
}

export function ReadOnlyDetailDrawer({children, ...props}){
 return <Drawer {...props} footer={null}>{children}</Drawer>;
}
