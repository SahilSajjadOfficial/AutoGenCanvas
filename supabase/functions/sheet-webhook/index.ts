import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const payload = await req.json()
    const { name, description, user_id, sheet_id } = payload

    if (!name || !description || !user_id || !sheet_id) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      })
    }

    // --- THE AI MAGIC ---
    // We construct the Pollinations AI URL immediately
    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(description)}?nologo=true`

    // Insert directly into the database as 'completed' with the image ready to go!
    const { error } = await supabaseClient
      .from('generated_assets')
      .insert({
        user_id: user_id,
        sheet_id: sheet_id,
        record_name: name,
        original_desc: description,
        status: 'completed',
        image_url: imageUrl
      })

    if (error) throw error

    return new Response(JSON.stringify({ success: true, message: 'Asset generated and saved!' }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    })
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 500,
    })
  }
})