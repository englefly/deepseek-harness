# Agent Note: Web chat scan mode — collapse settled replies

Status: implemented

English | [中文](2026-08-21-web-chat-collapse-replies.zh.md)

## Problem

A long conversation is mostly DeepSeek's replies; the reader's own questions are the sparse rows they must scan for. Nothing let them shrink the replies to find those questions faster: every settled assistant message rendered at full height, so navigating back to a specific question meant scrolling past every prior answer.

## Decision

The chat view carries a per-session scan-questions-first mode, `repliesCollapsed` in the declared chat store. A `收起回复` / `展开回复` control above the flow toggles it, visible only once the flow contains an `assistant-step` node; the flag rides the store, so it survives view-tab switches and reloads, and it reaches the keyed `assistant-step` renderer as a new `repliesCollapsed` field on the shared `ChatNodeOwnerProps` owner currency (the sanctioned parent-knows → owner-props channel for the keyed seat).

While the mode is on, a settled or interrupted reply renders as one 24px summary row — chevron, `回复` label, and the first text line as an ellipsized preview — instead of its markdown body. Clicking the summary expands only that message in place, and an expanded message keeps a fold-back bar so the reader can re-collapse it without leaving the mode. A running reply never folds: live output stays visible while streaming. A step whose blocks are only tool-call heads stays invisible in both modes, matching the existing empty-shell rule.

## Alternatives considered

**Per-message collapse chevrons only.** Rejected: the request is to find the questions, which needs a one-gesture collapse of every reply, not an extra click per message.

**Collapse running replies too.** Rejected: the reader watching a reply stream in would lose the live output behind the fold, defeating the mode's reading aid.

**Component-local collapse state in the chat view.** Rejected: switching to the trajectory view and back remounts the chat view, which would silently reset the mode; the declared store keeps the preference across remounts and reloads.

**A store handle on the keyed node slot instead of an owner-prop field.** Rejected: the collapse flag is decided by the parent view at the render site, so the owner-props channel is the simpler, sanctioned route; it adds one field to the shared owner currency that non-assistant renderers ignore.

## Consequences

Readers can now skim a long transcript for their own questions and expand only the reply they stopped on. The mode is a viewing preference, not session data: nothing new is logged, and replay and persistence are unaffected. The cost is one persisted store field per session and a second rendering path for the `assistant-step` node that must stay in sync with `AssistantMarkdown`'s visibility rule.

## Testing

`chat-view.client.spec.tsx` pins the toggle visibility (only with an assistant node), the fold-to-summary and one-message expansion behavior, the restore on mode-off, the running-reply exception, and the tool-head-only invisibility; `chat-store.client.spec.ts` covers the new action and persisted init shape. The web snapshot goldens capture the new control row in the chat transcript.
