import Link from "next/link";
import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";

const TONES = {
  rani: { plate: "var(--color-rani)", text: "text-malai" },
  mor: { plate: "var(--color-mor)", text: "text-malai" },
  haldi: { plate: "var(--color-haldi)", text: "text-neel" },
  malai: { plate: "var(--color-malai)", text: "text-neel" },
};

interface Look {
  tone?: keyof typeof TONES;
  children: ReactNode;
  className?: string;
}

function look({ tone = "rani", className = "" }: Look) {
  const { plate, text } = TONES[tone];
  return {
    className: `enamel inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-6 pt-2.5 pb-2 text-lg leading-tight font-bold transition-[filter,scale] hover:brightness-110 active:scale-[0.97] disabled:opacity-50 ${text} ${className}`,
    style: { "--plate": plate } as CSSProperties,
  };
}

export function Button({ tone, className, children, ...rest }: Look & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} {...look({ tone, className, children })}>
      {children}
    </button>
  );
}

export function ButtonLink({ href, ...rest }: Look & { href: string }) {
  return (
    <Link href={href} {...look(rest)}>
      {rest.children}
    </Link>
  );
}
