import { Token } from '@/types/opd';
import { TokenCard } from './TokenCard';
import { sortTokensByPriority } from '@/lib/token-algorithm';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Clock, CheckCircle, XCircle } from 'lucide-react';

interface TokenQueueProps {
  tokens: Token[];
}

export function TokenQueue({ tokens }: TokenQueueProps) {
  const activeTokens = tokens.filter(t => 
    t.status === 'allocated' || t.status === 'in_progress'
  );
  const completedTokens = tokens.filter(t => t.status === 'completed');
  const cancelledTokens = tokens.filter(t => 
    t.status === 'cancelled' || t.status === 'no_show'
  );
  
  const sortedActive = sortTokensByPriority(activeTokens);
  
  return (
    <Tabs defaultValue="queue" className="h-full flex flex-col">
      <TabsList className="grid w-full grid-cols-3 mb-4">
        <TabsTrigger value="queue" className="flex items-center gap-2">
          <Clock className="w-4 h-4" />
          Queue ({activeTokens.length})
        </TabsTrigger>
        <TabsTrigger value="completed" className="flex items-center gap-2">
          <CheckCircle className="w-4 h-4" />
          Done ({completedTokens.length})
        </TabsTrigger>
        <TabsTrigger value="cancelled" className="flex items-center gap-2">
          <XCircle className="w-4 h-4" />
          Cancelled ({cancelledTokens.length})
        </TabsTrigger>
      </TabsList>
      
      <ScrollArea className="flex-1">
        <TabsContent value="queue" className="m-0 space-y-3">
          {sortedActive.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Clock className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No patients in queue</p>
            </div>
          ) : (
            sortedActive.map((token, index) => (
              <TokenCard key={token.id} token={token} position={index + 1} />
            ))
          )}
        </TabsContent>
        
        <TabsContent value="completed" className="m-0 space-y-3">
          {completedTokens.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <CheckCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No completed consultations</p>
            </div>
          ) : (
            completedTokens.map((token, index) => (
              <TokenCard key={token.id} token={token} position={index + 1} />
            ))
          )}
        </TabsContent>
        
        <TabsContent value="cancelled" className="m-0 space-y-3">
          {cancelledTokens.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <XCircle className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No cancellations or no-shows</p>
            </div>
          ) : (
            cancelledTokens.map((token, index) => (
              <TokenCard key={token.id} token={token} position={index + 1} />
            ))
          )}
        </TabsContent>
      </ScrollArea>
    </Tabs>
  );
}
