export default function WinterScene() {
  const stars = Array.from({ length: 110 }, (_, i) => ({
    x: (i * 137.51) % 1000,
    y: (i * 73.37) % 390,
    r: 0.5 + (i % 4) * 0.36,
    delay: (i % 9) * 0.7,
  }))

  const windows = Array.from({ length: 28 }, (_, i) => ({
    x: 430 + (i % 7) * 55,
    y: 356 + Math.floor(i / 7) * 48,
    warm: i % 3 !== 0,
  }))

  const village = Array.from({ length: 80 }, (_, i) => ({
    x: (i * 113.7) % 1000,
    y: 320 + ((i * 23.7) % 110),
  }))

  return (
    <svg
      viewBox="0 0 1000 800"
      className="winter-scene"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#071427" />
          <stop offset="55%" stopColor="#214568" />
          <stop offset="100%" stopColor="#101F32" />
        </linearGradient>

        <linearGradient id="building" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#365572" />
          <stop offset="100%" stopColor="#14263D" />
        </linearGradient>

        <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#233B50" />
          <stop offset="100%" stopColor="#081321" />
        </linearGradient>

        <radialGradient id="moonlight">
          <stop stopColor="#B5DFFF" stopOpacity=".24" />
          <stop offset="100%" stopColor="#B5DFFF" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="warmLight">
          <stop stopColor="#FFBD66" stopOpacity=".65" />
          <stop offset="100%" stopColor="#FFBD66" stopOpacity="0" />
        </radialGradient>

        <linearGradient id="lampLight" x1="0" y1="0" x2="0" y2="1">
          <stop stopColor="#FFD88A" stopOpacity=".32" />
          <stop offset="100%" stopColor="#FFD88A" stopOpacity="0" />
        </linearGradient>

        <filter id="soft">
          <feGaussianBlur stdDeviation="14" />
        </filter>

        <filter id="smallGlow">
          <feGaussianBlur stdDeviation="3" />
        </filter>

        <mask id="crescent">
          <rect width="1000" height="800" fill="white" />
          <circle cx="762" cy="106" r="46" fill="black" />
        </mask>

        <g id="pine">
          <path
            d="M0 0 L-24 56 L-12 53 L-32 85 L-17 80
            L-41 115 L41 115 L17 80 L32 85 L12 53 L24 56Z"
            fill="#0A1D2B"
          />
          <rect x="-4" y="110" width="8" height="24" fill="#0A1D2B" />
        </g>

        <g id="lamp">
          <path
            d="M0 0 V-155 Q0-170 15-170 H38"
            fill="none"
            stroke="#10212E"
            strokeWidth="7"
          />

          <path
            d="M25-171 H53 L60-161 H18Z"
            fill="#182B3B"
          />

          <ellipse
            cx="39"
            cy="-159"
            rx="13"
            ry="5"
            fill="#FFE0A0"
          />

          <circle
            cx="39"
            cy="-155"
            r="68"
            fill="url(#warmLight)"
          />

          <path
            d="M27-158 L-60 12 H135 L51-158Z"
            fill="url(#lampLight)"
          />

          <ellipse
            cx="38"
            cy="6"
            rx="82"
            ry="15"
            fill="#FDC477"
            opacity=".12"
            filter="url(#soft)"
          />
        </g>
      </defs>

      <rect width="1000" height="800" fill="url(#nightSky)" />

      {stars.map((star, i) => (
        <circle
          key={i}
          cx={star.x}
          cy={star.y}
          r={star.r}
          fill="#E3F2FF"
          className="winter-star"
          style={{ animationDelay: `${star.delay}s` }}
        />
      ))}

      <circle
        cx="742"
        cy="122"
        r="190"
        fill="url(#moonlight)"
      />

      <circle
        cx="742"
        cy="122"
        r="46"
        fill="#FFF0C6"
        mask="url(#crescent)"
        className="winter-moon"
      />

      <path
        d="M0 370 L120 240 L184 279 L293 162
        L345 219 L411 185 L522 305 L627 203
        L711 298 L825 195 L1000 343 V800 H0Z"
        fill="#365675"
      />

      <path
        d="M190 273 L293 162 L345 219 L314 205
        L298 216 L278 190 L250 231 L230 230Z"
        fill="#B4CCE0"
        opacity=".43"
      />

      <path
        d="M363 209 L411 185 L482 262 L435 231
        L411 212 L393 218Z"
        fill="#C8DBEB"
        opacity=".34"
      />

      <path
        d="M760 255 L825 195 L900 259 L850 230
        L829 239 L811 218Z"
        fill="#BCD4E8"
        opacity=".42"
      />

      <path
        d="M0 400 L93 319 L187 339 L320 257
        L440 357 L535 284 L663 362 L790 270
        L902 329 L1000 254 V800 H0Z"
        fill="#1D3C55"
      />

      <path
        d="M0 450 Q120 340 240 392 T490 360
        T760 380 T1000 348 V800 H0Z"
        fill="#142E43"
      />

      {village.map((light, i) => (
        <rect
          key={i}
          x={light.x}
          y={light.y}
          width={i % 3 === 0 ? 4 : 2}
          height="2.5"
          rx="1"
          fill={i % 4 === 0 ? "#FBAB5A" : "#FFE5A4"}
          opacity=".65"
        />
      ))}

      <g className="winter-fog">
        <ellipse
          cx="465"
          cy="332"
          rx="410"
          ry="25"
          fill="#B3D1E8"
          opacity=".12"
          filter="url(#soft)"
        />

        <ellipse
          cx="730"
          cy="378"
          rx="340"
          ry="22"
          fill="#D4E4F5"
          opacity=".09"
          filter="url(#soft)"
        />
      </g>

      <path
        d="M0 480 Q260 430 480 485 T1000 455 V800 H0Z"
        fill="#0B2232"
      />

      <use href="#pine" transform="translate(160 370) scale(.76)" />
      <use href="#pine" transform="translate(220 344) scale(1.15)" />
      <use href="#pine" transform="translate(275 385) scale(.9)" />
      <use href="#pine" transform="translate(900 326) scale(1.4)" />
      <use href="#pine" transform="translate(960 365) scale(1.05)" />

      <path
        d="M0 560 L1000 530 V800 H0Z"
        fill="url(#road)"
      />

      <path
        d="M570 560 L715 560 L1000 800 H150Z"
        fill="#31495D"
        opacity=".45"
      />

      <path
        d="M570 565 L182 800 M715 565 L992 800"
        stroke="#92B7CD"
        strokeWidth="2"
        opacity=".19"
      />

      <g>
        <rect
          x="393"
          y="305"
          width="427"
          height="265"
          rx="4"
          fill="url(#building)"
        />

        <path
          d="M820 305 L884 337 V570 H820Z"
          fill="#14283B"
        />

        <path
          d="M393 305 L458 276 H812 L884 337
          L820 305Z"
          fill="#42617A"
        />

        <rect
          x="382"
          y="299"
          width="448"
          height="9"
          rx="2"
          fill="#6D8BA1"
        />

        <rect
          x="548"
          y="258"
          width="112"
          height="49"
          fill="#2A455D"
        />

        <rect
          x="596"
          y="264"
          width="13"
          height="34"
          rx="2"
          fill="#FF786E"
        />

        <rect
          x="585"
          y="275"
          width="35"
          height="13"
          rx="2"
          fill="#FF786E"
        />

        <circle
          cx="602"
          cy="281"
          r="35"
          fill="#FF7161"
          opacity=".13"
          filter="url(#soft)"
        />

        <text
          x="609"
          y="335"
          textAnchor="middle"
          fill="#E5F3FF"
          fontSize="12"
          letterSpacing="4"
          fontWeight="600"
        >
          GENERAL HOSPITAL
        </text>

        {windows.map((w, i) => (
          <g key={i}>
            {w.warm && (
              <rect
                x={w.x - 4}
                y={w.y - 4}
                width="38"
                height="30"
                fill="#FFBE70"
                opacity=".2"
                filter="url(#smallGlow)"
              />
            )}

            <rect
              x={w.x}
              y={w.y}
              width="30"
              height="22"
              rx="2"
              fill={w.warm ? "#FFD292" : "#79A4C4"}
              opacity={w.warm ? ".9" : ".42"}
            />

            <path
              d={`M${w.x + 15} ${w.y}v22`}
              stroke="#284256"
              strokeWidth="2"
            />
          </g>
        ))}

        <rect
          x="498"
          y="473"
          width="223"
          height="103"
          fill="#1A3349"
        />

        <rect
          x="533"
          y="505"
          width="150"
          height="70"
          fill="#FFD498"
        />

        <rect
          x="546"
          y="509"
          width="124"
          height="65"
          fill="#BD9671"
        />

        <path
          d="M607 509 V575 M546 531 H670"
          stroke="#475568"
          strokeWidth="4"
        />

        <rect
          x="483"
          y="468"
          width="253"
          height="30"
          rx="3"
          fill="#833D42"
        />

        <text
          x="609"
          y="488"
          textAnchor="middle"
          fill="#FFE8D8"
          fontSize="13"
          fontWeight="700"
          letterSpacing="4"
        >
          EMERGENCY
        </text>

        <path
          d="M500 498 V576 M718 498 V576"
          stroke="#496980"
          strokeWidth="8"
        />

        <path
          d="M480 576 H735 M465 584 H750 M450 592 H765"
          stroke="#557386"
          strokeWidth="5"
        />

        <ellipse
          cx="607"
          cy="575"
          rx="162"
          ry="90"
          fill="url(#warmLight)"
          opacity=".55"
        />

        <path
          d="M549 577 L425 743 H792 L668 577Z"
          fill="#FFCB7D"
          opacity=".065"
        />
      </g>

      <use href="#lamp" transform="translate(339 620)" />
      <use href="#lamp" transform="translate(864 603) scale(.85)" />

      <g transform="translate(355 573)">
        <rect
          x="-16"
          y="62"
          width="180"
          height="10"
          rx="4"
          fill="#714E3F"
        />

        <path
          d="M0 71 V97 M148 71 V97"
          stroke="#1A2936"
          strokeWidth="8"
        />

        <path
          d="M-5 24 H156 M-5 39 H156"
          stroke="#745543"
          strokeWidth="10"
        />

        <g transform="translate(18 0)">
          <circle cx="28" cy="9" r="16" fill="#AF795A" />

          <path
            d="M10 13 Q5-13 28-14 Q49-14 46 14
            L38 6 Q23-3 10 13Z"
            fill="#C17A48"
          />

          <path
            d="M11 23 Q26 14 43 23 L56 66
            L47 84 L8 78 L-3 64Z"
            fill="#B96743"
          />

          <path
            d="M8 24 L44 54 M5 41 L51 72"
            stroke="#E7AB72"
            strokeWidth="4"
            opacity=".7"
          />

          <path
            d="M16 75 L12 97 H27 M40 76 L39 97 H52"
            fill="none"
            stroke="#112335"
            strokeWidth="10"
            strokeLinecap="round"
          />
        </g>

        <g transform="translate(83 13)">
          <circle cx="22" cy="8" r="13" fill="#AF795A" />

          <path
            d="M7 10 Q1-9 22-12 Q42-9 36 12
            Q22 1 7 10Z"
            fill="#C5D7E7"
          />

          <path
            d="M6 20 Q20 13 37 20 L52 62
            L32 72 L2 63 L-3 40Z"
            fill="#507A89"
          />

          <path
            d="M8 22 L38 51 M4 35 L44 65"
            stroke="#8EB1BE"
            strokeWidth="3"
          />

          <path
            d="M9 63 L8 84 H20 M32 65 L30 84 H43"
            fill="none"
            stroke="#112335"
            strokeWidth="9"
            strokeLinecap="round"
          />
        </g>
      </g>

      <g transform="translate(584 575)">
        <circle cx="0" cy="0" r="13" fill="#B78060" />

        <path
          d="M-15 0 Q-13-21 0-19 Q17-19 15 0Z"
          fill="#274C66"
        />

        <path
          d="M-13 15 L13 15 L23 68 H-22Z"
          fill="#32776F"
        />

        <path
          d="M-13 23 L-33 49 M12 22 L30 46"
          stroke="#32776F"
          strokeWidth="12"
          strokeLinecap="round"
        />

        <path
          d="M-10 67 L-16 104 M11 67 L17 104"
          stroke="#102339"
          strokeWidth="12"
          strokeLinecap="round"
        />

        <path
          d="M0 30 V48 M-9 39 H9"
          stroke="#E0F5E8"
          strokeWidth="4"
        />

        <rect
          x="-42"
          y="42"
          width="26"
          height="16"
          rx="5"
          fill="#E3B078"
        />
      </g>

      <g className="winter-fog-secondary">
        <ellipse
          cx="500"
          cy="685"
          rx="530"
          ry="28"
          fill="#AACAE1"
          opacity=".1"
          filter="url(#soft)"
        />
      </g>

      <use href="#pine" transform="translate(952 466) scale(2.1)" />
      <use href="#pine" transform="translate(100 500) scale(1.7)" />

      <path
        d="M0 741 Q180 684 340 746
        T700 752 T1000 711 V800 H0Z"
        fill="#071421"
        opacity=".85"
      />
    </svg>
  )
}