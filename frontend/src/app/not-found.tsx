import Link from 'next/link';
import { Compass } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-5 px-6 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
        <Compass className="h-8 w-8" />
      </div>
      <p className="font-display text-6xl font-extrabold text-gradient">404</p>
      <h1 className="font-display text-2xl font-bold">Page not found</h1>
      <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
        The page you are looking for doesn&apos;t exist or may have been moved.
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
