"use client";

import { useState, useRef, useEffect, use } from "react";
import Image from "next/image";

interface Message {
  role: "user" | "assistant";
  content: string;
}

const suggestedQuestions = [
  { icon: "\uD83D\uDD11", text: "How do I check in?" },
  { icon: "\uD83D\uDCF6", text: "What's the WiFi password?" },
  { icon: "\uD83D\uDE97", text: "Where can I park?" },
  { icon: "\uD83C\uDF7D\uFE0F", text: "Restaurant recommendations?" },
  { icon: "\uD83C\uDFE0", text: "What are the house rules?" },
  { icon: "\uD83D\uDDD3\uFE0F", text: "What time is check-out?" },
];

export default function ChatPage({ params }: { params: Promise<{ propertyId: string }> }) {
  const { propertyId } = use(params);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [propertyName, setPropertyName] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [initialLoading, setInitialLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchPropertyInfo();
  }, [propertyId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const fetchPropertyInfo = async () => {
    try {
      const res = await fetch(`/api/property-info/${propertyId}`);
      if (res.ok) {
        const data = await res.json();
        setPropertyName(data.name);
        setMessages([
          {
            role: "assistant",
            content: `Welcome to ${data.name}! I'm your AI concierge and I'm here to help make your stay perfect. Ask me anything about the property, local recommendations, or your booking details.`,
          },
        ]);
      } else {
        setMessages([
          {
            role: "assistant",
            content: "Hi there! I'm your AI concierge. How can I help you today?",
          },
        ]);
      }
    } catch (error) {
      console.error("Failed to fetch property:", error);
      setMessages([
        {
          role: "assistant",
          content: "Hi there! I'm your AI concierge. How can I help you today?",
        },
      ]);
    } finally {
      setInitialLoading(false);
    }
  };

  const sendMessage = async (messageText?: string) => {
    const userMessage = (messageText || input).trim();
    if (!userMessage || loading) return;

    setInput("");
    setShowSuggestions(false);
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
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
      if (data.propertyName && !propertyName) {
        setPropertyName(data.propertyName);
      }
      setMessages((prev) => [...prev, { role: "assistant", content: data.response }]);
    } catch (err) {
      setError("Sorry, something went wrong. Please try again.");
      console.error("Chat error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage();
  };

  const handleSuggestionClick = (text: string) => {
    sendMessage(text);
  };

  const formatMessage = (content: string) => {
    // Bold text: **text** → <strong>text</strong>
    let formatted = content.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    // Line breaks
    formatted = formatted.replace(/\n/g, '<br/>');
    return formatted;
  };

  if (initialLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Image src="/logo.png" alt="Needs" width={40} height={40} className="animate-pulse" />
          <p className="text-sm text-gray-500">Loading your concierge...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-2xl mx-auto px-4 py-3 flex items-center gap-3">
          <div className="w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 shadow-sm"
            style={{ background: "linear-gradient(135deg, #E07A5F, #F4A261)" }}>
            <Image src="/logo.png" alt="Needs" width={22} height={22} />
          </div>
          <div className="flex-1 min-w-0">
            <h1 className="font-semibold text-gray-900 truncate">
              {propertyName || "Property Assistant"}
            </h1>
            <div className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 flex-shrink-0"></span>
              <p className="text-xs text-gray-500">AI Concierge — online 24/7</p>
            </div>
          </div>
        </div>
        {/* Coral gradient accent line */}
        <div className="h-[2px]" style={{ background: "linear-gradient(to right, #E07A5F, #F4A261)" }}></div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-2xl mx-auto space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              {message.role === "assistant" && (
                <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mr-2 mt-1"
                  style={{ background: "linear-gradient(135deg, #E07A5F, #F4A261)" }}>
                  <Image src="/logo.png" alt="" width={14} height={14} />
                </div>
              )}
              <div
                className={
                  message.role === "user"
                    ? "max-w-[80%] px-4 py-3 bg-gray-900 text-white rounded-2xl rounded-tr-sm"
                    : "max-w-[80%] px-4 py-3 bg-white border border-gray-200 rounded-2xl rounded-tl-sm text-gray-900"
                }
                style={message.role === "assistant" ? { borderLeft: "3px solid #E07A5F" } : undefined}
              >
                <p
                  className="text-sm leading-relaxed"
                  dangerouslySetInnerHTML={{ __html: formatMessage(message.content) }}
                />
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start">
              <div className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mr-2 mt-1"
                style={{ background: "linear-gradient(135deg, #E07A5F, #F4A261)" }}>
                <Image src="/logo.png" alt="" width={14} height={14} />
              </div>
              <div className="bg-white border border-gray-200 px-4 py-3 rounded-2xl rounded-tl-sm"
                style={{ borderLeft: "3px solid #E07A5F" }}>
                <div className="flex gap-1.5">
                  <div className="w-2 h-2 rounded-full animate-bounce" style={{ backgroundColor: "#E07A5F" }} />
                  <div className="w-2 h-2 rounded-full animate-bounce [animation-delay:0.1s]" style={{ backgroundColor: "#E07A5F" }} />
                  <div className="w-2 h-2 rounded-full animate-bounce [animation-delay:0.2s]" style={{ backgroundColor: "#E07A5F" }} />
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="flex justify-center">
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm">
                {error}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Suggested Questions */}
      {showSuggestions && messages.length > 0 && (
        <div className="bg-white/80 backdrop-blur-sm border-t border-gray-100 px-4 py-3">
          <div className="max-w-2xl mx-auto">
            <p className="text-xs text-gray-400 mb-2 font-medium">Quick questions</p>
            <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}>
              {suggestedQuestions.map((q, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestionClick(q.text)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-full text-sm text-gray-700 whitespace-nowrap transition-all hover:border-coral hover:shadow-sm flex-shrink-0"
                >
                  <span>{q.icon}</span>
                  <span>{q.text}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="sticky bottom-0 bg-white border-t border-gray-200 px-4 py-4">
        <form onSubmit={handleSubmit} className="max-w-2xl mx-auto flex gap-3">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask me anything about your stay..."
            className="flex-1 px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-coral/50 focus:border-coral text-sm bg-gray-50"
            disabled={loading}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="p-3 rounded-xl text-white transition-all disabled:opacity-40 disabled:cursor-not-allowed hover:shadow-lg hover:-translate-y-0.5"
            style={{ background: "linear-gradient(135deg, #E07A5F, #F4A261)" }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          </button>
        </form>
        <div className="max-w-2xl mx-auto mt-2 flex items-center justify-center gap-1.5">
          <Image src="/logo.png" alt="" width={14} height={14} className="opacity-40" />
          <p className="text-xs text-gray-400">
            Powered by Needs AI
          </p>
        </div>
      </div>
    </div>
  );
}
