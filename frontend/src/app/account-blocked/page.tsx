import Link from 'next/link';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AccountBlockedPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
        <ShieldAlert className="h-8 w-8" />
      </div>
      <h1 className="font-display text-2xl font-bold">Your account is suspended</h1>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
        This account has been blocked by a platform administrator. If you believe
        this is a mistake, please contact support at{' '}
        <a className="font-medium text-primary" href="mailto:support@mytutor.app">
          support@mytutor.app
        </a>
        .
      </p>
      <Button variant="outline" asChild>
        <Link href="/">Back to home</Link>
      </Button>
    </div>
  );
}
