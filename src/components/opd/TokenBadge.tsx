import { TokenSource, TokenStatus, SOURCE_LABELS, STATUS_LABELS } from '@/types/opd';
import { cn } from '@/lib/utils';
import { 
  Globe, 
  UserPlus, 
  Crown, 
  RotateCcw, 
  AlertTriangle,
  Clock,
  Play,
  CheckCircle,
  XCircle,
  UserX
} from 'lucide-react';

const sourceIcons: Record<TokenSource, React.ReactNode> = {
  online: <Globe className="w-3 h-3" />,
  walkin: <UserPlus className="w-3 h-3" />,
  priority: <Crown className="w-3 h-3" />,
  followup: <RotateCcw className="w-3 h-3" />,
  emergency: <AlertTriangle className="w-3 h-3" />,
};

const statusIcons: Record<TokenStatus, React.ReactNode> = {
  allocated: <Clock className="w-3 h-3" />,
  in_progress: <Play className="w-3 h-3" />,
  completed: <CheckCircle className="w-3 h-3" />,
  cancelled: <XCircle className="w-3 h-3" />,
  no_show: <UserX className="w-3 h-3" />,
};

interface SourceBadgeProps {
  source: TokenSource;
  className?: string;
}

export function SourceBadge({ source, className }: SourceBadgeProps) {
  const colors: Record<TokenSource, string> = {
    online: 'bg-online/15 text-online border-online/30',
    walkin: 'bg-walkin/15 text-walkin border-walkin/30',
    priority: 'bg-priority/15 text-priority border-priority/30',
    followup: 'bg-followup/15 text-followup border-followup/30',
    emergency: 'bg-emergency/15 text-emergency border-emergency/30',
  };
  
  return (
    <span className={cn(
      "status-badge border",
      colors[source],
      className
    )}>
      {sourceIcons[source]}
      <span>{SOURCE_LABELS[source]}</span>
    </span>
  );
}

interface StatusBadgeProps {
  status: TokenStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const colors: Record<TokenStatus, string> = {
    allocated: 'bg-info/15 text-info border-info/30',
    in_progress: 'bg-warning/15 text-warning border-warning/30',
    completed: 'bg-success/15 text-success border-success/30',
    cancelled: 'bg-muted text-muted-foreground border-border',
    no_show: 'bg-destructive/15 text-destructive border-destructive/30',
  };
  
  return (
    <span className={cn(
      "status-badge border",
      colors[status],
      className
    )}>
      {statusIcons[status]}
      <span>{STATUS_LABELS[status]}</span>
    </span>
  );
}
