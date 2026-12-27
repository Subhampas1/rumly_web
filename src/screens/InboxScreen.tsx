import React, { useMemo, useState } from 'react';
import { Check, MessageSquare, PhoneCall, X, Building2 } from 'lucide-react';
import { doc, updateDoc } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import { useRoomee } from '../context/RoomeeContext';
import type { ChatMessage } from '../types/roomee';
import { formatRelativeTime } from '../utils/helpers';
import { sanitizePhoneForTel } from '../utils/security';
import { t } from '../utils/i18n';

interface InboxScreenProps {
  onRequireAuth: () => void;
  onOpenChat: (params: {
    propertyId: string;
    propertyTitle: string;
    finderEmail: string;
    ownerEmail: string;
  }) => void;
}

export const InboxScreen: React.FC<InboxScreenProps> = ({
  onRequireAuth,
  onOpenChat,
}) => {
  const { firebaseUser, messages, visitRequests, listingsById, language, showToast } =
    useRoomee();
  const [activeTab, setActiveTab] = useState<'messages' | 'calls'>('messages');
  const myEmail = firebaseUser?.email?.toLowerCase() ?? '';

  // Group real-time chat threads by (propertyId, finderEmail)
  const chatThreads = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        propertyId: string;
        finderEmail: string;
        ownerEmail: string;
        lastMessage: ChatMessage;
      }
    >();

    messages.forEach((m) => {
      const key = `${m.propertyId}__${m.finderEmail}`;
      const existing = map.get(key);
      if (!existing || m.timestamp > existing.lastMessage.timestamp) {
        map.set(key, {
          key,
          propertyId: m.propertyId,
          finderEmail: m.finderEmail,
          ownerEmail: m.ownerEmail,
          lastMessage: m,
        });
      }
    });

    return Array.from(map.values()).sort(
      (a, b) => b.lastMessage.timestamp - a.lastMessage.timestamp
    );
  }, [messages]);

  // Callback requests ONLY
  const callbackRequests = useMemo(() => {
    return visitRequests
      .filter((r) => r.bookingType === 'Callback Request')
      .sort((a, b) => (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt));
  }, [visitRequests]);

  const updateCallbackStatus = async (
    id: string,
    status: 'Accepted' | 'Rejected'
  ) => {
    try {
      await updateDoc(doc(db, 'visit_requests', id), {
        status,
        updatedAt: Date.now(),
      });
      showToast(
        status === 'Accepted' ? 'Callback marked accepted' : 'Callback declined',
        'info'
      );
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `visit_requests/${id}`);
    }
  };

  if (!firebaseUser) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-6 text-center pb-28 lg:pb-10">
        <div className="glass-elevated rounded-[26px] p-7 max-w-sm w-full">
          <MessageSquare className="w-11 h-11 mx-auto mb-3 text-[var(--accent)]" />
          <h2 className="font-display text-xl font-bold mb-1.5">
            Messages &amp; Calls
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mb-5">
            Sign in to chat directly with hosts and manage callback requests.
          </p>
          <button
            onClick={onRequireAuth}
            className="w-full h-12 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-sm font-semibold cursor-pointer"
          >
            Sign In to Continue
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto no-scrollbar pb-28 lg:pb-10 px-4 sm:px-6 lg:px-10 pt-5 max-w-[1200px] mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
        <h1 className="font-display text-2xl sm:text-[28px] font-bold tracking-tight">
          {t(language, 'messagesAndCalls')}
        </h1>

        {/* Exactly 2 tabs: Messages and Calls */}
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-[22px] glass-surface sm:w-[320px]">
          <button
            onClick={() => setActiveTab('messages')}
            className={`h-10 rounded-[18px] font-ui text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              activeTab === 'messages'
                ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>{t(language, 'messages')} ({chatThreads.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('calls')}
            className={`h-10 rounded-[18px] font-ui text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
              activeTab === 'calls'
                ? 'bg-[var(--chip-selected-bg)] text-[var(--chip-selected-fg)]'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            <PhoneCall className="w-3.5 h-3.5" />
            <span>{t(language, 'calls')} ({callbackRequests.length})</span>
          </button>
        </div>
      </div>

      {activeTab === 'messages' ? (
        <div className={chatThreads.length === 0 ? '' : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5'}>
          {chatThreads.length === 0 ? (
            <div className="glass-surface rounded-[24px] p-8 text-center max-w-md mx-auto">
              <MessageSquare className="w-10 h-10 mx-auto mb-2.5 text-[var(--accent)] opacity-70" />
              <h3 className="font-display text-base font-bold mb-1">
                No conversations yet
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Tap "Message Host" on any stay to start a real-time chat.
              </p>
            </div>
          ) : (
            chatThreads.map((thread) => {
              const prop = listingsById.get(thread.propertyId);
              const peer =
                myEmail === thread.ownerEmail
                  ? thread.finderEmail
                  : thread.ownerEmail;
              const unread = thread.lastMessage.senderEmail !== myEmail;

              return (
                <button
                  key={thread.key}
                  onClick={() =>
                    onOpenChat({
                      propertyId: thread.propertyId,
                      propertyTitle: prop?.title || 'Stay Inquiry',
                      finderEmail: thread.finderEmail,
                      ownerEmail: thread.ownerEmail,
                    })
                  }
                  className="w-full glass-elevated rounded-[22px] p-3.5 flex items-center gap-3 text-left cursor-pointer active:scale-[0.99] transition"
                >
                  {prop?.imageUrl ? (
                    <img
                      src={prop.imageUrl}
                      alt={prop.title}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      decoding="async"
                      className="w-13 h-13 rounded-[16px] object-cover shrink-0"
                    />
                  ) : (
                    <div className="w-13 h-13 rounded-[16px] bg-[var(--accent-container)] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5 text-[var(--accent)]" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-sm font-bold truncate">
                        {prop?.title || 'Property Chat'}
                      </h3>
                      <span className="text-[11px] text-[var(--text-secondary)] shrink-0">
                        {formatRelativeTime(thread.lastMessage.timestamp)}
                      </span>
                    </div>
                    <div className="text-[11px] font-ui text-[var(--accent)] truncate">
                      {peer}
                    </div>
                    <p
                      className={`text-xs truncate mt-0.5 ${
                        unread
                          ? 'font-semibold text-[var(--text-primary)]'
                          : 'text-[var(--text-secondary)]'
                      }`}
                    >
                      {thread.lastMessage.senderEmail === myEmail ? 'You: ' : ''}
                      {thread.lastMessage.text}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      ) : (
        <div className={callbackRequests.length === 0 ? '' : 'grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5'}>
          {callbackRequests.length === 0 ? (
            <div className="glass-surface rounded-[24px] p-8 text-center max-w-md mx-auto">
              <PhoneCall className="w-10 h-10 mx-auto mb-2.5 text-[var(--verified-fg)] opacity-70" />
              <h3 className="font-display text-base font-bold mb-1">
                No callback requests
              </h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Use "Request Callback" on a stay so hosts can reach back out safely.
              </p>
            </div>
          ) : (
            callbackRequests.map((cb) => {
              const isHost = cb.ownerEmail === myEmail;
              return (
                <div
                  key={cb.id}
                  className="glass-elevated rounded-[22px] p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-display text-sm font-bold truncate">
                        {cb.propertyTitle}
                      </h3>
                      <p className="text-xs text-[var(--text-secondary)] truncate">
                        {isHost
                          ? `From: ${cb.requesterName || cb.requesterEmail}`
                          : `Host: ${cb.ownerEmail}`}
                      </p>
                    </div>
                    <span
                      className="px-2.5 py-1 rounded-full text-[11px] font-ui font-semibold shrink-0"
                      style={{
                        background:
                          cb.status === 'Accepted'
                            ? 'var(--verified-bg)'
                            : cb.status === 'Rejected'
                            ? 'var(--rejected-bg)'
                            : 'var(--pending-bg)',
                        color:
                          cb.status === 'Accepted'
                            ? 'var(--verified-fg)'
                            : cb.status === 'Rejected'
                            ? 'var(--rejected-fg)'
                            : 'var(--pending-fg)',
                      }}
                    >
                      {cb.status}
                    </span>
                  </div>

                  {cb.notes && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      "{cb.notes}"
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      {formatRelativeTime(cb.createdAt)}
                    </span>

                    {isHost && (
                      <div className="flex items-center gap-2">
                        {sanitizePhoneForTel(cb.requesterPhone) && (
                          <a
                            href={`tel:${sanitizePhoneForTel(cb.requesterPhone)}`}
                            className="h-8 px-3 rounded-full bg-[var(--accent)] text-[var(--on-accent)] font-ui text-xs font-semibold inline-flex items-center gap-1"
                          >
                            <PhoneCall className="w-3 h-3" />
                            Call
                          </a>
                        )}
                        {cb.status === 'Pending' && (
                          <>
                            <button
                              onClick={() => updateCallbackStatus(cb.id, 'Accepted')}
                              aria-label="Accept callback"
                              className="w-8 h-8 rounded-full bg-[var(--verified-bg)] text-[var(--verified-fg)] flex items-center justify-center cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => updateCallbackStatus(cb.id, 'Rejected')}
                              aria-label="Decline callback"
                              className="w-8 h-8 rounded-full bg-[var(--rejected-bg)] text-[var(--rejected-fg)] flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
};
