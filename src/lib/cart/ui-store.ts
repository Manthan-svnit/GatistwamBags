type Listener = () => void;

let isOpen = false;
const listeners = new Set<Listener>();

function emit(): void {
  for (const listener of listeners) {
    listener();
  }
}

function setOpen(next: boolean): void {
  if (isOpen === next) return;
  isOpen = next;
  emit();
}

export const cartUiStore = {
  getSnapshot: (): boolean => isOpen,
  getServerSnapshot: (): boolean => false,
  subscribe: (listener: Listener): (() => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
  open: (): void => setOpen(true),
  close: (): void => setOpen(false),
  toggle: (): void => setOpen(!isOpen),
};
