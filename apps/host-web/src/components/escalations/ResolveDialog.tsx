import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import type { Escalation, ResolveEscalationData } from '@/types'

interface ResolveDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  escalation: Escalation | null
  onResolve: (data: ResolveEscalationData) => void
  isLoading?: boolean
}

export function ResolveDialog({
  open,
  onOpenChange,
  escalation,
  onResolve,
  isLoading = false,
}: ResolveDialogProps) {
  const [response, setResponse] = useState('')
  const [saveAsKnowledge, setSaveAsKnowledge] = useState(false)
  const [knowledgeQuestion, setKnowledgeQuestion] = useState('')

  // Reset form when dialog opens/closes or escalation changes
  useEffect(() => {
    if (open && escalation) {
      setResponse('')
      setSaveAsKnowledge(false)
      setKnowledgeQuestion(escalation.triggerMessageContent || '')
    }
  }, [open, escalation])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!response.trim()) return

    onResolve({
      responseToGuest: response.trim(),
      saveAsKnowledge,
      knowledgeQuestion: saveAsKnowledge ? knowledgeQuestion.trim() : undefined,
    })
  }

  const canSubmit = response.trim().length > 0 && (!saveAsKnowledge || knowledgeQuestion.trim().length > 0)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Resolve Escalation</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {/* Guest question context */}
            {escalation?.triggerMessageContent && (
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-xs font-medium text-muted-foreground mb-1">Guest asked:</p>
                <p className="text-sm">"{escalation.triggerMessageContent}"</p>
              </div>
            )}

            {/* Response textarea */}
            <div className="space-y-2">
              <Label htmlFor="response">Your response to the guest</Label>
              <Textarea
                id="response"
                value={response}
                onChange={(e) => setResponse(e.target.value)}
                placeholder="Type your response here..."
                rows={4}
                disabled={isLoading}
              />
            </div>

            {/* Save as knowledge checkbox */}
            <div className="flex items-start space-x-3">
              <input
                type="checkbox"
                id="saveAsKnowledge"
                checked={saveAsKnowledge}
                onChange={(e) => setSaveAsKnowledge(e.target.checked)}
                disabled={isLoading}
                className="mt-1"
              />
              <div className="space-y-1">
                <Label htmlFor="saveAsKnowledge" className="cursor-pointer">
                  Save as knowledge item
                </Label>
                <p className="text-xs text-muted-foreground">
                  The AI will use this to answer similar questions in the future
                </p>
              </div>
            </div>

            {/* Knowledge question input (if saving) */}
            {saveAsKnowledge && (
              <div className="space-y-2 pl-6">
                <Label htmlFor="knowledgeQuestion">Question phrasing</Label>
                <Textarea
                  id="knowledgeQuestion"
                  value={knowledgeQuestion}
                  onChange={(e) => setKnowledgeQuestion(e.target.value)}
                  placeholder="How should this question be phrased in the knowledge base?"
                  rows={2}
                  disabled={isLoading}
                />
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={!canSubmit || isLoading}>
              {isLoading ? 'Sending...' : 'Send Response'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
