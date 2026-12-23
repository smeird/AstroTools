import styles from "./calculator-line-diagram.module.css";

function Star({ x, y }: { x: number; y: number }) {
  return (
    <path
      className={styles.dot}
      transform={`translate(${x} ${y})`}
      d="M0 -9 Q1 -1 8 0 Q1 1 0 9 Q-1 1 -8 0 Q-1 -1 0 -9Z"
    />
  );
}

function StarField() {
  return (
    <g opacity=".72">
      <path
        className={styles.star}
        d="M9 32h2v2H9z M33 12h2v2h-2z M54 61h2v2h-2z M65 7h2v2h-2z M111 45h2v2h-2z M137 18h2v2h-2z M143 81h2v2h-2z M18 83h2v2h-2z M90 82h2v2h-2z M121 70h2v2h-2z M75 44h2v2h-2z M45 91h2v2h-2z"
      />
      <circle className={styles.star} cx="24" cy="54" r="2" />
      <circle className={styles.star} cx="49" cy="27" r="1.6" />
      <circle className={styles.star} cx="96" cy="16" r="1.8" />
      <circle className={styles.star} cx="132" cy="58" r="2.2" />
      <circle className={styles.star} cx="80" cy="69" r="1.5" />
    </g>
  );
}

export function PolarAlignment() {
  return (
    <>
      <g transform="translate(143 100)">
        <circle className={styles.structure} r="63" />
        <circle className={styles.paper} r="56" />
        {Array.from({ length: 12 }, (_, index) => (
          <path
            key={index}
            className={styles.line}
            transform={`rotate(${index * 30})`}
            d="M0 -61V-53"
          />
        ))}
        <circle className={styles.thin} r="36" />
        <path className={styles.teal} d="M-55 0H-7 M7 0H55 M0 -55V-7 M0 7V55" />
        <circle className={styles.optic} r="4" />
        <path className={styles.trace} d="M5 -5L23 -23" />
        <circle className={styles.emphasis} cx="28" cy="-28" r="7" />
        <circle className={styles.dot} cx="28" cy="-28" r="2" />
      </g>
      <path className={styles.line} d="M136 107L76 167 M178 65L211 32" />
      <text x="78" y="183">
        Mount axis
      </text>
      <text className={styles.accent} x="219" y="26">
        Celestial pole
      </text>

      <path className={styles.trace} d="M237 100H279 M271 94L279 100L271 106" />
      <path
        className={styles.thin}
        d="M330 55H588 M330 145H588 M390 42V155 M450 42V155 M510 42V155 M570 42V155"
      />
      <path
        className={styles.line}
        d="M330 42V155H598 M592 150L598 155L592 160"
      />
      <path className={styles.guide} d="M330 100H588" />
      <text x="312" y="60">
        +
      </text>
      <text x="312" y="105">
        0
      </text>
      <text x="312" y="150">
        −
      </text>
      <path className={styles.beam} d="M330 100L570 52V100Z" />
      <path className={styles.trace} d="M330 100L570 52" />
      {[0, 1, 2, 3, 4].map((i) => (
        <circle
          key={i}
          className={styles.dot}
          cx={330 + i * 60}
          cy={100 - i * 12}
          r="3.8"
        />
      ))}
      <text className={styles.accent} x="460" y="26">
        Declination drift
      </text>
      <text x="460" y="183">
        Elapsed time
      </text>
    </>
  );
}

export function MosaicPlanning() {
  return (
    <>
      <g transform="translate(91 50)">
        <StarField />
      </g>
      <g transform="translate(396 148) rotate(180)">
        <StarField />
      </g>
      <g transform="translate(550 50) scale(-1 1)">
        <StarField />
      </g>
      <g transform="translate(320 99) rotate(-9)">
        <ellipse className={styles.thin} rx="155" ry="33" />
        <ellipse className={styles.glass} rx="109" ry="23" />
        <path
          className={styles.line}
          d="M-139 6C-122 -28 -14 -35 31 -18S11 7 0 0 M139 -6C122 28 14 35 -31 18S-11 -7 0 0"
        />
        <ellipse className={styles.optic} rx="38" ry="10" />
        <ellipse className={styles.star} rx="16" ry="4" />
      </g>
      {[38, 94].flatMap((y) =>
        [92, 234, 376].map((x) => (
          <rect
            key={`${x}-${y}`}
            className={styles.teal}
            x={x}
            y={y}
            width="172"
            height="68"
            rx="2"
          />
        )),
      )}
      <rect
        className={styles.glass}
        x="92"
        y="38"
        width="172"
        height="68"
        rx="2"
      />
      <rect
        className={styles.emphasis}
        x="376"
        y="38"
        width="30"
        height="124"
      />
      <path
        className={styles.trace}
        d="M376 32V28H406V32 M406 28H429L439 21H450"
      />
      <text x="178" y="26">
        One panel
      </text>
      <text x="493" y="26" className={styles.accent}>
        Overlap
      </text>
      <path className={styles.line} d="M92 170V178H249 M391 178H548V170" />
      <text x="320" y="183">
        Total coverage
      </text>
    </>
  );
}

