import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/**
 * OPD Token Allocation API
 * 
 * Endpoints:
 * - POST /allocate-token - Allocate a new token to a slot
 * - POST /cancel-token - Cancel a token or mark as no-show
 * - POST /emergency-insert - Insert emergency patient
 * - GET /slot-status?slot_id=xxx - Get current slot status
 * - POST /simulate - Run day simulation
 * 
 * Priority Scoring Algorithm:
 * - Emergency: 100 (always inserted, bypasses capacity)
 * - Priority (paid): 80
 * - Follow-up: 50
 * - Online booking: 30
 * - Walk-in: 20
 * 
 * Capacity Management:
 * - Hard limit per slot enforced
 * - Emergency tokens can temporarily expand capacity
 * - Priority tokens may bump lower-priority if at capacity
 */

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const PRIORITY_SCORES: Record<string, number> = {
  emergency: 100,
  priority: 80,
  followup: 50,
  online: 30,
  walkin: 20,
};

interface AllocateRequest {
  slot_id: string;
  patient_name: string;
  patient_phone?: string;
  source: 'online' | 'walkin' | 'priority' | 'followup' | 'emergency';
}

interface CancelRequest {
  token_id: string;
  reason: 'cancelled' | 'no_show';
}

interface EmergencyRequest {
  slot_id: string;
  patient_name: string;
  patient_phone?: string;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_ANON_KEY') ?? ''
    );

    const url = new URL(req.url);
    const path = url.pathname.replace('/opd-api', '');

    // GET /slot-status
    if (req.method === 'GET' && path === '/slot-status') {
      const slotId = url.searchParams.get('slot_id');
      
      if (!slotId) {
        return new Response(
          JSON.stringify({ error: 'slot_id is required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: slot, error: slotError } = await supabase
        .from('time_slots')
        .select('*, doctor:doctors(*)')
        .eq('id', slotId)
        .single();

      if (slotError) throw slotError;

      const { data: tokens, error: tokenError } = await supabase
        .from('tokens')
        .select('*')
        .eq('slot_id', slotId)
        .order('priority_score', { ascending: false });

      if (tokenError) throw tokenError;

      const activeTokens = tokens.filter((t: any) => 
        t.status === 'allocated' || t.status === 'in_progress'
      );

      return new Response(
        JSON.stringify({
          slot,
          tokens,
          current_count: activeTokens.length,
          available_capacity: slot.max_capacity - activeTokens.length,
          estimated_wait_time: activeTokens.length * 10, // 10 min avg
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // POST /allocate-token
    if (req.method === 'POST' && path === '/allocate-token') {
      const body: AllocateRequest = await req.json();
      
      // Validate required fields
      if (!body.slot_id || !body.patient_name || !body.source) {
        return new Response(
          JSON.stringify({ error: 'slot_id, patient_name, and source are required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Get slot capacity
      const { data: slot, error: slotError } = await supabase
        .from('time_slots')
        .select('max_capacity')
        .eq('id', body.slot_id)
        .single();

      if (slotError) throw slotError;

      // Get current tokens
      const { data: existingTokens, error: tokenError } = await supabase
        .from('tokens')
        .select('*')
        .eq('slot_id', body.slot_id);

      if (tokenError) throw tokenError;

      const activeCount = existingTokens.filter((t: any) => 
        t.status === 'allocated' || t.status === 'in_progress'
      ).length;

      // Check capacity (emergency bypasses)
      if (body.source !== 'emergency' && activeCount >= slot.max_capacity) {
        // Check if priority can bump lower priority
        if (body.source === 'priority') {
          const bumpable = existingTokens.find((t: any) => 
            (t.source === 'walkin' || t.source === 'online') && 
            (t.status === 'allocated')
          );

          if (bumpable) {
            // Reallocate the bumped patient to next slot (simplified: just cancel)
            await supabase
              .from('tokens')
              .update({ status: 'cancelled' })
              .eq('id', bumpable.id);
            
            console.log(`Bumped token ${bumpable.id} for priority patient`);
          } else {
            return new Response(
              JSON.stringify({ 
                error: 'Slot at maximum capacity', 
                current: activeCount, 
                max: slot.max_capacity 
              }),
              { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
            );
          }
        } else {
          return new Response(
            JSON.stringify({ 
              error: 'Slot at maximum capacity', 
              current: activeCount, 
              max: slot.max_capacity 
            }),
            { status: 409, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }
      }

      // Calculate priority score
      const priorityScore = PRIORITY_SCORES[body.source] || 20;
      
      // Generate token number
      const maxToken = existingTokens.length > 0 
        ? Math.max(...existingTokens.map((t: any) => t.token_number))
        : 0;

      // Insert token
      const { data: token, error: insertError } = await supabase
        .from('tokens')
        .insert({
          slot_id: body.slot_id,
          token_number: maxToken + 1,
          patient_name: body.patient_name,
          patient_phone: body.patient_phone,
          source: body.source,
          priority_score: priorityScore,
          status: 'allocated',
        })
        .select()
        .single();

      if (insertError) throw insertError;

      console.log(`Token allocated: ${token.id} for ${body.patient_name} (${body.source})`);

      return new Response(
        JSON.stringify({ 
          success: true, 
          token,
          waiting_position: activeCount + 1,
          message: body.source === 'emergency' 
            ? 'Emergency patient inserted at top priority'
            : `Token #${token.token_number} allocated`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // POST /cancel-token
    if (req.method === 'POST' && path === '/cancel-token') {
      const body: CancelRequest = await req.json();
      
      if (!body.token_id || !body.reason) {
        return new Response(
          JSON.stringify({ error: 'token_id and reason are required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: token, error } = await supabase
        .from('tokens')
        .update({ status: body.reason })
        .eq('id', body.token_id)
        .select()
        .single();

      if (error) throw error;

      console.log(`Token ${body.token_id} marked as ${body.reason}`);

      return new Response(
        JSON.stringify({ 
          success: true, 
          token,
          message: `Token marked as ${body.reason}. Slot capacity freed.`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // POST /emergency-insert
    if (req.method === 'POST' && path === '/emergency-insert') {
      const body: EmergencyRequest = await req.json();
      
      if (!body.slot_id || !body.patient_name) {
        return new Response(
          JSON.stringify({ error: 'slot_id and patient_name are required' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Get existing tokens
      const { data: existingTokens } = await supabase
        .from('tokens')
        .select('token_number')
        .eq('slot_id', body.slot_id);

      const maxToken = existingTokens && existingTokens.length > 0
        ? Math.max(...existingTokens.map((t: any) => t.token_number))
        : 0;

      // Emergency always gets highest priority
      const { data: token, error } = await supabase
        .from('tokens')
        .insert({
          slot_id: body.slot_id,
          token_number: maxToken + 1,
          patient_name: body.patient_name,
          patient_phone: body.patient_phone,
          source: 'emergency',
          priority_score: 100,
          status: 'allocated',
        })
        .select()
        .single();

      if (error) throw error;

      console.log(`Emergency patient inserted: ${token.id}`);

      return new Response(
        JSON.stringify({ 
          success: true, 
          token,
          message: 'Emergency patient inserted at position #1'
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // 404 for unknown routes
    return new Response(
      JSON.stringify({ 
        error: 'Not found',
        available_endpoints: [
          'GET /slot-status?slot_id=xxx',
          'POST /allocate-token',
          'POST /cancel-token', 
          'POST /emergency-insert'
        ]
      }),
      { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('OPD API Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
