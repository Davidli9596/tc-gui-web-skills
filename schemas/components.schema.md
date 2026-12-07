# 通用组件 Schema

- 组件选择优先级为项目中匹配场景的业务组件、Ant Design 官方组件、基于全局样式的自定义组件。查询区和分页等已有官方组件的场景直接调用对应组件。只有现有业务组件和官方组件均无法满足需求时，才依据全局令牌和交互规范补充自定义组件。
- 组件来源为 Ant Design React（`antd`）。Input、Select、DatePicker、Calendar、Button、Form、Table、Pagination、Modal、Drawer 等采用官方组件及其 API。
- 同驰视觉基础使用 Ant Design v6 作为参考。实现时按项目锁定版本选用对应 API，复用已有的团队组件封装与主题配置。
- 颜色、排版、圆角和控件高度按[同驰视觉基础](base-style.schema.md)。通过项目的 `ConfigProvider` 及组件令牌应用已确认的主题映射，页面布局间距使用同驰布局令牌。缺少项目映射时记录待确认。
- 同驰组件差异与业务选择器读取[组件专项](../references/tongchi/component-guidelines.md)；Form 默认左标签右控件，具体宽度按场景专项。新增与编辑的列数、跨列及校验遵循[共享表单 Schema](form.schema.md)。
- 页面中的组件组合与位置由对应模块的模式 Schema 定义，出现条件由 Dilemma 定义。

[Ant Design 源码](https://github.com/ant-design/ant-design) · [组件文档](https://ant.design/components/overview/) · [主题定制](https://ant.design/docs/react/customize-theme/)
