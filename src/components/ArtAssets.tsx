import { useId } from "react"

// Original landscape vocabulary: angular rock faces, axe-cut hatching,
// off-axis pine branches and unpainted mist, rather than a generic mountain icon.
const peaks = [
  { x: 60, y: 428, width: 230, height: 185, shade: 0.12, seed: 2 },
  { x: 252, y: 284, width: 252, height: 337, shade: 0.2, seed: 4 },
  { x: 454, y: 172, width: 265, height: 430, shade: 0.36, seed: 7 },
  { x: 602, y: 356, width: 222, height: 267, shade: 0.22, seed: 11 },
]
function random(seed: number) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return value - Math.floor(value)
}
function rockOutline(p: typeof peaks[number]) {
  const point = (u: number, v: number) =>
    `${p.x + (u * p.width) / 2} ${p.y + v * (619 - p.y)}`
  return `M${point(-1, 1)}Q${point(-0.76, 0.81)} ${point(-0.63, 0.58)}
    L${point(-0.55, 0.53)}Q${point(-0.58, 0.45)} ${point(-0.42, 0.37)}
    L${point(-0.38, 0.25)} ${point(-0.25, 0.22)} ${point(-0.22, 0.12)}
    Q${point(-0.17, 0.08)} ${point(-0.06, 0.1)}L${point(0.03, 0.02)}
    Q${point(0.11, -0.03)} ${point(0.16, 0.04)}L${point(0.24, 0.06)}
    ${point(0.28, 0.14)} ${point(0.38, 0.12)}Q${point(0.46, 0.12)} ${point(0.43, 0.25)}
    L${point(0.49, 0.31)}Q${point(0.55, 0.47)} ${point(0.68, 0.58)}
    L${point(0.7, 0.67)}Q${point(0.74, 0.79)} ${point(1, 1)}Z`
}
interface PineProps {
  x: number
  y: number
  scale?: number
}
function Pine({ x, y, scale = 1 }: PineProps) {
  return (
    <g
      transform={`translate(${x} ${y}) scale(${scale})`}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
    >
      <path
        d="M0 92Q8 59 0 35L-8 8M5 64l30-26M3 46l-28-16M0 35L19 9M-7 12l-15-9"
        strokeWidth="3"
      />
      <path d="M-4 90Q11 55 4 33M7 63l29-23M0 45l-26-13" strokeWidth=".8" />
      {[
        [-22, 2],
        [-9, 9],
        [19, 8],
        [-26, 29],
        [34, 38],
      ].map(([cx, cy], i) => (
        <g key={i}>
          {Array.from({ length: 16 }, (_, j) => {
            const a = Math.PI + (j * Math.PI) / 15
            const length = 10 + random(j + i * 20) * 13
            return (
              <path
                key={j}
                d={`M${cx} ${cy + 3}l${(Math.cos(a) * length).toFixed(1)} ${(Math.sin(a) * length).toFixed(1)}`}
                strokeWidth={j % 3 === 0 ? 1.2 : 0.65}
              />
            )
          })}
        </g>
      ))}
    </g>
  )
}