export function PlateSolvingScale() {
  return (
    <>
      <rect
        className={styles.structure}
        x="40"
        y="37"
        width="218"
        height="126"
        rx="5"
      />
      <rect
        className={styles.paper}
        x="47"
        y="44"
        width="204"
        height="112"
        rx="2"
      />
      <g transform="translate(49 47) scale(1.3 1.08)">
        <StarField />
      </g>
      <path className={styles.teal} d="M84 115L125 70L216 83L169 134Z" />
      {[
        [84, 115],
        [125, 70],
        [216, 83],
        [169, 134],
      ].map(([x, y]) => (
        <g key={x}>
          <circle className={styles.emphasis} cx={x} cy={y} r="9" />
          <circle className={styles.dot} cx={x} cy={y} r="3" />
        </g>
      ))}
      <text x="149" y="26">
        Sensor field
      </text>
      <text className={styles.accent} x="149" y="183">
        Matched stars
      </text>
      <path className={styles.trace} d="M278 100H314 M306 94L314 100L306 106" />

      <text x="471" y="26">
        Image scale (″/px)
      </text>
      <text className={styles.accent} x="471" y="64">
        Predicted
      </text>
      <rect
        className={styles.emphasis}
        x="391"
        y="87"
        width="160"
        height="26"
      />
      <path className={styles.line} d="M343 100H599" />
      {Array.from({ length: 17 }, (_, i) => (
        <path
          className={styles.line}
          key={i}
          d={`M${343 + i * 16} 100v${i % 2 === 0 ? 10 : 6}`}
        />
      ))}
      <path className={styles.teal} d="M391 79V121 M551 79V121" />
      <path className={styles.trace} d="M471 73V127" />
      <circle className={styles.dot} cx="471" cy="100" r="5" />
      <text x="391" y="141">
        Min
      </text>
      <text x="551" y="141">
        Max
      </text>
      <path className={styles.trace} d="M391 151V159H551V151" />
      <text className={styles.accent} x="471" y="183">
        Search interval
      </text>
    </>
  );
}

export function ImagingWindow() {
  return (
    <>
      <rect className={styles.glass} x="136" y="36" width="368" height="108" />
      <g transform="translate(153 39) scale(1 .7)">
        <StarField />
      </g>
      <g transform="translate(488 106) scale(-1 -.7)">
        <StarField />
      </g>
      <path className={styles.line} d="M44 144H596 M588 138L596 144L588 150" />
      <path className={styles.guide} d="M44 72H596" />
      <path className={styles.teal} d="M64 144Q320 -48 576 144" />
      {/* This section of the altitude curve crosses the limit at ¼ and ¾ of its span. */}
      <path className={styles.beam} d="M192 72Q320 24 448 72V144H192Z" />
      <path
        className={styles.trace}
        d="M192 72Q320 24 448 72 M192 72V144 M448 72V144"
      />
      <Star x={320} y={48} />
      <circle className={styles.dot} cx="192" cy="72" r="3.5" />
      <circle className={styles.dot} cx="448" cy="72" r="3.5" />
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={i}
          className={styles.emphasis}
          x={195 + 32 * i}
          y="117"
          width="26"
          height="17"
          rx="2"
        />
      ))}
      <path className={styles.trace} d="M192 152V159H448V152" />
      <text x="320" y="26">
        Astronomical darkness
      </text>
      <text x="78" y="60">
        Altitude limit
      </text>
      <text x="78" y="183">
        Dusk
      </text>
      <text className={styles.accent} x="320" y="183">
        Usable exposures
      </text>
      <text x="562" y="183">
        Dawn
      </text>
    </>
  );
}

export function AtmosphericExtinction() {
  return (
    <>
      <path
        className={styles.glass}
        d="M30 93Q320 18 610 93V165Q320 90 30 165Z"
      />
      <path
        className={styles.thin}
        d="M30 110Q320 35 610 110 M30 148Q320 73 610 148"
      />
      <path
        className={styles.structure}
        d="M30 165Q320 90 610 165Q320 116 30 165Z"
      />
      <path
        className={styles.beam}
        d="M46 46L320 112L46 58Z M365 29L320 112L377 37Z"
      />
      <path
        className={styles.trace}
        d="M46 52L320 112L371 33 M198 80L205 87L196 90 M338 76L339 84L347 82"
      />
      <Star x={46} y={52} />
      <Star x={371} y={33} />
      <path
        className={styles.structure}
        d="M301 128V118H339V128Z M304 118A16 16 0 0 1 336 118Z"
      />
      <path
        className={styles.optic}
        d="M316 118Q316 108 321 102L326 103Q321 109 321 118Z"
      />
      <path className={styles.line} d="M320 143V165" />
      <text x="111" y="26">
        Low target
      </text>
      <text x="450" y="26">
        High target
      </text>
      <text x="320" y="183">
        Observer
      </text>
      <text className={styles.accent} x="145" y="110">
        Longer path
      </text>
      <text className={styles.accent} x="482" y="108">
        Shorter path
      </text>
    </>
  );
}

