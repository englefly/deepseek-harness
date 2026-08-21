# Agent Note: Web chat scan mode — collapse settled replies

Status: implemented

[English](2026-08-21-web-chat-collapse-replies.md) | 中文

## Problem

长对话里绝大部分是 DeepSeek 的回复，读者自己的提问才是他们要扫读的稀疏行。此前没有任何办法把回复缩小来更快地找到提问：每条已结算的助手消息都按完整高度渲染，回到某条提问前必须滚动经过此前所有回答。

## Decision

聊天视图带有会话级的「先扫问题」模式，即声明式 chat store 中的 `repliesCollapsed`。消息流上方的 `收起回复` / `展开回复` 控件负责切换，仅当消息流中出现 `assistant-step` 节点时才可见；该标志保存在 store 中，因此在视图页签切换与重载后仍然保留，并以共享 `ChatNodeOwnerProps` 所有者货币上的新字段 `repliesCollapsed` 到达 keyed 的 `assistant-step` 渲染器（这是该 keyed 席位 sanctioned 的 parent-knows → owner-props 通道）。

模式开启时，已结算或中断的回复渲染为一条 24px 的摘要行——箭头、`回复` 标签与省略号截断的首行文本——而不是 markdown 正文。点击摘要会就地展开该消息，展开后的消息保留折叠条，读者无需退出模式即可重新收起。运行中的回复永不会被折叠：流式输出保持可见。仅含工具头块的步骤在两种模式下都保持不可见，与既有的空壳规则一致。

## Alternatives considered

**仅提供逐条折叠箭头。** 被拒绝：需求是找到提问，需要一次手势收起所有回复，而不是每条消息多点一次。

**运行中的回复也折叠。** 被拒绝：读者看着回复流入时，实时输出会藏到折叠后面，违背该模式的阅读辅助目的。

**聊天视图内的组件局部状态。** 被拒绝：切换到轨迹视图再回来会重挂载聊天视图，从而静默重置该模式；声明式 store 让该偏好跨重挂载与重载保留。

**在 keyed 节点 slot 上挂 store 而不是 owner-prop 字段。** 被拒绝：折叠标志由父视图在渲染点决定，owner-props 通道更简单且是 sanctioned 路线；它只在共享所有者货币上增加一个字段，非助手渲染器会忽略它。

## Consequences

读者现在可以扫读长对话找到自己的提问，只展开停留的那条回复。该模式是查看偏好而非会话数据：不会新增任何日志内容，回放与持久化不受影响。代价是每个会话多一个持久化 store 字段，以及 `assistant-step` 节点多一条必须与 `AssistantMarkdown` 可见性规则保持一致的渲染路径。

## Testing

`chat-view.client.spec.tsx` 固定了开关可见性（仅在有助手节点时）、折叠为摘要与单条展开行为、模式关闭时的恢复、运行中回复的例外，以及仅含工具头的不可见性；`chat-store.client.spec.ts` 覆盖新 action 与持久化 init 形状。Web 快照 golden 捕获了聊天记录中的新控件行。
