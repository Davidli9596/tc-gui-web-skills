import React from 'react';
import {ApartmentOutlined,TeamOutlined,InboxOutlined,SettingOutlined} from '@ant-design/icons';
import Customers from './crm-customers';
import ApprovalDetailDemo from './approval-detail-demo';
import ApprovalTemplateDemo from './approval-template-demo';

import {TemplatePage, FlowPage, InstancePage} from './prd-approval';

import {LbbcRoutePage} from './lbbc-demo';

import Eiam from './eiam';
export const businessApps={
 eiam:{system:'eiam',name:'EIAM 身份权限',short:'EIAM',defaultRoute:'users',workbench:'workbench.html?from=eiam',
  groups:[{key:'identity',label:'身份权限',icon:<TeamOutlined/>,children:[
    {key:'users',label:'用户管理'},{key:'init',label:'初始化配置'},{key:'groups',label:'用户组成员管理'},{key:'dict',label:'数据字典'}]}],
  pages:{users:Eiam,init:Eiam,groups:Eiam,dict:Eiam}},
 lbbc:{
  system:'lbbc',name:'LBBCBP 萝卜白菜筑界',short:'LBBCBP',
  groups:[
   {key:'products',label:'商品',icon:<InboxOutlined/>,children:[
    {key:'product-list',label:'商品列表'},{key:'product-category',label:'商品类目'},{key:'product-tags',label:'商品标签'},{key:'after-sale',label:'售后模板'},{key:'goods-pool',label:'货品池'},{key:'meal-card-pool',label:'饭卡商品池'}
   ]},
   {key:'settings',label:'设置',icon:<SettingOutlined/>,children:[
    {key:'synonyms',label:'搜索同义词'},{key:'shipping',label:'运费设置'},{key:'delivery-area',label:'可配送区域设置'}
   ]}
  ],defaultRoute:'product-list',
  pages:{'product-list':LbbcRoutePage,'product-category':LbbcRoutePage,'product-tags':LbbcRoutePage,'after-sale':LbbcRoutePage,'goods-pool':LbbcRoutePage,'meal-card-pool':LbbcRoutePage,'synonyms':LbbcRoutePage,'shipping':LbbcRoutePage,'delivery-area':LbbcRoutePage}
 },

 'approval-prd':{
  system:'eos',
  name:'EOS 同驰云枢',
  short:'EOS',
  groups:[{key:'approval',label:'审批中心',icon:<ApartmentOutlined/>,children:[
   {key:'templates',label:'流程模板'},
   {key:'flows',label:'流程管理'},
   {key:'instances',label:'流程实例'},
  ]}],
  defaultRoute:'templates',
  pages:{templates:TemplatePage,flows:FlowPage,instances:InstancePage},
 },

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
