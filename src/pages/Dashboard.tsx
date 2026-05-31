import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import CanvasGrid from '../components/CanvasGrid'

export default function Dashboard() {
  const [sheetUrl, setSheetUrl] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [userEmail, setUserEmail] = useState<string | null>(null)

  // Fetch the logged-in user's email when the dashboard loads
  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) setUserEmail(user.email ?? null)
    })
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
  }

  const handleConnectSheet = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!sheetUrl.includes('docs.google.com/spreadsheets')) {
      alert('Please enter a valid Google Sheets URL.')
      return
    }

    setIsSubmitting(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error("Authentication error")

      // 1. Ensure the user profile exists in our database
      await supabase.from('profiles').upsert({
        id: user.id,
        email: user.email,
      })

      // 2. Insert the new sheet connection
      const { error } = await supabase.from('connected_sheets').insert({
        user_id: user.id,
        sheet_url: sheetUrl,
      })

      if (error) throw error

      alert("Google Sheet successfully connected!")
      setSheetUrl('') // Clear the input field

    } catch (error: any) {
      console.error(error)
      alert("Error connecting sheet: " + error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8 flex flex-col items-center">
      <div className="w-full max-w-4xl bg-white p-6 rounded-lg shadow-md mt-10">
        
        {/* Header Section */}
        <div className="flex justify-between items-center mb-8 pb-4 border-b border-gray-100">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">AutoGen Canvas</h1>
            <p className="text-sm text-gray-500 mt-1">Logged in as: {userEmail}</p>
          </div>
          <button 
            onClick={handleLogout}
            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200 transition-colors font-medium"
          >
            Sign Out
          </button>
        </div>

        {/* Connect Sheet Section */}
        <div className="bg-blue-50 p-6 rounded-lg border border-blue-100 mb-8">
          <h2 className="text-xl font-semibold text-blue-900 mb-2">Connect Your Data Source</h2>
          <p className="text-sm text-blue-700 mb-4">
            Paste the URL of your Google Sheet. It must contain two columns: <strong>name</strong> and <strong>description</strong>.
          </p>

          <form onSubmit={handleConnectSheet} className="flex gap-4">
            <input
              type="url"
              value={sheetUrl}
              onChange={(e) => setSheetUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="flex-1 px-4 py-2 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-blue-600 text-white px-6 py-2 rounded-md hover:bg-blue-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSubmitting ? 'Connecting...' : 'Connect Sheet'}
            </button>
          </form>
        </div>

        {/* Structural Divider */}
        <hr className="border-gray-100 my-6" />

        {/* Canvas Display Grid */}
        <CanvasGrid />

      </div>
    </div>
  )
}