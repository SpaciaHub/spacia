'use client'

export default function FilterPanel() {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 space-y-6">
      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-3">University</h3>
        <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700">
          <option>All universities</option>
          <option>UNILAG</option>
          <option>UI</option>
          <option>ABU</option>
          <option>UNN</option>
          <option>OAU</option>
        </select>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Price range (₦/year)</h3>
        <div className="flex gap-2">
          <input type="number" placeholder="Min" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
          <input type="number" placeholder="Max" className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Property type</h3>
        <div className="space-y-2">
          {['Single room', 'Self-contain', 'Mini flat', 'Flat', 'Shared room'].map((type) => (
            <label key={type} className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input type="checkbox" className="rounded border-gray-300 text-indigo-600" />
              {type}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Distance from campus</h3>
        <select className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700">
          <option>Any distance</option>
          <option>Under 5 mins</option>
          <option>Under 10 mins</option>
          <option>Under 15 mins</option>
        </select>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Gender policy</h3>
        <div className="space-y-2">
          {['Mixed', 'Female only', 'Male only'].map((policy) => (
            <label key={policy} className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input type="radio" name="gender" className="border-gray-300 text-indigo-600" />
              {policy}
            </label>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Amenities</h3>
        <div className="space-y-2">
          {['Generator', 'WiFi', 'Running water', 'Security', 'Parking'].map((a) => (
            <label key={a} className="flex items-center gap-2 text-sm text-gray-600 cursor-pointer">
              <input type="checkbox" className="rounded border-gray-300 text-indigo-600" />
              {a}
            </label>
          ))}
        </div>
      </div>

      <div className="pt-2 border-t border-gray-100">
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 cursor-pointer">
          <input type="checkbox" className="rounded border-gray-300 text-indigo-600" />
          Verified landlords only
        </label>
      </div>

      <button className="w-full bg-indigo-600 text-white py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors">
        Apply filters
      </button>
    </div>
  )
}
