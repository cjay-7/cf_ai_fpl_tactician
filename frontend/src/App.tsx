import { useState, useEffect, useRef } from 'react'

interface Message {
  role: 'user' | 'assistant'
  content: string
  timestamp: number
}

function App() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [teamId, setTeamId] = useState<string>('')
  const [sessionId, setSessionId] = useState<string>('')
  const [isTeamSet, setIsTeamSet] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    // Generate or retrieve session ID
    const storedSessionId = localStorage.getItem('fpl-session-id')
    if (storedSessionId) {
      setSessionId(storedSessionId)
    } else {
      const newSessionId = crypto.randomUUID()
      localStorage.setItem('fpl-session-id', newSessionId)
      setSessionId(newSessionId)
    }

    // Check for stored team ID
    const storedTeamId = localStorage.getItem('fpl-team-id')
    if (storedTeamId) {
      setTeamId(storedTeamId)
      setIsTeamSet(true)
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const handleSetTeam = async () => {
    if (!teamId || !sessionId) return

    try {
      const response = await fetch(`/api/session/set-team?sessionId=${sessionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ teamId: parseInt(teamId) })
      })

      if (response.ok) {
        localStorage.setItem('fpl-team-id', teamId)
        setIsTeamSet(true)

        // Add welcome message
        setMessages([{
          role: 'assistant',
          content: `Great! I've connected to your FPL team (ID: ${teamId}). I can now provide personalized advice based on your squad. What would you like to know?`,
          timestamp: Date.now()
        }])
      } else {
        alert('Failed to connect to FPL team. Please check the team ID.')
      }
    } catch (error) {
      console.error('Error setting team:', error)
      alert('Failed to connect. Please try again.')
    }
  }

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || loading || !sessionId) return

    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: Date.now()
    }

    setMessages(prev => [...prev, userMessage])
    setInput('')
    setLoading(true)

    try {
      const response = await fetch(`/api/session/chat?sessionId=${sessionId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: input })
      })

      if (!response.ok) throw new Error('Failed to get response')

      const data = await response.json()

      const aiMessage: Message = {
        role: 'assistant',
        content: data.response,
        timestamp: data.timestamp
      }

      setMessages(prev => [...prev, aiMessage])
    } catch (error) {
      console.error('Error sending message:', error)
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again.',
        timestamp: Date.now()
      }])
    } finally {
      setLoading(false)
    }
  }

  const handleVoiceInput = () => {
    // Check if browser supports speech recognition
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition

    if (!SpeechRecognition) {
      alert('Speech recognition is not supported in your browser. Please use Chrome or Edge.')
      return
    }

    const recognition = new SpeechRecognition()
    recognition.lang = 'en-US'
    recognition.interimResults = false
    recognition.maxAlternatives = 1

    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript
      setInput(transcript)
    }

    recognition.onerror = (event: any) => {
      console.error('Speech recognition error:', event.error)
      alert('Voice input failed. Please try again.')
    }

    recognition.start()
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-fpl-primary via-purple-900 to-fpl-primary">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">
            ⚽ FPL Tactician AI
          </h1>
          <p className="text-purple-200">Your AI-Powered Fantasy Premier League Assistant</p>
        </div>

        {/* Team ID Setup */}
        {!isTeamSet && (
          <div className="bg-white rounded-lg shadow-xl p-6 mb-6">
            <h2 className="text-xl font-semibold text-fpl-primary mb-4">
              Connect Your FPL Team
            </h2>
            <p className="text-gray-600 mb-4">
              Enter your FPL Team ID to get personalized advice. Find it in your FPL profile URL.
            </p>
            <div className="flex gap-2">
              <input
                type="number"
                value={teamId}
                onChange={(e) => setTeamId(e.target.value)}
                placeholder="e.g., 123456"
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-fpl-secondary"
              />
              <button
                onClick={handleSetTeam}
                disabled={!teamId}
                className="px-6 py-2 bg-fpl-primary text-white rounded-lg hover:bg-purple-800 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                Connect
              </button>
            </div>
          </div>
        )}

        {/* Chat Container */}
        <div className="bg-white rounded-lg shadow-xl overflow-hidden">
          {/* Messages */}
          <div className="h-[500px] overflow-y-auto p-6 space-y-4">
            {messages.length === 0 && (
              <div className="text-center text-gray-500 mt-20">
                <p className="text-xl mb-4">👋 Welcome to FPL Tactician AI!</p>
                <p className="mb-2">Ask me anything about your FPL team:</p>
                <ul className="text-sm space-y-1">
                  <li>"Should I transfer out Salah?"</li>
                  <li>"Who should I captain this week?"</li>
                  <li>"Analyze my team's fixtures"</li>
                  <li>"What went wrong last gameweek?"</li>
                </ul>
              </div>
            )}

            {messages.map((message, index) => (
              <div
                key={index}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] rounded-lg px-4 py-2 ${
                    message.role === 'user'
                      ? 'bg-fpl-primary text-white'
                      : 'bg-gray-100 text-gray-800'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{message.content}</p>
                  <p className="text-xs mt-1 opacity-70">
                    {new Date(message.timestamp).toLocaleTimeString()}
                  </p>
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="bg-gray-100 rounded-lg px-4 py-2">
                  <div className="flex space-x-2">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSendMessage} className="border-t border-gray-200 p-4">
            <div className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about transfers, captains, strategy..."
                disabled={loading}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-fpl-secondary disabled:bg-gray-100"
              />
              <button
                type="button"
                onClick={handleVoiceInput}
                disabled={loading}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 disabled:bg-gray-100 transition-colors"
                title="Voice input"
              >
                🎤
              </button>
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="px-6 py-2 bg-fpl-primary text-white rounded-lg hover:bg-purple-800 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                Send
              </button>
            </div>
          </form>
        </div>

        {/* Team Info */}
        {isTeamSet && (
          <div className="mt-4 text-center text-purple-200 text-sm">
            Connected to Team ID: {teamId} | Session: {sessionId.slice(0, 8)}...
          </div>
        )}
      </div>
    </div>
  )
}

export default App
