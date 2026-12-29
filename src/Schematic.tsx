import type { ViewProps } from './Viewer'
import { parts, type Part } from './search'
export default function Schematic({ selected, select, exploded, zoom }: ViewProps) {
  const active = (p: Part) => (selected === p ? '#ffb33d' : '#98a8b5')
  const g = (p: Part, x: number, y: number) => ({
    stroke: active(p),
    onClick: () => select(p),
    style: {
      cursor: 'pointer',
      transition: 'transform .5s',
      transform: exploded ? 'translate(' + x + 'px,' + y + 'px)' : '',
    },
    role: 'button',
    tabIndex: 0,
    'aria-label': parts[p],
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') select(p)
    },
  })
  return (
    <svg
      viewBox="0 0 780 495"
      className="schematic"
      style={{ transform: 'scale(' + zoom + ')' }}
      fill="#1f2930"
      strokeWidth="2"
    >
      <defs>
        <pattern id="ticks" width="12" height="16" patternUnits="userSpaceOnUse">
          <path d="M1 0v16" stroke="#94a4ac" />
        </pattern>
      </defs>
      <g {...g('all', 0, 34)}>
        <rect x="180" y="312" width="416" height="102" rx="6" />
        <path d="M163 415H606M194 416v19h22v-19m337 0v19h22v-19M310 313v100M440 313v100" />
        <text x="218" y="370" fontSize="14" strokeWidth=".8" fill="#aabbc8">
          LT–240
        </text>
      </g>
      <g {...g('feed', 0, 12)}>
        <rect x="68" y="267" width="640" height="42" rx="17" />
        <rect x="110" y="282" width="562" height="14" fill="url(#ticks)" />
        {[92, 685].map((x) => (
          <circle key={x} cx={x} cy="289" r="10" />
        ))}
        {[112, 170, 228, 410, 468, 526, 584, 642].map((x) => (
          <path key={x} d={'M' + x + ' 266v-43l7-7v-9h16v9l7 7v43Z'} />
        ))}
      </g>
      <g {...g('head', 0, -40)}>
        <rect x="242" y="110" width="250" height="94" rx="13" />
        {[
          [293, 118, 65],
          [437, 127, 46],
          [315, 193, 13],
          [368, 192, 13],
          [458, 194, 13],
        ].map(([x, y, r]) => (
          <g key={x}>
            <circle cx={x} cy={y} r={r} />
            <circle fill="#202d39" cx={x} cy={y} r={r * 0.76} />
            <circle cx={x} cy={y} r={r * 0.23} />
          </g>
        ))}
        <rect x="351" y="210" width="43" height="40" rx="4" />
        <path d="M238 99L233 184 315 210 368 177 458 207 482 127" fill="none" />
      </g>
      <g {...g('sensor', -45, -15)}>
        <path d="M196 265V186h22v79" />
        <rect x="181" y="168" width="50" height="35" rx="6" />
        <circle cx="208" cy="185" r="8" />
      </g>
      <g {...g('control', 58, -15)}>
        <path d="M573 208v-82" />
        <rect x="515" y="83" width="114" height="89" rx="6" />
        <rect x="525" y="93" width="94" height="47" fill="#295153" />
        <path d="M535 126l19-23 16 16 19-6 12 5" fill="none" />
        <circle cx="608" cy="156" r="6" fill="#ee802a" />
      </g>
    </svg>
  )
}
