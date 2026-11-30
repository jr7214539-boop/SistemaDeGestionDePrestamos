const ICON_PATHS = {
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="4" rx="2"/><rect x="14" y="11" width="7" height="10" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/></>,
  clients: <><circle cx="9" cy="8" r="3"/><path d="M3.8 19c.5-3.2 2.3-5 5.2-5s4.7 1.8 5.2 5"/><path d="M15 5.5a3 3 0 0 1 0 5.8M16.4 14c2.2.5 3.5 2.1 3.8 4.5"/></>,
  loans: <><path d="M6 2.8h8l4 4V21H6z"/><path d="M14 3v5h4M9 11h6M9 15h4"/><circle cx="16.5" cy="16.5" r="3.1"/><path d="M16.5 14.8v3.4M15.5 15.4h1.6a.7.7 0 0 1 0 1.4h-1.2a.7.7 0 0 0 0 1.4h1.6" strokeWidth=".8"/></>,
  collections: <><path d="M5 3h14v18l-2.2-1.5-2.4 1.5-2.4-1.5L9.6 21l-2.4-1.5L5 21z"/><path d="M8 7h8M8 11h4"/><circle cx="15.5" cy="14.5" r="2.7"/><path d="m14.2 14.5.9.9 1.8-2"/></>,
  renewal: <><path d="M7.2 7.2A7 7 0 0 1 19 10l1.8-1.8M20.8 8.2V13h-4.7"/><path d="M16.8 16.8A7 7 0 0 1 5 14l-1.8 1.8M3.2 15.8V11h4.7"/></>,
  cash: <><path d="M3 7.5h17.5v11H3z"/><path d="M5 7.5V5h13v2.5M15.5 12.5h5"/><circle cx="8.5" cy="13" r="2.2"/><path d="M15.5 12.5h1"/></>,
  types: <><rect x="4" y="4" width="13" height="13" rx="2"/><path d="M7 8h7M7 12h5M8 20h10a2 2 0 0 0 2-2V8"/></>,
  security: <><path d="M12 2.8 20 6v5.3c0 5-3.2 8.5-8 10-4.8-1.5-8-5-8-10V6z"/><path d="m8.5 12 2.2 2.2 4.8-5"/></>,
  portfolio: <><rect x="3" y="6" width="18" height="14" rx="3"/><path d="M8 6V4h8v2M3 11h18M9 15h6"/></>,
  overdue: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4M17 3v4M3 10h18M12 13v3M12 18h.01"/></>,
  revenue: <><path d="M4 20V11M10 20V7M16 20V4M3 20h18"/><path d="m5 8 5-3 4 1 6-4"/></>,
  audit: <><path d="M8 4h8M9 2h6v4H9z"/><path d="M6 4H4v17h16V4h-2"/><path d="m8 14 2.2 2.2L16 10"/></>,
  integrity: <><path d="M12 2.8 20 6v5.3c0 5-3.2 8.5-8 10-4.8-1.5-8-5-8-10V6z"/><path d="M12 8v8M10 10h3a1.5 1.5 0 0 1 0 3h-2a1.5 1.5 0 0 0 0 3h3"/></>,
  userPlus: <><circle cx="9" cy="8" r="3"/><path d="M3.5 20c.5-3.8 2.3-6 5.5-6s5 2.2 5.5 6M18 8v6M15 11h6"/></>,
};

export default function SgpIcon({ name, className = '', ...props }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`sgp-icon ${className}`.trim()}
      {...props}
    >
      {ICON_PATHS[name] || ICON_PATHS.dashboard}
    </svg>
  );
}
