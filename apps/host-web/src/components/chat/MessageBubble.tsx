import { cn } from '@/lib/utils'
import type { Message } from '@/types'

interface MessageBubbleProps {
  message: Message
}

export function MessageBubble({ message }: MessageBubbleProps) {
  const isGuest = message.sender === 'guest'
  const isSystem = message.sender === 'system'
  const isAI = message.sender === 'ai'
  const isHost = message.sender === 'host'

  if (isSystem) {
    return (
      <div className="flex justify-center my-4">
        <div className="bg-muted text-muted-foreground text-sm px-4 py-2 rounded-full max-w-[80%] text-center">
          {message.content}
        </div>
      </div>
    )
  }

  return (
    <div className={cn('flex mb-4', isGuest ? 'justify-end' : 'justify-start')}>
      <div
        className={cn(
          'max-w-[80%] rounded-2xl px-4 py-3',
          isGuest
            ? 'bg-primary text-primary-foreground rounded-br-md'
            : 'bg-muted rounded-bl-md'
        )}
      >
        {/* Sender label for non-guest messages */}
        {!isGuest && (
          <div className="text-xs font-medium mb-1 opacity-70">
            {isAI ? 'AI Assistant' : isHost ? 'Host' : 'System'}
          </div>
        )}

        {/* Message content */}
        <p className="text-sm whitespace-pre-wrap">{message.content}</p>

        {/* Confidence indicator for AI messages */}
        {isAI && message.confidence !== null && message.confidence < 70 && (
          <div className="mt-2 pt-2 border-t border-current/10 text-xs opacity-70">
            I'm not entirely sure about this. Let me know if you need more help!
          </div>
        )}

        {/* Timestamp */}
        <div
          className={cn(
            'text-xs mt-1',
            isGuest ? 'text-primary-foreground/70' : 'text-muted-foreground'
          )}
        >
          {new Date(message.createdAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </div>
      </div>
    </div>
  )
}
