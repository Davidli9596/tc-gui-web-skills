---
version: 0.5.2-alpha
releaseStatus: alpha
name: 同驰软件设计系统组件指南
description: 同驰软件 React 设计系统组件令牌与定制指南。
---

[返回总入口](design.md)

```yaml
components:
  button-primary:
    backgroundColor: '{colors.primary}'
    textColor: '#FFFFFF'
    typography: '{typography.body-md}'
    rounded: '{rounded.DEFAULT}'
    height: 32px
    padding: 0 15px
  button-primary-hover:
    backgroundColor: '#5C92FF'
  button-primary-active:
    backgroundColor: '#2152D9'
  button-default:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.on-surface}'
    typography: '{typography.body-md}'
    rounded: '{rounded.DEFAULT}'
    height: 32px
    padding: 0 15px
  button-default-hover:
    textColor: '#5C92FF'
  input-field:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.on-surface}'
    typography: '{typography.body-md}'
    rounded: '{rounded.DEFAULT}'
    height: 32px
    padding: 4px 11px
  input-field-focus:
    backgroundColor: '{colors.surface}'
  select-field:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.on-surface}'
    typography: '{typography.body-md}'
    rounded: '{rounded.DEFAULT}'
    height: 32px
    padding: 0 11px
  card:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.on-surface}'
    rounded: '{rounded.lg}'
    padding: 24px
  modal:
    backgroundColor: '{colors.surface}'
    textColor: '{colors.on-surface}'
    rounded: '{rounded.lg}'
    padding: 20px
  form-default:
    layout: horizontal
    label-position: left
    value-position: right
  menu-item-selected:
    backgroundColor: '#F0F7FF'
    textColor: '{colors.primary}'
    typography: '{typography.body-md}'
  tabs-tab-active:
    textColor: '{colors.primary}'
    typography: '{typography.body-md}'
  table-header:
    backgroundColor: '{colors.surface-container}'
    textColor: '{colors.on-surface}'
    typography: '{typography.title-md}'
    # 表格尺寸权威值见 list-table-guidelines.md（L01–L02），不重复维护。
  tag:
    backgroundColor: '{colors.surface-container}'
    textColor: '{colors.on-surface}'
    typography: '{typography.body-sm}'
    rounded: '{rounded.md}'
    padding: 0 7px
  tooltip:
    backgroundColor: 'rgba(0, 0, 0, 0.85)'
    textColor: '#FFFFFF'
    typography: '{typography.body-md}'
    rounded: '{rounded.md}'
    padding: 6px 8px
  dropdown-item-hover:
    backgroundColor: '{colors.surface-container}'
    textColor: '{colors.on-surface}'
  alert-success:
    backgroundColor: '#F3FFF0'
    textColor: '{colors.on-surface}'
    rounded: '{rounded.lg}'
    padding: 8px 12px
  alert-warning:
    backgroundColor: '#FFF9F0'
    textColor: '{colors.on-surface}'
    rounded: '{rounded.lg}'
    padding: 8px 12px
  alert-error:
    backgroundColor: '#FFF1F0'
    textColor: '{colors.on-surface}'
    rounded: '{rounded.lg}'
    padding: 8px 12px
  alert-info:
    backgroundColor: '#F0F7FF'
    textColor: '{colors.on-surface}'
    rounded: '{rounded.lg}'
    padding: 8px 12px
  badge-status-error:
    backgroundColor: '{colors.error}'
    rounded: '{rounded.full}'
    width: 6px
    height: 6px
  tag-blue:
    backgroundColor: '#F0F7FF'
    textColor: '{colors.blue-7}'
    typography: '{typography.body-sm}'
    rounded: '{rounded.md}'
    padding: 0 7px
```

## Components

Component archetypes capture the system's most common surfaces and states. Each entry below maps to the component token references in this file's YAML code block.

### Form 默认布局

表单默认采用水平布局：标签在左、值控件在右；标签宽度和对齐方式按对应页面专项执行。只有页面专项或用户明确要求时才使用垂直布局，不沿用组件库响应式默认值静默改变表单方向。完整表单字段、分组、详情呈现和媒体规则仍按 G04 待补充，不因确认默认方向而视作完整表单专项已完成。

