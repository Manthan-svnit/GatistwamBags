import { expect } from "vitest";

function getLabelledByText(el: Element, container: HTMLElement): string {
  const ids = el.getAttribute("aria-labelledby")?.trim();
  if (!ids) return "";
  return ids
    .split(/\s+/)
    .map((id) => {
      const target =
        container.querySelector(`[id="${CSS.escape(id)}"]`) ?? container.ownerDocument.getElementById(id);
      return target?.textContent?.trim() ?? "";
    })
    .filter(Boolean)
    .join(" ");
}

function hasAccessibleName(el: Element, container: HTMLElement): boolean {
  if (el.getAttribute("aria-label")?.trim()) return true;
  if (getLabelledByText(el, container).length > 0) return true;
  if (el.getAttribute("title")?.trim()) return true;
  if (el.textContent?.trim()) return true;

  // Check nested images with non-empty alt text
  const imgs = el.querySelectorAll("img[alt]");
  for (const img of imgs) {
    if (img.getAttribute("alt")?.trim()) return true;
  }

  return false;
}

function hasFormControlLabel(el: Element, container: HTMLElement): boolean {
  if (el.getAttribute("aria-label")?.trim()) return true;
  if (getLabelledByText(el, container).length > 0) return true;
  if (el.closest("label")?.textContent?.trim()) return true;

  const id = el.getAttribute("id");
  if (id) {
    const label =
      container.querySelector(`label[for="${CSS.escape(id)}"]`) ??
      container.ownerDocument.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (label?.textContent?.trim()) return true;
  }

  return false;
}

function describeElement(el: Element): string {
  const tag = el.tagName.toLowerCase();
  const id = el.id ? `#${el.id}` : "";
  const cls =
    typeof el.className === "string" && el.className.trim()
      ? `.${el.className.trim().split(/\s+/).slice(0, 2).join(".")}`
      : "";
  const text = el.textContent?.trim().slice(0, 40);
  return `<${tag}${id}${cls}>${text ? ` "${text}"` : ""}`;
}

export function expectBasicA11y(container: HTMLElement): void {
  const issues: string[] = [];

  // 1. <img> without alt attribute
  for (const img of container.querySelectorAll("img")) {
    if (!img.hasAttribute("alt")) {
      issues.push(`img missing alt: ${describeElement(img)}`);
    }
  }

  // 2. <button> or <a> without accessible name
  for (const control of container.querySelectorAll("button, a[href]")) {
    if (control.getAttribute("aria-hidden") === "true") continue;
    const role = control.getAttribute("role");
    const isLabelableButton =
      control.tagName.toLowerCase() === "button" &&
      (role === "radio" || role === "checkbox" || role === "switch");
    if (hasAccessibleName(control, container)) continue;
    if (isLabelableButton && hasFormControlLabel(control, container)) continue;
    issues.push(`interactive element missing accessible name: ${describeElement(control)}`);
  }

  // 3. Form controls without label (excluding hidden, submit, button)
  for (const field of container.querySelectorAll("input, select, textarea")) {
    if (field.getAttribute("aria-hidden") === "true") continue;
    const tag = field.tagName.toLowerCase();
    if (tag === "input") {
      const type = (field.getAttribute("type") ?? "text").toLowerCase();
      if (type === "hidden" || type === "submit" || type === "button") continue;
    }
    if (!hasFormControlLabel(field, container)) {
      issues.push(`form control missing label: ${describeElement(field)}`);
    }
  }

  // 4. Duplicate id attributes
  const seenIds = new Map<string, number>();
  for (const el of container.querySelectorAll("[id]")) {
    const id = el.id;
    if (!id) continue;
    seenIds.set(id, (seenIds.get(id) ?? 0) + 1);
  }
  for (const [id, count] of seenIds.entries()) {
    if (count > 1) {
      issues.push(`duplicate id "${id}" appears ${count} times`);
    }
  }

  // 5. tabindex > 0
  for (const el of container.querySelectorAll("[tabindex]")) {
    const raw = el.getAttribute("tabindex");
    const value = raw !== null ? Number.parseInt(raw, 10) : NaN;
    if (Number.isFinite(value) && value > 0) {
      issues.push(`element has tabindex=${value} (> 0): ${describeElement(el)}`);
    }
  }

  expect(issues, `Basic accessibility issues:\n${issues.join("\n")}`).toEqual([]);
}
