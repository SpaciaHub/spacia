import { Search, Send } from 'lucide-react'

export default function MessagesPage() {
  return (
    <div className="min-h-screen bg-zinc-950 flex">
      {/* Conversation list */}
      <div className="w-80 border-r border-zinc-800 flex flex-col bg-zinc-900">
        <div className="p-4 border-b border-zinc-800">
          <h1 className="font-semibold text-white mb-3">Messages</h1>
          <div className="flex items-center gap-2 bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-zinc-500" />
            <input type="text" placeholder="Search conversations..." className="bg-transparent outline-none text-sm flex-1 text-white placeholder-zinc-500" />
          </div>
        </div>
        <div className="flex-1 p-4 text-center text-sm text-zinc-600 pt-12">
          No conversations yet
        </div>
      </div>

      {/* Chat window */}
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
        <div className="w-16 h-16 bg-zinc-900 border border-zinc-800 rounded-2xl flex items-center justify-center mb-4">
          <Send className="w-8 h-8 text-zinc-600" />
        </div>
        <h2 className="font-semibold text-white mb-1">Your messages</h2>
        <p className="text-sm text-zinc-500 max-w-xs">Inquire about a listing to start a conversation with a landlord or agent.</p>
      </div>
    </div>
  )
}
