import Image from "next/image";
import Link from "next/link";

export default function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      className={`brand${compact ? " brand--compact" : ""}`}
      href="/"
      aria-label="JamboBridge home"
    >
      <Image
        className="brand-symbol"
        src="/jambobridge-mark.png"
        alt=""
        width={43}
        height={43}
      />
      <span className="brand-word">
        <strong>
          Jambo<span>Bridge</span>
        </strong>
        <small className="brand-tagline">MERCHANT</small>
      </span>
    </Link>
  );
}
