import { memo, useId } from "react"

// A shared cut-paper vocabulary: flat mineral pigments, open water and
// engraved contours. Kept as vectors so every layer remains editable.
function EditorialLandscapeDrawing({ className = "" }: { className?: string }) {
  const id = useId().replace(/:/g, "")
  const middle =
    "M124 565C165 498 196 474 225 418L248 367 269 370 290 306 312 315 335 248 352 258 370 216 389 224 410 194 436 224 448 216C474 276 489 288 505 341L536 389 562 445 603 486 662 578Z"
  const front =
    "M305 605Q340 552 369 507L396 460 414 452 431 399 449 409 468 343 489 351 508 291 527 300 543 266Q553 250 566 266L583 279 599 270 614 313 628 320Q647 390 663 425L690 484 725 520 753 601Z"
  return (
    <svg
      className={`editorial-landscape ${className}`}
      viewBox="0 0 760 680"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <clipPath id={`${id}-middle`}>
          <path d={middle} />
        </clipPath>
        <clipPath id={`${id}-front`}>
          <path d={front} />
        </clipPath>
        <pattern
          id={`${id}-paper`}
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M1 1h.7M5 4h.5"
            stroke="#272923"
            strokeOpacity=".13"
            strokeWidth=".6"
          />
        </pattern>
      </defs>
      <path d="M252 48 677 83 652 569 219 548Z" fill="#D5BDA0" opacity=".21" />
      <path
        d="M277 68 693 101 668 562"
        stroke="#B59A6A"
        strokeWidth=".6"
        opacity=".45"
      />
      <circle
        cx="424"
        cy="289"
        r="224"
        stroke="#788477"
        strokeWidth=".7"
        opacity=".4"
      />
      <path
        d="M200 289h448M424 65v448"
        stroke="#788477"
        strokeWidth=".5"
        strokeDasharray="2 6"
        opacity=".3"
      />
      <circle cx="492" cy="154" r="58" fill="#A4473D" />
      <circle
        cx="492"
        cy="154"
        r="65"
        stroke="#A4473D"
        strokeWidth=".5"
        opacity=".4"
      />
      <path
        d="M50 478q44-65 70-138l20 3 25-54 17 6 34-99 18 9 18-35 21 36 15-4 30 63 20-7 32 74 22-4q37 54 54 93l51 72Z"
        fill="#A8B0A0"
        opacity=".57"
      />
      <path
        d="M123 417q35-59 45-106l14-7 22-67 13 11 19-40 9 37 18 11 10 40 29 32M207 266q-4 53-22 94m49-113-9 100"
        stroke="#788477"
        strokeWidth=".9"
        opacity=".6"
      />
      <path d={middle} fill="#788477" />
      <path
        d="M398 204q-27 111-23 174t-29 120L306 565H127q86-97 119-187l40-86 30 11 45-73Z"
        fill="#98A08D"
        opacity=".63"
        clipPath={`url(#${id}-middle)`}
      />
      <g
        clipPath={`url(#${id}-middle)`}
        stroke="#F1EBDD"
        strokeWidth=".85"
        opacity=".35"
      >
        {Array.from({ length: 19 }, (_, i) => (
          <path
            key={i}
            d={`M${230 + i * 8} ${236 + i * 5}q${22 - i * 2} 59-9 113t-26 103q-7 52-47 100`}
          />
        ))}
        <path
          d="m346 259 14 3 9-30m20 3 18-16 24 25M286 331l22-2 16-23m-81 93 29-16 12 9"
          strokeWidth="1.4"
        />
      </g>
      <path d={front} fill="#354E43" />
      <path
        d="M563 260q-7 96-40 150t-32 102l-38 84H327l87-140 29-26 32-83 25 9 39-88Z"
        fill="#4E6656"
        clipPath={`url(#${id}-front)`}
      />
      <g
        clipPath={`url(#${id}-front)`}
        stroke="#C7CFB8"
        strokeWidth=".8"
        opacity=".4"
      >
        {Array.from({ length: 18 }, (_, i) => (
          <path
            key={i}
            d={`M${454 + i * 9} ${308 + i * 3}q${35 - i} 58 5 126t-26 108q-1 25-20 44`}
          />
        ))}
        <path
          d="m543 294 10-17 15 13 15-3m-71 52 16-10 20 9m-77 61 26-15 16 6m-48 58 11-20 28 5m93-92-12 20 15 10m-9 53-7 30 18 20"
          strokeWidth="1.3"
        />
      </g>
      <path
        d="M35 487q122-34 247-3t264-8q124-40 214 5v20q-112-27-216 7t-265 3Q144 479 35 513Z"
        fill="#F1EBDD"
      />
      <path d="M0 583q134-30 261-11t250-7q133-22 249 4v111H0Z" fill="#F1EBDD" />
      <path
        d="M71 565q124-25 207-4m21-24q134-18 232 0m-153 44q128-24 234-9M134 613q119-20 222-2m74-2q109-23 205-7"
        stroke="#788477"
        strokeWidth=".85"
        opacity=".65"
      />
      <path d="M54 623q43-59 99-64l38 14 23-3 49 53Z" fill="#D5BDA0" />
      <path
        d="M54 623q43-59 99-64l38 14 23-3 49 53M113 610l35-39 30 12m-48 17 15-12"
        stroke="#71675C"
        strokeWidth=".8"
      />
      <g stroke="#354E43" strokeLinecap="round">
        <path
          d="M151 581q17-44 5-80l-11-43m17 81 34-32m-38 11-37-27m34 9 19-35"
          strokeWidth="3"
        />
        <path
          d="m153 578 8-40-3-29m3 27 34-27m-39 7-34-23"
          stroke="#F1EBDD"
          strokeWidth=".7"
        />
      </g>
      {[
        [139, 455, 29],
        [174, 463, 25],
        [119, 489, 31],
        [196, 506, 30],
      ].map(([x, y, width], i) => (
        <g key={i}>
          <path
            d={`M${x - width} ${y}q2-11 13-8 5-13 15-7 10-9 17 2 13-2 15 12-31 8-60 1Z`}
            fill="#354E43"
          />
          {Array.from({ length: 11 }, (_, j) => (
            <path
              key={j}
              d={`M${x - width + 8 + j * 4} ${y - 2}l${(j % 3) - 1} ${-5 - (j % 4)}`}
              stroke="#C7CFB8"
              strokeWidth=".5"
            />
          ))}
        </g>
      ))}
      <g fill="#354E43">
        <path d="M392 574q18 6 39-1l-7 7h-25Z" />
        <circle cx="410" cy="564" r="2" />
      </g>
      <path d="m410 566-2 7m1-4 18-12" stroke="#354E43" strokeWidth="1" />
      <path
        d="M297 189q8-7 15-1 7-8 15-3m-45 25q6-5 11-1 5-6 12-2"
        stroke="#354E43"
        strokeWidth="1"
      />
      <path d="M252 48 677 83 652 569 219 548Z" fill={`url(#${id}-paper)`} />
      <path
        d="M85 639h63m-32-4v9m487-519h26m-13-13v26"
        stroke="#A4473D"
        strokeWidth=".7"
      />
    </svg>
  )
}
export const EditorialLandscape = memo(EditorialLandscapeDrawing)

