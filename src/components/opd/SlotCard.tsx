import { TimeSlot, Token } from '@/types/opd';
import { formatTimeSlot, getCapacityStatus } from '@/lib/token-algorithm';
import { Clock, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface SlotCardProps {
  slot: TimeSlot;
  tokens: Token[];
  isSelected?: boolean;
  onClick?: () => void;
}

export function SlotCard({ slot, tokens, isSelected, onClick }: SlotCardProps) {
  const activeTokens = tokens.filter(t => 
    t.status === 'allocated' || t.status === 'in_progress'
  );
  const currentCount = activeTokens.length;
  const capacityStatus = getCapacityStatus(currentCount, slot.max_capacity);
  const percentage = Math.min((currentCount / slot.max_capacity) * 100, 100);
  
  const statusColors = {
    available: 'bg-success',
    filling: 'bg-warning',
    full: 'bg-destructive',
    over: 'bg-priority',
  };
  
  const statusBg = {
    available: 'bg-success/10 border-success/30',
    filling: 'bg-warning/10 border-warning/30',
    full: 'bg-destructive/10 border-destructive/30',
    over: 'bg-priority/10 border-priority/30',
  };
  
  return (
    <button
      onClick={onClick}
      className={cn(
        "slot-card w-full text-left transition-all duration-200",
        isSelected && "ring-2 ring-primary ring-offset-2",
        statusBg[capacityStatus]
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-sm font-medium text-foreground">
          <Clock className="w-4 h-4 text-muted-foreground" />
          {formatTimeSlot(slot.start_time, slot.end_time)}
        </div>
        <div className="flex items-center gap-1.5">
          <Users className="w-4 h-4 text-muted-foreground" />
          <span className={cn(
            "text-sm font-semibold",
            capacityStatus === 'full' && "text-destructive",
            capacityStatus === 'over' && "text-priority"
          )}>
            {currentCount}/{slot.max_capacity}
          </span>
        </div>
      </div>
      
      <div className="capacity-bar">
        <div 
          className={cn("capacity-fill", statusColors[capacityStatus])}
          style={{ width: `${percentage}%` }}
        />
      </div>
      
      {capacityStatus === 'over' && (
        <div className="mt-2 text-xs text-priority font-medium">
          ⚠ Emergency overflow: +{currentCount - slot.max_capacity}
        </div>
      )}
    </button>
  );
}
