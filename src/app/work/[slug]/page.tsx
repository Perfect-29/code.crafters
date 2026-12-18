import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import BrandLogo from "@/components/brand-logo";
import { projects } from "@/lib/content";
import { getPublicProject } from "@/lib/public-content";

type Props = { params: Promise<{ slug: string }> };

export const instant = false;

export function generateStaticParams() {
  return projects.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublicProject(slug);
  if (!project) return {};
  return {
    title: project.name,
    description: project.description,
  };
}

export default async function ProjectPage({ params }: Props) {
  const { slug } = await params;
  const project = await getPublicProject(slug);
  if (!project) notFound();

  return (
    <main className="detail-page">
      <header className="detail-header">
        <BrandLogo href="/#home" />
        <Link className="detail-back" href="/#work"><ArrowRight size={14} /> Selected concepts</Link>
      </header>
      <section className={`detail-hero detail-project-${project.type}`}>
        <div className="detail-eyebrow">CONCEPT SHOWCASE / {project.category}</div>
        <h1>{project.name}</h1>
        <p>{project.brief}</p>
        <div className="detail-mark" aria-hidden="true" />
      </section>
      <section className="detail-content">
        <div>
          <span className="detail-eyebrow">THE EXPLORATION</span>
          <h2>An idea, made tangible.</h2>
          <p>{project.description} This concept explores how a clear product story, a thoughtful interface, and purposeful technology can come together in a cohesive digital experience.</p>
        </div>
        <div>
          <span className="detail-eyebrow">PROJECT NOTES</span>
          <ul>
            <li><ArrowUpRight size={14} />Product experience concept</li>
            <li><ArrowUpRight size={14} />Visual direction exploration</li>
            <li><ArrowUpRight size={14} />Designed by CODE CRAFTERS</li>
          </ul>
          <Link className="detail-cta" href="/#contact">Build something together <ArrowRight size={15} /></Link>
        </div>
      </section>
    </main>
  );
}
