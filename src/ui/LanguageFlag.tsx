export function LanguageFlag({ pt }: { pt: boolean }) {
  return pt ? (
    <svg
      className="language-flag"
      viewBox="0 0 28 20"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="28" height="20" fill="#009739" />
      <path d="M2 10 14 2 26 10 14 18Z" fill="#ffdf00" />
      <circle cx="14" cy="10" r="5" fill="#002776" />
      <path
        d="M9.3 8.5Q15 8.2 18.5 12"
        stroke="white"
        fill="none"
      />
    </svg>
  ) : (
    <svg
      className="language-flag"
      viewBox="0 0 28 20"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="28" height="20" fill="white" />
      <path
        d="M0 0.77H28M0 3.85H28M0 6.92H28M0 10H28M0 13.08H28M0 16.15H28M0 19.23H28"
        stroke="#b22234"
        strokeWidth="1.54"
      />
      <rect width="12" height="10.77" fill="#3c3b6e" />
      <path
        d="M1 2H11M1 5H11M1 8H11"
        stroke="white"
        strokeDasharray="1 2"
      />
    </svg>
  );
}
