import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Check } from "lucide-react";
import BrandLogo from "@/components/brand-logo";
import ServiceIcon from "@/components/service-icon";
import { services } from "@/lib/content";
import { getPublicService } from "@/lib/public-content";

type Props = { params: Promise<{ slug: string }> };

export const instant = false;

export function generateStaticParams() {
  return services.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const service = await getPublicService(slug);
  if (!service) return {};
  return {
    title: service.title,
    description: service.description,
  };
}

export default async function ServicePage({ params }: Props) {
  const { slug } = await params;
  const service = await getPublicService(slug);
  if (!service) notFound();

  return (
    <main className="detail-page">
      <header className="detail-header">
        <BrandLogo href="/#home" />
        <Link className="detail-back" href="/#services"><ArrowRight size={14} /> All services</Link>
      </header>
      <section className="detail-hero">
        <div className="detail-eyebrow"><ServiceIcon slug={service.slug} size={15} /> &nbsp; SERVICE / {service.number}</div>
        <h1>{service.title}</h1>
        <p>{service.detail}</p>
        <div className="detail-mark" aria-hidden="true" />
      </section>
      <section className="detail-content">
        <div>
          <span className="detail-eyebrow">MADE AROUND YOUR NEEDS</span>
          <h2>Built for the work ahead.</h2>
          <p>Every engagement starts with understanding your context. We bring the right people and capabilities together, then shape an approach around your goals, users, and constraints.</p>
          <Link className="detail-cta" href="/#contact">Talk about your project <ArrowRight size={15} /></Link>
        </div>
        <div>
          <span className="detail-eyebrow">HOW WE CAN HELP</span>
          <ul>{service.items.map((item) => <li key={item}><Check size={14} />{item}</li>)}</ul>
        </div>
      </section>
    </main>
  );
}
