# 同驰流程状态 Schema

## 呈现位置

列表状态列使用同驰语义色标签，保留状态文字。系统内详情页签可在标题区右侧呈现对应状态章，状态可由详情摘要体现。流程详情省略重复状态标签时，状态章使用状态文字作为替代文本。状态章为随状态变化的装饰图，使用原始 80 × 80 SVG 等比显示，旁边已有可读文字时使用空 alt。状态章按业务实际状态选用。

## 状态映射

| 状态 | 标签颜色 | 状态章 |
| --- | --- | --- |
| 草稿 | 中性灰 | [draft.svg](../../assets/workflow-status/draft.svg) |
| 审批中 | 信息蓝 | [in-review.svg](../../assets/workflow-status/in-review.svg) |
| 待执行 | 警示橙 | [pending-execution.svg](../../assets/workflow-status/pending-execution.svg) |
| 已通过 | 成功绿 | [approved.svg](../../assets/workflow-status/approved.svg) |
| 已驳回 | 错误红 | [rejected.svg](../../assets/workflow-status/rejected.svg) |
| 已撤回 | 中性灰 | [recalled.svg](../../assets/workflow-status/recalled.svg) |
| 已撤销 | 中性灰 | [withdrawn.svg](../../assets/workflow-status/withdrawn.svg) |
| 已作废 | 错误红 | [voided.svg](../../assets/workflow-status/voided.svg) |

标签颜色继承主题内对应语义并保证文字可读。提交、审批、驳回和撤回的事件摘要，以及通过确认和驳回原因对话框，按消息与浮层专项和对应业务流程使用。状态资产映射本身不决定流程迁移或操作权限。
