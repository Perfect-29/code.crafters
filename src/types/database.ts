export type EnquiryStatus = "new" | "contacted" | "qualified" | "closed" | "spam";

export type ProjectRequestStatus = "new" | "reviewing" | "approved" | "declined" | "closed";

export type Enquiry = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  service: string;
  budget: string;
  description: string;
  status: EnquiryStatus;
  source: string;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type ProjectRequest = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company: string | null;
  service: string;
  budget: string | null;
  timeline: string | null;
  description: string;
  status: ProjectRequestStatus;
  metadata: Record<string, unknown>;
  created_at: string;
  updated_at: string;
};

export type NovaConversation = {
  id: string;
  language: "en" | "ta" | "tanglish";
  status: "open" | "closed";
  created_at: string;
  updated_at: string;
};