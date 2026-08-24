'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CreditCard,
  MessageSquare,
  Search,
  ShieldCheck,
  Star,
  Video,
  type LucideIcon,
} from 'lucide-react';
import { Navbar } from '@/components/layout/navbar';
import { Footer } from '@/components/layout/footer';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/data-display';
import { Input } from '@/components/ui/form-controls';
import { api } from '@/lib/api';
import { SUBJECTS } from '@/lib/utils';

interface PublicStats {
  qualifiedTutors: number;
  happyStudents: number;
  successRate: number;
}

const features: { icon: LucideIcon; title: string; description: string }[] = [
  {
    icon: Search,
    title: 'Structured tuition matching',
    description:
      'Students specify subject, class, medium, budget and schedule. Tutors apply with a focused note — no endless scrolling.',
  },
  {
    icon: MessageSquare,
    title: 'Professional messaging',
    description:
      'Real-time chat with read receipts, typing indicators and image sharing keeps coordination in one place.',
  },
  {
    icon: Video,
    title: 'Integrated meeting rooms',
    description:
      'Run HD video sessions with screen sharing directly from your schedule — nothing to install.',
  },
  {
    icon: CreditCard,
    title: 'Auditable payments',
    description:
      'Tuition fees are processed through SSLCommerz with a complete payment history for both parties.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified accounts',
    description:
      'Email-verified users, active moderation and an administrative oversight layer keep the platform trustworthy.',
  },
  {
    icon: Star,
    title: 'Accountable reviews',
    description:
      'Post-session ratings mean tutor reputations are earned on delivered lessons, not marketing.',
  },
];

const steps = [
  {
    icon: Search,
    title: 'Post or browse',
    description: 'Students describe their needs; tutors browse live requests by subject and class.',
  },
  {
    icon: MessageSquare,
    title: 'Connect & agree',
    description: 'Chat in-app, compare tutors and settle on a schedule and fee that works.',
  },
  {
    icon: CalendarCheck,
    title: 'Meet & pay',
    description: 'Hold sessions in the meeting room and pay securely when you are satisfied.',
  },
];

const testimonials = [
  {
    name: 'Rifat Ahmed',
    role: 'Parent · Dhaka',
    quote:
      'Found a mathematics tutor for my son within a day. The chat and scheduling made everything effortless.',
  },
  {
    name: 'Nusrat Jahan',
    role: 'Biology tutor',
    quote:
      'I manage all my private students here — requests, schedules and payments in one place. It doubled my free time.',
  },
  {
    name: 'Tanvir Hasan',
    role: 'HSC student',
    quote:
      'I love that I can see real reviews before choosing a tutor. Found an amazing physics teacher before exams.',
  },
];