export function Landscape({ className = "" }: { className?: string }) {
  const id = useId().replace(/:/g, "")
  return (
    <svg
      className={`landscape-art ${className}`}
      viewBox="0 0 840 680"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        {peaks.map((p, index) => (
          <clipPath id={`${id}-rock-${index}`} key={index}>
            <path d={rockOutline(p)} />
          </clipPath>
        ))}
      </defs>
      <g stroke="currentColor" strokeWidth="1" opacity=".13">
        <path d="M45 425q18-23 28-62l18 8q21-17 27-56l17-5 8-24 16 10q16-15 24-48l15 5 13 38 15-7q20 27 42 85M194 346q26-44 35-86l17 4 12-37 13 8 13-45 15 9q7-20 18-28l17 16 5 27 17-4q16 32 44 60" />
        <path d="M322 300q29-58 37-115l14-6 9-27 19 6 9-30q9-12 15 6l11 18 18-4 10 41q20 25 37 72M560 329q20-30 26-71l16-8 9-22 14 16 3 24 18-5q18 53 68 108" />
      </g>
      {peaks.map((p, index) => (
        <g key={index} clipPath={`url(#${id}-rock-${index})`}>
          <rect
            x={p.x - p.width}
            y={p.y}
            width={p.width * 2}
            height={650 - p.y}
            fill="currentColor"
            opacity={p.shade * 0.25}
          />
          <path
            d={`M${p.x + 10} ${p.y}q-23 80-9 145t-25 160l-41 165h140L${p.x + 35} ${p.y}Z`}
            fill="currentColor"
            opacity={p.shade * 0.18}
          />
          <g
            stroke="currentColor"
            opacity={p.shade * 1.25}
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            <path d={rockOutline(p)} strokeWidth="1.5" />
            {Array.from({ length: 48 }, (_, j) => {
              const y = p.y + 22 + j * 10
              const width = 10 + (y - p.y) * 0.1
              const shift = random(j + p.seed) * 48 - 18
              return (
                <path
                  key={j}
                  d={`M${p.x + shift - width} ${y + 7}q${width * 0.4} -9 ${width} -12m${-width + 2} 18q${width * 0.4} -11 ${width * 0.8} -12`}
                  strokeWidth={j % 5 === 0 ? 1.1 : 0.55}
                />
              )
            })}
            {Array.from({ length: 110 }, (_, j) => {
              const y = p.y + 35 + random(j * 2 + p.seed) * p.height
              const half = 13 + (y - p.y) * 0.22
              const x = p.x + (random(j * 3 + p.seed) - 0.5) * half * 2
              return (
                <path
                  key={j}
                  d={`M${x} ${y}q-6 8-4 15t-5 17m7-16-1 8`}
                  strokeWidth=".6"
                />
              )
            })}
            <path
              d={`M${p.x + 13} ${p.y + 9}q-9 37-5 66t-12 64q-12 29-6 58t-18 68q-11 37-9 88M${p.x + 23} ${p.y + 24}q-10 34-7 63t-14 64q-8 28-7 57t-15 55`}
              strokeWidth="1"
            />
          </g>
          <g fill="currentColor" opacity={p.shade * 0.6}>
            {Array.from({ length: 165 }, (_, j) => {
              const y = p.y + random(j * 7 + p.seed) * p.height
              const x =
                p.x -
                15 +
                (random(j * 11 + p.seed) - 0.5) * (20 + (y - p.y) * 0.4)
              return (
                <ellipse
                  key={j}
                  cx={x}
                  cy={y}
                  rx={0.6 + random(j) * 0.7}
                  ry={0.4 + random(j + 1) * 0.7}
                />
              )
            })}
          </g>
        </g>
      ))}
      <g fill="var(--paper)">
        <path
          d="M0 478Q160 442 312 489T595 475Q724 448 840 482v31Q683 478 559 509T284 514Q121 480 0 510Z"
          opacity=".9"
        />
        <path d="M0 572Q178 528 352 566T655 563Q734 541 840 568v112H0Z" />
      </g>
      <g stroke="currentColor" opacity=".3" strokeWidth=".8">
        <path d="M55 547q94-15 176-6m233 0q121-27 248-13M135 570q65-9 127-2m269-9 129-12M313 605q133-20 268-1M181 625q80-9 150-1m96 14q111-10 206 0" />
        <path d="M636 594q-30-28-65-37l-34 7-29-9-41 27m20 10 29-21 27 4 25-6 34 18" />
      </g>
      <g color="var(--art-ink, #4b5145)" opacity=".85">
        <path
          d="M31 650q29-44 62-74l44 9 22-14 40 46 49 33Z"
          fill="currentColor"
          opacity=".09"
        />
        <path
          d="M31 650q29-44 62-74l44 9 22-14 40 46 49 33M64 639l27-45 31 11 12-13 33 35M96 617l-5 25m43-31 27 33"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <Pine x={115} y={480} scale={1.2} />
        <Pine x={164} y={532} scale={0.65} />
        <Pine x={554} y={416} scale={0.38} />
        <Pine x={574} y={425} scale={0.28} />
        <path d="M358 578q17 7 34 0l-6 6h-21Z" fill="currentColor" />
        <path
          d="M374 577v-10m-3 3 3-5 3 5m-8 8 16-15"
          stroke="currentColor"
          strokeWidth="1"
        />
      </g>
      <g stroke="currentColor" strokeWidth="1.1" opacity=".55">
        <path d="M253 258q8-7 14 0 5-7 13-2M283 243q6-6 11-1 4-6 10-3M270 276q7-5 11-1 5-5 11-2" />
      </g>
    </svg>
  )
}