- **Button (primary)** — the single dominant action per screen. Solid `primary` fill, white text, 32 px tall, 4 px radius. Hover lightens the fill to `#5C92FF`; active darkens to `#2152D9`. Do not stack two `primary` buttons in one decision.
- **Button (default)** — secondary actions. Transparent background on a white surface, dark text, 1 px outline border. Hover changes text color to `#5C92FF`; the border tints to match.
- **Input field** — 32 px tall to match buttons. Subtle 1 px outline border; focus state thickens the border to `primary` and adds an inset glow. Placeholder text uses `on-surface-disabled`.
- **Select** — visually identical to Input. The trigger reads as an input until interacted with.
- **Card** — the workhorse container. White surface, 8 px radius, optional `boxShadowCard` elevation. Generic Card internal padding is 24 px on all sides; nested controls maintain 16 px gaps. List-page result containers follow the list-specific flat container and inset rules in `list-table-guidelines.md`, not this generic Card padding.
- **Modal** — same surface and radius as Card, but uses the secondary shadow tier and is centered on a `rgba(0, 0, 0, 0.5)` mask (50% black). The modal shell uses 20 px padding on all four sides. Keep Header, Body, and Footer internal padding at zero when the shell padding is applied, so padding is not doubled. This shell inset is separate from the 20 px viewport safety margin in `popup-navigation-guidelines.md`; actual Ant Design structure and component tokens must be verified against the installed version.
- **Menu (selected item)** — `#F0F7FF` background, `primary` text. This is the single visual cue for "you are here" in navigation.
- **Tabs (active tab)** — `primary` text and a 2 px `primary` underline. Inactive tabs are `on-surface-variant`. No background fill on tabs at any state. This visual rule applies only to page-content tabs. System tabs use their separate confirmed visual and geometry rules in `framework-guidelines.md` §7.1.
- **Table (header row)** — `surface-container` background, `title-md` typography (14 px / 600). No zebra striping by default. 表格正文、行高、内边距、边框与交互的权威值见[列表与表格规范](list-table-guidelines.md)；新页面统一使用 Ant Design Table（表格组件），不沿用旧16px表头内边距。悬停状态优先，但不覆盖禁用和异常的业务语义。
- **Tag** — small categorical label. 4 px radius, 12 px font, low-saturation pastel fills from the preset palette. Never use a tag for a critical state — use Alert or Badge.
- **Alert** — semantic feedback surface. Success, warning, error, and info alerts use pale semantic backgrounds with normal text color; the status is communicated by icon and tint, not by low-contrast colored body text.
- **Badge status dot** — compact status indicator. Critical status may use `error` fill, but the dot is not a substitute for text in accessibility-critical flows.
- **Tooltip** — high-contrast inverse surface: `rgba(0,0,0,0.85)` background, white text. Always positioned by the framework, never manually pinned.
- **Dropdown menu (item hover)** — `surface-container` fill on hover, no text-color change. The hover affordance is enough.

## Business Components

业务组件是面向同驰业务数据的可复用选择与关联控件。实现时应使用有明确业务语义的选择器，而不是只把普通输入框改成相似外观。触发器沿用 Select/Input 的基础样式及状态；具体尺寸、筛选字段和单选／多选策略按业务组件定义，不从本节默认推断。

### 业务选择组件目录

| 业务组件 | 选择能力与适用边界 |
| --- | --- |
| 选择类目（父子都可选） | 树形层级中父级和子级均可作为有效结果；回显需能区分层级相同或名称重复的节点。 |
| 选择类目（只能选择最子类目） | 树形层级中仅允许选择当前分支最末级节点；父级节点用于展开和浏览，不作为最终值。 |
| 选择品牌 | 从品牌业务数据中检索并选择，回显品牌标识及名称。 |
| 选择供应商 | 从供应商业务数据中检索并选择，回显可区分的供应商信息。 |
| 选择用户 | 从用户数据中检索并选择，回显可区分的用户身份信息。 |
| 选择商品 | 从商品数据中检索并选择；结果应以足以区分商品的业务标识和名称呈现。 |
| 选择部门 | 从组织部门层级中浏览、检索和选择，回显部门路径或可区分名称。 |
| 选择职位 | 从职位数据中检索并选择；若职位依赖组织或部门范围，遵循页面传入的业务范围。 |
| 关联权限点 | 浏览并关联权限点；展示权限层级及选中状态，避免将权限名称相同但节点不同的项目混为一项。 |
| 选择区域 | 从区域层级中浏览、检索和选择；是否允许选择父级由具体业务定义。 |
| 选择标签 | 从标签数据中检索并选择，已选项应清晰可识别且可按业务规则移除。 |
| 选择覆盖门店 | 从门店数据中检索并选择；范围或批量选择以页面业务规则为准。 |
| 选择检查项 | 从检查项数据中检索并选择；必要时保留检查项的分类或所属信息，避免同名项歧义。 |

