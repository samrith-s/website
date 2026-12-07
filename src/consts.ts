export const SITE_TITLE = "Samrith Shankar";
export const SITE_SUBLINE = "Tinkering with AI and dev tooling.";
export const SITE_DESCRIPTION =
  "Samrith Shankar is a prominent fullstack developer and engineering leader. He is the creator of the MCP framework Hyperterse. He also provides advice and mentorship to startups.";

export enum Modes {
  LIGHT = "light",
  DARK = "dark",
}

export const SOCIALS = [
  {
    label: "Twitter",
    href: "https://x.com/samrithshankar",
    handle: "@samrithshankar",
  },
  {
    label: "LinkedIn",
    href: "https://linkedin.com/in/samrith",
    handle: "in/samrith",
  },
  {
    label: "GitHub",
    href: "https://github.com/samrith-s",
    handle: "samrith-s",
  },
] as const;

/**
 * The Cal.com event the consulting form books into: the part of the booking
 * page's address after cal.com/, e.g. "samrith/consulting".
 */
export const CONSULTING_CAL_LINK = "samrith/20";
