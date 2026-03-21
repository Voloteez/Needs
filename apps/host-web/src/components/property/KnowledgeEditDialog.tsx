import { useState, useEffect } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { KnowledgeItem, KnowledgeGap } from '@/types'

interface KnowledgeEditDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item?: KnowledgeItem | null
  gap?: KnowledgeGap | null
  onSave: (data: { question: string; answer: string; category: string }) => void
  isLoading?: boolean
}

const categories = [
  { value: 'critical', label: 'Critical (Required for activation)' },
  { value: 'amenity', label: 'Amenity' },
  { value: 'local', label: 'Local Area' },
  { value: 'house_rules', label: 'House Rules' },
  { value: 'other', label: 'Other' },
]

export function KnowledgeEditDialog({
  open,
  onOpenChange,
  item,
  gap,
  onSave,
  isLoading = false,
}: KnowledgeEditDialogProps) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [category, setCategory] = useState('other')

  const isEditing = !!item
  const isResolvingGap = !!gap

  useEffect(() => {
    if (item) {
      setQuestion(item.question)
      setAnswer(item.answer || '')
      setCategory(item.category)
    } else if (gap) {
      setQuestion(gap.question)
      setAnswer('')
      setCategory('other')
    } else {
      setQuestion('')
      setAnswer('')
      setCategory('other')
    }
  }, [item, gap, open])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSave({ question, answer, category })
  }

  const title = isEditing
    ? 'Edit Knowledge Item'
    : isResolvingGap
    ? 'Answer Guest Question'
    : 'Add Knowledge Item'

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="question">Question</Label>
              <Textarea
                id="question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder="What question does this answer?"
                disabled={isEditing || isResolvingGap}
                className="resize-none"
                rows={2}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="answer">Answer</Label>
              <Textarea
                id="answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Provide a clear, helpful answer..."
                className="resize-none"
                rows={4}
                autoFocus
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="category">Category</Label>
              <Select
                value={category}
                onValueChange={setCategory}
                disabled={isEditing && item?.isRequired}
              >
                <SelectTrigger id="category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.value} value={cat.value}>
                      {cat.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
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
            <Button type="submit" disabled={!question.trim() || isLoading}>
              {isLoading ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