以上目录中的“回显身份信息”“保留路径”等描述用于保证结果可辨认；不规定具体字段、列数、默认排序或数据权限。用户提供的业务组件参考画板包含多种选择器与列表组合示例，具体细节以对应业务定义为准。

### 通用交互约束

1. **明确选择模式。** 打开选择器时应保持当前字段上下文。**已确认（2026-12-02）：**选择器组件体系需支持单选与多选配置，允许清空；具体业务按需求选择单选或多选，不表示每个选择器同时展示两种模式。检索字段按业务诉求配置，默认沿用此前提供的稿件。停用或无权限数据不可选，并呈只读态；具体结果字段遵循业务稿件，保持身份可辨认。跨页选择保留。
2. **检索与层级浏览并存。** 树形数据支持按层级浏览；需要检索时，搜索结果应保留足以识别其父级路径的信息。搜索、展开和切换范围不能静默清除已选值。
3. **结果可辨认。** 候选项和已选项使用稳定业务标识区分同名数据；确认后在触发器回填可移除标签。超出单行可用空间时显示「+N」，悬停或聚焦查看剩余标签。
4. **确认与取消语义一致。** 在明确提供“确定／取消”的选择弹层中，确定提交本次选择；取消按本节的未保存规则处理。若组件采用即时生效或点击即选，必须在业务规则中说明，不混用两种提交语义。
5. **状态完整。** 组件应覆盖默认、悬停、聚焦、已选、禁用、加载、无结果和错误状态；颜色沿用 [视觉基础](../../schemas/base-style.schema.md) 与既有组件令牌，不新增未确认色值。权限不足的数据和操作按业务授权策略处理，不泄露无权访问内容。
6. **键盘和可访问性。** 可聚焦控件需提供可见焦点；树、列表和多选项的键盘操作遵循所用 Ant Design 组件的语义，并确保选中状态不只依赖颜色表达。
7. **回显与编辑。** 编辑场景先回显已保存值；异步加载未完成时区分加载和空值，不能把尚未加载的数据误显示为“未选择”。数据失效或权限变化时给出可理解的异常反馈，不静默替换为其他值。

提交前复核已选项的状态和权限。选项停用、被删除或权限失效时，在「已选」区集中标出失效项并允许直接移除，即使条目来自其他页或分类也可操作。保留仍有效的勾选，待用户调整后再提交。

### 组合式业务对话框

两个或三个业务模块组成的选择对话框，按“模块分区 + 明确的选择结果区 + 统一提交区”组织。模块代表互相关联的业务步骤或数据视图，不因放入同一对话框就合并成一个难以区分的列表。公共对话框外壳沿用[弹窗与页面跳转规范](popup-navigation-guidelines.md)的尺寸、安全区、蒙层和按钮规则；选择结果若以表格呈现，同时遵循[列表与表格规范](list-table-guidelines.md)。

#### 两模块模式

用于两个需要并列浏览或逐步联动的业务模块。参考画板可见左、右两个主要内容区，呈现树／分类与对应结果列表等组合。布局应让两个模块的归属清楚，保持各自必要的筛选与滚动区域；当前模块、过滤条件和选中结果需有明确状态。模块间存在依赖时，切换上游条件后只更新相关下游数据，并依业务定义处理不再匹配的旧选择；不得静默保留无效关联。

**已确认｜右侧已选模块：**两模块和三模块的已选区域默认 **220 px**，按业务可配置 **200–320 px**。两模块在窄屏空间不足时上下排列。

#### 三模块模式

用于三个有关联的业务模块。参考画板展示三个模块的组合布局，可按主数据、关联数据和已选／详情结果形成层级关系；视觉上需清晰表达从左到右或从上游到下游的依赖，不将三块压成一个无分组表格。分类树宽度按业务配置，候选区占剩余宽度。窄屏优先收起分类树，通过「分类」入口打开。带分页的候选区独立滚动，分页吸底，对话框「确定／取消」保持可见。

#### 组合对话框的提交约定

表单传入字段当前值和业务条件，选择器维护临时勾选并回传确认后的结果。业务页签切换时，表单草稿留在原页签。验收覆盖确认回填，以及有改动退出时全局确认的保存、放弃和停留行为。

