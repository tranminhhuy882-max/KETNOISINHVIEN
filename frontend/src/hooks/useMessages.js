import { useCallback, useEffect, useRef, useState } from 'react';
import { conversationService } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function useMessages(activeId) {
  const { refreshUnread } = useAuth();
  const toast = useToast();
  const [conversations, setConversations] = useState([]);
  const [current, setCurrent] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingChat, setLoadingChat] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const logRef = useRef(null);

  const loadList = useCallback(async () => {
    try {
      const res = await conversationService.list();
      setConversations(res.conversations || []);
    } catch (e) {
      setError(e.message || 'Không tải được danh sách hội thoại');
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadChat = useCallback(
    async (id, silent = false) => {
      if (!id) {
        setCurrent(null);
        setMessages([]);
        return;
      }
      if (!silent) setLoadingChat(true);
      try {
        const res = await conversationService.messages(id);
        setCurrent(res.conversation);
        setMessages(res.messages || []);
        refreshUnread();
      } catch (e) {
        if (!silent) setError(e.message);
      } finally {
        if (!silent) setLoadingChat(false);
      }
    },
    [refreshUnread],
  );

  useEffect(() => {
    loadList();
  }, [loadList]);

  useEffect(() => {
    loadChat(activeId);
  }, [activeId, loadChat]);

  useEffect(() => {
    const timer = setInterval(() => {
      loadList();
      if (activeId) loadChat(activeId, true);
    }, 5000);
    return () => clearInterval(timer);
  }, [activeId, loadList, loadChat]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [messages.length, activeId]);

  const send = async (text) => {
    if (!activeId || !text.trim()) return false;
    setSending(true);
    try {
      const { message } = await conversationService.send(activeId, text.trim());
      setMessages((prev) => [...prev, message]);
      loadList();
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    } finally {
      setSending(false);
    }
  };

  return { conversations, current, messages, loadingList, loadingChat, sending, error, send, logRef };
}
