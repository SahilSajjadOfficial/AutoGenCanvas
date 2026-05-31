import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase' // Using your existing supabase client path

interface Asset {
  id: string
  record_name: string
  original_desc: string
  image_url: string
  status: string
  created_at: string
}

export default function CanvasGrid() {
  const [assets, setAssets] = useState<Asset[]>([])
  const [loading, setLoading] = useState(true)

  const fetchAssets = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('generated_assets')
        .select('*')
        .eq('status', 'completed')
        .order('created_at', { ascending: false })

      if (error) throw error
      setAssets((data as Asset[]) || [])
    } catch (error: any) {
      console.error('Error fetching assets:', error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAssets()

    const assetChannel = supabase
      .channel('live-assets')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'generated_assets' },
        (payload) => {
          if (payload.new.status === 'completed') {
            setAssets((prev) => [payload.new as Asset, ...prev])
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'generated_assets' },
        (payload) => {
          if (payload.new.status === 'completed') {
            setAssets((prev) => {
              const filtered = prev.filter(item => item.id !== payload.new.id)
              return [payload.new as Asset, ...filtered]
            })
          }
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(assetChannel)
    }
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold mb-6 text-gray-800">Your Generative Canvas</h2>
      
      {assets.length === 0 ? (
        <p className="text-sm text-gray-500">
          No completed images found. Type a row into your Google Sheet to generate one!
        </p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {assets.map((asset) => (
            <div 
              key={asset.id} 
              className="border border-gray-200 rounded-xl overflow-hidden shadow-sm bg-white transition hover:shadow-md"
            >
              
              {/* SMART IMAGE CONTAINER */}
              <div className="relative w-full h-60 bg-gray-100 flex items-center justify-center overflow-hidden">
                
                {/* Loading Spinner (Shows while AI is generating) */}
                <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mb-2"></div>
                  <span className="text-xs font-medium">AI Generating...</span>
                </div>

                {/* The Actual Image */}
                <img 
                  src={asset.image_url} 
                  alt={asset.original_desc} 
                  className="w-full h-60 object-cover relative z-10 transition-opacity duration-500 opacity-0"
                  
                  // When the image finally finishes generating, fade it in
                  onLoad={(e) => {
                    const img = e.target as HTMLImageElement;
                    img.classList.remove('opacity-0');
                    img.classList.add('opacity-100');
                  }}
                  
                  // If the browser times out, trick it into trying again
                  onError={(e) => {
                    const img = e.target as HTMLImageElement;
                    if (!img.src.includes('retry')) {
                      setTimeout(() => {
                        img.src = `${asset.image_url}&retry=${Date.now()}`;
                      }, 2000); 
                    }
                  }}
                />
              </div>
              {/* END SMART IMAGE CONTAINER */}

              <div className="p-4">
                <strong className="block text-sm font-medium text-gray-900 truncate">
                  {asset.record_name}
                </strong>
                <p className="text-xs text-gray-500 mt-1 line-clamp-2">
                  {asset.original_desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}