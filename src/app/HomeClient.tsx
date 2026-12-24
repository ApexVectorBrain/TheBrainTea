"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, Variants } from "framer-motion";
import {
  Brain,
  Heart,
  Users,
  ShieldAlert,
  Compass,
  Sparkles,
  PhoneCall,
  ArrowRight,
} from "lucide-react";

// Fade in viewport animation helper
const fadeInUp: Variants = {
  hidden: { opacity: 0, y: 30 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, ease: "easeOut" },
  },
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
    },
  },
};

export default function Home({ showFounder }: { showFounder: boolean }) {
  const whatsappNumber = "919309833817";
  const message =
    "Hello! I'd like to book an appointment at The Brain Tea. Could you please let me know your availability?";
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}`;

  const focusAreas = [
    {
      icon: <Brain className="w-6 h-6 text-forest" />,
      title: "Anxiety & Stress",
      description:
        "Persistent worry, panic, and burnout are treatable. We help you build tools that last.",
    },
    {
      icon: <Heart className="w-6 h-6 text-forest" />,
      title: "Depression & Mood",
      description:
        "Whether it's emptiness or constant sadness, you don't have to carry it alone.",
    },
    {
      icon: <Users className="w-6 h-6 text-forest" />,
      title: "Relationship Therapy",
      description:
        "For couples and individuals navigating connection, conflict, and intimacy.",
    },
    {
      icon: <ShieldAlert className="w-6 h-6 text-forest" />,
      title: "Trauma & PTSD",
      description:
        "Gentle, trauma-informed care to help you process and move forward safely.",
    },
    {
      icon: <Sparkles className="w-6 h-6 text-forest" />,
      title: "Self-Esteem & Identity",
      description:
        "Explore who you are and build a relationship with yourself that's grounded and compassionate.",
    },
    {
      icon: <Compass className="w-6 h-6 text-forest" />,
      title: "Life Transitions",
      description:
        "Grief, career change, parenthood, loss — we help you navigate what comes next.",
    },
  ];

  const steps = [
    {
      num: "01",
      title: "Reach Out",
      description:
        "Send us a WhatsApp message or fill out the contact form. We'll respond within 24 hours.",
    },
    {
      num: "02",
      title: "Free Consultation",
      description:
        "A short, no-pressure call to understand your needs and match you with the right therapist.",
    },
    {
      num: "03",
      title: "Begin Your Journey",
      description:
        "Book your first session at a time that works for you, in person or online.",
    },
  ];

  const testimonials = [
    {
      quote:
        "I came in feeling lost, overwhelmed, and struggling to steady myself. Under the guidance of Madhumati Ma'am, I slowly found my balance again. She listened with patience and reminded me that my own light is enough to move forward.",
      author: "S. N.",
      city: "Verified Client",
    },
    {
      quote:
        "She provided structured, thoughtful, and empathetic support that helped me effectively manage my anxiety and significantly improve my self-confidence and self-esteem — always in a calm, professional, and nonjudgmental environment.",
      author: "R. B.",
      city: "Verified Client",
    },
    {
      quote:
        "From the very first session, I felt heard, understood, and completely at ease. Their approach is thoughtful, compassionate, and practical, which has helped me gain clarity and make real progress.",
      author: "S. K.",
      city: "Verified Client",
    },
    {
      quote:
        "Madhumati Ma'am helped me organize my thoughts and see clearly, and I was able to reflect on myself better. Thank you so much.",
      author: "S. R.",
      city: "Verified Client",
    },
    {
      quote:
        "Madhumati's sessions were really helpful. I got clarity on what I need to pursue, and it helped me reduce my anxiety.",
      author: "Y. C.",
      city: "Verified Client",
    },
  ];

  return (
    <div className="overflow-hidden bg-ivory font-dmsans">
      <div className="bg-muted-sage">
        {/* SECTION 1: HERO (STILLPOINT LAYOUT REPLICATION) */}
        <section className="relative min-h-[90vh] pt-28 md:pt-[120px] pb-20 md:pb-24 bg-warm-white rounded-b-[120px] md:rounded-b-[360px] overflow-hidden shadow-sm z-20">
          {/* Concentric Outline Circles (StillPoint style) */}
          <div className="absolute top-[10%] left-[32%] w-[420px] h-[420px] rounded-full border border-forest-slate/30 -z-10 pointer-events-none hidden lg:block" />
          <div className="absolute top-[18%] left-[28%] w-[420px] h-[420px] rounded-full border border-forest-slate/20 -z-10 pointer-events-none hidden lg:block" />

          <div className="max-w-[1240px] mx-auto px-6 md:px-12 grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 lg:gap-[80px] items-center relative z-10">
            {/* Left Column (5 Cols): Arched shape containing the therapist portrait */}
            <div className="order-2 lg:order-1 lg:col-span-5 relative w-full flex justify-center lg:justify-center">
              <div
                className="relative w-full max-w-[440px] lg:w-[108%] lg:max-w-[520px] aspect-[5/6] overflow-hidden bg-forest-slate shadow-2xl border-t border-r border-b border-muted-sage/20 flex items-end"
                style={{ borderRadius: "0 280px 280px 0" }}
              >
                {/* The hero uses its own portrait so the Founder’s Note image
                    remains independent. */}
                <Image
                  src={showFounder ? "/team/madhumati-hero.png" : "/team/office.jpg"}
                  alt={showFounder ? "Madhumati Dhumak - Lead Counselling Psychologist" : "The Brain Tea counselling space"}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 35vw"
                  className="object-cover object-center filter brightness-[0.98] contrast-[1.02]"
                />
              </div>
            </div>

            {/* Right Column (7 Cols): Overlapping Rounded white Card with the content (rounded left side pill-like shape) */}
            <div className="order-1 lg:order-2 lg:col-span-7 flex flex-col justify-center relative z-10">
              <div className="bg-warm-white p-8 md:p-16 lg:py-20 lg:px-24 rounded-[40px] lg:rounded-l-[140px] lg:rounded-r-[40px] border border-muted-sage/20 shadow-warm-soft max-w-2xl">
                <span className="inline-block text-xs font-bold tracking-[0.25em] text-teal-sage uppercase mb-4 font-dmsans">
                  Professional Psychology Practice
                </span>
                <h1 className="font-cormorant text-4xl md:text-5xl lg:text-[56px] font-semibold text-forest-slate leading-[1.1] mb-6">
                  You Deserve to Feel Like Yourself Again
                </h1>
                <p className="text-sm md:text-base text-forest-slate leading-relaxed mb-8 font-dmsans text-pretty">
                  Compassionate, evidence-based therapy for individuals,
                  couples, and families. A warm, clinical sanctuary to begin
                  your healing journey.
                </p>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                  <Link
                    href="/book"
                    className="bg-teal-sage hover:bg-forest-slate text-warm-sand text-center font-semibold px-8 py-3.5 rounded-full shadow-md hover:shadow-warm-soft transition-all duration-300 btn-shimmer text-sm"
                  >
                    Book a Consultation
                  </Link>
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="border border-forest-slate text-forest-slate text-center font-semibold px-6 py-3.5 rounded-full text-sm">Chat on WhatsApp</a>
                  <Link
                    href="/services"
                    className="border border-teal-sage/30 text-teal-sage hover:bg-teal-sage hover:text-warm-sand text-center font-semibold px-8 py-3.5 rounded-full transition-all duration-300 btn-shimmer text-sm"
                  >
                    Our Services
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Focus Areas Header inside the bottom of the white section */}
          <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10 mt-20 md:mt-32">
            {/* Header Layout (StillPoint style) */}
            <div className="max-w-6xl mx-auto mb-8 relative px-4">
              {/* Left and Right Eyebrows (Desktop Only) */}
              <div className="hidden md:flex justify-between items-center w-full absolute top-1.5 left-0 right-0 pointer-events-none z-0">
                <span className="text-xs font-bold tracking-[0.25em] text-teal-sage uppercase">
                  Your Journey
                </span>
                <span className="text-xs font-bold tracking-[0.25em] text-teal-sage uppercase">
                  Starts Here
                </span>
              </div>

              {/* Mobile Eyebrow fallback */}
              <div className="flex md:hidden items-center justify-center gap-4 mb-4">
                <span className="text-xs font-bold tracking-[0.25em] text-teal-sage uppercase">
                  Your Journey
                </span>
                <div className="w-1 h-1 rounded-full bg-teal-sage/40" />
                <span className="text-xs font-bold tracking-[0.25em] text-teal-sage uppercase">
                  Starts Here
                </span>
              </div>

              {/* Centered Heading */}
              <div className="text-center max-w-xl mx-auto relative z-10 text-forest-slate">
                <h2 className="font-cormorant text-3xl md:text-5xl font-semibold text-forest-slate tracking-[0.02em] uppercase leading-tight mb-6">
                  Building a Better Future Together
                </h2>
                <p className="text-forest-slate text-xs md:text-sm leading-relaxed font-dmsans max-w-md mx-auto text-pretty">
                  We provide structured support pathways for various clinical
                  mental health requirements, using approaches proven to make a
                  lasting difference.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* SECTION 2: WHAT WE HELP WITH (STILLPOINT GREEN BLOCK) */}
      <section className="bg-muted-sage pt-12 pb-16 md:pb-24 relative">
        {/* Soft floating leaves in background */}
        <div className="absolute top-[10%] right-[5%] opacity-[0.05] text-warm-white pointer-events-none hidden md:block">
          <svg width="220" height="220" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17 8C8 10 9 19 9 19s8-.5 10-6.5c1.5-4.5-2-4.5-2-4.5z" />
          </svg>
        </div>

        <div className="max-w-7xl mx-auto px-6 md:px-12 relative">
          {/* Arch-topped Cards Grid with negative top margin to overlap the transition */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto -mt-24 md:-mt-36 lg:-mt-44 relative z-30">
            {/* Card 1: Individual Counselling */}
            <div className="flex flex-col items-center">
              {/* Bare arched image — no white wrapper */}
              <div className="relative aspect-[4/3] md:aspect-[3/4] w-full rounded-t-full overflow-hidden shadow-lg">
                <Image
                  src="/team/office.jpg"
                  alt="A private counselling space at The Brain Tea"
                  fill
                  sizes="(max-width: 768px) 100vw, 30vw"
                  className="object-cover"
                />
              </div>
              {/* White text box at bottom */}
              <div className="bg-warm-white rounded-b-[24px] w-full px-5 py-6 text-center shadow-warm-soft -mt-1 border border-t-0 border-warm-sand/15">
                <h3 className="font-cormorant text-xl md:text-2xl font-semibold text-forest-slate mb-2 uppercase tracking-wide">
                  Individual Counselling
                </h3>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-sage mb-3 font-dmsans">
                  In person or online
                </p>
                <p className="text-xs md:text-sm text-forest-slate leading-relaxed mb-5 font-dmsans">
                  A one-to-one space to explore what you&apos;re carrying, clarify
                  your goals, and receive support that meets you where you are.
                </p>
                <Link
                  href="/book"
                  className="inline-flex min-h-[44px] items-center font-dmsans text-xs font-bold tracking-[0.1em] text-forest-slate uppercase underline underline-offset-4"
                >
                  Book Now
                </Link>
              </div>
            </div>

            {/* Card 2: Career & Academic Counselling */}
            <div className="flex flex-col items-center">
              <div className="relative aspect-[4/3] md:aspect-[3/4] w-full rounded-t-full overflow-hidden shadow-lg">
                <Image
                  src="/team/office3.jpg"
                  alt="A calm consultation space at The Brain Tea"
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 45vw, 30vw"
                  className="object-cover"
                />
              </div>
              <div className="bg-warm-white rounded-b-[24px] w-full px-5 py-6 text-center shadow-warm-soft -mt-1 border border-t-0 border-warm-sand/15">
                <h3 className="font-cormorant text-xl md:text-2xl font-semibold text-forest-slate mb-2 uppercase tracking-wide">
                  Career &amp; Academic Counselling
                </h3>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-sage mb-3 font-dmsans">
                  In person or online
                </p>
                <p className="text-xs md:text-sm text-forest-slate leading-relaxed mb-5 font-dmsans">
                  A supportive space to navigate career decisions, academic
                  pressure, and the transitions that come with them.
                </p>
                <Link
                  href="/book"
                  className="inline-flex min-h-[44px] items-center font-dmsans text-xs font-bold tracking-[0.1em] text-forest-slate uppercase underline underline-offset-4"
                >
                  Book Now
                </Link>
              </div>
            </div>

            {/* Card 3: Couples & Family Therapy */}
            <div className="flex flex-col items-center">
              <div className="relative aspect-[4/3] md:aspect-[3/4] w-full rounded-t-full overflow-hidden shadow-lg">
                <Image
                  src="/team/office2.jpg"
                  alt="The couples and family therapy room at The Brain Tea — a sofa and armchair arranged for conversation"
                  fill
                  sizes="(max-width: 768px) 100vw, 40vw"
                  className="object-cover"
                />
              </div>
              <div className="bg-warm-white rounded-b-[24px] w-full px-5 py-6 text-center shadow-warm-soft -mt-1 border border-t-0 border-warm-sand/15">
                <h3 className="font-cormorant text-xl md:text-2xl font-semibold text-forest-slate mb-2 uppercase tracking-wide">
                  Couples &amp; Family Therapy
                </h3>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-teal-sage mb-3 font-dmsans">
                  In person or online
                </p>
                <p className="text-xs md:text-sm text-forest-slate leading-relaxed mb-5 font-dmsans">
                  A structured, neutral space for couples and families alike —
                  resolve conflict, dismantle communication barriers, strengthen
                  boundaries, and restore connection.
                </p>
                <Link
                  href="/book"
                  className="inline-flex min-h-[44px] items-center font-dmsans text-xs font-bold tracking-[0.1em] text-forest-slate uppercase underline underline-offset-4"
                >
                  Book Now
                </Link>
              </div>
            </div>
          </div>
          <div className="relative z-30 text-center mt-8"><a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center rounded-full bg-warm-white px-6 py-3 text-forest-slate font-semibold">Ask us on WhatsApp</a></div>
        </div>

        {/* Section Transition Curve (concave dip flowing back to warm white) */}
        <div className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none z-20 pointer-events-none">
          <svg
            className="relative block w-full h-[60px] md:h-[90px]"
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
          >
            <path
              d="M0,60 Q600,0 1200,60 L1200,120 L0,120 Z"
              fill="var(--color-warm-white)"
            />
          </svg>
        </div>
      </section>

      {/* SECTION 3: HOW IT WORKS */}
      <section className="py-16 md:py-24 bg-warm-white relative">
        <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
          {/* Header */}
          <div className="text-center max-w-xl mx-auto mb-10 md:mb-16">
            <span className="text-xs font-bold tracking-[0.25em] text-teal-sage uppercase mb-3 block">
              The Process
            </span>
            <h2 className="font-cormorant text-4xl md:text-[48px] font-semibold text-forest-slate mb-4">
              Starting is Simpler Than You Think
            </h2>
            <p className="text-forest-slate text-base font-dmsans">
              Three steps to your first session.
            </p>
          </div>

          {/* Steps Row */}
          <div className="relative">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 relative z-10">
              {steps.map((step) => (
                <div
                  key={step.num}
                  className="glass-card p-8 rounded-2xl shadow-sm hover:shadow-warm-soft transition-all duration-300 text-center flex flex-col items-center relative group overflow-hidden"
                >
                  <div className="absolute top-0 left-0 right-0 h-1 bg-teal-sage/20 group-hover:bg-teal-sage transition-colors duration-300" />

                  {/* Large Ghost Number */}
                  <div className="font-cormorant text-[90px] font-semibold text-teal-sage/10 select-none leading-none mb-2">
                    {step.num}
                  </div>
                  <h3 className="font-cormorant text-2xl font-semibold text-forest-slate mb-3">
                    {step.title}
                  </h3>
                  <p className="text-sm text-forest-slate leading-relaxed max-w-sm text-pretty font-dmsans">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Section Transition Curve (flows How It Works into Section 4 - Therapist Bio) */}
        <div className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none z-10 pointer-events-none">
          <svg
            className="relative block w-full h-[50px] md:h-[60px]"
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
          >
            <path
              d="M0,0 Q600,100 1200,0 L1200,120 L0,120 Z"
              fill="var(--color-warm-sand)"
              className="opacity-30"
            />
          </svg>
        </div>
      </section>

      {/* SECTION 5: FOUNDER'S NOTE */}
      {showFounder && <section className="py-16 md:py-24 bg-warm-sand relative">
        <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left Column: Portrait in Arch Frame */}
            <div className="lg:col-span-5 relative w-full max-w-[440px] lg:max-w-[500px] mx-auto lg:-ml-2">
              <div className="relative aspect-[4/5] rounded-t-full overflow-hidden shadow-warm-soft bg-warm-tan border border-muted-sage/35">
                <Image
                  src="/team/madhumati-dhumak.jpg"
                  alt="Madhumati Dhumak - Warm smiling therapist looking professional in a cozy setting"
                  fill
                  sizes="(max-width: 768px) 100vw, 40vw"
                  className="object-cover object-center"
                />
              </div>
            </div>

            {/* Right Column: Bio Content */}
            <div className="lg:col-span-7 flex flex-col justify-center">
              <h2 className="font-cormorant text-4xl md:text-[54px] font-semibold text-forest-slate mb-4 leading-tight">
                Founder, The Brain Tea
                <br />
                Madhumati Dhumak
              </h2>
              <p className="text-xs font-bold tracking-[0.2em] text-teal-sage uppercase mb-4 leading-relaxed">
                About the Brain tea- Pune Counselling &amp; Psychotherapy wellness
                &amp; Health Services
              </p>
              <h3 className="font-cormorant text-3xl md:text-[42px] font-semibold text-forest-slate mb-6 leading-tight">
                Therapy that feels human
              </h3>

              <div className="space-y-4 font-dmsans text-base text-forest-slate leading-relaxed mb-6 text-pretty">
                <p>
                  The Brain Tea was founded on one simple belief: therapy
                  should feel human before it feels clinical.
                </p>
                <p>
                  As a therapy clinic in Pune, our vision is to build a space
                  where people don&apos;t have to perform, explain away their
                  emotions, or fear being judged. Every conversation, whether
                  in individual or couples therapy, is held with
                  curiosity, compassion, and genuine presence.
                </p>
                <p>
                  The Brain Tea isn&apos;t just a mental health clinic; it&apos;s a
                  community that values authenticity, ethical practice, and
                  individualized care. Every therapist here is encouraged to
                  meet clients where they are, creating a therapy experience
                  that feels collaborative, safe, and deeply personal—whether
                  you&apos;re seeking individual counselling, couples therapy, or
                  family support.
                </p>
                <p>
                  Whether someone walks in feeling overwhelmed, uncertain, or
                  simply looking for a place to understand themselves better,
                  our hope is that they leave feeling lighter, more connected,
                  and reminded that healing doesn&apos;t require perfection—it
                  requires a space where they can simply be.
                </p>
                <p>
                  At The Brain Tea, we&apos;re committed to making mental
                  healthcare in Pune approachable, evidence-based, and rooted
                  in meaningful human connection.
                </p>
              </div>

              {/* Safe Space Assurance Badge */}
              <div className="bg-muted-sage/10 border border-muted-sage/20 p-5 rounded-2xl space-y-2 mb-6 max-w-lg shadow-sm">
                <h3 className="font-cormorant text-lg font-semibold text-teal-sage flex items-center gap-2">
                  <span>🍃</span> Sanctuary &amp; Confidentiality Guarantee
                </h3>
                <p className="text-sm text-forest-slate leading-relaxed font-dmsans">
                  Every session is conducted with absolute privacy under strict
                  clinical ethics. Your session speed, topics of discussion, and
                  emotional boundaries are completely controlled by you.
                </p>
              </div>

              <Link
                href="/team"
                className="font-dmsans text-sm font-bold text-teal-sage hover:text-forest-slate hover:underline underline-offset-4 inline-flex items-center gap-1.5 transition-colors"
              >
                Meet the Full Team <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* Section Transition Curve (flows Meet The Therapist into Testimonials) */}
        <div className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none z-10 pointer-events-none">
          <svg
            className="relative block w-full h-[60px]"
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
          >
            <path
              d="M0,0 C300,90 900,90 1200,0 L1200,120 L0,120 Z"
              fill="var(--color-warm-white)"
            />
          </svg>
        </div>
      </section>}

      {/* SECTION 5: TESTIMONIALS (EDITORIAL PULL-QUOTES ON WARM WHITE) */}
      <section className="py-20 md:py-28 bg-warm-white text-forest-slate relative overflow-hidden">
        {/* Soft leaf graphic overlay in background */}
        <div className="absolute top-10 right-10 opacity-[0.04] text-teal-sage pointer-events-none">
          <svg width="250" height="250" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17 8C8 10 9 19 9 19s8-.5 10-6.5c1.5-4.5-2-4.5-2-4.5zM2 2C2 2 9 3.5 11 9c1.5 4-1.5 5.5-1.5 5.5S4 13 4 8c0-3.5-2-6-2-6z" />
          </svg>
        </div>

        <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10 pt-12">
          {/* Testimonial Magazine Pull-Quotes */}
          <div className="max-w-4xl mx-auto space-y-14 md:space-y-20">
            {testimonials.filter((t) => showFounder || !t.quote.includes("Madhumati")).slice(0, 3).map((t) => (
              <div
                key={t.author}
                className="text-center border-b border-muted-sage/20 pb-16 last:border-0 last:pb-0"
              >
                {/* Stars Rating row */}
                <div className="flex justify-center gap-1 text-teal-sage/85 text-xs mb-6 tracking-widest">
                  {"★".repeat(5)}
                </div>
                <p className="font-cormorant italic text-2xl md:text-3xl lg:text-4xl text-forest-slate leading-relaxed max-w-3xl mx-auto mb-6 text-balance">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="text-xs font-bold tracking-[0.22em] text-forest-slate uppercase font-dmsans">
                  {t.author} &mdash; {t.city}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Section Transition Curve (flows Testimonials into Appointment CTA) */}
        <div className="absolute bottom-0 left-0 right-0 w-full overflow-hidden leading-none z-20 pointer-events-none">
          <svg
            className="relative block w-full h-[60px]"
            viewBox="0 0 1200 120"
            preserveAspectRatio="none"
          >
            <path
              d="M0,0 Q600,80 1200,0 L1200,120 L0,120 Z"
              fill="var(--color-warm-sand)"
              className="opacity-40"
            />
          </svg>
        </div>
      </section>

      {/* SECTION 6: APPOINTMENT CTA BANNER */}
      <section className="py-16 md:py-24 bg-warm-sand/35 text-center relative overflow-hidden">
        {/* Fine border dividing line */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-24 h-0.5 bg-teal-sage/20" />

        <div className="max-w-4xl mx-auto px-6">
          <h2 className="font-cormorant text-4xl md:text-5xl font-semibold text-forest-slate mb-4">
            Ready to Take the First Step?
          </h2>
          <p className="font-dmsans text-forest-slate text-base md:text-lg mb-8 max-w-xl mx-auto leading-relaxed text-pretty">
            You don&apos;t need to have it all figured out before reaching out.
            We&apos;ll meet you where you are.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            {/* WhatsApp CTA */}
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#20ba59] text-white font-semibold px-8 py-3.5 rounded-full shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 btn-shimmer"
            >
              <PhoneCall className="w-5 h-5" />
              Book via WhatsApp
            </a>

            {/* Contact CTA */}
            <Link
              href="/contact"
              className="w-full sm:w-auto inline-flex items-center justify-center bg-teal-sage hover:bg-forest-slate text-warm-sand font-semibold px-8 py-3.5 rounded-full shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-300 btn-shimmer"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
