/** Dalilak mark: a signpost with one arrow each way, for the teal header. Same drawing as scripts/logo-mark.cjs. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="10 6 80 88" aria-hidden="true">
      <rect x="46" y="8" width="8" height="84" rx="4" fill="#fff" />
      <path d="M24 18H72L86 29.5L72 41H24Z" fill="#fff" stroke="#fff" strokeWidth="4" strokeLinejoin="round" />
      <path d="M76 48H28L14 59.5L28 71H76Z" fill="#f0a733" stroke="#f0a733" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  )
}
