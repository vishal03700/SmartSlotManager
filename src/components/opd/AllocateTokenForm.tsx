import { useState } from 'react';
import { TimeSlot, TokenSource, SOURCE_LABELS } from '@/types/opd';
import { useAllocateToken, useEmergencyInsert } from '@/hooks/useOPDData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { formatTimeSlot } from '@/lib/token-algorithm';
import { 
  Plus, 
  AlertTriangle, 
  Globe, 
  UserPlus, 
  Crown, 
  RotateCcw 
} from 'lucide-react';

interface AllocateTokenFormProps {
  slot: TimeSlot;
  currentCount: number;
  onSuccess?: () => void;
}

const sourceOptions: { value: TokenSource; label: string; icon: React.ReactNode }[] = [
  { value: 'online', label: 'Online Booking', icon: <Globe className="w-4 h-4" /> },
  { value: 'walkin', label: 'Walk-in', icon: <UserPlus className="w-4 h-4" /> },
  { value: 'priority', label: 'Priority (Paid)', icon: <Crown className="w-4 h-4" /> },
  { value: 'followup', label: 'Follow-up', icon: <RotateCcw className="w-4 h-4" /> },
];

export function AllocateTokenForm({ slot, currentCount, onSuccess }: AllocateTokenFormProps) {
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [source, setSource] = useState<TokenSource>('walkin');
  
  const allocateToken = useAllocateToken();
  const emergencyInsert = useEmergencyInsert();
  
  const isAtCapacity = currentCount >= slot.max_capacity;
  
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName.trim()) return;
    
    allocateToken.mutate({
      slot_id: slot.id,
      patient_name: patientName.trim(),
      patient_phone: patientPhone.trim() || undefined,
      source,
    }, {
      onSuccess: () => {
        setPatientName('');
        setPatientPhone('');
        onSuccess?.();
      },
    });
  };
  
  const handleEmergency = () => {
    if (!patientName.trim()) return;
    
    emergencyInsert.mutate({
      slot_id: slot.id,
      patient_name: patientName.trim(),
      patient_phone: patientPhone.trim() || undefined,
    }, {
      onSuccess: () => {
        setPatientName('');
        setPatientPhone('');
        onSuccess?.();
      },
    });
  };
  
  const isPending = allocateToken.isPending || emergencyInsert.isPending;
  
  return (
    <div className="p-4 rounded-xl border bg-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-foreground">Allocate Token</h3>
        <span className="text-sm text-muted-foreground">
          {formatTimeSlot(slot.start_time, slot.end_time)}
        </span>
      </div>
      
      {isAtCapacity && (
        <div className="mb-4 p-3 rounded-lg bg-warning/10 border border-warning/30 text-warning text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          <span>Slot at capacity. Only emergency insertions allowed.</span>
        </div>
      )}
      
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="patient_name">Patient Name *</Label>
          <Input
            id="patient_name"
            placeholder="Enter patient name"
            value={patientName}
            onChange={(e) => setPatientName(e.target.value)}
            required
          />
        </div>
        
        <div className="space-y-2">
          <Label htmlFor="patient_phone">Phone Number</Label>
          <Input
            id="patient_phone"
            placeholder="Enter phone number"
            value={patientPhone}
            onChange={(e) => setPatientPhone(e.target.value)}
          />
        </div>
        
        <div className="space-y-2">
          <Label>Token Source</Label>
          <Select value={source} onValueChange={(v) => setSource(v as TokenSource)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sourceOptions.map(opt => (
                <SelectItem key={opt.value} value={opt.value}>
                  <div className="flex items-center gap-2">
                    {opt.icon}
                    <span>{opt.label}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="flex gap-2 pt-2">
          <Button 
            type="submit" 
            className="flex-1" 
            disabled={isPending || isAtCapacity || !patientName.trim()}
          >
            <Plus className="w-4 h-4 mr-2" />
            Allocate Token
          </Button>
          
          <Button
            type="button"
            variant="destructive"
            onClick={handleEmergency}
            disabled={isPending || !patientName.trim()}
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            Emergency
          </Button>
        </div>
      </form>
    </div>
  );
}
