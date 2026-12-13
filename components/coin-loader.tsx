import Image from "next/image";

export default function CoinLoader({ label = "Loading", size = 56 }: { label?: string; size?: number }) {
  return (
    <span className={`coin-loader-wrap ${size < 28 ? "coin-loader-compact" : ""}`} style={{ width: size, height: size + Math.max(4, size * 0.2) }} role="status" aria-label={label}>
      <span className="coin-loader-shadow" aria-hidden="true" />
      <Image
        src="/kowon-coin-v2.png"
        alt=""
        width={size}
        height={size}
        className="coin-loader-image"
        priority
      />
      <span className="sr-only">{label}</span>
    </span>
  );
}
