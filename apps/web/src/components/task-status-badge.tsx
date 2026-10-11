import type { TaskStatus } from '@/types/api';
import { STATUS_LABELS } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

const STATUS_COLORS: Record<TaskStatus, string> = {
  pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  creating_sandbox: 'bg-blue-100 text-blue-800 border-blue-200',
  executing: 'bg-blue-100 text-blue-800 border-blue-200 animate-pulse',
  completed: 'bg-green-100 text-green-800 border-green-200',
  failed: 'bg-red-100 text-red-800 border-red-200',
  interrupted: 'bg-gray-100 text-gray-800 border-gray-200',
};

interface TaskStatusBadgeProps {
  status: TaskStatus;
  className?: string;
}

export function TaskStatusBadge({ status, className }: TaskStatusBadgeProps) {
  return (
    <Badge variant="outline" className={cn(STATUS_COLORS[status], className)}>
      {STATUS_LABELS[status]}
    </Badge>
  );
}
