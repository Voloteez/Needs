import { useState, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { chatService } from '@/services'
import type { Message } from '@/types'

// Query keys
export const chatKeys = {
  all: ['chat'] as const,
  context: (accessCode: string) => [...chatKeys.all, 'context', accessCode] as const,
  messages: (accessCode: string) => [...chatKeys.all, 'messages', accessCode] as const,
}

// Hook for getting guest context
export function useGuestContext(accessCode: string) {
  return useQuery({
    queryKey: chatKeys.context(accessCode),
    queryFn: () => chatService.getContext(accessCode),
    enabled: !!accessCode,
    retry: false,
  })
}

// Hook for getting messages
export function useChatMessages(accessCode: string) {
  return useQuery({
    queryKey: chatKeys.messages(accessCode),
    queryFn: () => chatService.getMessages(accessCode),
    enabled: !!accessCode,
  })
}

// Hook for sending messages
export function useSendMessage(accessCode: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (content: string) => chatService.sendMessage(accessCode, content),
    onSuccess: (response) => {
      // Add both messages to the cache
      queryClient.setQueryData<Message[]>(chatKeys.messages(accessCode), (old) => {
        const messages = old || []
        const newMessages = [...messages, response.userMessage]
        if (response.aiMessage) {
          newMessages.push(response.aiMessage)
        }
        return newMessages
      })
    },
  })
}

// Combined hook for chat functionality
export function useChat(accessCode: string) {
  const queryClient = useQueryClient()
  const [isTyping, setIsTyping] = useState(false)

  const contextQuery = useGuestContext(accessCode)
  const messagesQuery = useChatMessages(accessCode)
  const sendMessageMutation = useSendMessage(accessCode)

  const sendMessage = useCallback(async (content: string) => {
    if (!content.trim()) return

    setIsTyping(true)

    // Optimistically add user message
    const tempUserMessage: Message = {
      id: `temp_${Date.now()}`,
      guestSessionId: contextQuery.data?.session.id || '',
      sender: 'guest',
      content,
      confidence: null,
      knowledgeItemIds: [],
      richContent: null,
      createdAt: new Date().toISOString(),
    }

    queryClient.setQueryData<Message[]>(chatKeys.messages(accessCode), (old) => {
      return [...(old || []), tempUserMessage]
    })

    try {
      await sendMessageMutation.mutateAsync(content)
    } finally {
      setIsTyping(false)
    }
  }, [accessCode, contextQuery.data, sendMessageMutation, queryClient])

  return {
    // Context
    context: contextQuery.data,
    isLoadingContext: contextQuery.isLoading,
    contextError: contextQuery.error,

    // Messages
    messages: messagesQuery.data || [],
    isLoadingMessages: messagesQuery.isLoading,

    // Sending
    sendMessage,
    isSending: sendMessageMutation.isPending,
    isTyping,

    // Errors
    error: contextQuery.error || messagesQuery.error || sendMessageMutation.error,
  }
}
