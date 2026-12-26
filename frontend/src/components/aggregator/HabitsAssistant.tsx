import { useEffect, useRef, useState } from 'react'
import { Button, Card } from '../ui'
import { cx } from '../ui/cx'

interface ChatMessage {
  id: string
  sender: 'user' | 'assistant'
  text: string
  timestamp: string
}

const WELCOME: ChatMessage = {
  id: 'msg-welcome',
  sender: 'assistant',
  text: 'Hello, I am your Apapo Spending Habits Assistant. Ask me anything about where your money goes across linked accounts.',
  timestamp: 'Just now',
}

const QUICK_PROMPTS = [
  'What is my highest expense?',
  'Which bank is draining fastest?',
  'What are my recurring bills?',
  'Break down food and dining',
  'Weekend vs weekday habits',
]

let messageSeq = 0
const nextId = (prefix: string) => `${prefix}-${++messageSeq}`

interface Props {
  answer: (question: string) => string
}

export function HabitsAssistant({ answer }: Props) {
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([WELCOME])
  const [userInput, setUserInput] = useState('')
  const [assistantTyping, setAssistantTyping] = useState(false)
  const threadRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if ((chatMessages.length > 1 || assistantTyping) && threadRef.current) {
      threadRef.current.scrollTop = threadRef.current.scrollHeight
    }
  }, [chatMessages, assistantTyping])

  function handleSendMessage(queryText?: string) {
    const text = (queryText || userInput).trim()
    if (!text) return

    setChatMessages((prev) => [...prev, { id: nextId('usr'), sender: 'user', text, timestamp: 'Just now' }])
    setUserInput('')
    setAssistantTyping(true)

    setTimeout(() => {
      setChatMessages((prev) => [
        ...prev,
        { id: nextId('ast'), sender: 'assistant', text: answer(text), timestamp: 'Just now' },
      ])
      setAssistantTyping(false)
    }, 350)
  }

  return (
    <Card className="flex flex-col h-[560px] p-0 overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--color-border-card)] bg-[var(--color-surface-subtle)] p-4">
        <div>
          <p className="type-support text-[var(--color-teal)]">Apapo assistant</p>
          <h3 className="type-support text-[var(--color-ink)]">Spending Habits Assistant</h3>
        </div>
        <button
          type="button"
          onClick={() => setChatMessages([WELCOME])}
          className="type-support text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] cursor-pointer font-semibold"
        >
          Reset
        </button>
      </div>

      <div className="flex gap-1.5 overflow-x-auto no-scrollbar p-2.5 bg-[var(--color-surface-muted)] border-b border-[var(--color-border-card)]">
        {QUICK_PROMPTS.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => handleSendMessage(chip)}
            className="type-support shrink-0 rounded-[8px] border border-[var(--color-border-card)] bg-[var(--color-surface)] px-2.5 py-1 text-[var(--color-ink)] hover:bg-[var(--color-mint-soft)] cursor-pointer font-medium"
          >
            {chip}
          </button>
        ))}
      </div>

      <div ref={threadRef} className="type-support flex-1 overflow-y-auto p-4 space-y-3">
        {chatMessages.map((msg) => (
          <div key={msg.id} className={cx('flex flex-col', msg.sender === 'user' ? 'items-end' : 'items-start')}>
            <div
              className={cx(
                'max-w-[88%] rounded-[14px] p-3 leading-relaxed',
                msg.sender === 'user'
                  ? 'bg-[#042f2e] text-white'
                  : 'border border-[var(--color-map-inset-border)] bg-[var(--color-mint-soft)] text-[var(--color-ink)]',
              )}
            >
              {msg.text}
            </div>
            <span className="type-support mt-1 flex items-center gap-2 px-1 text-[var(--color-ink-muted)]">
              <span>{msg.sender === 'user' ? 'You' : 'Apapo Assistant'}</span>
              <span>{msg.timestamp}</span>
            </span>
          </div>
        ))}

        {assistantTyping && (
          <div className="type-support w-fit rounded-[12px] bg-[var(--color-surface-muted)] p-2.5 text-[var(--color-ink-muted)]">
            Analyzing multi-bank ledger...
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleSendMessage()
        }}
        className="flex items-center gap-2 border-t border-[var(--color-border-card)] p-2.5 bg-[var(--color-surface)]"
      >
        <input
          type="text"
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
          placeholder="Ask about spending habits..."
          className="type-support flex-1 rounded-[10px] border border-[var(--color-border-input)] bg-[var(--color-surface-muted)] px-3 py-2 text-[var(--color-ink)] placeholder:text-[var(--color-ink-muted)] focus:border-[var(--color-teal)] focus:outline-hidden"
        />
        <Button type="submit" disabled={!userInput.trim() || assistantTyping} className="type-support min-h-9 px-3.5 shrink-0">
          Send
        </Button>
      </form>
    </Card>
  )
}
