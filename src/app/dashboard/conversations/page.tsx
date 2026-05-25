"use client";

import { useEffect, useState } from "react";
import { useUser } from "@/lib/UserContext";
import DashboardLayout from "@/app/components/dashboard/DashboardLayout";

interface Message {
  id: string;
  role: string;
  content: string;
  createdAt: string;
}

interface Conversation {
  id: string;
  guestName: string | null;
  createdAt: string;
  updatedAt: string;
  property: {
    id: string;
    name: string;
  };
  messages: Message[];
  _count: {
    messages: number;
  };
}

export default function ConversationsPage() {
  const { user, loading: userLoading } = useUser();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
  const [conversationMessages, setConversationMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);

  useEffect(() => {
    if (!userLoading && user) {
      fetchConversations();
    } else if (!userLoading && !user) {
      setLoading(false);
    }
  }, [user, userLoading]);

  const fetchConversations = async () => {
    try {
      const res = await fetch("/api/conversations");
      if (res.ok) {
        const data = await res.json();
        setConversations(data);
      }
    } catch (error) {
      console.error("Failed to fetch conversations:", error);
    } finally {
      setLoading(false);
    }
  };

  const selectConversation = async (conv: Conversation) => {
    setSelectedConversation(conv);
    setLoadingMessages(true);

    try {
      const res = await fetch(`/api/conversations/${conv.id}`);
      if (res.ok) {
        const data = await res.json();
        setConversationMessages(data.messages);
      }
    } catch (error) {
      console.error("Failed to fetch messages:", error);
    } finally {
      setLoadingMessages(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    } else if (days === 1) {
      return "Yesterday";
    } else if (days < 7) {
      return date.toLocaleDateString([], { weekday: "short" });
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" });
    }
  };

  const formatMessageTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  if (userLoading || loading) {
    return (
      <DashboardLayout>
        <div className="dashboard-content">
          <div className="loading-skeleton">
            <div className="skeleton-header" />
            <div className="skeleton-cards" />
          </div>
        </div>
      </DashboardLayout>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <DashboardLayout>
      <div className="conversations-page">
        {/* Conversations List */}
        <div className="conversations-list">
          <div className="conversations-list-header">
            <h1>Conversations</h1>
            <span className="conversations-count">{conversations.length}</span>
          </div>

          {conversations.length === 0 ? (
            <div className="conversations-empty">
              <svg className="h-12 w-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
              </svg>
              <p>No conversations yet</p>
              <span>Conversations will appear here when guests chat with your AI</span>
            </div>
          ) : (
            <div className="conversations-items">
              {conversations.map((conv) => (
                <button
                  key={conv.id}
                  className={`conversation-item ${selectedConversation?.id === conv.id ? "active" : ""}`}
                  onClick={() => selectConversation(conv)}
                >
                  <div className="conversation-item-avatar">
                    {conv.guestName?.[0]?.toUpperCase() || "G"}
                  </div>
                  <div className="conversation-item-content">
                    <div className="conversation-item-header">
                      <span className="conversation-item-name">
                        {conv.guestName || "Guest"}
                      </span>
                      <span className="conversation-item-time">
                        {formatDate(conv.updatedAt)}
                      </span>
                    </div>
                    <div className="conversation-item-preview">
                      {conv.messages[0]?.content.slice(0, 50) || "No messages"}
                      {(conv.messages[0]?.content.length || 0) > 50 && "..."}
                    </div>
                    <div className="conversation-item-property">
                      {conv.property.name}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Conversation Detail */}
        <div className="conversation-detail">
          {selectedConversation ? (
            <>
              <div className="conversation-detail-header">
                <div className="conversation-detail-info">
                  <h2>{selectedConversation.guestName || "Guest"}</h2>
                  <span>{selectedConversation.property.name}</span>
                </div>
              </div>

              <div className="conversation-messages">
                {loadingMessages ? (
                  <div className="conversation-messages-loading">
                    <div className="loading-spinner" />
                  </div>
                ) : (
                  conversationMessages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`conversation-message ${msg.role === "user" ? "user" : "assistant"}`}
                    >
                      <div className="conversation-message-bubble">
                        {msg.content}
                      </div>
                      <div className="conversation-message-time">
                        {formatMessageTime(msg.createdAt)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          ) : (
            <div className="conversation-detail-empty">
              <svg className="h-16 w-16 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
              </svg>
              <p>Select a conversation</p>
              <span>Choose a conversation from the list to view messages</span>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
