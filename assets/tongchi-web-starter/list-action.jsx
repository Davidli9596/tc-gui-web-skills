import React from 'react';
import {Button} from 'antd';
import {PlusOutlined,DownloadOutlined,UploadOutlined} from '@ant-design/icons';
const icons={create:PlusOutlined,import:DownloadOutlined,export:UploadOutlined};
export default function ListAction({kind,...props}){
  const Icon=icons[kind];
  return <Button {...props} type={kind==="create"?"primary":"default"} data-tc-action={kind} icon={<Icon aria-hidden="true"/>}/>;
}
