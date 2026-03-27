import { Badge } from '@/components/ui/badge';

export const PresenceBadge = ({ isPresent }: { isPresent: boolean }) => (
    <Badge variant={isPresent ? 'success' : 'destructive'}>
        {isPresent ? 'Obecny' : 'Nieobecny'}
    </Badge>
);
