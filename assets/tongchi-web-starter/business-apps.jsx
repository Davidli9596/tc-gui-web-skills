import React from 'react';
import {TeamOutlined} from '@ant-design/icons';
import Customers from './crm-customers';

export const businessApps={
 crm:{
  system:'crm',
  name:'CRM 客户管理',
  short:'CRM',
  groups:[{key:'customers',label:'客户管理',icon:<TeamOutlined/>,children:[
   {key:'customer-list',label:'客户列表'},
  ]}],
  defaultRoute:'customer-list',
  pages:{'customer-list':Customers},
 },
};
