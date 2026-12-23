// fork(opencode): approval cards of ended tool calls — see docs/fork/opencode-overlay.md
import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { IMessageAcpPermission, IMessagePermission, TMessage } from '@/common/chat/chatLib';
import MessageAcpPermission from '@/renderer/pages/conversation/Messages/acp/MessageAcpPermission';
import MessagePermission from '@/renderer/pages/conversation/Messages/components/MessagePermission';
import {
  buildMessageIndex,
  composeMessageWithIndex,
  MessageListProvider,
  useUpdateMessageList,
} from '@/renderer/pages/conversation/Messages/hooks';

const { confirm } = vi.hoisted(() => ({ confirm: vi.fn() }));
vi.mock('@/common', () => ({ ipcBridge: { conversation: { confirmation: { confirm: { invoke: confirm } } } } }));
vi.mock('@/common/adapter/ipcBridge', () => ({ conversation: { confirmMessage: { invoke: confirm } } }));
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }));

const live = {
  id: 'm1',
  conversation_id: 'c1',
  type: 'acp_permission',
  position: 'left',
  content: {
    session_id: 's1',
    tool_call: { tool_call_id: 'call-1', title: 'touch a.txt', kind: 'execute', raw_input: { command: 'touch a.txt' } },
    options: [{ option_id: 'once', name: 'Allow once', kind: 'allow_once' }],
  },
} as IMessageAcpPermission;

const recovered = {
  id: 'm1',
  conversation_id: 'c1',
  type: 'permission',
  position: 'left',
  content: {
    id: 'call-1',
    call_id: 'call-1',
    title: 'touch a.txt',
    description: '',
    options: [{ label: 'Allow once', value: 'once' }],
  },
} as IMessagePermission;

const toolCall = (status: string, tool_call_id = 'call-1') =>
  ({
    id: tool_call_id,
    conversation_id: 'c1',
    type: 'acp_tool_call',
    position: 'left',
    content: { session_id: 's1', update: { session_update: 'tool_call', tool_call_id, status } },
  }) as unknown as TMessage;

let setList: ReturnType<typeof useUpdateMessageList>;
const Grab = () => {
  setList = useUpdateMessageList();
  return null;
};

describe.each([
  ['live', <MessageAcpPermission key='live' message={live} />],
  ['recovered', <MessagePermission key='recovered' message={recovered} />],
])('%s approval card', (_name, card) => {
  const button = () => screen.queryByRole('button', { name: 'Allow once' });

  beforeEach(() => {
    confirm.mockReset().mockResolvedValue(undefined);
    render(
      <MessageListProvider value={[]}>
        <Grab />
        {card}
      </MessageListProvider>
    );
  });

  it.each(['pending', 'in_progress'])('can be answered while its call is %s', (status) => {
    act(() => setList([toolCall(status), toolCall('failed', 'another-call')]));
    expect(button()).toBeInTheDocument();
  });

  it.each(['failed', 'completed'])('has no buttons once its call has %s', (status) => {
    act(() => setList([toolCall(status)]));
    expect(button()).not.toBeInTheDocument();
    expect(screen.getAllByText('touch a.txt').length).toBeGreaterThan(0);
  });

  it('keeps saying that the answer was sent', async () => {
    fireEvent.click(button()!);
    await screen.findByText('messages.responseSentSuccessfully');
    act(() => setList([toolCall('completed')]));
    expect(screen.getByText('messages.responseSentSuccessfully')).toBeInTheDocument();
  });
});

describe('error notice of a failed turn', () => {
  // Every frame of a turn carries the same msg_id.
  const add = (list: TMessage[], message: unknown) =>
    composeMessageWithIndex({ conversation_id: 'c1', msg_id: 'turn', ...(message as TMessage) }, list, index);
  let index = buildMessageIndex([]);
  const notice = (content: string) => ({ id: 'tip', type: 'tips', position: 'center', content: { content } });

  beforeEach(() => {
    index = buildMessageIndex([]);
  });

  it.each([
    ['tool card', toolCall('failed')],
    ['reply', { id: 't', type: 'text', position: 'left', content: { content: 'Half a sen' } }],
  ])('does not replace the %s before it', (_name, before) => {
    const list = add(add([], before), notice('lost'));
    expect(list.map((m) => m.type)).toEqual([(before as TMessage).type, 'tips']);
  });

  it('still updates an earlier notice in place', () => {
    const list = add(add(add([], toolCall('failed')), notice('one')), notice('two'));
    expect(list).toHaveLength(2);
    expect(list[1].content).toEqual({ content: 'two' });
  });
});
