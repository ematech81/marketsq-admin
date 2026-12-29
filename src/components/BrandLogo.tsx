import Image from "next/image";

// The Square Market logo: the symbol drawn as a vector, and the lettering from the brand artwork.
// "light" is white lettering for dark backgrounds. Give it a height with className.
export default function BrandLogo({ tone = "dark", className = "h-9" }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-2 ${className}`}>
      <svg viewBox="0 0 236 236" className="h-full w-auto" aria-hidden>
        <path fill="var(--color-accent)" d="M0 0h112v112H0zM124 0h112v112H124zM0 124h112v112H0zM124 124h112v112H124z"/><path fill="#fff" d="M182.5 139.5h37.1v36L166 226l-35.2-34.1z"/><path fill="var(--color-accent)" d="M190 154h15v15h-15z"/>
      </svg>
      <Image src={`/brand/wordmark-${tone}.png`} alt="Square Market" width={448} height={211} className="h-full w-auto" unoptimized priority />
    </span>
  );
}
