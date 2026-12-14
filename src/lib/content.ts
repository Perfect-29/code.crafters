export const services = [
  {
    slug: "web-development",
    number: "01",
    title: "Web Development",
    description: "Fast, thoughtful web experiences built to move your business forward.",
    items: ["Business websites", "E-commerce platforms", "Web applications", "Custom portals"],
    detail:
      "We create dependable digital foundations, from high-converting websites to tailored platforms that make complex work feel simple.",
  },
  {
    slug: "app-development",
    number: "02",
    title: "App Development",
    description: "Intuitive mobile products, made for the way people live and work.",
    items: ["Android applications", "iOS applications", "Cross-platform apps"],
    detail:
      "From first sketch to launch-ready build, we shape mobile products around useful experiences, clear priorities, and reliable engineering.",
  },
  {
    slug: "ai-ml-solutions",
    number: "03",
    title: "AI & ML Solutions",
    description: "Practical intelligence that makes your products and processes smarter.",
    items: ["AI-powered applications", "Machine learning systems", "Predictive analytics", "AI integrations"],
    detail:
      "We help teams identify meaningful AI opportunities, then build responsible, integrated solutions that solve a real business problem.",
  },
  {
    slug: "ui-ux-design",
    number: "04",
    title: "UI/UX Design",
    description: "Clear, considered interfaces grounded in real user needs.",
    items: ["User research", "Wireframing", "Interface design", "Interactive prototypes"],
    detail:
      "We bring product strategy and visual craft together to create useful journeys, confident interfaces, and prototypes ready to test.",
  },
  {
    slug: "3d-creative-design",
    number: "05",
    title: "3D & Creative Design",
    description: "Immersive digital storytelling with motion, dimension, and purpose.",
    items: ["Three-dimensional websites", "Interactive 3D experiences", "Motion design", "Creative storytelling"],
    detail:
      "We use 3D, motion, and art direction with intention—creating memorable experiences that stay usable and perform across devices.",
  },
  {
    slug: "automation-solutions",
    number: "06",
    title: "Automation Solutions",
    description: "Less repetitive work. More room for the work that matters.",
    items: ["Workflow automation", "Business process automation", "API integrations", "Intelligent automation"],
    detail:
      "We connect tools and streamline repeatable processes, designing automation that fits your operation and is easy to maintain.",
  },
  {
    slug: "digital-marketing",
    number: "07",
    title: "Digital Marketing",
    description: "A more consistent, compelling presence across the digital landscape.",
    items: ["Digital presence", "Social media strategy", "Campaign design", "Performance marketing"],
    detail:
      "We help teams bring their digital presence into focus with thoughtful creative, channel strategy, and measurable campaign planning.",
  },
  {
    slug: "software-development",
    number: "08",
    title: "Software Development",
    description: "Purpose-built tools shaped around the way your business works.",
    items: ["Custom software", "Business dashboards", "Management systems", "Internal business tools"],
    detail:
      "We design and engineer software that fits your workflows, with maintainable architecture and a close eye on the people using it.",
  },
  {
    slug: "custom-digital-solutions",
    number: "09",
    title: "Custom Digital Solutions",
    description: "A flexible team for the challenges that do not fit a template.",
    items: ["Tailored technology", "Special-purpose applications", "Digital transformation"],
    detail:
      "When the right answer crosses disciplines, we bring strategy, design, and engineering together to shape a solution around your needs.",
  },
] as const;

export const projects = [
  {
    slug: "nivora",
    name: "NIVORA",
    category: "Beauty booking platform",
    description: "A calm, considered booking experience designed to make self-care feel effortless.",
    brief: "A digital product concept exploring appointment discovery, service selection, and a streamlined booking journey.",
    type: "beauty",
  },
  {
    slug: "lumora-estates",
    name: "LUMORA ESTATES",
    category: "Real estate digital experience",
    description: "A refined property discovery experience with a more human point of view.",
    brief: "A real estate experience concept focused on editorial property discovery, clear details, and confident enquiries.",
    type: "estate",
  },
  {
    slug: "transitiq",
    name: "TransitIQ",
    category: "Public transport analytics",
    description: "A data-rich dashboard concept that turns movement into a clearer picture.",
    brief: "A mobility analytics concept for exploring route performance and operational patterns through clear visualizations.",
    type: "transit",
  },
  {
    slug: "silent-sos",
    name: "SILENT SOS",
    category: "Personal safety application",
    description: "A discreet mobile safety concept designed around quick, thoughtful interactions.",
    brief: "A personal safety app concept that prioritizes discreet controls, clear status, and a low-friction interface.",
    type: "safety",
  },
  {
    slug: "code-crafters",
    name: "CODE CRAFTERS",
    category: "3D portfolio experience",
    description: "An immersive studio showcase blending a dimensional world with digital craft.",
    brief: "A studio portfolio concept exploring 3D interaction, atmospheric lighting, and a tactile digital identity.",
    type: "studio",
  },
] as const;

export type Service = (typeof services)[number];
export type Project = (typeof projects)[number];
