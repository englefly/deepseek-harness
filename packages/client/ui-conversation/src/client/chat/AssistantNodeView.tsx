// AssistantNodeView: the keyed 'assistant-step' renderer. In the chat view's
// scan-questions-first mode (`repliesCollapsed`) a settled reply folds into a
// one-line summary row — chevron, role label, and the first text line — that
// expands just that message on click; running replies always stay visible so
// live output never hides behind the fold.

import { memo, useMemo, useState } from 'react'
import type { AssistantBlock } from '@deepseek-ai/dsh-client-runtime/client'
import { IconChevronDownOutline14, IconChevronRightOutline14 } from '@deepseek-ai/dsh-client-ui-primitives'
import type { ChatNodeViewProps, TurnTailOwnerProps } from '../contract/slots.ts'
import { AssistantMarkdown } from './AssistantMarkdown.tsx'
import { assistantText } from './turn-assistant.ts'
import css from './AssistantNodeView.module.css'

/** First text line of the reply, the summary row's identifying preview. */
function replyPreview(blocks: readonly AssistantBlock[]): string {
  const line = assistantText(blocks).split('\n', 1)[0] ?? ''
  return line.trim()
}

/** Whether the node paints any non-tool content (mirrors AssistantMarkdown's
 * shell rule so a tool-head-only step stays invisible in both modes). */
function hasReplyContent(blocks: readonly AssistantBlock[]): boolean {
  return blocks.some(block => block.kind !== 'tool-call')
}

/** Streaming, settled, and interrupted Assistant states share one keyed renderer instance. */
export const AssistantNodeView = memo(function AssistantNodeView({
  node, useTurnData, openFile, renderMessageImages, fileMentions, repliesCollapsed, t,
}: ChatNodeViewProps<'assistant-step'>) {
  const data = node.data
  const turn = node.location.kind === 'turn' || node.location.kind === 'step'
    ? node.location.turn
    : undefined
  const tail = useTurnData('turn-tail')
  const owner = useMemo<TurnTailOwnerProps | undefined>(() => {
    if (turn?.status !== 'closed' || data.finalNode === undefined) return undefined
    if (tail?.closing?.finalNode.seq !== data.finalNode.seq) return undefined
    return { turn, seq: data.finalNode.seq, openFile }
  }, [data.finalNode, openFile, tail, turn])
  const mentions = useMemo(
    () => owner === undefined ? undefined : fileMentions(owner),
    [fileMentions, owner],
  )
  const [expanded, setExpanded] = useState(false)
  // A running reply stays fully visible; a settled (or interrupted) one folds
  // while the scan mode is on and this message has not been expanded.
  const collapsible = repliesCollapsed && data.status !== 'running'
  const collapsed = collapsible && !expanded

  if (!hasReplyContent(data.blocks) && data.status === 'settled') return null
  if (collapsed) {
    const preview = replyPreview(data.blocks)
    return (
      <div className={css.root} data-reply-summary="">
        <button
          type="button"
          className={css.summaryToggle}
          aria-expanded={false}
          aria-label={preview === '' ? t('chat.reply') : `${t('chat.reply')} ${preview}`}
          onClick={() => { setExpanded(true) }}
        >
          <IconChevronRightOutline14 className={css.summaryChevron} />
          <span className={css.summaryLabel}>{t('chat.reply')}</span>
          {preview !== '' && <span className={css.summaryPreview}>{preview}</span>}
        </button>
      </div>
    )
  }
  return (
    <div className={css.root} data-reply-expanded={collapsible || undefined}>
      {collapsible && (
        <button
          type="button"
          className={css.expandBar}
          aria-expanded
          onClick={() => { setExpanded(false) }}
        >
          <IconChevronDownOutline14 className={css.expandBarChevron} />
          <span className={css.expandBarLabel}>{t('chat.reply')}</span>
        </button>
      )}
      <AssistantMarkdown
        blocks={data.blocks}
        streaming={data.status === 'running'}
        interrupted={data.status === 'interrupted'}
        renderMessageImages={renderMessageImages}
        mentions={mentions}
        t={t}
      />
    </div>
  )
})
