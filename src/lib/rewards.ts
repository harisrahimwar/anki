// Rewards shop (SIMULATION ONLY). Nothing here talks to Supabase: purchases
// live in App's memory, so they're gone when the app is reloaded or reopened.
import type { IconName } from "../icons";

// One voucher on sale in the shop
export type Voucher = {
  id: string;
  brand: string;
  title: string; // what you get
  detail: string; // conditions, shown in the voucher sheet
  cost: number; // Spark Points
  icon: IconName;
};

// A voucher the player has bought this session
export type OwnedVoucher = {
  voucherId: string;
  purchasedAt: string; // ISO date-time
};

// Pricing: about one week of play at a 60% correct rate buys one voucher.
// A day at 60% = 3 of 5 right = 5 (completed) + 3 × 2 (correct) = 11 points,
// so a week is about 77 points. Prices sit between 70 and 85 around that.
export const VOUCHERS: Voucher[] = [
  { id: "zus-drink", brand: "ZUS Coffee", title: "Free regular drink", detail: "Any regular-size drink. Valid at all ZUS Coffee outlets and in the ZUS app.", cost: 70, icon: "coffee" },
  { id: "tealive-5", brand: "Tealive", title: "RM5 off", detail: "RM5 off any order of RM10 or more.", cost: 70, icon: "coffee" },
  { id: "grab-ride-5", brand: "Grab", title: "RM5 off a ride", detail: "RM5 off one GrabCar ride.", cost: 75, icon: "car" },
  { id: "grabfood-8", brand: "GrabFood", title: "RM8 off delivery", detail: "RM8 off a GrabFood order of RM25 or more.", cost: 80, icon: "utensils" },
  { id: "foodpanda-8", brand: "foodpanda", title: "RM8 off delivery", detail: "RM8 off a foodpanda order of RM25 or more.", cost: 80, icon: "utensils" },
  { id: "shopee-10", brand: "Shopee", title: "RM10 off", detail: "RM10 off a Shopee order of RM50 or more.", cost: 80, icon: "shopping-bag" },
  { id: "lazada-10", brand: "Lazada", title: "RM10 off", detail: "RM10 off a Lazada order of RM50 or more.", cost: 85, icon: "shopping-bag" },
  { id: "tng-5", brand: "Touch 'n Go eWallet", title: "RM5 reload", detail: "RM5 credited to your Touch 'n Go eWallet.", cost: 85, icon: "wallet" },
  { id: "gsc-movie", brand: "GSC", title: "50% off a movie ticket", detail: "50% off one standard 2D movie ticket.", cost: 85, icon: "ticket" },
];

export function findVoucher(id: string): Voucher | undefined {
  return VOUCHERS.find((voucher) => voucher.id === id);
}
