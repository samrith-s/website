/** Where I've worked, newest first (from the resume). Months are 1–12. */
export type Job = {
  id: string;
  company: string;
  role: string;
  place?: string;
  start: [year: number, month: number];
  /** Omitted: still there. */
  end?: [year: number, month: number];
  /** The company's website. */
  site?: string;
  /** Square logo in /images/experience; without one, a lettered tile. */
  logo?: string;
  highlights: readonly string[];
};

export const JOBS: readonly Job[] = [
  {
    id: "mochi",
    site: "https://withmochi.ai",
    logo: "/images/experience/mochi.webp",
    company: "Mochi",
    role: "Founder",
    start: [2026, 12],
    highlights: [
      "Team chat for the AI era.",
      "One chat for the whole team, and a Mochi for each person in it.",
    ],
  },
  {
    id: "emergent",
    site: "https://emergent.sh",
    logo: "/images/experience/emergent.webp",
    company: "Emergent",
    role: "Senior Member of Technical Staff",
    place: "Bengaluru",
    start: [2026, 5],
    end: [2026, 9],
    highlights: [
      "Systems for predictable agent output when building mobile apps.",
      "Dedicated agents for each part of the build pipeline, to keep context lean.",
      "Architected the enterprise offering and its memory-orchestrating brain.",
    ],
  },
  {
    id: "dream-sports",
    site: "https://www.dream11.com",
    logo: "/images/experience/dream11.webp",
    company: "Dream11",
    role: "AVP, Engineering",
    place: "Mumbai",
    start: [2021, 6],
    end: [2026, 4],
    highlights: [
      "Scaled a new revenue product from 0 to 1.5M DAU and $3.5M MRR.",
      "Led a 60+ engineer organization across app surfaces, backend and platform.",
      "Tier-0 services for 15M+ concurrent users and 100M+ RPS on match days.",
      "Led Dream11’s move from native stacks to React Native, across 30+ surfaces for 258M+ users.",
    ],
  },
  {
    id: "aircall",
    site: "https://aircall.io",
    logo: "/images/experience/aircall.webp",
    company: "Aircall",
    role: "Senior Software Engineer",
    place: "Paris",
    start: [2020, 4],
    end: [2021, 4],
    highlights: [
      "Backend services and infrastructure for live voice calling.",
      "Call sentiment monitoring from transcription and ML models.",
      "Led a 3-engineer team revamping the customer dashboard.",
    ],
  },
  {
    id: "totem",
    site: "https://www.totem.co",
    logo: "/images/experience/totem.webp",
    company: "Totem",
    role: "Technical Lead",
    place: "Paris",
    start: [2019, 5],
    end: [2020, 4],
    highlights: [
      "The IoT integration layer for connected fridges at customer sites.",
      "Warehouse automation across inventory and fulfillment.",
      "A companion app for barcode scanning and cashier-less checkout.",
    ],
  },
  {
    id: "medianet",
    site: "https://www.media.net",
    logo: "/images/experience/medianet.webp",
    company: "Media.net",
    role: "Lead Engineer",
    place: "Mumbai",
    start: [2017, 11],
    end: [2019, 3],
    highlights: [
      "Ad bidding systems across the Yahoo-Bing network.",
      "Revamped the ad-serving SDK for native ads, lifting click-through rates by 14%.",
      "A platform for sending billions of emails while warming IPs and senders.",
    ],
  },
  {
    id: "ithaka",
    site: "https://ithaka.travel",
    logo: "/images/experience/ithaka.webp",
    company: "Ithaka Travel",
    role: "Lead Frontend Engineer",
    place: "Mumbai",
    start: [2017, 2],
    end: [2017, 10],
    highlights: [
      "Owned the ticketing and checkout flow for travel experiences.",
      "Blue-green deployment pipelines with rollback support.",
      "Built the community platform for user-curated travel guides.",
    ],
  },
  {
    id: "quodeck",
    site: "https://www.quodeck.com",
    logo: "/images/experience/quodeck.webp",
    company: "QuoDeck",
    role: "Fullstack Engineer",
    place: "Mumbai",
    start: [2014, 6],
    end: [2017, 2],
    highlights: [
      "Built a learning management system from scratch, deployed across 20+ banks and financial institutions.",
      "Forward-deployed engineer and sales partner for clients like Voltas, Bajaj Finance and Unilever.",
      "A web game engine that generated learning games from descriptors instead of code.",
    ],
  },
];
