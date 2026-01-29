import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { Doctor, TimeSlot, Token, TokenSource, TokenStatus } from '@/types/opd';
import { calculatePriorityScore, generateTokenNumber } from '@/lib/token-algorithm';
import { toast } from 'sonner';

// Fetch all doctors
export function useDoctors() {
  return useQuery({
    queryKey: ['doctors'],
    queryFn: async (): Promise<Doctor[]> => {
      const { data, error } = await supabase
        .from('doctors')
        .select('*')
        .order('name');
      
      if (error) throw error;
      return data as Doctor[];
    },
  });
}

// Fetch time slots for a specific date
export function useTimeSlots(date: string) {
  return useQuery({
    queryKey: ['time_slots', date],
    queryFn: async (): Promise<TimeSlot[]> => {
      const { data, error } = await supabase
        .from('time_slots')
        .select(`
          *,
          doctor:doctors(*)
        `)
        .eq('date', date)
        .order('start_time');
      
      if (error) throw error;
      return data as unknown as TimeSlot[];
    },
  });
}

// Fetch tokens for specific slots
export function useTokens(slotIds: string[]) {
  return useQuery({
    queryKey: ['tokens', slotIds],
    queryFn: async (): Promise<Token[]> => {
      if (slotIds.length === 0) return [];
      
      const { data, error } = await supabase
        .from('tokens')
        .select('*')
        .in('slot_id', slotIds)
        .order('priority_score', { ascending: false });
      
      if (error) throw error;
      return data as Token[];
    },
    enabled: slotIds.length > 0,
  });
}

// Fetch slot with token count
export function useSlotStatus(slotId: string) {
  return useQuery({
    queryKey: ['slot_status', slotId],
    queryFn: async () => {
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
      
      const activeTokens = (tokens as Token[]).filter(t => 
        t.status === 'allocated' || t.status === 'in_progress'
      );
      
      return {
        slot: slot as unknown as TimeSlot,
        tokens: tokens as Token[],
        current_count: activeTokens.length,
        available_capacity: (slot as TimeSlot).max_capacity - activeTokens.length,
        estimated_wait_time: activeTokens.length * 10, // 10 min avg
      };
    },
    enabled: !!slotId,
  });
}

// Allocate a new token
export function useAllocateToken() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      slot_id, 
      patient_name, 
      patient_phone, 
      source 
    }: {
      slot_id: string;
      patient_name: string;
      patient_phone?: string;
      source: TokenSource;
    }) => {
      // Check current capacity
      const { data: existingTokens, error: fetchError } = await supabase
        .from('tokens')
        .select('*')
        .eq('slot_id', slot_id);
      
      if (fetchError) throw fetchError;
      
      const tokens = existingTokens as Token[];
      const activeCount = tokens.filter(t => 
        t.status === 'allocated' || t.status === 'in_progress'
      ).length;
      
      const { data: slot } = await supabase
        .from('time_slots')
        .select('max_capacity')
        .eq('id', slot_id)
        .single();
      
      // Check capacity (emergency bypasses)
      if (source !== 'emergency' && activeCount >= (slot?.max_capacity || 10)) {
        throw new Error('Slot is at maximum capacity');
      }
      
      const priorityScore = calculatePriorityScore(source, new Date());
      const tokenNumber = generateTokenNumber(tokens);
      
      const { data, error } = await supabase
        .from('tokens')
        .insert({
          slot_id,
          token_number: tokenNumber,
          patient_name,
          patient_phone,
          source,
          priority_score: priorityScore,
          status: 'allocated',
        })
        .select()
        .single();
      
      if (error) throw error;
      return data as Token;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tokens'] });
      queryClient.invalidateQueries({ queryKey: ['slot_status'] });
      toast.success('Token allocated successfully');
    },
    onError: (error) => {
      toast.error(error instanceof Error ? error.message : 'Failed to allocate token');
    },
  });
}

// Update token status (cancel, no-show, complete)
export function useUpdateTokenStatus() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      token_id, 
      status 
    }: {
      token_id: string;
      status: TokenStatus;
    }) => {
      const { data, error } = await supabase
        .from('tokens')
        .update({ status })
        .eq('id', token_id)
        .select()
        .single();
      
      if (error) throw error;
      return data as Token;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['tokens'] });
      queryClient.invalidateQueries({ queryKey: ['slot_status'] });
      
      const statusMessages: Record<TokenStatus, string> = {
        cancelled: 'Token cancelled',
        no_show: 'Marked as no-show',
        completed: 'Consultation completed',
        in_progress: 'Patient called in',
        allocated: 'Token status updated',
      };
      
      toast.success(statusMessages[variables.status]);
    },
    onError: () => {
      toast.error('Failed to update token status');
    },
  });
}

// Emergency insertion
export function useEmergencyInsert() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ 
      slot_id, 
      patient_name, 
      patient_phone 
    }: {
      slot_id: string;
      patient_name: string;
      patient_phone?: string;
    }) => {
      const { data: existingTokens } = await supabase
        .from('tokens')
        .select('*')
        .eq('slot_id', slot_id);
      
      const tokens = (existingTokens || []) as Token[];
      const tokenNumber = generateTokenNumber(tokens);
      
      const { data, error } = await supabase
        .from('tokens')
        .insert({
          slot_id,
          token_number: tokenNumber,
          patient_name,
          patient_phone,
          source: 'emergency',
          priority_score: 100, // Highest priority
          status: 'allocated',
        })
        .select()
        .single();
      
      if (error) throw error;
      return data as Token;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tokens'] });
      queryClient.invalidateQueries({ queryKey: ['slot_status'] });
      toast.success('Emergency patient inserted at top of queue');
    },
    onError: () => {
      toast.error('Failed to insert emergency patient');
    },
  });
}

// Clear all tokens for simulation reset
export function useClearTokens() {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (slotIds: string[]) => {
      const { error } = await supabase
        .from('tokens')
        .delete()
        .in('slot_id', slotIds);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tokens'] });
      queryClient.invalidateQueries({ queryKey: ['slot_status'] });
      toast.success('Tokens cleared for simulation');
    },
  });
}
