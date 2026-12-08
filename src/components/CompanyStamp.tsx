import React from 'react';

interface CompanyStampProps {
  companyName: string;
  dateLabel?: string;
  label?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: 44,
  sm: 64,
  md: 96,
  lg: 124,
} as const;

export const CompanyStamp: React.FC<CompanyStampProps> = ({
  companyName,
  dateLabel,
  label = 'OFFICIAL STAMP',
  size = 'md',
  className = '',
}) => {
  const uid = React.useId().replace(/:/g, '');
  const px = SIZE_MAP[size];
  const cleanCompany = (companyName || 'NEOVOX BUSINESS').trim().toUpperCase().slice(0, 26);
  const stampDate = dateLabel || new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const topArcId = `stamp-top-${uid}`;
  const bottomArcId = `stamp-bottom-${uid}`;

  return (
    <div
      className={`inline-flex items-center justify-center shrink-0 select-none ${className}`}
      title={`${cleanCompany} • Official Company Stamp`}
      aria-label={`Official company stamp for ${cleanCompany}`}
    >
      <svg
        width={px}
        height={px}
        viewBox="0 0 120 120"
        className="overflow-visible"
        role="img"
      >
        <defs>
          <path id={topArcId} d="M 18,60 A 42,42 0 1,1 102,60" />
          <path id={bottomArcId} d="M 102,60 A 42,42 0 1,1 18,60" />
        </defs>

        {/* Outer ring */}
        <circle
          cx="60"
          cy="60"
          r="55"
          fill="#020617"
          fillOpacity="0.88"
          stroke="#00E5FF"
          strokeWidth="2.2"
        />
        {/* Inner dashed ring */}
        <circle
          cx="60"
          cy="60"
          r="48"
          fill="none"
          stroke="#E8E8ED"
          strokeWidth="1"
          strokeDasharray="3 2.5"
          strokeOpacity="0.8"
        />
        {/* Core seal ring */}
        <circle
          cx="60"
          cy="60"
          r="29"
          fill="#0F172A"
          stroke="#2E5BFF"
          strokeWidth="1.2"
          strokeOpacity="0.85"
        />

        {/* Curved company name along top arc */}
        <text
          fill="#E8E8ED"
          fontSize="7.4"
          fontWeight="700"
          letterSpacing="1.1"
          textAnchor="middle"
        >
          <textPath href={`#${topArcId}`} startOffset="50%">
            {cleanCompany}
          </textPath>
        </text>

        {/* Curved label along bottom arc */}
        <text
          fill="#00E5FF"
          fontSize="6.3"
          fontWeight="700"
          letterSpacing="1.2"
          textAnchor="middle"
        >
          <textPath href={`#${bottomArcId}`} startOffset="50%">
            {`• ${label} •`}
          </textPath>
        </text>

        {/* Center badge lines */}
        <text
          x="60"
          y="56"
          textAnchor="middle"
          fill="#00E5FF"
          fontSize="8"
          fontWeight="800"
          letterSpacing="0.9"
        >
          VERIFIED
        </text>
        <line x1="38" y1="60.5" x2="82" y2="60.5" stroke="#00E5FF" strokeWidth="0.8" strokeOpacity="0.6" />
        <text
          x="60"
          y="69"
          textAnchor="middle"
          fill="#94A3B8"
          fontSize="5.8"
          fontWeight="600"
        >
          {stampDate.slice(0, 14)}
        </text>
      </svg>
    </div>
  );
};
