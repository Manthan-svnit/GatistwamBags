import { Feather, Hand, Leaf, Repeat, Scissors, ShieldCheck, Truck } from "lucide-react";
import { SectionHeader } from "@/components/shop/section-header";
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

export interface WhyChooseUsProps {
  items: FeatureItem[];
}

export function WhyChooseUs({ items }: WhyChooseUsProps) {
  return (
    <div className="space-y-10">
      <SectionHeader title="Why Gatistwam" />
      <ul className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => {
          const Icon = iconMap[item.icon];
          return (
            <li key={item.title} className="flex flex-col items-center gap-3 text-center">
              <div className="flex size-12 items-center justify-center rounded-full bg-brand-soft text-brand">
                <Icon className="size-5" aria-hidden="true" />
              </div>
              <h3 className="font-heading text-base font-semibold text-primary">{item.title}</h3>
              <p className="max-w-xs text-sm text-muted-foreground">{item.text}</p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
