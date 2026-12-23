import React, { useState, useEffect, useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import api from '../../services/api';
import { canSendMentorMessage } from '../../utils/mentor';
import { useAuth } from '../../context/AuthContext';
import { PageContainer } from '../../components/layout/PageContainer';
import {
  PageHeader,
  Badge,
  Button,
  ConfirmDialog,
  useToast,
} from '../../components/ui';
import {
  Bot,
  Send,
  User,
  RotateCcw,
  Lightbulb,
  Zap,
  AlertCircle,
  Copy,
  Check,
} from 'lucide-react';

const SUGGESTED_CHIPS = [
  'Explain SQL joins with a simple example',
  'Help me plan my learning for this week',
  'Use my profile to suggest what to learn next',
  'How should I explain my projects in a technical interview?',
];

const formatTime = (date) => {
  try {
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
};

const CodeBlock = ({ inline, className, children, ...props }) => {
  const { showToast } = useToast();
  const [copied, setCopied] = useState(false);
  const codeText = String(children).replace(/\n$/, '');
  const isBlock = !inline && (className?.includes('language-') || codeText.includes('\n'));

  if (!isBlock) {
    return (
      <code
        className="px-1.5 py-0.5 rounded bg-surface-muted text-forest-900 font-mono text-[12px] border border-line"
        {...props}
      >
        {children}
      </code>
    );
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      showToast({ message: 'Code snippet copied to clipboard.', type: 'info', duration: 2200 });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      showToast({ message: 'Could not copy code snippet.', type: 'error' });
    }
  };

  return (
    <div className="my-2.5 rounded-control overflow-hidden border border-navy-800/30 bg-navy-950 text-slate-100">
      <div className="flex items-center justify-between px-3 py-1.5 bg-navy-900 border-b border-white/10 text-[11px] text-slate-300">
        <span className="font-mono uppercase tracking-wider">
          {className ? className.replace('language-', '') : 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy code block"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 hover:bg-white/20 text-white transition-colors"
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-forest-300" aria-hidden="true" /> Copied
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" aria-hidden="true" /> Copy
            </>
          )}
        </button>
      </div>
      <pre className="p-3 overflow-x-auto text-xs leading-relaxed font-mono">
        <code {...props}>{children}</code>
      </pre>
    </div>
  );
};

const MARKDOWN_COMPONENTS = {
  code: CodeBlock,
  p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="list-disc pl-5 mb-2 space-y-1">{children}</ul>,
  ol: ({ children }) => <ol className="list-decimal pl-5 mb-2 space-y-1">{children}</ol>,
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  strong: ({ children }) => <strong className="font-bold">{children}</strong>,
  a: ({ href, children }) => (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="underline font-semibold hover:opacity-80"
    >
      {children}
    </a>
  ),
  h1: ({ children }) => <h3 className="text-base font-bold mt-2 mb-1">{children}</h3>,
  h2: ({ children }) => <h4 className="text-sm font-bold mt-2 mb-1">{children}</h4>,
  h3: ({ children }) => <h5 className="text-sm font-semibold mt-1.5 mb-1">{children}</h5>,
};

