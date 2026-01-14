type Handler = (...args: any[]) => void;

const listeners: Record<string, Set<Handler>> = {};

export const on = (event: string, handler: Handler) => {
  if (!listeners[event]) listeners[event] = new Set();
  listeners[event].add(handler);
};

export const off = (event: string, handler: Handler) => {
  listeners[event]?.delete(handler);
};

export const emit = (event: string, ...args: any[]) => {
  const set = listeners[event];
  if (!set) return;
  for (const h of Array.from(set)) {
    try {
      h(...args);
    } catch {
      // swallow handler errors to not break emitter
    }
  }
};

export default { on, off, emit };
