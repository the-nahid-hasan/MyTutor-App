'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  CreditCard,
  Languages,
  MessageSquare,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Users,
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
    title: 'Smart tuition matching',
    description:
      'Students post exactly what they need — subject, class, medium, budget and schedule. Tutors apply with a personal note.',
  },
  {
    icon: MessageSquare,
    title: 'Built-in messaging',
    description:
      'Real-time chat with typing indicators, read receipts and image sharing. No phone numbers needed until you are ready.',
  },
  {
    icon: Video,
    title: 'Online class rooms',
    description:
      'Join HD video meetings with screen sharing straight from your schedule — no extra apps to install.',
  },
  {
    icon: CreditCard,
    title: 'Secure payments',
    description:
      'Pay tuition fees safely through SSLCommerz with a full payment history for students and tutors.',
  },
  {
    icon: ShieldCheck,
    title: 'Verified accounts',
    description:
      'Email-verified users, active moderation and admin oversight keep the community trustworthy.',
  },
  {
    icon: Star,
    title: 'Honest reviews',
    description:
      'After each session students rate their tutor, so great teachers rise to the top.',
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
    description: 'Hold sessions in the meeting room and pay securely when you are happy.',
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
    role: ' Biology tutor',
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

export default function LandingPage() {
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
      <section className="relative overflow-hidden">
        <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_60%_60%_at_50%_0%,black,transparent)]" />
        <div className="absolute -top-32 left-1/2 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-primary/15 blur-3xl" />

        <div className="container relative flex flex-col items-center py-24 text-center md:py-32">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Badge variant="accent" className="mb-6 px-3 py-1 text-[13px]">
              <Sparkles className="h-3.5 w-3.5" />
              Bangladesh&apos;s modern tuition marketplace
            </Badge>
            <h1 className="mx-auto max-w-3xl font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl md:text-6xl">
              Find the tutor who <span className="text-gradient">actually fits</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
              Post what you need, meet verified tutors, hold classes online and
              pay securely — all in one place built for students, parents and
              educators.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mt-9 flex flex-col gap-3 sm:flex-row"
          >
            <Button size="lg" variant="gradient" asChild>
              <Link href="/student/signup">
                Find a tutor <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/teacher/signup">I want to teach</Link>
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-16 grid w-full max-w-2xl grid-cols-3 divide-x divide-border rounded-xl border bg-card shadow-soft"
          >
            {[
              {
                label: 'Active tutors',
                value: `${(stats.qualifiedTutors ?? 0).toLocaleString()}+`,
              },
              {
                label: 'Happy students',
                value: `${(stats.happyStudents ?? 0).toLocaleString()}+`,
              },
              { label: 'Success rate', value: `${stats.successRate ?? 98}%` },
            ].map((item) => (
              <div key={item.label} className="px-4 py-6">
                <p className="font-display text-2xl font-bold md:text-3xl">{item.value}</p>
                <p className="mt-1 text-xs text-muted-foreground md:text-sm">{item.label}</p>
              </div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Features */}
      <section className="border-t bg-card/50 py-20 md:py-28">
        <div className="container">
          <div className="mx-auto mb-14 max-w-xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
              Everything a great tuition needs
            </h2>
            <p className="mt-4 text-muted-foreground">
              Purpose-built tools for finding, managing and paying for private
              tuition.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-60px' }}
                transition={{ duration: 0.4, delay: (index % 3) * 0.08 }}
              >
                <Card className="h-full transition-shadow hover:shadow-lifted">
                  <CardContent className="p-6">
                    <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-accent-foreground">
                      <feature.icon className="h-5 w-5" />
                    </div>
                    <h3 className="mb-2 font-semibold">{feature.title}</h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {feature.description}
                    </p>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-20 md:py-28">
        <div className="container">
          <div className="mx-auto mb-14 max-w-xl text-center">
            <Badge variant="secondary" className="mb-4">How it works</Badge>
            <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
              Three steps to better grades
            </h2>
          </div>
          <div className="relative grid gap-8 md:grid-cols-3">
            <div className="absolute left-0 right-0 top-10 hidden border-t-2 border-dashed md:block" />
            {steps.map((step, i) => (
              <div key={step.title} className="relative flex flex-col items-center text-center">
                <div className="z-10 flex h-20 w-20 items-center justify-center rounded-2xl border bg-card shadow-soft">
                  <step.icon className="h-8 w-8 text-primary" />
                </div>
                <p className="mt-5 text-xs font-bold uppercase tracking-widest text-primary">
                  Step {i + 1}
                </p>
                <h3 className="mt-1.5 font-display text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 max-w-xs text-sm text-muted-foreground">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Subjects marquee */}
      <section className="overflow-hidden border-y bg-card/50 py-10">
        <div className="flex w-max animate-marquee gap-3 [direction:ltr]">
          {[...SUBJECTS, ...SUBJECTS].map((subject, i) => (
            <span
              key={`${subject}-${i}`}
              className="flex items-center gap-2 whitespace-nowrap rounded-full border bg-background px-4 py-2 text-sm font-medium text-muted-foreground"
            >
              <Languages className="h-3.5 w-3.5 text-primary" />
              {subject}
            </span>
          ))}
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 md:py-28">
        <div className="container">
          <div className="mx-auto mb-14 max-w-xl text-center">
            <h2 className="font-display text-3xl font-bold tracking-tight md:text-4xl">
              Loved by students &amp; tutors
            </h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {testimonials.map((t) => (
              <Card key={t.name}>
                <CardContent className="p-6">
                  <div className="mb-3 flex gap-0.5 text-amber-400">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star key={i} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  <p className="text-sm leading-relaxed">&ldquo;{t.quote}&rdquo;</p>
                  <div className="mt-5 flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-primary to-indigo-500 text-sm font-semibold text-white">
                      {t.name[0]}
                    </div>
                    <div>
                      <p className="text-sm font-semibold">{t.name}</p>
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
      <section className="pb-20 md:pb-28">
        <div className="container">
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary to-indigo-600 px-6 py-16 text-center text-white shadow-lifted md:py-20">
            <div className="absolute inset-0 bg-grid opacity-20" />
            <div className="relative">
              <BadgeCheck className="mx-auto mb-5 h-10 w-10" />
              <h2 className="mx-auto max-w-2xl font-display text-3xl font-bold md:text-4xl">
                Ready to level up your learning?
              </h2>
              <p className="mx-auto mt-4 max-w-md text-white/85">
                Join free today — post your first tuition or start receiving
                tutor requests in minutes.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Button size="lg" variant="secondary" className="text-primary" asChild>
                  <Link href="/student/signup">
                    <Users className="h-4 w-4" /> Sign up as student
                  </Link>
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
