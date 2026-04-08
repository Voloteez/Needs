"use client";

import { useState, useRef, useEffect, use } from "react";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
  escalated?: boolean;
}

interface PropertyInfo {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  quickQuestions: string[];
}

export default function ChatPage({ params }: { params: Promise<{ propertyId: string }> }) {
  const { propertyId } = use(params);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [propertyInfo, setPropertyInfo] = useState<PropertyInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showEscalationBanner, setShowEscalationBanner] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchPropertyInfo();
  }, [propertyId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchPropertyInfo = async () => {
    try {
      const res = await fetch(`/api/chat/${propertyId}/info`);
      if (res.ok) {
        const data = await res.json();
        setPropertyInfo(data);
        setMessages([
          {
            role: "assistant",
            content: `Hi there! I'm the AI assistant for ${data.name}. How can I help you with your stay today?`,
            timestamp: new Date(),
          },
        ]);
      } else {
        setMessages([
          {
            role: "assistant",
            content: "Hi there! I'm the AI assistant for this property. How can I help you today?",
            timestamp: new Date(),
          },
        ]);
      }
    } catch (error) {
      console.error("Failed to fetch property:", error);
      setMessages([
        {
          role: "assistant",
          content: "Hi there! I'm here to help with your stay. What can I assist you with?",
          timestamp: new Date(),
        },
      ]);
    }
  };

  const sendMessage = async (messageText: string) => {
    if (!messageText.trim() || loading) return;

    const userMessage = messageText.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage, timestamp: new Date() }]);
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(`/api/chat/${propertyId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage,
          conversationId,
        }),
      });

      if (!res.ok) {
        throw new Error("Failed to send message");
      }

      const data = await res.json();
      setConversationId(data.conversationId);

      const wasEscalated = data.escalated === true;
      if (wasEscalated) {
        setShowEscalationBanner(true);
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.response,
          timestamp: new Date(),
          escalated: wasEscalated,
        },
      ]);
    } catch (err) {
      setError("Sorry, something went wrong. Please try again.");
      console.error("Chat error:", err);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const handleQuickQuestion = (question: string) => {
    sendMessage(question);
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  return (
    <div className="guest-chat-container">
      {/* Header */}
      <header className="guest-chat-header">
        <div className="guest-chat-header-content">
          <div className="guest-chat-avatar">
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
            </svg>
          </div>
          <div>
            <h1 className="guest-chat-title">
              {propertyInfo?.name || "Property Assistant"}
            </h1>
            <p className="guest-chat-subtitle">AI-powered guest support</p>
          </div>
        </div>
      </header>

      {/* Escalation Banner */}
      {showEscalationBanner && (
        <div className="guest-chat-escalation-banner">
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <span>The host has been notified and will respond soon.</span>
          <button onClick={() => setShowEscalationBanner(false)} className="guest-chat-banner-close">
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Messages */}
      <div className="guest-chat-messages">
        <div className="guest-chat-messages-inner">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`guest-chat-message ${message.role === "user" ? "user" : "assistant"}`}
            >
              <div className={`guest-chat-bubble ${message.role}`}>
                <p className="guest-chat-text">{message.content}</p>
                <span className="guest-chat-time">{formatTime(message.timestamp)}</span>
              </div>
            </div>
          ))}

          {loading && (
            <div className="guest-chat-message assistant">
              <div className="guest-chat-bubble assistant">
                <div className="guest-chat-typing">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="guest-chat-error">
              {error}
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Quick Questions */}
      {propertyInfo?.quickQuestions && propertyInfo.quickQuestions.length > 0 && messages.length <= 2 && (
        <div className="guest-chat-quick-questions">
          <p className="guest-chat-quick-label">Common questions:</p>
          <div className="guest-chat-quick-buttons">
            {propertyInfo.quickQuestions.slice(0, 3).map((question, index) => (
              <button
                key={index}
                onClick={() => handleQuickQuestion(question)}
                className="guest-chat-quick-btn"
                disabled={loading}
              >
                {question.length > 40 ? question.slice(0, 40) + "..." : question}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input */}
      <div className="guest-chat-input-container">
        <form onSubmit={handleSubmit} className="guest-chat-form">
          <input
            ref={inputRef}
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type your message..."
            className="guest-chat-input"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="guest-chat-send"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
            </svg>
          </button>
        </form>
        <p className="guest-chat-powered">Powered by Needs AI</p>
      </div>
    </div>
  );
}
