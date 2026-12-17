import React from 'react';
import {ApartmentOutlined,TeamOutlined} from '@ant-design/icons';
import Customers from './crm-customers';
import ApprovalDetailDemo from './approval-detail-demo';
import ApprovalTemplateDemo from './approval-template-demo';

export const businessApps={
 approval:{
  system:'eos',
  name:'EOS 同驰云枢',
  short:'EOS',
  groups:[{key:'approval',label:'审批中心',icon:<ApartmentOutlined/>,children:[
   {key:'template-editor',label:'流程模板-编辑'},
   {key:'approval-detail',label:'流程管理'},
  ]}],
  defaultRoute:'template-editor',
  pages:{'template-editor':ApprovalTemplateDemo,'approval-detail':ApprovalDetailDemo},
 },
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
