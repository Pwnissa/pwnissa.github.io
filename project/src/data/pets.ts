// The team's pets. Each entry becomes a card on /our-pets.

export interface Pet {
  name: string;
  info?: string;
  photo: string;
  tags: string[];
}

export const pets: Pet[] = [
  {
    name: "Lupina",
    info: "In loving memory of Lupina, forever in my heart.",
    photo: "/img-pets/crop_lupina.jpeg",
    tags: ["dog"],
  },
  {
    name: "Tofu",
    info: "Cat",
    photo: "/img-pets/tofu.jpg",
    tags: ["cat"],
  },
  {
    name: "Benny",
    info: "A leopard gecko that loves to hang upside down in its free time",
    photo: "/img-pets/benny.jpg",
    tags: ["reptile", "exotic"],
  },
  {
    name: "Giorgia",
    info: "She's blonde",
    photo: "/img-pets/giorgia.jpg",
    tags: ["reptile", "exotic"],
  },
  {
    name: "Muammy",
    info: "He likes to hide in his cave all day long",
    photo: "/img-pets/muammy.jpg",
    tags: ["reptile", "exotic"],
  },
  {
    name: "Macchia",
    info: "Why does he sit like that? Nobody knows",
    photo: "/img-pets/macchia.jpg",
    tags: ["cat"],
  },
  {
    name: "Malinka",
    photo: "/img-pets/malinka.jpg",
    tags: ["cat"],
  },
  {
    name: "Alicia",
    info: "Gargantuan, majestic and super intelligent.",
    photo: "/img-pets/alicia.jpg",
    tags: ["cat"],
  },
  {
    name: "Roberto",
    photo: "/img-pets/roberto.jpg",
    tags: ["wild boar"],
  },
];
