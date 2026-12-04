import './App.css'

function App() {
  return (
    <div className="app">
      <header className="header">
        <h1>2Talk</h1>
        <span className="status">● Online</span>
      </header>

      <main className="chat-container">
        <div className="welcome">
          <h2>Welcome to 2Talk</h2>
          <p>Your AI conversation starts here.</p>
        </div>
      </main>

      <div className="input-area">
        <input
          type="text"
          placeholder="Type your message..."
        />

        <button>Send</button>
      </div>
    </div>
  )
}

export default App