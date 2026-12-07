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
  /** Why I went, and what I got up to: a paragraph per entry. */
  story: readonly string[];
};

export const JOBS: readonly Job[] = [
  {
    id: "mochi",
    site: "https://withmochi.ai",
    logo: "/images/experience/mochi.webp",
    company: "Mochi",
    role: "Founder",
    start: [2026, 12],
    story: [
      "Every team I've been on lived in chat, and the chat never got any smarter. So I'm building the one I wanted: one chat for the whole team, and a Mochi for each person in it.",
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
    story: [
      "Agents building whole apps seemed like the most interesting problem going, so I went to work on it. Mostly that meant making them predictable: a dedicated agent for each part of the build, so none of them had to hold everything in its head.",
      "Somewhere along the way I also ended up architecting the enterprise side, and the brain that keeps its memory in order.",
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
    story: [
      "I wanted to know what real scale felt like. Dream11 obliged: on match days, 15M+ people at once and 100M+ requests a second.",
      "I took a new revenue product from nothing to 1.5M daily users and $3.5M a month, ended up running a 60+ engineer org, and moved the whole app from native to React Native while I was at it. 30+ surfaces, 258M+ people.",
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
    story: [
      "Live voice is one of those things that can't buffer, which is what made it fun. I built the backend for calls as they happen, a way to read a call's mood from its transcript, and led a team of three rebuilding the customer dashboard.",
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
    story: [
      "Fridges that know what's inside them felt like a good enough reason. I wired them into everything else, automated the warehouse behind them, and made the app that let people scan and walk out without a cashier.",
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
    story: [
      "A lot of the internet's hardest plumbing is in ads, so I went and had a look. Bidding across the Yahoo-Bing network, a rebuilt SDK for native ads that lifted click-throughs by 14%, and a way to send billions of emails without them all landing in spam.",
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
    story: [
      "A small travel startup, which meant owning whole things instead of slices of them. I took the ticketing and checkout, set up deploys that could roll back, and built the place where people shared their own travel guides.",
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
    story: [
      "My first job, and the one where I learned to do a bit of everything. I built a learning platform from scratch that ended up in 20+ banks, sat in rooms with clients like Voltas, Bajaj Finance and Unilever, and wrote a game engine that turned descriptions into learning games, because building each one by hand got old fast.",
    ],
  },
];
