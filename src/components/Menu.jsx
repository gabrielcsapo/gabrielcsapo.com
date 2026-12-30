import { useId } from "react";
import InterfaceIcon from "@components/InterfaceIcon";

export default function Menu({ label, icon, side = "below", hover = false, children }) {
  const id = useId();
  return (
    <div className={`menu menu-${side}`} data-hover={hover || undefined}>
      <button
        type="button"
        className="menu-button"
        aria-label={label}
        title={hover ? undefined : label}
        aria-expanded="false"
        aria-controls={id}
      >
        {typeof icon === "string" ? (
          <>
            <InterfaceIcon name={icon} />
            <InterfaceIcon name="close" />
          </>
        ) : (
          icon
        )}
      </button>
      <div id={id} className="menu-card" hidden>
        {children}
      </div>
    </div>
  );
}
