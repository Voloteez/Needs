import { useEffect, useRef } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Skeleton } from '@/components/ui/skeleton'
import { MessageBubble, ChatInput, TypingIndicator } from '@/components/chat'
import { useChat } from '@/hooks/useChat'
import type { Message } from '@/types/chat'

export function GuestChatPage() {
  const { accessCode } = useParams<{ accessCode: string }>()
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const {
    context,
    isLoadingContext,
    contextError,
    messages,
    isLoadingMessages,
    sendMessage,
    isSending,
    isTyping,
  } = useChat(accessCode || '')

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, isTyping])

  // Error state
  if (contextError) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="text-center max-w-md">
          <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-destructive" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold mb-2">Session Not Found</h1>
          <p className="text-muted-foreground mb-4">
            This link may have expired or is invalid. Please check your booking confirmation for the correct link.
          </p>
          <Link to="/" className="text-primary hover:underline">
            Go to homepage
          </Link>
        </div>
      </div>
    )
  }

  // Loading state
  if (isLoadingContext) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <div className="border-b p-4">
          <Skeleton className="h-12 w-48" />
        </div>
        <div className="flex-1 p-4 space-y-4">
          <Skeleton className="h-16 w-3/4" />
          <Skeleton className="h-16 w-1/2 ml-auto" />
          <Skeleton className="h-16 w-2/3" />
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="flex items-center gap-4 p-4 max-w-3xl mx-auto">
          {context?.property.photoUrl ? (
            <img
              src={context.property.photoUrl}
              alt={context.property.name}
              className="w-12 h-12 rounded-lg object-cover"
            />
          ) : (
            <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
              <svg className="w-6 h-6 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h1 className="font-semibold truncate">
              {context?.property.displayName || context?.property.name}
            </h1>
            <p className="text-sm text-muted-foreground truncate">
              {context?.property.addressCity}, {context?.property.addressCountry}
            </p>
          </div>
          <Link
            to={`/${accessCode}`}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-medium bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" /></svg>
            <span className="hidden sm:inline">Guide</span>
          </Link>
        </div>

        {/* Guest info bar */}
        <div className="bg-muted/50 px-4 py-2 text-sm text-muted-foreground">
          <div className="max-w-3xl mx-auto flex items-center justify-between">
            <span>Welcome, {context?.guestName}</span>
            <span>
              {context?.checkInDate} - {context?.checkOutDate}
            </span>
          </div>
        </div>
      </header>

      {/* Messages */}
      <main className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto p-4">
          {isLoadingMessages ? (
            <div className="space-y-4">
              <Skeleton className="h-16 w-3/4" />
              <Skeleton className="h-16 w-1/2 ml-auto" />
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <p>No messages yet. Ask me anything about the property!</p>
            </div>
          ) : (
            <>
              {messages.map((message: Message) => (
                <MessageBubble key={message.id} message={message} />
              ))}
            </>
          )}

          {/* Typing indicator */}
          {(isSending || isTyping) && <TypingIndicator />}

          {/* Scroll anchor */}
          <div ref={messagesEndRef} />
        </div>
      </main>

      {/* Quick suggestions */}
      {messages.length <= 1 && (
        <div className="border-t bg-muted/30 px-4 py-3">
          <div className="max-w-3xl mx-auto">
            <p className="text-xs text-muted-foreground mb-2">Quick questions:</p>
            <div className="flex flex-wrap gap-2">
              {['What\'s the WiFi password?', 'Check-in instructions?', 'Nearby grocery store?'].map((suggestion) => (
                <button
                  key={suggestion}
                  onClick={() => sendMessage(suggestion)}
                  disabled={isSending}
                  className="text-sm px-3 py-1.5 rounded-full bg-background border hover:bg-muted transition-colors disabled:opacity-50"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Input */}
      <div className="max-w-3xl mx-auto w-full">
        <ChatInput
          onSend={sendMessage}
          disabled={isSending}
          placeholder="Ask about WiFi, check-in, local tips..."
        />
      </div>
    </div>
  )
}
