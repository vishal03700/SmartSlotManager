import { useState, useMemo } from 'react';
import { format } from 'date-fns';
import { useDoctors, useTimeSlots, useTokens } from '@/hooks/useOPDData';
import { TimeSlot, Token } from '@/types/opd';
import { Header } from '@/components/opd/Header';
import { DoctorCard } from '@/components/opd/DoctorCard';
import { AllocateTokenForm } from '@/components/opd/AllocateTokenForm';
import { TokenQueue } from '@/components/opd/TokenQueue';
import { SimulationPanel } from '@/components/opd/SimulationPanel';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, PlusCircle, Play } from 'lucide-react';

export default function Index() {
  const today = format(new Date(), 'yyyy-MM-dd');
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  
  const { data: doctors, isLoading: doctorsLoading } = useDoctors();
  const { data: slots, isLoading: slotsLoading } = useTimeSlots(today);
  
  const slotIds = useMemo(() => slots?.map(s => s.id) || [], [slots]);
  const { data: tokens } = useTokens(slotIds);
  
  // Group tokens by slot
  const tokensPerSlot = useMemo(() => {
    const map = new Map<string, Token[]>();
    tokens?.forEach(token => {
      const existing = map.get(token.slot_id) || [];
      map.set(token.slot_id, [...existing, token]);
    });
    return map;
  }, [tokens]);
  
  // Create doctor name map for simulation
  const doctorNames = useMemo(() => {
    const map = new Map<string, string>();
    doctors?.forEach(d => map.set(d.id, d.name));
    return map;
  }, [doctors]);
  
  const selectedSlotTokens = selectedSlot 
    ? tokensPerSlot.get(selectedSlot.id) || []
    : [];
  
  const activeTokenCount = selectedSlotTokens.filter(t => 
    t.status === 'allocated' || t.status === 'in_progress'
  ).length;
  
  const totalActiveTokens = tokens?.filter(t => 
    t.status === 'allocated' || t.status === 'in_progress'
  ).length || 0;
  
  const isLoading = doctorsLoading || slotsLoading;
  
  return (
    <div className="min-h-screen bg-background">
      <Header 
        totalDoctors={doctors?.length || 0}
        totalSlots={slots?.length || 0}
        totalTokens={totalActiveTokens}
      />
      
      <main className="container py-6">
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Doctors & Slots Panel */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <Users className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold">Doctors & Time Slots</h2>
            </div>
            
            {isLoading ? (
              <div className="grid md:grid-cols-2 gap-4">
                {[1, 2, 3].map(i => (
                  <Skeleton key={i} className="h-64 rounded-2xl" />
                ))}
              </div>
            ) : (
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
                {doctors?.map(doctor => (
                  <DoctorCard
                    key={doctor.id}
                    doctor={doctor}
                    slots={slots || []}
                    tokensPerSlot={tokensPerSlot}
                    onSelectSlot={setSelectedSlot}
                    selectedSlotId={selectedSlot?.id}
                  />
                ))}
              </div>
            )}
          </div>
          
          {/* Right Panel - Actions & Queue */}
          <div className="space-y-6">
            <Tabs defaultValue="allocate">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="allocate" className="flex items-center gap-2">
                  <PlusCircle className="w-4 h-4" />
                  Allocate
                </TabsTrigger>
                <TabsTrigger value="simulate" className="flex items-center gap-2">
                  <Play className="w-4 h-4" />
                  Simulate
                </TabsTrigger>
              </TabsList>
              
              <TabsContent value="allocate" className="mt-4">
                {selectedSlot ? (
                  <>
                    <AllocateTokenForm 
                      slot={selectedSlot}
                      currentCount={activeTokenCount}
                    />
                    <div className="mt-4">
                      <TokenQueue tokens={selectedSlotTokens} />
                    </div>
                  </>
                ) : (
                  <div className="p-8 text-center rounded-xl border bg-card">
                    <Users className="w-12 h-12 mx-auto mb-3 text-muted-foreground/30" />
                    <p className="text-muted-foreground">
                      Select a time slot to allocate tokens
                    </p>
                  </div>
                )}
              </TabsContent>
              
              <TabsContent value="simulate" className="mt-4">
                <SimulationPanel 
                  slots={slots || []}
                  doctorNames={doctorNames}
                />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </main>
    </div>
  );
}
