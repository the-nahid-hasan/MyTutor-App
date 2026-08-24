'use client';

import { CalendarPlus, CalendarRange, Download } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/overlays';
import { downloadIcs, googleCalendarUrl } from '@/lib/calendar';
import type { Meeting } from '@/lib/types';

/**
 * Hands a session off to whatever calendar the user actually lives in, so a
 * booked tuition doesn't only exist inside MyTutor.
 */
export function AddToCalendar({
  meeting,
  size = 'sm',
  variant = 'outline',
  label = 'Add to calendar',
}: {
  meeting: Meeting;
  size?: 'sm' | 'default' | 'lg' | 'icon';
  variant?: 'default' | 'outline' | 'ghost' | 'secondary';
  label?: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size={size} variant={variant}>
          <CalendarPlus className="h-3.5 w-3.5" /> {label}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem asChild>
          <a href={googleCalendarUrl(meeting)} target="_blank" rel="noopener noreferrer">
            <CalendarRange /> Google Calendar
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => downloadIcs(meeting)}>
          <Download /> Download .ics
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
