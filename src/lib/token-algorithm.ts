/**
 * OPD Token Allocation Algorithm
 * 
 * This module implements the core token allocation logic with:
 * - Per-slot hard capacity limits
 * - Dynamic priority-based allocation
 * - Reallocation on cancellations/no-shows
 * - Emergency insertion handling
 */

import { Token, TokenSource, TokenStatus, TimeSlot, PRIORITY_SCORES } from '@/types/opd';

/**
 * Priority Calculation Logic:
 * 
 * Priority Score = Base Priority + Time Bonus + Wait Penalty
 * 
 * Base Priority (by source):
 * - Emergency: 100 (highest - always inserted)
 * - Priority (paid): 80
 * - Follow-up: 50 (existing patients)
 * - Online: 30 (pre-booked)
 * - Walk-in: 20 (lowest - first-come basis)
 * 
 * Time Bonus: Earlier bookings get slight boost
 * Wait Penalty: -5 points per slot if reallocated
 */
export function calculatePriorityScore(
  source: TokenSource,
  bookingTime: Date,
  waitingSlotsSkipped: number = 0
): number {
  const basePriority = PRIORITY_SCORES[source];
  
  // Earlier bookings get up to 10 bonus points
  const hourOfDay = bookingTime.getHours();
  const timeBonus = Math.max(0, 10 - (hourOfDay - 9));
  
  // Penalty for patients who were reallocated from full slots
  const waitPenalty = waitingSlotsSkipped * 5;
  
  return basePriority + timeBonus - waitPenalty;
}

/**
 * Determines if a token can be allocated to a slot
 * 
 * Rules:
 * 1. Slot must have available capacity
 * 2. Emergency tokens bypass capacity (handled separately)
 * 3. Priority tokens can bump lower-priority if at capacity
 */
export function canAllocateToken(
  slot: TimeSlot,
  currentTokens: Token[],
  source: TokenSource
): { canAllocate: boolean; reason?: string; bumpable?: Token } {
  const activeTokens = currentTokens.filter(t => 
    t.status === 'allocated' || t.status === 'in_progress'
  );
  
  const availableCapacity = slot.max_capacity - activeTokens.length;
  
  // Emergency always allowed (expands capacity temporarily)
  if (source === 'emergency') {
    return { canAllocate: true };
  }
  
  // Under capacity - always allow
  if (availableCapacity > 0) {
    return { canAllocate: true };
  }
  
  // At capacity - check if we can bump lower priority
  if (source === 'priority') {
    const lowerPriorityTokens = activeTokens
      .filter(t => t.source === 'walkin' || t.source === 'online')
      .sort((a, b) => a.priority_score - b.priority_score);
    
    if (lowerPriorityTokens.length > 0) {
      return { 
        canAllocate: true, 
        bumpable: lowerPriorityTokens[0],
        reason: 'Priority patient bumps lower-priority token'
      };
    }
  }
  
  return { 
    canAllocate: false, 
    reason: `Slot at maximum capacity (${slot.max_capacity})` 
  };
}

/**
 * Find the next available slot for a reallocated patient
 */
export function findNextAvailableSlot(
  slots: TimeSlot[],
  currentSlotIndex: number,
  tokensPerSlot: Map<string, Token[]>
): TimeSlot | null {
  for (let i = currentSlotIndex + 1; i < slots.length; i++) {
    const slot = slots[i];
    const tokens = tokensPerSlot.get(slot.id) || [];
    const activeCount = tokens.filter(t => 
      t.status === 'allocated' || t.status === 'in_progress'
    ).length;
    
    if (activeCount < slot.max_capacity) {
      return slot;
    }
  }
  return null;
}

/**
 * Generate the next token number for a slot
 */
export function generateTokenNumber(existingTokens: Token[]): number {
  if (existingTokens.length === 0) return 1;
  return Math.max(...existingTokens.map(t => t.token_number)) + 1;
}

/**
 * Calculate estimated wait time based on position and avg consultation time
 */
export function calculateEstimatedWaitTime(
  position: number,
  avgConsultationMinutes: number = 10
): number {
  return position * avgConsultationMinutes;
}

/**
 * Sort tokens by priority for queue ordering
 */
export function sortTokensByPriority(tokens: Token[]): Token[] {
  return [...tokens].sort((a, b) => {
    // Emergency always first
    if (a.source === 'emergency' && b.source !== 'emergency') return -1;
    if (b.source === 'emergency' && a.source !== 'emergency') return 1;
    
    // Then by priority score
    if (a.priority_score !== b.priority_score) {
      return b.priority_score - a.priority_score;
    }
    
    // Finally by creation time
    return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
  });
}

/**
 * Handle cancellation: Mark token and trigger reallocation
 */
export function handleCancellation(
  token: Token,
  waitingTokens: Token[]
): { updatedToken: Token; reallocatedToken?: Token } {
  const updatedToken = { ...token, status: 'cancelled' as TokenStatus };
  
  // Find highest priority waiting token from overflow queue
  const nextInLine = waitingTokens
    .filter(t => t.status === 'allocated')
    .sort((a, b) => b.priority_score - a.priority_score)[0];
  
  return { 
    updatedToken, 
    reallocatedToken: nextInLine 
  };
}

/**
 * Emergency insertion: Always accept, may expand capacity temporarily
 */
export function handleEmergencyInsertion(
  slot: TimeSlot,
  currentTokens: Token[],
  patientName: string
): { success: boolean; message: string; expandedCapacity: boolean } {
  const activeCount = currentTokens.filter(t => 
    t.status === 'allocated' || t.status === 'in_progress'
  ).length;
  
  const expandedCapacity = activeCount >= slot.max_capacity;
  
  return {
    success: true,
    message: expandedCapacity 
      ? `Emergency patient added. Capacity temporarily expanded to ${activeCount + 1}` 
      : `Emergency patient added at position 1`,
    expandedCapacity
  };
}

/**
 * Get capacity status for UI display
 */
export function getCapacityStatus(
  current: number, 
  max: number
): 'available' | 'filling' | 'full' | 'over' {
  const percentage = (current / max) * 100;
  
  if (current > max) return 'over';
  if (percentage >= 100) return 'full';
  if (percentage >= 75) return 'filling';
  return 'available';
}

/**
 * Format time string for display
 */
export function formatTimeSlot(startTime: string, endTime: string): string {
  const formatTime = (time: string) => {
    const [hours, minutes] = time.split(':');
    const hour = parseInt(hours);
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const displayHour = hour % 12 || 12;
    return `${displayHour}:${minutes} ${ampm}`;
  };
  
  return `${formatTime(startTime)} - ${formatTime(endTime)}`;
}
