export const categories = [
  "Coffee & Beverages",
  "Breakfast",
  "Main Meals",
  "Snacks",
  "Desserts",
  "Special Offers",
];
export const dishes = [
  [
    "Roast Chicken and Chips",
    "Golden roast chicken served with crisp chips.",
    2,
  ],
  ["Samosa (2 Pieces)", "Two savoury parcels in a crisp pastry shell.", 3],
  ["Whole Chocolate Fudge", "A rich chocolate cake to share.", 4],
  ["Chapati", "Soft, layered flatbread with golden edges.", 3],
  [
    "Cappuccino and Brownie",
    "Frothy coffee paired with a chocolate brownie.",
    0,
  ],
  ["Cappuccino", "Espresso topped with smooth milk foam.", 0],
] as const;
export const settings: Record<string, string> = {
  headline: "Experience Great Taste at Ckays",
  subtitle:
    "Exceptional Coffee, Delicious Meals, and Warm Hospitality in Eldoret.",
  hero: "/hero.webp",
  about:
    "Ckays Coffee House & Restaurant is a welcoming place in Eldoret for a quiet coffee, a family meal or a catch-up with friends.",
  mission:
    "We aim to serve carefully prepared meals and quality coffee with the warmth of a family table.",
  vision:
    "We want every generation to feel at home here, from a first visit to a familiar daily ritual.",
  phone: "0704 508894",
  location: "Kitale - Cherangani Rd, Eldoret, Kenya",
  plusCode: "G7QV+JR Eldoret",
  opening: "",
  closing: "9:00 PM",
  email: "",
  socialUrl: "",
  glovoUrl: "",
  reviewUrl: "",
  promotion: "",
};
export const statuses = [
  "Pending",
  "Confirmed",
  "Preparing",
  "Ready",
  "Completed",
  "Cancelled",
] as const;
