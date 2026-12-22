export function Campus() {
  return (
    <svg className="campus" viewBox="0 0 720 460" fill="none" aria-hidden>
      <circle cx="388" cy="212" r="181" fill="#d0deff" />
      <g stroke="#92afff" strokeWidth="2">
        <path d="M26 136h162m-144-8q8-21 31-16 31-60 73 2 19-3 24 14M578 93h122m-111-7q18-25 31-14 28-43 53 7h14M110 184h153m235-24h161" />
      </g>
      <g stroke="#3865da" strokeWidth="3">
        <path d="M202 59q11-3 17 9 4-10 17-11m-56 29q8-2 13 6 2-6 12-8m298 9q9-3 15 7 6-12 20-11" />
      </g>
      <g
        stroke="#284fc1"
        strokeWidth="2.3"
        strokeLinejoin="round"
        fill="#f5f8ff"
      >
        <path d="M360 78V13l43 10-43 12" fill="#2853e8" />
        <path d="M302 174Q305 86 360 74Q416 86 418 174Z" fill="#789eff" />
        {[24, 42].map((w) => (
          <path
            key={w}
            d={`M${360 - w} 171 Q${360 - w} 90 360 74 Q${360 + w} 90 ${360 + w} 171`}
            fill="none"
          />
        ))}
        <path d="M296 161h128v12H296zM303 173h114v55H303z" />
        {[316, 338, 360, 382, 404].map((x) => (
          <path
            key={x}
            d={`M${x - 5} 204v-17a5 5 0 0 1 10 0v17z`}
            fill="#3b66d5"
          />
        ))}
        <path d="M70 249h580v161H70zM56 249l32-28h544l32 28z" fill="#adc6ff" />
        <path d="M55 249h610v10H55zM61 330h598v8H61zM65 396h590v17H65z" />
        {Array.from({ length: 15 }, (_, n) => 85 + n * 38).map((x) => (
          <g key={x}>
            {[273, 347].map((y) => (
              <g key={y} transform={`translate(${x} ${y})`}>
                <path d="M0 40V10a10 10 0 0 1 20 0v30z" fill="#4673e3" />
                <path d="M10 0v40M0 14h20" stroke="#c4dbff" />
                <path d="M-3 41h26v5H-3z" />
              </g>
            ))}
          </g>
        ))}
        <path d="M238 245h244v167H238z" fill="#517ae2" />
        {[315, 360, 405].map((x) => (
          <path
            key={x}
            d={`M${x - 14} 409v-64a14 14 0 0 1 28 0v64z`}
            fill="#153696"
          />
        ))}
        {[248, 293, 338, 383, 428, 473].map((x) => (
          <g key={x} transform={`translate(${x} 263)`}>
            <path d="M-9 0H9l2 137h-22z" />
            <path d="M4 8v121" stroke="#9bb6ff" strokeWidth="6" />
            <path d="M-15 0h30v11h-30zM-15 132h30v12h-30z" />
          </g>
        ))}
        <path d="M219 249h282v15H219zM207 248l153-66 153 66z" />
        <path d="M253 239l107-46 107 46z" fill="#c6d8ff" />
        <circle cx="360" cy="220" r="14" />
        <path d="M360 210v10l6 4" />
        {[0, 1, 2, 3, 4].map((n) => (
          <rect
            key={n}
            x={222 - n * 11}
            y={407 + n * 9}
            width={276 + 22 * n}
            height="9"
          />
        ))}
        {[0, 1].map((n) => (
          <g key={n} transform={n ? "translate(720) scale(-1 1)" : ""}>
            {[32, 93, 158].map((x, j) => (
              <g
                key={x}
                transform={`translate(${x} 438) scale(${[0.78, 1, 0.63][j]})`}
              >
                <path
                  d="M0-16C-79-12-21-228 0-236C26-218 81-15 0-16Z"
                  fill={j === 1 ? "#3869df" : "#86aaff"}
                />
                <path
                  d="M0 0v-181m0 78l-23-37m23 69l27-45M0-54l-25-39"
                  stroke="#153aaf"
                  fill="none"
                />
              </g>
            ))}
            <path
              d="M1 441v-34q20-32 48-9 20-39 54-2 43-40 62 3 31-4 33 42z"
              fill="#204dc8"
            />
          </g>
        ))}
        <path d="M0 452h720" />
      </g>
    </svg>
  );
}
