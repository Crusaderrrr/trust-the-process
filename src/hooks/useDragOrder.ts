import { useRef, useState, type PointerEvent } from 'react';

/**
 * Drag-to-reorder for a list of fixed-height rows, each absolutely positioned at `offset(i)`.
 * Spread `handle(id, i)` on the drag handle, which needs `touch-none` so the sheet does not scroll
 * under the finger (works the same with mouse). `onDrop` runs once the finger lifts.
 */
export function useDragOrder(order: string[], row: number, onMove: (next: string[]) => void, onDrop?: () => void) {
  const [drag, setDrag] = useState<{ id: string; y: number } | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const grab = useRef(0);

  const move = (e: PointerEvent) => {
    if (!drag) return;
    const y = e.clientY - list.current!.getBoundingClientRect().top - grab.current;
    const to = Math.max(0, Math.min(order.length - 1, Math.round(y / row)));
    setDrag({ id: drag.id, y });
    if (to !== order.indexOf(drag.id)) {
      const next = order.filter((id) => id !== drag.id);
      next.splice(to, 0, drag.id);
      onMove(next);
    }
  };

  const drop = () => {
    if (!drag) return;
    setDrag(null);
    onDrop?.();
  };

  return {
    list,
    dragging: drag?.id,
    offset: (id: string, i: number) => (drag?.id === id ? drag.y : i * row),
    handle: (id: string, i: number) => ({
      // Glisse's sheet otherwise takes the same drag and moves the whole sheet. It listens natively on
      // the panel, ahead of React, so stopPropagation would be too late: this is its opt-out.
      'data-lg-no-drag': true,
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        grab.current = e.clientY - list.current!.getBoundingClientRect().top - i * row;
        setDrag({ id, y: i * row });
      },
      onPointerMove: move,
      onPointerUp: drop,
      onPointerCancel: drop,
    }),
  };
}
