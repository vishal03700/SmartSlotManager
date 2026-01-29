import { Token } from '@/types/opd';
import { SourceBadge, StatusBadge } from './TokenBadge';
import { Button } from '@/components/ui/button';
import { useUpdateTokenStatus } from '@/hooks/useOPDData';
import { 
  Play, 
  CheckCircle, 
  XCircle, 
  UserX,
  Phone,
  Hash
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface TokenCardProps {
  token: Token;
  position: number;
}

export function TokenCard({ token, position }: TokenCardProps) {
  const updateStatus = useUpdateTokenStatus();
  
  const isActive = token.status === 'allocated' || token.status === 'in_progress';
  const isInProgress = token.status === 'in_progress';
  
  return (
    <div className={cn(
      "token-card animate-slide-in",
      !isActive && "opacity-60",
      isInProgress && "ring-2 ring-warning ring-offset-1 bg-warning/5"
    )}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-10 h-10 rounded-lg flex items-center justify-center font-mono font-bold text-lg",
            isInProgress ? "bg-warning text-warning-foreground" : "bg-primary/10 text-primary"
          )}>
            {token.token_number}
          </div>
          <div>
            <div className="font-medium text-foreground">{token.patient_name}</div>
            {token.patient_phone && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <Phone className="w-3 h-3" />
                {token.patient_phone}
              </div>
            )}
          </div>
        </div>
        
        <div className="flex flex-col items-end gap-1">
          <SourceBadge source={token.source} />
          <StatusBadge status={token.status} />
        </div>
      </div>
      
      {isActive && (
        <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border/50">
          {token.status === 'allocated' && (
            <>
              <Button
                size="sm"
                variant="outline"
                className="flex-1 h-8 text-xs"
                onClick={() => updateStatus.mutate({ token_id: token.id, status: 'in_progress' })}
                disabled={updateStatus.isPending}
              >
                <Play className="w-3 h-3 mr-1" />
                Call In
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-xs text-destructive hover:text-destructive"
                onClick={() => updateStatus.mutate({ token_id: token.id, status: 'cancelled' })}
                disabled={updateStatus.isPending}
              >
                <XCircle className="w-3 h-3" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-8 text-xs text-muted-foreground"
                onClick={() => updateStatus.mutate({ token_id: token.id, status: 'no_show' })}
                disabled={updateStatus.isPending}
              >
                <UserX className="w-3 h-3" />
              </Button>
            </>
          )}
          
          {token.status === 'in_progress' && (
            <Button
              size="sm"
              className="flex-1 h-8 text-xs bg-success hover:bg-success/90"
              onClick={() => updateStatus.mutate({ token_id: token.id, status: 'completed' })}
              disabled={updateStatus.isPending}
            >
              <CheckCircle className="w-3 h-3 mr-1" />
              Complete Consultation
            </Button>
          )}
        </div>
      )}
      
      <div className="flex items-center justify-between mt-2 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">
          <Hash className="w-3 h-3" />
          Priority: {token.priority_score}
        </span>
        {isActive && (
          <span>Position: #{position}</span>
        )}
      </div>
    </div>
  );
}
