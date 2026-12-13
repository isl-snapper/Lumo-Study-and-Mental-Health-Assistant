export default function Plushie({ score, hue }) {
  const s = score === null ? 0.6 : score / 100;
  const happy = s >= 0.8;
  const sad = s < 0.3;
  const worried = s < 0.45;
  const body = `hsl(${hue} 72% 74%)`;
  const dark = `hsl(${hue} 60% 60%)`;
  const ink = '#2b2233';
  const mouthControl = 134 + (s - 0.5) * 64; // frown -> smile
  const armAngle = happy ? 42 : sad ? -12 : 10;

  return (
    <svg
      viewBox="0 0 200 200"
      className={`plushie ${happy ? 'plushie-happy' : sad ? 'plushie-sad' : ''}`}
      role="img"
      aria-label={happy ? 'Your plushie is delighted' : sad ? 'Your plushie is sad' : 'Your plushie is calm'}
    >
      {/* ears */}
      <circle cx="56" cy="50" r="22" fill={dark} />
      <circle cx="144" cy="50" r="22" fill={dark} />
      <circle cx="56" cy="50" r="12" fill="hsl(350 85% 86%)" opacity=".75" />
      <circle cx="144" cy="50" r="12" fill="hsl(350 85% 86%)" opacity=".75" />
      {/* feet and arms */}
      <ellipse cx="68" cy="178" rx="24" ry="14" fill={dark} />
      <ellipse cx="132" cy="178" rx="24" ry="14" fill={dark} />
      <ellipse cx="32" cy="130" rx="14" ry="26" fill={dark} transform={`rotate(${armAngle} 34 108)`} />
      <ellipse cx="168" cy="130" rx="14" ry="26" fill={dark} transform={`rotate(${-armAngle} 166 108)`} />
      {/* body and belly */}
      <ellipse cx="100" cy="118" rx="68" ry="62" fill={body} />
      <ellipse cx="100" cy="150" rx="36" ry="24" fill="hsl(45 95% 93%)" opacity=".6" />

      {/* eyes */}
      {happy ? (
        <>
          <path d="M64 108 Q76 90 88 108" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
          <path d="M112 108 Q124 90 136 108" fill="none" stroke={ink} strokeWidth="5" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="76" cy="106" r={sad ? 10 : 8} fill={ink} />
          <circle cx="124" cy="106" r={sad ? 10 : 8} fill={ink} />
          <circle cx="79" cy="102" r="3.2" fill="#fff" />
          <circle cx="127" cy="102" r="3.2" fill="#fff" />
        </>
      )}
      {worried && !happy && (
        <>
          <path d="M62 92 L88 84" stroke={ink} strokeWidth="4" strokeLinecap="round" />
          <path d="M112 84 L138 92" stroke={ink} strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {sad && (
        <path className="tear" d="M70 118 C63 128 63 136 70 137 C77 136 77 128 70 118 Z" fill="hsl(200 90% 78%)" />
      )}

      {/* cheeks, nose, mouth */}
      <ellipse cx="60" cy="128" rx="11" ry="7" fill="hsl(350 90% 80%)" opacity={0.2 + s * 0.6} />
      <ellipse cx="140" cy="128" rx="11" ry="7" fill="hsl(350 90% 80%)" opacity={0.2 + s * 0.6} />
      <ellipse cx="100" cy="124" rx="5" ry="3.5" fill={ink} />
      <path
        d={`M84 136 Q100 ${mouthControl} 116 136`}
        fill={happy ? '#8a2f4d' : 'none'}
        stroke={ink}
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* sparkles when very happy */}
      {happy &&
        [[28, 40, 0], [172, 34, 0.4], [162, 92, 0.8]].map(([x, y, delay], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <path
              className="spark"
              style={{ animationDelay: `${delay}s` }}
              d="M0 -9 L2.5 -2.5 L9 0 L2.5 2.5 L0 9 L-2.5 2.5 L-9 0 L-2.5 -2.5 Z"
              fill="hsl(48 100% 60%)"
            />
          </g>
        ))}
    </svg>
  );
}