- 标题说明当前业务任务；模块标题说明各区域负责的对象或步骤。
- 已选结果应持续可见，并能区分来自哪个模块或上游条件；如支持移除，移除后同步更新依赖模块。
- 确定只提交完整且有效的最终关系。若业务要求自动保存或即时提交，应明确标注其生效时点和撤销方式。
- 加载、空结果、错误和无权限状态按各自模块展示，不用空白区域代替反馈；加载或切换上游数据时，避免旧结果被误认为新条件下的有效结果。
- **已确认｜保留已提交结果：**关闭后再次打开时保留已提交结果，并按已保存值回显。
- 关闭、返回或切换导致退出时，有改动则使用[全局未保存确认](../../modules/overlay/pattern.schema.md)。「取消」保留改动并留在原处，「不保存」保留上次确认的值并执行原退出动作，「保存」应用当前选择后执行原退出动作。对话框内切换分类、查询或翻页保留临时勾选。

当前画板缩放下无法可靠辨认完整字段文案、尺寸标注及全部异常状态，本节仅沉淀可确认的模块组合模式和通用交互边界，不将示例中的微小标注当作定稿参数。

### 来源画板

- [业务选择组件与关联组件](https://mastergo.com/goto/Y5ayyo9V?page_id=928:330450&layer_id=928:431943&file=154565845141502)
- [三个模块构成的业务对话框](https://mastergo.com/goto/Y5aA2MBz?page_id=928:330450&layer_id=928:372972&file=154565845141502)
- [两个模块构成的业务对话框](https://mastergo.com/goto/Y5aATA00?page_id=928:330450&layer_id=928:373934&file=154565845141502)

## Customization

Every value in the YAML above is a **default** for the system's light theme. Theming is broader than Design Token replacement: it includes algorithmic derivation, component-scoped overrides, dynamic switching, nested theme scopes, CSS variable output, static token consumption, and zero-runtime CSS extraction. See [Customize Theme](https://ant.design/docs/react/customize-theme.md) for the complete runtime API and examples.

The primary theme configuration entry is `ConfigProvider`'s `theme` prop:

1. **Seed token overrides.** Pass `theme.token` to `ConfigProvider` to replace any seed. The primary and semantic color seeds (`colorPrimary`, `colorSuccess`, `colorWarning`, `colorError`, `colorInfo`) expand into derived gradients, while `colorBgBase` and `colorTextBase` drive neutral surfaces and text. Spacing, radius, and font-size seeds work the same way.

2. **Algorithm switching.** Set `theme.algorithm` to swap the derivation logic. `defaultAlgorithm`, `darkAlgorithm`, and `compactAlgorithm` can be used alone or composed as an array — do not invert colors manually; the algorithms account for non-linear palette, surface, shadow, and size relationships.

3. **Component-level overrides.** `theme.components.Button` (or any component's token namespace) can override a single component's Component Token and consumed Alias Token without affecting others. In component config, `algorithm` can opt that component into token derivation when the override should still follow seed-token relationships.

4. **Runtime scope.** Themes can switch dynamically by changing `ConfigProvider.theme`, and nested `ConfigProvider` instances create local themes that inherit unchanged tokens from their parent. Static APIs such as `message.xxx`, `Modal.xxx`, and `notification.xxx` do not automatically receive the surrounding context; use hook-based APIs, `App`, or explicit context holders when themed static feedback is required.

5. **Token consumption and output.** Use `theme.useToken()` inside React and `theme.getDesignToken()` outside React to consume resolved tokens. Use `theme.cssVar` when CSS variables are needed, and `theme.zeroRuntime` with prebuilt or extracted CSS when runtime style generation must be disabled.

For custom theme generation, keep the system's interaction structure, density, state feedback, and component semantics first. Then change the smallest necessary seed set: usually `colorPrimary`, status colors, `borderRadius`, `fontFamily`, `fontSize`, and neutral surface bases. Brand pages may look distinct, but forms, tables, navigation, overlays, focus states, and validation feedback should still feel like this system. Avoid generating custom CSS rules that bypass tokens, algorithms, `theme.components`, CSS variables, or extracted static styles; if a theme cannot be expressed through those official layers, treat that as a design-system extension rather than a one-off page style.

基础组件与基础图标遵循 Ant Design。日期、日期范围分别使用 DatePicker、RangePicker，业务扩展沿用原组件 API、交互与状态。

公共选择器的查询字段、结果列、已选摘要与原稿对应见[公共选择器字段对应](selector-field-mapping.md)。
