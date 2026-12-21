import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

/* Shared building blocks for the marketing pages (landing, features). */

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Section({
  id,
  children,
  className = "",
}: {
  id?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-20 border-t ${className}`}>
      <div className="mx-auto max-w-6xl px-5 md:px-8 py-16 md:py-28">{children}</div>
    </section>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  sub,
}: {
  eyebrow: string;
  title: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <Reveal className="max-w-2xl">
      <p className="eyebrow">{eyebrow}</p>
      <h2 className="mt-4 text-[32px] leading-[1.1] md:text-5xl md:leading-[1.05] font-semibold tracking-[-0.025em]">
        {title}
      </h2>
      {sub && (
        <p className="mt-5 text-base md:text-lg text-muted-foreground leading-relaxed">
          {sub}
        </p>
      )}
    </Reveal>
  );
}

export function GrowthTag() {
  return (
    <span className="text-[11px] font-medium rounded-full border px-2 py-0.5 text-muted-foreground">
      Growth plan
    </span>
  );
}
