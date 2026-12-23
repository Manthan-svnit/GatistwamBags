export function isPlaceholder(value: string | undefined): boolean {
  if (!value || value.trim().length === 0) {
    return true;
  }
  return value.includes("TODO(client)");
}
