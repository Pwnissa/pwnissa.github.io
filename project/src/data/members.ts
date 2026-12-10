// The team roster. Each entry becomes a card on /members.

export interface Member {
  nickname: string;
  name?: string;
  photo: string;
  link?: string;
  tags: string[];
  /**
   * Entries with a role are not part of the player count and are left out of
   * the homepage photo mosaic, but they are still listed on /members.
   * 'mascot' is Pwny (it has its own homepage tile); 'guest' marks a joke
   * entry. Real players simply omit this field.
   */
  role?: "mascot" | "guest";
}

export const members: Member[] = [
  {
    nickname: "StealthGuy",
    name: "Gabriele Alessandria",
    photo: "/immagini_membri/gabriele_alessandria.jpg",
    link: "https://stealthguy.net",
    tags: ["web", "network", "misc"],
  },
  {
    nickname: "Ubik",
    name: "David Hermes",
    photo: "/immagini_membri/david_hermes.jpg",
    link: "https://blog.davidherm.es/",
    tags: ["pwn", "bureaucracy"],
  },
  {
    nickname: "eriseisarai",
    name: "Erika Corbo",
    photo: "/immagini_membri/erika_corbo.jpg",
    link: "https://github.com/eriseisarai",
    tags: ["misc", "network", "bureaucracy"],
  },
  {
    nickname: "AndyVale",
    name: "Andrea Valentino Ricotti",
    photo: "/immagini_membri/andrea_ricotti.jpg",
    link: "https://github.com/AndyVale",
    tags: ["crypto"],
  },
  {
    nickname: "ThePirate",
    name: "Pietro Zignaigo",
    photo: "/immagini_membri/pietro_zignaigo.jpg",
    link: "https://github.com/ThePirate42",
    tags: ["crypto", "reverse"],
  },
  {
    nickname: "Redistan",
    name: "Riccardo Cherchi",
    photo: "/immagini_membri/riccardo_cherchi.jpg",
    link: "https://www.linkedin.com/in/riccardo-cherchi-2847b0181/",
    tags: ["web", "misc", "infra"],
  },
  {
    nickname: "Alicia",
    name: "Marta Castello",
    photo: "/immagini_membri/marta_castello.jpg",
    link: "https://www.linkedin.com/in/marta-castello-2a7376378",
    tags: ["pwn", "infra"],
  },
  {
    nickname: "e3py",
    name: "Giacomo Quarto",
    photo: "/immagini_membri/giacomo_quarto.jpg",
    link: "https://github.com/lmvjack",
    tags: ["pwn", "misc"],
  },
  {
    nickname: "Goligx",
    name: "Gabriele Olivieri",
    photo: "/immagini_membri/gabriele_olivieri.jpg",
    link: "https://github.com/Goligx",
    tags: ["crypto", "misc"],
  },
  {
    nickname: "MondoQuadretti",
    name: "Laura Bossi",
    photo: "/immagini_membri/laura_bossi.jpg",
    tags: ["crypto"],
  },
  {
    nickname: "CircularDig",
    name: "Emanuele Vacarezza",
    photo: "/immagini_membri/emanuele_vacarezza.jpg",
    link: "https://github.com/CircularDig7047",
    tags: ["pwn"],
  },
  {
    nickname: "Sasha",
    name: "Sasha",
    photo: "/immagini_membri/sasha.jpg",
    tags: ["web", "proxy funziona"],
  },
  {
    nickname: "Parcometro",
    name: "Maciej Costa",
    photo: "/immagini_membri/maciej_costa.jpg",
    link: "https://aboutmaciej.altervista.org/",
    tags: ["web", "network", "pwn"],
  },
  {
    nickname: "0x1Dav",
    name: "Davide Caldirola",
    photo: "/immagini_membri/davide_caldirola.jpg",
    link: "https://github.com/DavideCaldirola/CTF-Writeups",
    tags: ["web", "misc"],
  },
  {
    nickname: "AlexTheLlama",
    name: "Alex Marini",
    photo: "/immagini_membri/alex_marini.jpg",
    link: "https://github.com/SadAlex14",
    tags: ["reverse", "pwn"],
  },
  {
    nickname: "IlPinguinoBello",
    name: "Emanuele Gaudiano",
    photo: "/immagini_membri/emanuele_gaudiano.jpg",
    link: "https://github.com/Ema0426",
    tags: ["web", "slop"],
  },
  {
    nickname: "ciardu",
    name: "Luca Ciardullo",
    photo: "/immagini_membri/luca_ciardullo.png",
    link: "https://github.com/ciardu",
    tags: ["web", "misc"],
  },
  {
    nickname: "gerert",
    name: "Giovanni B. Aragone",
    photo: "/immagini_membri/giovanni_aragone.jpg",
    tags: ["misc", "web"],
  },
  {
    nickname: "Tom1380",
    name: "Tommaso Thea Cioni",
    photo: "https://images.pexels.com/photos/1043471/pexels-photo-1043471.jpeg?auto=compress&cs=tinysrgb&w=300&h=300&fit=crop",
    tags: ["pwn"],
  },
  {
    nickname: "marco",
    name: "Marco Pellero",
    photo: "/immagini_membri/marco_pellero.jpg",
    link: "https://www.github.com/MarcoPellero",
    tags: ["pwn"],
  },
  {
    nickname: "il_vero_gabriele",
    name: "[REDACTED]",
    photo:
      "https://static.wikia.nocookie.net/spongebob/images/f/fc/SpongeBob_SquarePants_Theme_Song_%281998%29_01.png",
    role: "guest",
    tags: ["pwn"],
  },
  {
    nickname: "Pwny",
    name: "Pwny the Horse",
    photo: "/immagini_membri/pwny.jpg",
    link: "https://github.com/WAPEETY/ASCII-horses",
    role: "mascot",
    tags: ["pwn", "gambling"],
  },
];

/** The real players: everyone on the roster without a special role. */
export const players: Member[] = members.filter((member) => !member.role);
