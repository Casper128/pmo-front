import { useMemo, type ReactNode } from 'react';
import { DraftsContext } from './drafts-context';
import type { SendPhase } from './send-phase';
import { useDraftActions } from './use-draft-actions';
import { useDraftRecords } from './use-draft-records';
import { useSendAllRecords } from './use-send-all-records';

export interface DraftsProviderProps {
  readonly children: ReactNode;
  readonly initialSendPhase?: SendPhase;
}

export function DraftsProvider({ children, initialSendPhase = 'idle' }: DraftsProviderProps) {
  const { records, getRecords, commit, removeSent } = useDraftRecords();
  const { phase, locked, progress, isLocked, reset, sendAll, retrySendLogs, continueAfterSend } =
    useSendAllRecords({ initialPhase: initialSendPhase, getRecords, removeSent });
  const actions = useDraftActions({ getRecords, commit, isLocked, resetSendTracking: reset });
  const status = useMemo(
    () => ({ sendLocked: locked, sendAll }),
    [locked, sendAll],
  );
  const sendProgress = useMemo(
    () => ({ sendPhase: phase, sendProgress: progress, retrySendLogs, continueAfterSend }),
    [phase, progress, retrySendLogs, continueAfterSend],
  );

  const value = useMemo(
    () => ({ records, actions, status, progress: sendProgress }),
    [records, actions, status, sendProgress],
  );

  return <DraftsContext.Provider value={value}>{children}</DraftsContext.Provider>;
}
