import type { Product, ProductVariant } from "./types";

export type OptionKey = "color" | "size";
export type Selection = Partial<Record<OptionKey, string>>;

export interface OptionGroup {
  key: OptionKey;
  label: "Colour" | "Size";
  values: string[];
}

const OPTION_META: ReadonlyArray<{ key: OptionKey; label: "Colour" | "Size" }> = [
  { key: "color", label: "Colour" },
  { key: "size", label: "Size" },
];

export function getOptionGroups(product: Product): OptionGroup[] {
  const groups: OptionGroup[] = [];

  for (const { key, label } of OPTION_META) {
    const seen = new Set<string>();
    const values: string[] = [];

    for (const variant of product.variants) {
      const value = variant.options[key];
      if (value && !seen.has(value)) {
        seen.add(value);
        values.push(value);
      }
    }

    if (values.length > 0) {
      groups.push({ key, label, values });
    }
  }

  return groups;
}

function variantToSelection(variant: ProductVariant): Selection {
  const selection: Selection = {};
  if (variant.options.color) selection.color = variant.options.color;
  if (variant.options.size) selection.size = variant.options.size;
  return selection;
}

export function findVariant(product: Product, selection: Selection): ProductVariant | undefined {
  const groups = getOptionGroups(product);
  if (groups.length === 0) {
    return product.variants[0];
  }

  return product.variants.find((variant) =>
    groups.every(({ key }) => variant.options[key] === selection[key]),
  );
}

export function isOptionAvailable(
  product: Product,
  selection: Selection,
  key: OptionKey,
  value: string,
): boolean {
  const candidate: Selection = { ...selection, [key]: value };
  const groups = getOptionGroups(product);

  return product.variants.some((variant) => {
    if (variant.stock <= 0) return false;
    return groups.every((group) => {
      const expected = candidate[group.key];
      if (expected === undefined) return true;
      return variant.options[group.key] === expected;
    });
  });
}

export function getDefaultSelection(product: Product): Selection {
  const firstInStock = product.variants.find((variant) => variant.stock > 0);
  const chosen = firstInStock ?? product.variants[0];
  return chosen ? variantToSelection(chosen) : {};
}

export function selectOption(
  product: Product,
  selection: Selection,
  key: OptionKey,
  value: string,
): Selection {
  const next: Selection = { ...selection, [key]: value };
  if (findVariant(product, next)) {
    return next;
  }

  const matchingVariants = product.variants.filter((variant) => variant.options[key] === value);
  const fallback =
    matchingVariants.find((variant) => variant.stock > 0) ?? matchingVariants[0];

  return fallback ? variantToSelection(fallback) : next;
}