function SampleGrid({ cells }: { cells: number }) {
  const pitch = 120 / cells;
  return (
    <>
      <rect className={styles.paper} width="120" height="120" />
      {Array.from({ length: cells - 1 }, (_, i) => {
        const offset = pitch * (i + 1);
        return (
          <path
            className={styles.thin}
            key={i}
            d={`M${offset} 0V120M0 ${offset}H120`}
          />
        );
      })}
    </>
  );
}

export function DrizzlePlanner() {
  return (
    <>
      <g transform="translate(51 40)">
        <SampleGrid cells={4} />
        <rect
          className={styles.emphasis}
          x="60"
          y="30"
          width="30"
          height="30"
        />
        <circle className={styles.dot} cx="75" cy="45" r="4" />
      </g>
      <path className={styles.guide} d="M141 70L260 40 M141 100L260 160" />
      <rect className={styles.glass} x="260" y="40" width="120" height="120" />
      <path
        className={styles.trace}
        d="M290 70H350V130H290 M314 65L320 70L314 75 M345 94L350 100L355 94 M326 125L320 130L326 135"
      />
      <path className={styles.trace} d="M410 100H459 M451 94L459 100L451 106" />
      <g transform="translate(489 40)">
        <SampleGrid cells={8} />
        <rect className={styles.glass} x="60" y="30" width="30" height="30" />
      </g>
      {[0, 1].flatMap((i) =>
        [0, 1].map((j) => (
          <g key={`${i}-${j}`}>
            <circle
              className={styles.dot}
              cx={290 + 60 * i}
              cy={70 + 60 * j}
              r="5"
            />
            <circle
              className={styles.dot}
              cx={556.5 + 15 * i}
              cy={77.5 + 15 * j}
              r="3.5"
            />
          </g>
        )),
      )}
      <text x="111" y="26">
        Native grid
      </text>
      <text x="320" y="26">
        Half-pixel dithers
      </text>
      <text x="549" y="26">
        2× drizzle
      </text>
      <text x="111" y="183">
        One pixel
      </text>
      <text className={styles.accent} x="320" y="183">
        Four positions
      </text>
      <text x="549" y="183">
        Finer grid
      </text>
    </>
  );
}

export function FieldRotation() {
  const stars = [
    [-179, -26],
    [-133, -43],
    [-121, 11],
    [-88, -33],
    [-36, 37],
    [-18, -26],
    [41, -27],
    [62, 43],
    [104, -12],
    [131, 35],
    [185, 47],
  ] as const;
  // Rotate each star by the same angle around the centre of the sensor.
  const sweep = (-16 * Math.PI) / 180;
  function trail(x: number, y: number) {
    const radius = Math.hypot(x, y);
    const endX = x * Math.cos(sweep) - y * Math.sin(sweep);
    const endY = x * Math.sin(sweep) + y * Math.cos(sweep);
    return `M${x} ${y} A${radius} ${radius} 0 0 0 ${endX} ${endY}`;
  }
  return (
    <>
      <rect
        className={styles.structure}
        x="100"
        y="34"
        width="440"
        height="132"
        rx="5"
      />
      <rect
        className={styles.paper}
        x="107"
        y="41"
        width="426"
        height="118"
        rx="2"
      />
      <g transform="translate(320 100)">
        <path className={styles.guide} d="M-202 0H202 M0 -55V55" />
        <path className={styles.teal} d="M-55 0H175 M-52.9 15.2L168.2 -48.2" />
        <circle className={styles.optic} r="5" />
        {stars.map(([x, y]) => (
          <g key={x}>
            <path className={styles.line} d={trail(x, y)} />
            <circle className={styles.star} cx={x} cy={y} r="2" />
          </g>
        ))}
        <path
          className={styles.trace}
          d={`${trail(-55, 0)} ${trail(175, 0)}`}
        />
        <circle className={styles.dot} cx="-55" r="3.5" />
        <circle className={styles.dot} cx="175" r="3.5" />
      </g>
      <path className={styles.line} d="M260 116L211 168 M494 68L556 35" />
      <text x="320" y="26">
        Field centre
      </text>
      <text className={styles.accent} x="190" y="183">
        Short trail
      </text>
      <text className={styles.accent} x="564" y="26">
        Long trail
      </text>
    </>
  );
}
