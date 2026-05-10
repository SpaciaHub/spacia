import { Search, Send } from 'lucide-react'

export default function MessagesPage() {
  return (
    <div className="min-h-screen bg-white flex">
      {/* Conversation list */}
      <div className="w-80 border-r border-gray-100 flex flex-col">
        <div className="p-4 border-b border-gray-100">
          <h1 className="font-semibold text-gray-900 mb-3">Messages</h1>
          <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
            <Search className="w-4 h-4 text-gray-400" />
            <input type="text" placeholder="Search conversations..." className="bg-transparent outline-none text-sm flex-1 text-gray-700 placeholder-gray-400" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-4 text-center text-sm text-gray-400 pt-12">
          No conversations yet
        </div>
      </div>

      {/* Chat window */}
      <div className="flex-1 flex flex-col items-center justify-center text-center px-6">
        <div className="w-16 h-16 bg-gray-100 rounded-2xl flex items-center justify-center mb-4">
          <Send className="w-8 h-8 text-gray-400" />
        </div>
        <h2 className="font-semibold text-gray-900 mb-1">Your messages</h2>
        <p className="text-sm text-gray-500 max-w-xs">Inquire about a listing to start a conversation with a landlord or agent.</p>
      </div>
    </div>
  )
}