export const LUO_SHU = [
  [4, 9, 2],
  [3, 5, 7],
  [8, 1, 6],
] as const
export function LuoShu() {
  return (
    <svg
      className="luo-shu"
      viewBox="0 0 240 240"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M45 45h150v150H45Zm0 0 150 150m0-150L45 195M120 27v186M27 120h186"
        stroke="currentColor"
        strokeWidth=".5"
        opacity=".35"
      />
      {LUO_SHU.flatMap((row, r) =>
        row.map((value, c) => (
          <g key={`${r}-${c}`} data-value={value}>
            {Array.from({ length: value }, (_, index) => {
              const isCenter = value % 2 === 1 && index === value - 1
              const count = value % 2 === 1 ? value - 1 : value
              const angle =
                (index * Math.PI * 2) / Math.max(count, 1) - Math.PI / 2
              return (
                <circle
                  key={index}
                  cx={45 + c * 75 + (isCenter ? 0 : Math.cos(angle) * 16)}
                  cy={45 + r * 75 + (isCenter ? 0 : Math.sin(angle) * 16)}
                  r="3.2"
                  fill={value % 2 ? "var(--paper)" : "currentColor"}
                  stroke="currentColor"
                  strokeWidth=".9"
                />
              )
            })}
          </g>
        )),
      )}
    </svg>
  )
}

export function Trigram({ type }: { type: "wind" | "mountain" }) {
  // Bottom-up: 巽 ☴ = 阴阳阳; 艮 ☶ = 阴阴阳.
  const lines = type === "wind" ? [false, true, true] : [false, false, true]
  return (
    <svg
      className="trigram-symbol"
      viewBox="0 0 44 32"
      role="img"
      aria-label={type === "wind" ? "巽卦，风" : "艮卦，山"}
    >
      {[...lines].reverse().map((yang, row) => (
        <path
          key={row}
          d={yang ? `M2 ${5 + row * 11}h40` : `M2 ${5 + row * 11}h15m10 0h15`}
          stroke="currentColor"
          strokeWidth="5"
        />
      ))}
    </svg>
  )
}

export default EditorialLandscape