/** Smooth count-up for stat numbers. */
function CountUp({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (value <= 0) return;
    const duration = 900;
    const start = performance.now();
    let frame: number;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return (
    <span>
      {display.toLocaleString()}
      {suffix}
    </span>
  );
}

export default function LandingPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [stats, setStats] = useState<PublicStats>({
    qualifiedTutors: 0,
    happyStudents: 0,
    successRate: 98,
  });

  useEffect(() => {
    api
      .get('/dashboard/public-stats')
      .then(({ data }) => {
        if (data?.data) setStats(data.data);
      })
      .catch(() => undefined);
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />

      {/* Hero */}
      <section className="relative border-b bg-card">
        <div className="bg-grid absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="container relative grid items-center gap-10 py-16 md:py-24 lg:grid-cols-2">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Badge variant="accent" className="mb-5">
              <BadgeCheck className="h-3.5 w-3.5" />
              Bangladesh&apos;s structured tuition marketplace
            </Badge>
            <h1 className="font-display text-4xl font-bold leading-[1.15] tracking-tight md:text-5xl">
              The right tutor, matched to <span className="text-gradient">real requirements</span>
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
              MyTutor turns tuition hunting into a professional process — post
              what you need, evaluate verified tutors, hold classes online and
              settle payments with a full record.
            </p>

            <form
              className="mt-7 flex max-w-lg gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const q = query.trim();
                router.push(q ? `/home?q=${encodeURIComponent(q)}` : '/home');
              }}
            >
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  aria-label="Search tuitions"
                  placeholder="Search by subject, class or area…"
                  className="pl-9"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </div>
              <Button type="submit">Search</Button>
            </form>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button size="lg" asChild>
                <Link href="/student/signup">
                  Find a tutor <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link href="/teacher/signup">Join as a tutor</Link>
              </Button>
            </div>
          </motion.div>

          {/* Subject panel — a structured "search card" visual */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12 }}
          >
            <Card className="shadow-lifted">
              <CardContent className="p-5">
                <div className="flex items-center justify-between border-b pb-4">
                  <div>
                    <p className="label-micro">Live tuition requests</p>
                    <p className="mt-1 font-display text-lg font-semibold">
                      Browse by subject
                    </p>
                  </div>
                  <span className="flex h-2 w-2 items-center justify-center">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-4 sm:grid-cols-3">
                  {SUBJECTS.slice(0, 9).map((subject) => (
                    <Link
                      key={subject}
                      href={`/home?subject=${encodeURIComponent(subject)}`}
                      className="group flex items-center justify-between rounded-md border bg-background px-3 py-2 text-[13px] font-medium transition-colors hover:border-primary/40 hover:bg-accent hover:text-accent-foreground"
                    >
                      {subject}
                      <ArrowRight className="h-3 w-3 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                    </Link>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between border-t pt-4 text-[13px] text-muted-foreground">
                  <span>Medium · Class · Budget filters</span>
                  <Link href="/home" className="font-semibold text-primary hover:underline">
                    View feed
                  </Link>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Stats band */}
      <section className="border-b bg-primary text-primary-foreground">
        <div className="container grid grid-cols-3 divide-x divide-white/15">
          {[
            { label: 'Active tutors', value: `${(stats.qualifiedTutors ?? 0).toLocaleString()}+`, num: stats.qualifiedTutors ?? 0, suffix: '+' },
            { label: 'Happy students', value: '', num: stats.happyStudents ?? 0, suffix: '+' },
            { label: 'Success rate', value: '', num: stats.successRate ?? 98, suffix: '%' },
          ].map((item) => (
            <div key={item.label} className="px-4 py-7 text-center">
              <p className="font-display text-2xl font-bold md:text-3xl">
                <CountUp value={item.num} suffix={item.suffix} />
              </p>
              <p className="mt-1 text-[13px] text-white/80">{item.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="py-16 md:py-20">
        <div className="container">
          <div className="mx-auto mb-10 max-w-xl text-center">
            <p className="label-micro mb-2">Capabilities</p>
            <h2 className="font-display text-3xl font-bold tracking-tight">
              Built like serious software
            </h2>
            <p className="mt-3 text-[15px] text-muted-foreground">
              Purpose-built tools for finding, managing and paying for private
              tuition.
            </p>
          </div>

          <div className="grid gap-px overflow-hidden rounded-lg border bg-border sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature) => (
              <div key={feature.title} className="bg-card p-6">
                <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-md bg-accent text-accent-foreground">
                  <feature.icon className="h-5 w-5" />
                </div>
                <h3 className="mb-1.5 font-display font-semibold">{feature.title}</h3>
                <p className="text-[13px] leading-relaxed text-muted-foreground">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="border-t bg-card py-16 md:py-20">
        <div className="container">
          <div className="mx-auto mb-10 max-w-xl text-center">
            <p className="label-micro mb-2">Process</p>
            <h2 className="font-display text-3xl font-bold tracking-tight">
              Three steps to better grades
            </h2>
          </div>
          <div className="grid gap-8 md:grid-cols-3">
            {steps.map((step, i) => (
              <div key={step.title} className="flex gap-4">
                <div className="flex flex-col items-center">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border bg-background shadow-soft">
                    <step.icon className="h-5 w-5 text-primary" />
                  </div>
                  {i < steps.length - 1 && <div className="mt-2 w-px flex-1 bg-border" />}
                </div>
                <div className="pb-2">
                  <p className="label-micro">Step {i + 1}</p>
                  <h3 className="mt-1 font-display font-semibold">{step.title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="border-t py-16 md:py-20">
        <div className="container">
          <div className="mx-auto mb-10 max-w-xl text-center">
            <p className="label-micro mb-2">Feedback</p>
            <h2 className="font-display text-3xl font-bold tracking-tight">
              Trusted by students &amp; tutors
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {testimonials.map((t) => (
              <Card key={t.name}>
                <CardContent className="p-5">
                  <div className="mb-3 flex gap-0.5 text-amber-500">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                  <p className="text-[13px] leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  <div className="mt-4 flex items-center gap-3 border-t pt-4">
                    <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary text-[13px] font-semibold text-primary-foreground">
                      {t.name[0]}
                    </div>
                    <div>
                      <p className="text-[13px] font-semibold">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.role}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-t bg-card py-16 md:py-20">
        <div className="container">
          <div className="relative overflow-hidden rounded-lg border bg-primary px-6 py-12 text-center text-primary-foreground md:py-16">
            <div className="bg-grid absolute inset-0 opacity-15" />
            <div className="relative">
              <BadgeCheck className="mx-auto mb-4 h-9 w-9" />
              <h2 className="mx-auto max-w-2xl font-display text-3xl font-bold tracking-tight">
                Ready to upgrade your learning?
              </h2>
              <p className="mx-auto mt-3 max-w-md text-[15px] text-white/85">
                Join free today — post your first tuition or start receiving
                tutor requests in minutes.
              </p>
              <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
                <Button size="lg" variant="secondary" className="bg-white text-primary hover:bg-white/90" asChild>
                  <Link href="/student/signup">Sign up as student</Link>
                </Button>
                <Button
                  size="lg"
                  asChild
                  className="border border-white/40 bg-transparent text-white hover:bg-white/10"
                >
                  <Link href="/teacher/signup">Sign up as tutor</Link>
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
