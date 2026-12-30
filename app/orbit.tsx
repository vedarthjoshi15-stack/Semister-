export function Orbit() {
  return (
    <svg className="orbit" viewBox="0 0 600 500" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="planet" x1=".18" x2=".86" y2=".94">
          <stop stopColor="#9887ff" />
          <stop offset="1" stopColor="#4d3fc9" />
        </linearGradient>
        <linearGradient id="paper">
          <stop stopColor="#faffff" />
          <stop offset=".9" stopColor="#deddfc" />
          <stop offset="1" stopColor="#beb8f0" />
        </linearGradient>
        <linearGradient id="cover" x2=".2" y2="1">
          <stop stopColor="#8effde" />
          <stop offset="1" stopColor="#3abda9" />
        </linearGradient>
        <pattern id="dots" width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.4" fill="#fff" opacity=".2" />
        </pattern>
        <path id="star" d="M0-18Q2-2 16 0Q2 2 0 18Q-2 2-16 0Q-2-2 0-18Z" />
      </defs>
      <circle cx="310" cy="255" r="193" fill="url(#planet)" />
      <circle cx="310" cy="255" r="193" fill="url(#dots)" />
      <g transform="rotate(-24 310 255)" stroke="#cac4ff" opacity=".58">
        <ellipse
          cx="310"
          cy="255"
          rx="296"
          ry="117"
          strokeDasharray="5 8"
          className="dash"
        />
        <ellipse cx="310" cy="255" rx="271" ry="158" />
      </g>
      <g className="twinkle" fill="#ffda88">
        <use href="#star" x="120" y="108" />
        <use href="#star" x="496" y="327" />
        <use href="#star" x="174" y="424" />
      </g>
      <g fill="#acffe6">
        <use href="#star" x="364" y="46" />
        <circle cx="531" cy="217" r="6" />
        <circle cx="71" cy="317" r="4" />
      </g>
      <g className="float-clock">
        <circle cx="453" cy="114" r="62" fill="#382d83" />
        <circle cx="448" cy="109" r="61" fill="#ffc568" />
        <circle cx="448" cy="109" r="48" fill="#fff7e4" />
        {Array.from({ length: 12 }, (_, i) => (
          <path
            key={i}
            d="M448 68v5"
            stroke="#b67940"
            strokeWidth="3"
            strokeLinecap="round"
            transform={"rotate(" + i * 30 + " 448 109)"}
          />
        ))}
        <path
          d="M448 109l-17-15"
          stroke="#302659"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          className="minute"
          d="M448 109V77"
          stroke="#6351cf"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <circle cx="448" cy="109" r="5" fill="#362885" />
      </g>
      <g className="sheet">
        <g transform="rotate(-12 272 198)">
          <rect
            x="178"
            y="86"
            width="198"
            height="220"
            rx="18"
            fill="#302373"
          />
          <rect x="172" y="80" width="198" height="220" rx="18" fill="#fff" />
          <path d="M172 98q0-18 18-18h162q18 0 18 18v31H172Z" fill="#ff997e" />
          {[205, 248, 291, 334].map((x) => (
            <rect
              key={x}
              x={x}
              y="66"
              width="11"
              height="33"
              rx="5"
              fill="#3d327c"
            />
          ))}
          {[0, 1, 2].map((y) => (
            <g key={y} transform={"translate(0 " + y * 37 + ")"}>
              <rect
                x="194"
                y="148"
                width="22"
                height="22"
                rx="7"
                fill={y === 2 ? "#e5e1fa" : "#5ee4bc"}
              />
              <path
                d="M231 154h107m-107 10h68"
                stroke="#c7c1eb"
                strokeWidth="6"
                strokeLinecap="round"
              />
              {y !== 2 && (
                <path
                  d="m199 159 5 5 9-10"
                  stroke="#154d54"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              )}
            </g>
          ))}
        </g>
      </g>
      <g className="levitate">
        <path
          d="M96 292Q202 270 305 326Q394 255 510 273L489 382Q398 377 314 437L282 438Q201 392 117 404Z"
          fill="#272059"
        />
        <path
          d="M96 281Q202 259 305 315Q394 244 510 262L489 371Q398 366 314 426L282 427Q201 381 117 393Z"
          fill="url(#cover)"
        />
        <path
          d="M115 275 133 372Q218 364 299 411L299 309Q204 254 115 275"
          fill="#bcb4ea"
        />
        <path d="M299 411Q397 348 474 354L491 256 299 309Z" fill="#c8c3f1" />
        <path
          d="M299 398Q226 339 134 355L122 244Q217 226 299 292Z"
          fill="url(#paper)"
        />
        <path
          d="M299 398Q374 331 468 338L483 226Q380 219 299 292Z"
          fill="#fff"
        />
        <path d="M299 292v105" stroke="#a79fdd" strokeWidth="4" />
        <g stroke="#b3afe2" strokeWidth="5" strokeLinecap="round">
          {[0, 17, 34, 51].map((y) => (
            <path
              key={y}
              transform={"translate(0 " + y + ")"}
              d="M158 273q53-4 107 30m73-5q49-36 110-39"
            />
          ))}
        </g>
        <path d="M392 333q17-6 33-8l-7 68-16-11-20 17Z" fill="#ff996f" />
      </g>
      <g className="glide">
        <path d="m42 198 110-48-32 79-32-29Z" fill="#8af8d8" />
        <path d="m88 200 64-50-49 58-9 22Z" fill="#3b9f9f" />
        <path d="m94 230 9-22 8 8Z" fill="#e0fff8" />
      </g>
    </svg>
  );
}
