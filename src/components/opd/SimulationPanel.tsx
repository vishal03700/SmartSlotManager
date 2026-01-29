import { useState } from 'react';
import { TimeSlot, TokenSource, SimulationEvent } from '@/types/opd';
import { useAllocateToken, useUpdateTokenStatus, useClearTokens } from '@/hooks/useOPDData';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { SourceBadge } from './TokenBadge';
import { 
  Play, 
  RotateCcw, 
  Loader2, 
  CheckCircle, 
  XCircle,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface SimulationPanelProps {
  slots: TimeSlot[];
  doctorNames: Map<string, string>;
}

const SIMULATION_PATIENTS = [
  // Morning rush - 9:00 slot
  { time: '09:05', source: 'online' as TokenSource, name: 'Rahul Sharma' },
  { time: '09:08', source: 'walkin' as TokenSource, name: 'Priya Patel' },
  { time: '09:10', source: 'followup' as TokenSource, name: 'Amit Kumar' },
  { time: '09:12', source: 'online' as TokenSource, name: 'Sneha Reddy' },
  { time: '09:15', source: 'priority' as TokenSource, name: 'Vikram Singh' },
  { time: '09:18', source: 'walkin' as TokenSource, name: 'Anjali Gupta' },
  { time: '09:22', source: 'emergency' as TokenSource, name: 'Emergency Patient 1' },
  { time: '09:25', source: 'online' as TokenSource, name: 'Ravi Verma' },
  
  // 10:00 slot
  { time: '10:02', source: 'walkin' as TokenSource, name: 'Kavitha Menon' },
  { time: '10:05', source: 'followup' as TokenSource, name: 'Suresh Nair' },
  { time: '10:10', source: 'priority' as TokenSource, name: 'Meera Iyer' },
  { time: '10:15', source: 'online' as TokenSource, name: 'Arjun Das' },
  { time: '10:20', source: 'walkin' as TokenSource, name: 'Deepa Krishnan' },
  
  // 11:00 slot  
  { time: '11:00', source: 'online' as TokenSource, name: 'Sanjay Rao' },
  { time: '11:08', source: 'followup' as TokenSource, name: 'Lakshmi Bhat' },
  { time: '11:15', source: 'emergency' as TokenSource, name: 'Emergency Patient 2' },
  { time: '11:20', source: 'walkin' as TokenSource, name: 'Ganesh Pai' },
  { time: '11:30', source: 'priority' as TokenSource, name: 'Rekha Shetty' },
  
  // Afternoon - 14:00 slot
  { time: '14:05', source: 'online' as TokenSource, name: 'Mohan Hegde' },
  { time: '14:10', source: 'walkin' as TokenSource, name: 'Sunita Kamath' },
  { time: '14:18', source: 'followup' as TokenSource, name: 'Rajesh Kulkarni' },
  { time: '14:25', source: 'priority' as TokenSource, name: 'Anita Joshi' },
  
  // 15:00 slot
  { time: '15:00', source: 'walkin' as TokenSource, name: 'Prasad Gowda' },
  { time: '15:10', source: 'online' as TokenSource, name: 'Divya Acharya' },
  { time: '15:20', source: 'emergency' as TokenSource, name: 'Emergency Patient 3' },
  { time: '15:30', source: 'followup' as TokenSource, name: 'Vinay Shenoy' },
];

const CANCELLATION_EVENTS = [
  { time: '09:30', patientName: 'Priya Patel', type: 'cancelled' as const },
  { time: '10:25', patientName: 'Arjun Das', type: 'no_show' as const },
  { time: '14:30', patientName: 'Sunita Kamath', type: 'cancelled' as const },
];

export function SimulationPanel({ slots, doctorNames }: SimulationPanelProps) {
  const [events, setEvents] = useState<SimulationEvent[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  
  const allocateToken = useAllocateToken();
  const updateStatus = useUpdateTokenStatus();
  const clearTokens = useClearTokens();
  
  const getSlotForTime = (time: string): TimeSlot | undefined => {
    const [hours] = time.split(':').map(Number);
    return slots.find(s => {
      const [slotHour] = s.start_time.split(':').map(Number);
      return slotHour === hours;
    });
  };
  
  const runSimulation = async () => {
    setIsRunning(true);
    setEvents([]);
    setCurrentStep(0);
    
    // Simulate allocations
    for (let i = 0; i < SIMULATION_PATIENTS.length; i++) {
      const patient = SIMULATION_PATIENTS[i];
      setCurrentStep(i + 1);
      
      // Pick a random slot at this time for distribution
      const possibleSlots = slots.filter(s => {
        const [slotHour] = s.start_time.split(':').map(Number);
        const [patientHour] = patient.time.split(':').map(Number);
        return slotHour === patientHour;
      });
      
      const slot = possibleSlots[Math.floor(Math.random() * possibleSlots.length)];
      
      if (slot) {
        const doctorName = doctorNames.get(slot.doctor_id) || 'Unknown';
        
        try {
          await allocateToken.mutateAsync({
            slot_id: slot.id,
            patient_name: patient.name,
            source: patient.source,
          });
          
          setEvents(prev => [...prev, {
            time: patient.time,
            event_type: 'allocation',
            doctor_id: slot.doctor_id,
            slot_id: slot.id,
            patient_name: patient.name,
            source: patient.source,
            result: 'success',
            details: `Allocated to ${doctorName} (${slot.start_time})`,
          }]);
        } catch {
          setEvents(prev => [...prev, {
            time: patient.time,
            event_type: 'allocation',
            doctor_id: slot.doctor_id,
            slot_id: slot.id,
            patient_name: patient.name,
            source: patient.source,
            result: 'failed',
            details: `Slot full for ${doctorName}`,
          }]);
        }
      }
      
      await new Promise(r => setTimeout(r, 200));
    }
    
    setIsRunning(false);
  };
  
  const resetSimulation = async () => {
    setEvents([]);
    setCurrentStep(0);
    const slotIds = slots.map(s => s.id);
    await clearTokens.mutateAsync(slotIds);
  };
  
  return (
    <div className="p-4 rounded-xl border bg-card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-foreground">Day Simulation</h3>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={resetSimulation}
            disabled={isRunning || clearTokens.isPending}
          >
            <RotateCcw className="w-4 h-4 mr-1" />
            Reset
          </Button>
          <Button
            size="sm"
            onClick={runSimulation}
            disabled={isRunning}
          >
            {isRunning ? (
              <Loader2 className="w-4 h-4 mr-1 animate-spin" />
            ) : (
              <Play className="w-4 h-4 mr-1" />
            )}
            Run Simulation
          </Button>
        </div>
      </div>
      
      {isRunning && (
        <div className="mb-4 p-3 rounded-lg bg-primary/10 border border-primary/30">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-primary">
              Processing patient {currentStep} of {SIMULATION_PATIENTS.length}
            </span>
            <RefreshCw className="w-4 h-4 text-primary animate-spin" />
          </div>
          <div className="mt-2 h-2 rounded-full bg-primary/20 overflow-hidden">
            <div 
              className="h-full bg-primary transition-all duration-300"
              style={{ width: `${(currentStep / SIMULATION_PATIENTS.length) * 100}%` }}
            />
          </div>
        </div>
      )}
      
      <ScrollArea className="h-[300px]">
        {events.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Play className="w-12 h-12 mx-auto mb-3 opacity-30" />
            <p>Click "Run Simulation" to simulate a full OPD day</p>
            <p className="text-xs mt-1">with 3 doctors, multiple slots, and various scenarios</p>
          </div>
        ) : (
          <div className="space-y-2">
            {events.map((event, index) => (
              <div 
                key={index}
                className={cn(
                  "p-3 rounded-lg border text-sm animate-slide-in",
                  event.result === 'success' && "bg-success/5 border-success/20",
                  event.result === 'failed' && "bg-destructive/5 border-destructive/20",
                  event.result === 'reallocated' && "bg-warning/5 border-warning/20"
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-muted-foreground">
                      {event.time}
                    </span>
                    {event.result === 'success' && <CheckCircle className="w-4 h-4 text-success" />}
                    {event.result === 'failed' && <XCircle className="w-4 h-4 text-destructive" />}
                    {event.result === 'reallocated' && <RefreshCw className="w-4 h-4 text-warning" />}
                    <span className="font-medium">{event.patient_name}</span>
                  </div>
                  {event.source && <SourceBadge source={event.source} />}
                </div>
                <p className="text-xs text-muted-foreground mt-1">{event.details}</p>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
      
      {events.length > 0 && !isRunning && (
        <div className="mt-4 pt-4 border-t grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-success">
              {events.filter(e => e.result === 'success').length}
            </div>
            <div className="text-xs text-muted-foreground">Successful</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-destructive">
              {events.filter(e => e.result === 'failed').length}
            </div>
            <div className="text-xs text-muted-foreground">Rejected</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-emergency">
              {events.filter(e => e.source === 'emergency').length}
            </div>
            <div className="text-xs text-muted-foreground">Emergencies</div>
          </div>
        </div>
      )}
    </div>
  );
}
