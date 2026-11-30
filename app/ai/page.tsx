'use client';

import AIChat from '@/components/ai/AIChat';
import AISidebar from '@/components/ai/AISidebar';
import { useState, useEffect, startTransition } from 'react';
import { generateId, type UIMessage } from 'ai';

interface ChatHistoryItem {
  id: string;
  title: string;
  date: number;
  messages?: UIMessage[];
}

const STORAGE_KEY = 'faker_ai_chat_history';

export default function AIStudioPage() {
  const [currentChatId, setCurrentChatId] = useState<string>('');
  const [history, setHistory] = useState<ChatHistoryItem[] | null>(null);
  const [initialMessages, setInitialMessages] = useState<UIMessage[]>([]);

  // Load history on mount
  useEffect(() => {
    let savedHistory: ChatHistoryItem[] = [];
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: ChatHistoryItem[] = JSON.parse(stored);
        savedHistory = parsed.sort((a, b) => b.date - a.date);
      }
    } catch (error) {
      console.error('Failed to load chat history', error);
    }

    startTransition(() => {
      setHistory(savedHistory);
      setCurrentChatId(generateId());
    });
  }, []);

  useEffect(() => {
    // Wait for browser storage to load before persisting the initial state.
    if (history === null) return;

    try {
      if (history.length > 0) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      console.error('Failed to save chat history', error);
    }
  }, [history]);

  const handleNewChat = () => {
    const newId = generateId();
    setCurrentChatId(newId);
    setInitialMessages([]);
  };

  const handleSelectChat = (id: string) => {
    const chat = history?.find(h => h.id === id);
    if (chat) {
      setCurrentChatId(id);
      setInitialMessages(chat.messages || []);
    }
  };

  const handleClearHistory = () => {
    if (confirm('Are you sure you want to clear all chat history?')) {
      setHistory([]);
      handleNewChat();
    }
  };

  const handleChatFinish = (chatId: string, messages: UIMessage[]) => {
    if (messages.length === 0) return;

    // Generate a title from the first message if it's the first turn
    const firstMessage = messages.find(m => m.role === 'user');
    const text = firstMessage?.parts
      .filter(part => part.type === 'text')
      .map(part => part.text)
      .join('') || '';
    const title = text ? text.slice(0, 30) + (text.length > 30 ? '...' : '') : 'New Conversation';

    setHistory(previous => {
      const existing = previous?.find(item => item.id === chatId);
      const newItem: ChatHistoryItem = {
        id: chatId,
        title: existing?.title || title,
        date: Date.now(),
        messages,
      };

      return [newItem, ...(previous || []).filter(item => item.id !== chatId)]
        .sort((a, b) => b.date - a.date);
    });
  };

  return (
    <div className="flex w-full h-full bg-zinc-50 dark:bg-zinc-950">
      {/* Sidebar */}
      <AISidebar
        onNewChat={handleNewChat}
        history={history || []}
        currentChatId={currentChatId}
        onSelectChat={handleSelectChat}
        onClearHistory={handleClearHistory}
      />

      {/* Main Chat Area */}
      <section className="flex-1 h-full relative overflow-hidden bg-zinc-100 dark:bg-gradient-to-br dark:from-zinc-950 dark:to-zinc-900">
        {/* Pass key to force re-mount on chat switch to reset useChat state */}
        {currentChatId && (
          <AIChat
            key={currentChatId}
            chatId={currentChatId}
            initialMessages={initialMessages}
            onFinish={handleChatFinish}
          />
        )}
      </section>
    </div>
  );
}
