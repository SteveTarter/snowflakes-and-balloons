import React from 'react';

interface TarterwareLogoProps {
  className?: string;
  theme?: 'light' | 'dark';
}

export const TarterwareLogo: React.FC<TarterwareLogoProps> = ({ className = '', theme = 'light' }) => {
  // Use a nice high-contrast color scheme depending on the theme.
  const colorClass = theme === 'dark' ? 'text-white' : 'text-slate-900';

  return (
    <svg
      viewBox="0 0 420 120"
      className={`${colorClass} ${className}`}
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      id="tarterware-logo-svg"
      referrerPolicy="no-referrer"
    >
      {/* Top horizontal trace line starting with circle on left and ending with circle on right */}
      <circle
        cx="32"
        cy="22"
        r="4.5"
        stroke="currentColor"
        strokeWidth="2.5"
        fill="none"
      />
      <line
        x1="38"
        y1="22"
        x2="265"
        y2="22"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <circle
        cx="271"
        cy="22"
        r="4.5"
        stroke="currentColor"
        strokeWidth="2.5"
        fill="none"
      />

      {/* First "T" (Geometric paths for precise extended stem) */}
      <line
        x1="38"
        y1="46"
        x2="68"
        y2="46"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="square"
      />
      <line
        x1="53"
        y1="46"
        x2="53"
        y2="114"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="square"
      />

      {/* Second "T" (4th letter, geometric paths) */}
      <line
        x1="147"
        y1="46"
        x2="177"
        y2="46"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="square"
      />
      <line
        x1="162"
        y1="46"
        x2="162"
        y2="82"
        stroke="currentColor"
        strokeWidth="3.2"
        strokeLinecap="square"
      />

      {/* Lower horizontal trace line starting at the second T's stem junction and running right to the logo end */}
      <circle
        cx="162"
        cy="82.5"
        r="4.5"
        stroke="currentColor"
        strokeWidth="2.5"
        fill="none"
      />
      <line
        x1="168"
        y1="82.5"
        x2="394"
        y2="82.5"
        stroke="currentColor"
        strokeWidth="2.5"
      />
      <circle
        cx="400"
        cy="82.5"
        r="4.5"
        stroke="currentColor"
        strokeWidth="2.5"
        fill="none"
      />

      {/* Letterpress characters with elegant spacing */}
      <g
        fill="currentColor"
        fontFamily="system-ui, -apple-system, sans-serif"
        fontSize="24"
        fontWeight="600"
        letterSpacing="1.2"
      >
        <text x="82" y="65">A</text>
        <text x="114" y="65">R</text>
        {/* T is at 162 */}
        <text x="190" y="65">E</text>
        <text x="224" y="65">R</text>
        <text x="257" y="65">W</text>
        <text x="302" y="65">A</text>
        <text x="337" y="65">R</text>
        <text x="372" y="65">E</text>
      </g>
    </svg>
  );
};
