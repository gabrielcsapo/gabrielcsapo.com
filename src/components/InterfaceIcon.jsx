export default function InterfaceIcon({ name, size = 18 }) {
  return (
    <svg
      className="interface-icon"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {name === "sun" ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </>
      ) : name === "moon" ? (
        <path d="M20.6 13.4A8.6 8.6 0 0 1 10.6 3.4a8.7 8.7 0 1 0 10 10Z" />
      ) : name === "menu" ? (
        <path d="M4 8.5h16M4 15.5h16" />
      ) : name === "close" ? (
        <path d="m6 6 12 12M18 6 6 18" />
      ) : name === "at" ? (
        <>
          <circle cx="12" cy="12" r="3.8" />
          <path d="M15.8 8.2v5a2.7 2.7 0 0 0 5.2 0V12a9 9 0 1 0-3.6 7.2" />
        </>
      ) : name === "pencil" ? (
        <path d="m4 20 1-4.2L16.6 4.2a1.7 1.7 0 0 1 2.4 0l.8.8a1.7 1.7 0 0 1 0 2.4L8.2 19 4 20Zm10.5-13.7 3.2 3.2" />
      ) : name === "document" ? (
        <path d="M13.5 3H7a1.5 1.5 0 0 0-1.5 1.5v15A1.5 1.5 0 0 0 7 21h10a1.5 1.5 0 0 0 1.5-1.5V8l-5-5Zm0 0v5h5M9 12.5h6M9 16.5h6" />
      ) : name === "chevron-down" ? (
        <path d="m6 9.5 6 6 6-6" />
      ) : name === "arrow-left" ? (
        <path d="M19 12H5m6-6-6 6 6 6" />
      ) : name === "arrow-right" ? (
        <path d="M4 12h16m-6-6 6 6-6 6" />
      ) : name === "arrow-down-right" ? (
        <path d="m6 6 12 12M6 18h12V6" />
      ) : (
        <path d="M6 18 18 6M6 6h12v12" />
      )}
    </svg>
  );
}
