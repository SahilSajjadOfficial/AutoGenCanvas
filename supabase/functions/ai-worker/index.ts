import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

Deno.serve(async (req) => {
  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    const payload = await req.json()
    const { record } = payload

    if (!record || !record.id || !record.original_desc) {
      return new Response(JSON.stringify({ error: 'Invalid webhook payload' }), { status: 400 })
    }

    const prompt = record.original_desc
    const imageUrl = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?nologo=true`

    const { error } = await supabaseClient
      .from('generated_assets')
      .update({
        status: 'completed',
        image_url: imageUrl
      })
      .eq('id', record.id)

    if (error) throw error

    return new Response(JSON.stringify({ success: true, imageUrl }), { status: 200 })
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 })
  }
})