export function HexagramAtlas({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`hexagram-atlas ${className}`}
      viewBox="0 0 400 400"
      fill="none"
      aria-hidden="true"
    >
      <circle
        cx="200"
        cy="200"
        r="183"
        stroke="currentColor"
        strokeWidth=".5"
      />
      <circle
        cx="200"
        cy="200"
        r="137"
        stroke="currentColor"
        strokeWidth=".5"
      />
      <circle
        cx="200"
        cy="200"
        r="112"
        stroke="currentColor"
        strokeWidth=".5"
        strokeDasharray="1 6"
      />
      {/* All 64 combinations, bottom-up binary construction; not a historical sequence. */}
      {Array.from({ length: 64 }, (_, index) => (
        <g
          key={index}
          transform={`translate(200 200) rotate(${(index * 360) / 64}) translate(0 -175)`}
        >
          {Array.from({ length: 6 }, (_, row) => {
            const yang = Boolean(index & (1 << (5 - row)))
            return (
              <path
                key={row}
                d={yang ? `M-4 ${row * 4}h8` : `M-4 ${row * 4}h3m2 0h3`}
                stroke="currentColor"
                strokeWidth="1.5"
              />
            )
          })}
        </g>
      ))}
      <path
        d="M200 83v34m0 166v34M83 200h34m166 0h34"
        stroke="currentColor"
        strokeWidth=".65"
      />
      <path
        d="M200 124l76 76-76 76-76-76Z"
        stroke="currentColor"
        strokeWidth=".5"
      />
    </svg>
  )
}

export function TimeDial({ hour = 10 }: { hour?: number }) {
  return (
    <svg
      className="time-dial"
      viewBox="0 0 240 240"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="120" cy="120" r="97" stroke="currentColor" strokeWidth=".8" />
      <circle cx="120" cy="120" r="89" stroke="currentColor" strokeWidth=".5" />
      <circle cx="120" cy="120" r="61" stroke="currentColor" strokeWidth=".5" />
      {Array.from({ length: 60 }, (_, i) => (
        <path
          key={i}
          d={`M120 28v${i % 5 === 0 ? 13 : 5}`}
          stroke="currentColor"
          strokeWidth={i % 5 === 0 ? 1 : 0.5}
          transform={`rotate(${i * 6} 120 120)`}
        />
      ))}
      {["子", "卯", "午", "酉"].map((text, i) => (
        <text
          key={text}
          x="120"
          y="13"
          textAnchor="middle"
          fill="currentColor"
          stroke="none"
          fontSize="10"
          transform={`rotate(${i * 90} 120 120)`}
        >
          {text}
        </text>
      ))}
      <path
        d="M120 120V47m0 73-21 28"
        stroke="var(--red)"
        strokeWidth="1.4"
        transform={`rotate(${hour * 15} 120 120)`}
      />
      <path
        d="M120 108l12 12-12 12-12-12Z"
        fill="var(--paper)"
        stroke="currentColor"
        strokeWidth=".8"
      />
      <circle cx="120" cy="120" r="3" fill="var(--red)" />
    </svg>
  )
}

export function InkSeal({
  text = "观象明心",
  outline = false,
}: {
  text?: string
  outline?: boolean
}) {
  return (
    <span
      className={`ink-seal ${outline ? "outline-seal" : ""}`}
      aria-hidden="true"
    >
      <span>{text.slice(0, 2)}</span>
      <span>{text.slice(2, 4)}</span>
    </span>
  )
}

export function WaterLines({ className = "" }: { className?: string }) {
  return (
    <svg
      className={`water-lines ${className}`}
      viewBox="0 0 320 110"
      fill="none"
      aria-hidden="true"
    >
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          d={`M${12 + i * 3} ${23 + i * 11}C62 ${i * 10 - 6} 91 ${i * 10 + 44} 139 ${i * 10 + 20}S224 ${i * 10 + 42} 300 ${i * 10 + 13}`}
          stroke="currentColor"
          strokeWidth=".7"
        />
      ))}
    </svg>
  )
}

export function PrincipleArt({ index }: { index: number }) {
  if (index === 1) return <Landscape />
  if (index === 2) return <HexagramAtlas />
  if (index === 3) return <TimeDial hour={3} />
  return (
    <svg
      className="ripple-art"
      viewBox="0 0 220 160"
      fill="none"
      aria-hidden="true"
    >
      {[0, 1, 2, 3, 4].map((i) => (
        <ellipse
          key={i}
          cx="110"
          cy="105"
          rx={18 + i * 19}
          ry={5 + i * 8}
          stroke="currentColor"
          strokeWidth=".7"
        />
      ))}
      <path
        d="M110 22v57m-5-48 5-13 5 13"
        stroke="currentColor"
        strokeWidth=".7"
      />
      <circle cx="110" cy="89" r="3" fill="var(--red)" />
    </svg>
  )
}

export default Landscape
