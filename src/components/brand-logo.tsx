import Image from "next/image";
import Link from "next/link";

export default function BrandLogo({ href = "#home", className = "" }: { href?: string; className?: string }) {
  const imageSizes = className.includes("intro-brand")
    ? "(max-width: 700px) 88vw, 1100px"
    : className.includes("footer-brand")
      ? "(max-width: 700px) 80vw, 300px"
      : "(max-width: 900px) 48vw, 240px";

  return (
    <Link className={`brand ${className}`} href={href} aria-label="CODE.CRAFTERS — Code. Create. Innovate.">
      <Image
        className="brand-image"
        src="/images/code-crafters-logo-navbar.png"
        alt=""
        width={222}
        height={54}
        sizes={imageSizes}
        quality={95}
        priority={className.includes("header-brand")}
      />
    </Link>
  );
}
