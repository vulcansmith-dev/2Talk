import { useState } from 'react'
import './App.css'

function App() {
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [sending, setSending] = useState(false)

  const send = async () => {
    const message = input.trim()
    if (!message || sending) return

    setInput('')
    setMessages((m) => [...m, { role: 'user', text: message }])
    setSending(true)

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      })
      const data = await res.json()
      const reply = res.ok && data.reply ? data.reply : (data.message || 'Something went wrong.')
      setMessages((m) => [...m, { role: 'assistant', text: reply }])
    } catch {
      setMessages((m) => [...m, { role: 'assistant', text: 'Could not reach the server.' }])
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1>2Talk</h1>
        <span className="status">● Online</span>
      </header>

      <main className="chat-container">
        {messages.length === 0 ? (
          <div className="welcome">
            <h2>Welcome to 2Talk</h2>
            <p>Your AI conversation starts here.</p>
          </div>
        ) : (
          <div className="messages">
            {messages.map((m, i) => (
              <div key={i} className={`msg msg-${m.role}`}>
                {m.text}
              </div>
            ))}
            {sending && <div className="msg msg-assistant msg-typing">…</div>}
          </div>
        )}
      </main>

      <div className="input-area">
        <input
          type="text"
          placeholder="Type your message..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && send()}
          disabled={sending}
        />

        <button onClick={send} disabled={sending}>Send</button>
      </div>
    </div>
  )
}

export default App
