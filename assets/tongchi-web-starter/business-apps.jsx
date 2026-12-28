import React from 'react';
import {ApartmentOutlined,TeamOutlined,InboxOutlined,SettingOutlined} from '@ant-design/icons';
import Customers from './crm-customers';
import ApprovalDetailDemo from './approval-detail-demo';
import ApprovalTemplateDemo from './approval-template-demo';

import {TemplatePage, FlowPage, InstancePage} from './prd-approval';

import {LbbcRoutePage} from './lbbc-demo';

import Eiam from './eiam';
import EiamAccess from './eiam-access';
import EiamCatalog from './eiam-catalog';
import EiamSessions from './eiam-sessions';
import Maintain from './eiam-maintain';
export const businessApps={
 eiam:{system:'eiam',name:'EIAM 身份权限',short:'EIAM',defaultRoute:'users',workbench:'workbench.html?from=eiam',
  groups:[{key:'identity',label:'身份权限',icon:<TeamOutlined/>,children:[
    {key:'users',label:'用户管理'},{key:'init',label:'初始化配置'},{key:'groups',label:'用户组成员管理'},{key:'dict',label:'数据字典'},{key:'roles',label:'角色管理'},{key:'rules',label:'互斥管理'},{key:'alerts',label:'冲突告警'},{key:'logs',label:'操作日志'},{key:'reports',label:'权限报表'},{key:'systems',label:'系统管理'},{key:'menus',label:'菜单管理'},{key:'accounts',label:'账号状态'},{key:'login-log',label:'登录日志'},{key:'position-sync',label:'职位同步'},{key:'teams',label:'用户组管理'},{key:'points',label:'权限点管理'},{key:'profile',label:'个人中心'}]}],
  pages:{teams:Maintain,points:Maintain,profile:Maintain,users:Eiam,init:Eiam,groups:Eiam,dict:Eiam,roles:EiamAccess,rules:EiamAccess,alerts:EiamAccess,logs:EiamAccess,reports:EiamAccess,systems:EiamCatalog,menus:EiamCatalog,accounts:EiamSessions,'login-log':EiamSessions,'position-sync':EiamSessions}},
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
