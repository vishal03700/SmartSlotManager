import { Doctor, TimeSlot, Token } from '@/types/opd';
import { SlotCard } from './SlotCard';
import { User, Stethoscope } from 'lucide-react';

interface DoctorCardProps {
  doctor: Doctor;
  slots: TimeSlot[];
  tokensPerSlot: Map<string, Token[]>;
  onSelectSlot: (slot: TimeSlot) => void;
  selectedSlotId?: string;
}

export function DoctorCard({ 
  doctor, 
  slots, 
  tokensPerSlot, 
  onSelectSlot,
  selectedSlotId 
}: DoctorCardProps) {
  const doctorSlots = slots.filter(s => s.doctor_id === doctor.id);
  
  const totalCapacity = doctorSlots.reduce((acc, s) => acc + s.max_capacity, 0);
  const totalAllocated = doctorSlots.reduce((acc, s) => {
    const tokens = tokensPerSlot.get(s.id) || [];
    return acc + tokens.filter(t => t.status === 'allocated' || t.status === 'in_progress').length;
  }, 0);
  
  return (
    <div className="doctor-card animate-slide-in">
      <div className="flex items-start gap-4 mb-4">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
          <User className="w-6 h-6 text-primary" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground truncate">{doctor.name}</h3>
          <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Stethoscope className="w-3.5 h-3.5" />
            <span>{doctor.specialization}</span>
          </div>
        </div>
        <div className="text-right">
          <div className="text-2xl font-bold text-primary">{totalAllocated}</div>
          <div className="text-xs text-muted-foreground">of {totalCapacity} slots</div>
        </div>
      </div>
      
      <div className="grid gap-2">
        {doctorSlots.map(slot => {
          const tokens = tokensPerSlot.get(slot.id) || [];
          return (
            <SlotCard
              key={slot.id}
              slot={slot}
              tokens={tokens}
              isSelected={selectedSlotId === slot.id}
              onClick={() => onSelectSlot(slot)}
            />
          );
        })}
      </div>
    </div>
  );
}
