// fork(opencode): approval cards of ended tool calls — see docs/fork/opencode-overlay.md
import { useMessageList } from './hooks';

/**
 * Whether the tool call an approval card asks about is already over: the turn was stopped,
 * the agent process ended, or another window answered. Nobody waits for an answer then.
 */
export const useToolCallEnded = (toolCallId: string | undefined): boolean =>
  useMessageList().some((message) => {
    if (message.type !== 'acp_tool_call') return false;
    const update = message.content?.update;
    return (
      Boolean(toolCallId) &&
      update?.tool_call_id === toolCallId &&
      (update.status === 'completed' || update.status === 'failed')
    );
  });
