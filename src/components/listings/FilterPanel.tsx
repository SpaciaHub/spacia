'use client'

const selectClass = "w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white outline-none focus:ring-2 focus:ring-indigo-500"

export default function FilterPanel() {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-white mb-3">University</h3>
        <select className={selectClass}>
          <option>All universities</option>
          <option>UNILAG</option>
          <option>UI</option>
          <option>ABU</option>
          <option>UNN</option>
          <option>OAU</option>
        </select>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Price range (₦/year)</h3>
        <div className="flex gap-2">
          <input type="number" placeholder="Min" className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500" />
          <input type="number" placeholder="Max" className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-sm text-white placeholder-zinc-500 outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Property type</h3>
        <div className="space-y-2">
          {['Single room', 'Self-contain', 'Mini flat', 'Flat', 'Shared room'].map((type) => (
            <label key={type} className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
              <input type="checkbox" className="rounded border-zinc-600 bg-zinc-800 text-indigo-600" />
              {type}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Distance from campus</h3>
        <select className={selectClass}>
          <option>Any distance</option>
          <option>Under 5 mins</option>
          <option>Under 10 mins</option>
          <option>Under 15 mins</option>
        </select>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Gender policy</h3>
        <div className="space-y-2">
          {['Mixed', 'Female only', 'Male only'].map((policy) => (
            <label key={policy} className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
              <input type="radio" name="gender" className="border-zinc-600 text-indigo-600" />
              {policy}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-white mb-3">Amenities</h3>
        <div className="space-y-2">
          {['Generator', 'WiFi', 'Running water', 'Security', 'Parking'].map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm text-zinc-400 cursor-pointer">
              <input type="checkbox" className="rounded border-zinc-600 bg-zinc-800 text-indigo-600" />
              {a}
            </label>
          ))}
        </div>
      </div>

      <div className="pt-2 border-t border-zinc-800">
        <label className="flex items-center gap-2 text-sm font-medium text-zinc-300 cursor-pointer">
          <input type="checkbox" className="rounded border-zinc-600 bg-zinc-800 text-indigo-600" />
          Verified landlords only
        </label>
      </div>

      <button className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-500 transition-colors">
        Apply filters
      </button>
    </div>
  )
}
