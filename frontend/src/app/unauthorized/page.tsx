import Link from 'next/link';
import { Ban } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function UnauthorizedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-warning/15 text-yellow-600 dark:text-yellow-400">
        <Ban className="h-8 w-8" />
      </div>
      <h1 className="font-display text-2xl font-bold">You don&apos;t have access to this page</h1>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
        This area is limited to certain account roles. If you need access, try
        signing in with the right account type.
      </p>
      <div className="flex gap-3">
        <Button variant="outline" asChild>
          <Link href="/">Home</Link>
        </Button>
        <Button asChild>
          <Link href="/home">Go to feed</Link>
        </Button>
      </div>
    </div>
  );
}
