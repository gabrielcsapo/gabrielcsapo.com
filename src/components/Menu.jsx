import { useEffect, useId, useRef, useState } from "react";
import InterfaceIcon from "@components/InterfaceIcon";

// A button that opens a small paper card of links. It closes when a link is followed, on
// Escape, on a click elsewhere, or when the keyboard moves on. With `hover`, a mouse only has to
// pass over it; a finger or the keyboard still presses the button. An open menu shows a cross
// unless it is told to keep its icon.
export default function Menu({
  label,
  icon,
  side = "below",
  hover = false,
  keepIcon = hover,
  children,
}) {
  const [open, setOpen] = useState(false);
  const root = useRef(null);
  const button = useRef(null);
  const id = useId();
  const closing = useRef(undefined);
  const isHovering = (event) => hover && event.pointerType === "mouse";

  // Leaves time to reach the card, even by a path that strays off it for a moment.
  const onEnter = (event) => {
    if (!isHovering(event)) return;
    clearTimeout(closing.current);
    setOpen(true);
  };
  const onLeave = (event) => {
    if (!isHovering(event)) return;
    clearTimeout(closing.current);
    closing.current = setTimeout(() => setOpen(false), 400);
  };
  useEffect(() => () => clearTimeout(closing.current), []);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event) => {
      if (!root.current?.contains(event.target)) setOpen(false);
    };
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className={`menu menu-${side}`}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      onBlur={(event) => {
        const next = event.relatedTarget;
        if (next && !root.current.contains(next)) setOpen(false);
      }}
    >
      <button
        ref={button}
        type="button"
        className="menu-button"
        aria-label={label}
        title={hover ? undefined : label}
        aria-expanded={open}
        aria-controls={id}
        onClick={(event) => setOpen(isHovering(event.nativeEvent) || !open)}
      >
        {typeof icon === "string" || (open && !keepIcon) ? (
          <InterfaceIcon name={open ? "close" : icon} size={20} />
        ) : (
          icon
        )}
      </button>
      <div
        id={id}
        className="menu-card"
        hidden={!open}
        onClick={(event) => {
          if (event.target.closest("a") && !isHovering(event.nativeEvent)) setOpen(false);
        }}
      >
        {children}
      </div>
    </div>
  );
}
