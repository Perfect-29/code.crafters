"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, LoaderCircle } from "lucide-react";

const serviceOptions = [
  "Web Development",
  "App Development",
  "AI & ML Solutions",
  "UI/UX Design",
  "3D & Creative Design",
  "Automation Solutions",
  "Digital Marketing",
  "Software Development",
  "Custom Digital Solutions",
];

const budgets = ["Under $5,000", "$5,000–$15,000", "$15,000–$50,000", "$50,000+", "Not sure yet"];

export default function EnquiryForm() {
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    setIsSending(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());

    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const result = (await response.json()) as { message?: string };
      if (!response.ok) {
        throw new Error(result.message ?? "We couldn’t send your enquiry. Please try again.");
      }
      form.reset();
      setStatus({ kind: "success", message: "Thanks for reaching out. Your enquiry is on its way." });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      });
    } finally {
      setIsSending(false);
    }
  }

  return (
    <form className="enquiry-form" onSubmit={handleSubmit}>
      <div className="form-grid">
        <label className="field">
          <span>Full name <b aria-hidden="true">*</b></span>
          <input autoComplete="name" name="name" placeholder="Your name" required maxLength={100} />
        </label>
        <label className="field">
          <span>Email address <b aria-hidden="true">*</b></span>
          <input autoComplete="email" name="email" type="email" placeholder="you@company.com" required maxLength={254} />
        </label>
        <label className="field">
          <span>Phone number</span>
          <input autoComplete="tel" name="phone" type="tel" placeholder="+1 (555) 000-0000" maxLength={32} />
        </label>
        <label className="field">
          <span>Company name</span>
          <input autoComplete="organization" name="company" placeholder="Your company" maxLength={120} />
        </label>
        <label className="field">
          <span>Required service <b aria-hidden="true">*</b></span>
          <select name="service" defaultValue="" required>
            <option value="" disabled>Select a service</option>
            {serviceOptions.map((service) => <option key={service}>{service}</option>)}
          </select>
        </label>
        <label className="field field-wide">
          <span>Project budget <b aria-hidden="true">*</b></span>
          <select name="budget" defaultValue="" required>
            <option value="" disabled>Select a budget range</option>
            {budgets.map((budget) => <option key={budget}>{budget}</option>)}
          </select>
        </label>
        <label className="field field-wide">
          <span>Tell us about your project <b aria-hidden="true">*</b></span>
          <textarea name="description" placeholder="What are you looking to create?" rows={4} required minLength={20} maxLength={4000} />
        </label>
      </div>
      <div className="form-submit-row">
        <p className="form-note">Fields marked <b>*</b> are required. We’ll only use your details to respond.</p>
        <button className="button button-primary submit-button" type="submit" disabled={isSending}>
          {isSending ? <><LoaderCircle size={16} className="spin" /> Sending</> : <>Send enquiry <ArrowUpRight size={16} /></>}
        </button>
      </div>
      {status && (
        <p className={`form-status ${status.kind}`} role={status.kind === "error" ? "alert" : "status"}>
          {status.message}
        </p>
      )}
    </form>
  );
}
