// Site-wide constants. Import them anywhere with `import { ... } from 'consts'`.

export const NAV_BRAND = 'Pwnissa';

export interface NavLink {
  name: string;
  href: string;
  subLinks?: { name: string; href: string }[];
}

export const navLinks: NavLink[] = [
  { name: "Members", href: "/members" },
  { name: "Blog", href: "/blog" },
  { name: "Training", href: "https://challs.pwnissa.it/" },
  {
    name: "Teaching",
    href: "#",
    subLinks: [
      { name: "Pwnissa Academy", href: "/training/pwnissa-academy" },
      { name: "CyberChallenge.IT", href: "/training/cyberchallenge" }
    ]
  },
];

/** Ways to reach the team. Shown as icons in the footer and as text in the README tile. */
export interface SocialLink {
  id: 'email' | 'github' | 'ctftime';
  /** Accessible label; the README tile shows `text` instead. */
  label: string;
  text: string;
  href: string;
  external: boolean;
}

export const socialLinks: SocialLink[] = [
  { id: 'email', label: 'Email', text: 'info@pwnissa.it', href: 'mailto:info@pwnissa.it', external: false },
  { id: 'github', label: 'GitHub', text: 'GitHub', href: 'https://github.com/pwnissa', external: true },
  { id: 'ctftime', label: 'CTFtime', text: 'CTFtime', href: 'https://ctftime.org/team/386813', external: true },
];

/** Press coverage of the team, listed in the homepage README tile. */
export interface PressLink {
  name: string;
  href: string;
}

export const pressLinks: PressLink[] = [
  { name: 'Il Secolo XIX', href: 'https://www.ilsecoloxix.it/genova/news/cybersecurity-corso-universita-kxfgc0v8/' },
  { name: 'Rai Radio 2 · Caterpillar', href: 'https://www.raiplaysound.it/audio/2026/11/Radio2-Caterpillar-del-17112026-ef30fcaa-68d5-47dd-87df-b226a57dd9c8.html?ts=1877' },
  { name: 'UniGe Life', href: 'https://life.unige.it/pwnissa-cybercup-2026' },
];
