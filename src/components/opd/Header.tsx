import { CalendarDays, Activity, Clock } from 'lucide-react';
import { format } from 'date-fns';

interface HeaderProps {
  totalDoctors: number;
  totalSlots: number;
  totalTokens: number;
}

export function Header({ totalDoctors, totalSlots, totalTokens }: HeaderProps) {
  return (
    <header className="header-gradient text-primary-foreground">
      <div className="container py-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">
              OPD Token Allocation Engine
            </h1>
            <p className="text-primary-foreground/80 mt-1">
              Hospital Outpatient Department Management System
            </p>
          </div>
          
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 backdrop-blur-sm">
              <CalendarDays className="w-5 h-5" />
              <span className="font-medium">{format(new Date(), 'EEEE, MMMM d, yyyy')}</span>
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-4 mt-6">
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <div className="text-3xl font-bold">{totalDoctors}</div>
                <div className="text-sm text-primary-foreground/80">Active Doctors</div>
              </div>
            </div>
          </div>
          
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-3xl font-bold">{totalSlots}</div>
                <div className="text-sm text-primary-foreground/80">Time Slots Today</div>
              </div>
            </div>
          </div>
          
          <div className="p-4 rounded-xl bg-white/10 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-white/20 flex items-center justify-center">
                <Activity className="w-5 h-5" />
              </div>
              <div>
                <div className="text-3xl font-bold">{totalTokens}</div>
                <div className="text-sm text-primary-foreground/80">Tokens Allocated</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
