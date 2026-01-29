// OPD Token Allocation Engine Types

export type TokenSource = 'online' | 'walkin' | 'priority' | 'followup' | 'emergency';
export type TokenStatus = 'allocated' | 'in_progress' | 'completed' | 'cancelled' | 'no_show';

export interface Doctor {
  id: string;
  name: string;
  specialization: string;
  created_at: string;
}

export interface TimeSlot {
  id: string;
  doctor_id: string;
  start_time: string;
  end_time: string;
  max_capacity: number;
  date: string;
  created_at: string;
  // Computed fields
  current_count?: number;
  available_capacity?: number;
  doctor?: Doctor;
}

export interface Token {
  id: string;
  slot_id: string;
  token_number: number;
  patient_name: string;
  patient_phone?: string;
  source: TokenSource;
  status: TokenStatus;
  priority_score: number;
  estimated_time?: string;
  actual_time?: string;
  created_at: string;
  updated_at: string;
  // Joined data
  slot?: TimeSlot;
}

// API Request/Response Types
export interface AllocateTokenRequest {
  slot_id: string;
  patient_name: string;
  patient_phone?: string;
  source: TokenSource;
}

export interface AllocateTokenResponse {
  success: boolean;
  token?: Token;
  error?: string;
  waiting_position?: number;
}

export interface CancelTokenRequest {
  token_id: string;
  reason: 'cancelled' | 'no_show';
}

export interface EmergencyInsertRequest {
  slot_id: string;
  patient_name: string;
  patient_phone?: string;
}

export interface SlotStatusResponse {
  slot: TimeSlot;
  tokens: Token[];
  current_count: number;
  available_capacity: number;
  estimated_wait_time: number;
}

export interface SimulationEvent {
  time: string;
  event_type: 'allocation' | 'cancellation' | 'no_show' | 'emergency' | 'completion';
  doctor_id: string;
  slot_id?: string;
  patient_name: string;
  source?: TokenSource;
  result: 'success' | 'failed' | 'reallocated';
  details: string;
}

export interface SimulationResult {
  events: SimulationEvent[];
  summary: {
    total_allocations: number;
    successful_allocations: number;
    cancellations: number;
    no_shows: number;
    emergencies: number;
    reallocations: number;
    rejected_over_capacity: number;
  };
}

// Priority scoring constants
export const PRIORITY_SCORES: Record<TokenSource, number> = {
  emergency: 100,
  priority: 80,
  followup: 50,
  online: 30,
  walkin: 20,
};

export const SOURCE_LABELS: Record<TokenSource, string> = {
  online: 'Online Booking',
  walkin: 'Walk-in',
  priority: 'Priority',
  followup: 'Follow-up',
  emergency: 'Emergency',
};

export const STATUS_LABELS: Record<TokenStatus, string> = {
  allocated: 'Waiting',
  in_progress: 'In Progress',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No Show',
};
