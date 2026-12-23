import { Feather, Hand, Leaf, Repeat, Scissors, ShieldCheck, Truck } from "lucide-react";
import type { FeatureItem, HomeIconKey } from "@/config/home";

const iconMap: Record<HomeIconKey, typeof Hand> = {
  hand: Hand,
  leaf: Leaf,
  shieldCheck: ShieldCheck,
  truck: Truck,
  repeat: Repeat,
  feather: Feather,
  scissors: Scissors,
};

export interface TrustStripProps {
  items: FeatureItem[];
}

export function TrustStrip({ items }: TrustStripProps) {
  return (
    <section
      aria-label="Store highlights"
      className="border-y border-card-border bg-card-tint py-8"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <ul className="grid grid-cols-2 gap-6 lg:grid-cols-4">
          {items.map((item) => {
            const Icon = iconMap[item.icon];
            return (
              <li key={item.title} className="flex flex-col items-center gap-2 text-center">
                <div className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                  <Icon className="size-5" aria-hidden="true" />
                </div>
                <h3 className="font-heading text-sm font-bold text-primary sm:text-base">
                  {item.title}
                </h3>
                <p className="text-xs text-muted-foreground sm:text-sm">{item.text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