export const Mentor = () => {
  const { user } = useAuth();
  const firstName = (user?.full_name || 'there').split('(')[0].trim().split(' ')[0] || 'there';
  const [retryUntil, setRetryUntil] = useState(0);
  const [retrySeconds, setRetrySeconds] = useState(0);
  const [chatError, setChatError] = useState(null);
  useEffect(() => {
    const update = () => setRetrySeconds(Math.max(0, Math.ceil((retryUntil - Date.now()) / 1000)));
    update();
    if (!retryUntil) return undefined;
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [retryUntil]);

  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      timestamp: new Date().toISOString(),
      content: `Hi **${firstName}**! I'm **PulseMentor**. Ask me about a technical topic, your projects, interview preparation, or what to learn next.`,
    },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [followUps, setFollowUps] = useState(SUGGESTED_CHIPS);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  const [aiStatus, setAiStatus] = useState({
    configured: false,
    groq_configured: false,
    groq_model: 'llama-3.3-70b-versatile',
    active_provider: 'groq',
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    fetchAiStatus();
    fetchLatestConversation();
  }, []);

  const fetchLatestConversation = async () => {
    try {
      const res = await api.get('/mentor/latest');
      if (res.data?.conversation_id && res.data?.messages?.length > 0) {
        setConversationId(res.data.conversation_id);
        setMessages(
          res.data.messages.map((m) => ({
            id: m.id,
            role: m.role,
            content: m.content,
            timestamp: m.timestamp,
          }))
        );
      }
    } catch (err) {
      console.error('Failed to restore mentor history', err);
    }
  };

  // Auto-grow textarea height
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [input]);

  const fetchAiStatus = async () => {
    try {
      const res = await api.get('/auth/ai-status');
      setAiStatus(res.data);
    } catch (err) {
      console.error('Failed to load AI status', err);
    }
  };

  const handleSendMessage = async (textToSend) => {
    const messageText = textToSend ?? input;
    if (!canSendMentorMessage(messageText, loading, retryUntil)) return;

    const userMsg = {
      id: Date.now().toString(),
      role: 'user',
      timestamp: new Date().toISOString(),
      content: messageText.trim(),
    };

    setMessages((prev) => [...prev.filter((m) => !m.isError), userMsg]);
    if (!textToSend) setInput('');
    setLoading(true);
    setChatError(null);

    try {
      const res = await api.post('/mentor/chat', {
        message: messageText.trim(),
        conversation_id: conversationId,
      });

      setConversationId(res.data.conversation_id);
      if (res.data.suggested_follow_ups?.length) {
        setFollowUps(res.data.suggested_follow_ups);
      }

      const botMsg = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        timestamp: new Date().toISOString(),
        content: res.data.reply,
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error('Mentor chat failed', err);
      setInput(messageText.trim());
      const retryAfter = Number(err.response?.data?.retry_after || 0);
      if (retryAfter > 0) setRetryUntil(Date.now() + retryAfter * 1000);
      setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      setChatError({
        code: err.response?.data?.code,
        message: typeof err.response?.data?.detail === 'string' ? err.response.data.detail : 'Could not get a mentor reply. Your message is ready to retry.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleResetChat = async () => {
    if (conversationId) {
      try {
        await api.delete(`/mentor/history/${conversationId}`);
      } catch (err) {
        console.error('Failed to clear server chat history', err);
      }
    }
    setConversationId(null);
    setChatError(null);
    setFollowUps(SUGGESTED_CHIPS);
    setInput('');
    setMessages([
      {
        id: `welcome-reset-${Date.now()}`,
        role: 'assistant',
        timestamp: new Date().toISOString(),
        content: `Hi **${firstName}**! I'm **PulseMentor**. What would you like help with today?`,
      },
    ]);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const canSend = canSendMentorMessage(input, loading, retrySeconds > 0 ? retryUntil : 0);

  return (
    <PageContainer className="py-5 sm:py-6 flex-1 flex flex-col min-h-[560px] h-[calc(100dvh-5rem)]">
      <PageHeader
        eyebrow="24/7 AI Career Guidance"
        eyebrowIcon={Bot}
        title="AI Career Mentor"
        subtitle="Grounded in your verified profile, skills, projects, and target career roles."
        className="shrink-0 pb-4"
        action={
          <div className="flex items-center gap-2.5 flex-wrap">
            {aiStatus.groq_configured ? (
              <Badge variant="forest" size="sm" icon={Zap}>
                AI configured
              </Badge>
            ) : (
              <Badge
                variant="amber"
                size="sm"
                icon={AlertCircle}
                title="Set GROQ_API_KEY in server/.env"
              >
                Groq Key Missing
              </Badge>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setConfirmResetOpen(true)}
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset Chat
            </Button>
          </div>
        }
      />

      {/* Chat Viewport Panel */}
      <div className="flex-1 min-h-0 flex flex-col bg-surface rounded-card border border-line shadow-card mt-5 overflow-hidden">
        {/* Scrollable Messages Area */}
        <div
          className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-5 bg-surface-subtle/40"
          role="log"
          aria-live="polite"
          aria-label="Mentor conversation"
        >
          {messages.map((m) => {
            const isUser = m.role === 'user';
            return (
              <div
                key={m.id}
                className={`group flex items-start gap-3 ${
                  isUser ? 'flex-row-reverse' : 'flex-row'
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-control flex items-center justify-center shrink-0 ${
                    isUser
                      ? 'bg-forest-800 text-white shadow-sm'
                      : 'bg-surface border border-line-strong text-forest-800 shadow-sm'
                  }`}
                  aria-hidden="true"
                >
                  {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>

                <div
                  className={`flex flex-col max-w-[85%] sm:max-w-[78%] ${
                    isUser ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`rounded-card px-4 py-3 text-sm shadow-soft ${
                      isUser
                        ? 'bg-forest-900 text-white rounded-tr-sm'
                        : 'bg-surface text-ink-primary border border-line rounded-tl-sm'
                    }`}
                  >
                    <ReactMarkdown components={MARKDOWN_COMPONENTS}>
                      {m.content}
                    </ReactMarkdown>
                  </div>

                  {m.timestamp && (
                    <span className="text-[10px] font-medium text-ink-muted mt-1 px-1 opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150">
                      {formatTime(m.timestamp)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}

          {/* Typing Indicator */}
          {loading && (
            <div className="flex items-start gap-3" aria-label="PulseMentor is typing">
              <div className="w-8 h-8 rounded-control bg-surface border border-line-strong text-forest-800 flex items-center justify-center shrink-0 shadow-sm">
                <Bot className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="bg-surface border border-line rounded-card rounded-tl-sm px-4 py-3.5 shadow-soft">
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full bg-forest-700 animate-bounce"
                    style={{ animationDelay: '0ms' }}
                  />
                  <span
                    className="w-2 h-2 rounded-full bg-forest-700 animate-bounce"
                    style={{ animationDelay: '150ms' }}
                  />
                  <span
                    className="w-2 h-2 rounded-full bg-forest-700 animate-bounce"
                    style={{ animationDelay: '300ms' }}
                  />
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Docked Prompts + Composer */}
        <div className="shrink-0 bg-surface border-t border-line p-3 sm:p-4 space-y-3">
          {followUps.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider inline-flex items-center gap-1 mr-1">
                <Lightbulb className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                Suggested:
              </span>
              {followUps.slice(0, 4).map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  disabled={loading || retrySeconds > 0}
                  onClick={() => handleSendMessage(chip)}
                  className="text-left text-xs font-semibold px-3 py-1.5 rounded-pill bg-surface-subtle border border-line-strong hover:border-forest-500 hover:bg-forest-50 text-ink-primary transition-all duration-150 disabled:opacity-50"
                >
                  {chip}
                </button>
              ))}
            </div>
          )}

          {(chatError || retrySeconds > 0) && (
            <div role="status" className="rounded-control border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
              {retrySeconds > 0
                ? `The AI service is busy. Retry your question in ${retrySeconds} seconds.`
                : chatError?.code === 'ai_rate_limited'
                  ? 'You can retry your question now.'
                  : chatError?.message}
              {chatError && <span className="block mt-1">Your unsent message is kept below.</span>}
            </div>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-end gap-2.5 bg-surface-subtle border border-line-strong focus-within:border-forest-700 focus-within:ring-2 focus-within:ring-forest-600/25 rounded-control p-2 transition-all duration-150"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              aria-label="Message PulseMentor"
              placeholder="Ask PulseMentor about career paths, projects, or interview framing... (Enter to send, Shift+Enter for newline)"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={loading}
              className="flex-1 bg-transparent px-2.5 py-1.5 text-sm text-ink-primary placeholder:text-ink-muted/80 resize-none max-h-40 focus:outline-none leading-relaxed"
            />
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Send message"
              title="Send message"
              className={`w-10 h-10 rounded-control flex items-center justify-center shrink-0 transition-all duration-150 ${
                canSend
                  ? 'bg-forest-800 hover:bg-forest-900 active:bg-forest-950 text-white shadow-sm'
                  : 'bg-surface-muted text-ink-muted cursor-not-allowed'
              }`}
            >
              <Send className="w-4 h-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </div>

      {/* Reset Confirmation Dialog */}
      <ConfirmDialog
        open={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={handleResetChat}
        title="Start a new conversation?"
        description="This will clear your current mentor chat history and reset the conversation context."
        confirmLabel="Reset Chat"
        cancelLabel="Keep Chat"
        variant="danger"
      />
    </PageContainer>
  );
};
