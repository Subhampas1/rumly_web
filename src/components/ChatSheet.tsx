import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Send, MessageSquare } from 'lucide-react';
import { addDoc, collection } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase/config';
import { useRoomee } from '../context/RoomeeContext';
import { GlassBottomSheet } from './GlassBottomSheet';
import { formatRelativeTime } from '../utils/helpers';

export interface ActiveChatTarget {
  propertyId: string;
  propertyTitle: string;
  finderEmail: string;
  ownerEmail: string;
}

interface ChatSheetProps {
  target: ActiveChatTarget | null;
  onClose: () => void;
}

export const ChatSheet: React.FC<ChatSheetProps> = ({ target, onClose }) => {
  const { firebaseUser, messages, showToast } = useRoomee();
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  const myEmail = firebaseUser?.email?.toLowerCase() ?? '';

  const threadMessages = useMemo(() => {
    if (!target) return [];
    return messages.filter(
      (m) =>
        m.propertyId === target.propertyId &&
        m.finderEmail === target.finderEmail.toLowerCase()
    );
  }, [messages, target]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length, target]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target || !myEmail || !text.trim()) return;
    setSending(true);
    const payload = {
      propertyId: target.propertyId,
      finderEmail: target.finderEmail.toLowerCase(),
      senderEmail: myEmail,
      ownerEmail: target.ownerEmail.toLowerCase(),
      text: text.trim(),
      timestamp: Date.now(),
    };
    try {
      await addDoc(collection(db, 'messages'), payload);
      setText('');
    } catch (err) {
      showToast('Could not send message', 'error');
      handleFirestoreError(err, OperationType.CREATE, 'messages');
    } finally {
      setSending(false);
    }
  };

  const peerLabel = target
    ? myEmail === target.ownerEmail.toLowerCase()
      ? target.finderEmail
      : target.ownerEmail
    : '';

  return (
    <GlassBottomSheet
      open={target !== null}
      onClose={onClose}
      title={target?.propertyTitle || 'Chat'}
      subtitle={peerLabel ? `Conversation with ${peerLabel}` : undefined}
      maxHeightClass="max-h-[85vh]"
      footer={
        <form onSubmit={handleSend} className="flex items-center gap-2">
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Type a message…"
            className="flex-1 h-11 px-4 rounded-full glass-surface text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] outline-none"
          />
          <button
            type="submit"
            disabled={sending || !text.trim()}
            aria-label="Send message"
            className="w-11 h-11 rounded-full bg-[var(--accent)] text-[var(--on-accent)] flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-45"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      }
    >
      <div className="space-y-3 min-h-[260px]">
        {threadMessages.length === 0 ? (
          <div className="py-12 text-center text-[var(--text-secondary)]">
            <MessageSquare className="w-9 h-9 mx-auto mb-2 opacity-50 text-[var(--accent)]" />
            <p className="text-sm font-ui font-medium">
              Start a conversation about this stay.
            </p>
          </div>
        ) : (
          threadMessages.map((m) => {
            const mine = m.senderEmail === myEmail;
            return (
              <div
                key={m.id}
                className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[80%] px-4 py-2.5 rounded-[20px] text-sm leading-relaxed ${
                    mine
                      ? 'bg-[var(--accent)] text-[var(--on-accent)] rounded-br-md'
                      : 'glass-surface text-[var(--text-primary)] rounded-bl-md'
                  }`}
                >
                  {m.text}
                </div>
                <span className="text-[10px] text-[var(--text-secondary)] mt-1 px-1">
                  {formatRelativeTime(m.timestamp)}
                </span>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
    </GlassBottomSheet>
  );
};
