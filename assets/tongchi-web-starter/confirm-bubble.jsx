import React from 'react';
import {Popconfirm} from 'antd';

const styles={root:{width:200,maxWidth:200,boxSizing:'border-box'}};

export default function ConfirmBubble(props){
 return <Popconfirm {...props} styles={styles}/>;
}
