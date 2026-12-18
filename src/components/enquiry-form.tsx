"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowUpRight, Check, LoaderCircle } from "lucide-react";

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
  "Other / Not listed",
];

const budgets = ["Under $5,000", "$5,000–$15,000", "$15,000–$50,000", "$50,000+", "Not sure yet"];

export default function EnquiryForm() {
  const [status, setStatus] = useState<{ kind: "success" | "error"; message: string } | null>(null);
  const [isSending, setIsSending] = useState(false);
  const submissionKey = useRef<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(null);
    setIsSending(true);
    const form = event.currentTarget;
    const formData = new FormData(form);
    const payload = Object.fromEntries(formData.entries());
    submissionKey.current ??= crypto.randomUUID();

    try {
      const response = await fetch("/api/enquiry", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Idempotency-Key": submissionKey.current,
        },
        body: JSON.stringify(payload),
      });
      const result: unknown = await response.json();
      if (
        !response.ok ||
        typeof result !== "object" ||
        result === null ||
        !("saved" in result) ||
        result.saved !== true
      ) {
        const message = typeof result === "object" && result !== null && "message" in result && typeof result.message === "string"
          ? result.message
          : "We couldn’t save your enquiry. Please try again.";
        throw new Error(message);
      }
      form.reset();
      submissionKey.current = null;
      setStatus({ kind: "success", message: "Your enquiry has been received!" });
    } catch (error) {
      setStatus({
        kind: "error",
        message: error instanceof Error ? error.message : "Something went wrong. Please try again.",
      });
    } finally {
      setIsSending(false);
    }
  }

  if (status?.kind === "success") {
    return (
      <div className="enquiry-success" role="status" aria-live="polite">
        <span className="enquiry-success-icon"><Check size={18} /></span>
        <div>
          <h3>Your enquiry has been received!</h3>
          <p>Our team will review your project details and get back to you soon.</p>
        </div>
        <button type="button" className="enquiry-again" onClick={() => setStatus(null)}>
          Send another enquiry
        </button>
      </div>
    );
  }

  return (
    <form className="enquiry-form" onSubmit={handleSubmit}>
      <label className="form-honeypot" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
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
          <textarea name="description" placeholder="What are you looking to create?" rows={4} required maxLength={4000} />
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
