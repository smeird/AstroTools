import styles from "./calculator-line-diagram.module.css";

function Flow({ x, y, length }: { x: number; y: number; length: number }) {
  return (
    <path
      className={styles.trace}
      d={`M${x} ${y} h${length} m-7 -5 7 5 -7 5`}
    />
  );
}

// Each sub contains the same sky, but a different pattern of noise.
function Frame({
  x,
  y,
  noise = 0,
  bias = false,
}: {
  x: number;
  y: number;
  noise?: number;
  bias?: boolean;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect className={styles.structure} width="120" height="84" rx="5" />
      <rect
        className={styles.paper}
        x="6"
        y="6"
        width="108"
        height="72"
        rx="2"
      />
      {bias ? (
        <path
          className={styles.teal}
          opacity={noise ? 0.5 : 1}
          d="M18 9v66 M31 9v66 M34 9v66 M59 9v66 M77 9v66 M79 9v66 M94 9v66 M105 9v66"
        />
      ) : (
        <g opacity={noise ? 0.6 : 1}>
          <path
            className={styles.line}
            strokeDasharray="0.5 32"
            strokeWidth="2.6"
            d="M16 15l73 47 10 -45 -80 40 22 -44 25 52 38 -25"
          />
          <g transform="rotate(-25 60 42)">
            <ellipse className={styles.beam} cx="60" cy="42" rx="40" ry="12" />
            <ellipse className={styles.glass} cx="60" cy="42" rx="27" ry="8" />
            <path
              className={styles.trace}
              d="M60 42c4 -9 34 -2 17 5 -12 6 -40 3 -52 -3 M60 42c-4 9 -34 2 -17 -5 12 -6 40 -3 52 3"
            />
            <ellipse className={styles.star} cx="60" cy="42" rx="6" ry="3" />
          </g>
          <path
            className={styles.star}
            d="M27 19l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2Z M94 50l1 5 5 1 -5 1 -1 5 -1 -5 -5 -1 5 -1Z"
          />
        </g>
      )}
      {noise > 0 && (
        <path
          className={styles.thin}
          strokeDasharray="1 6 1 15 1 4 1 24 1 10"
          strokeDashoffset={noise * 13}
          strokeWidth="2"
          d="M11 13h98v6H11v6h98v6H11v6h98v6H11v6h98v6H11v6h98v6H11v6h98"
        />
      )}
    </g>
  );
}

function CombineFrames({ bias }: { bias: boolean }) {
  return (
    <>
      <text x="180" y="25">
        {bias ? "Bias frames" : "Aligned exposures"}
      </text>
      {[0, 1, 2].map((i) => (
        <Frame
          key={i}
          x={42 + i * 78}
          y={44 + i * 13}
          bias={bias}
          noise={i + 1}
        />
      ))}
      <Flow x={340} y={99} length={91} />
      <text className={styles.small} x="386" y="84">
        {bias ? "Average" : "Stack"}
      </text>
      <text x="526" y="25" className={styles.accent}>
        {bias ? "Master bias" : "Combined image"}
      </text>
      <Frame x={466} y={57} bias={bias} />
      <path
        className={styles.teal}
        d="M459 63V50h13 M580 50h13v13 M459 135v13h13 M580 148h13v-13"
      />
      <text x="180" y="183">
        {bias ? "Fixed pattern + random noise" : "Same field, different noise"}
      </text>
      <text x="526" y="183">
        {bias ? "Fixed pattern retained" : "Faint detail emerges"}
      </text>
    </>
  );
}

export function ExposureSnr() {
  return <CombineFrames bias={false} />;
}

export function CalibrationFrames() {
  return <CombineFrames bias />;
}

export function StorageVolume() {
  return (
    <>
      <text x="102" y="25">
        Camera sensor
      </text>
      <g transform="translate(37 53)">
        <rect className={styles.structure} width="130" height="92" rx="8" />
        <rect
          className={styles.optic}
          x="15"
          y="11"
          width="100"
          height="70"
          rx="2"
        />
        <path
          className={styles.thin}
          d="M25 11v70 M35 11v70 M45 11v70 M55 11v70 M65 11v70 M75 11v70 M85 11v70 M95 11v70 M105 11v70 M15 21h100 M15 31h100 M15 41h100 M15 51h100 M15 61h100 M15 71h100"
        />
        <path
          className={styles.trace}
          strokeDasharray="1 6"
          strokeWidth="4"
          d="M6 18v56 M124 18v56"
        />
        <rect
          className={styles.emphasis}
          x="55"
          y="31"
          width="10"
          height="10"
        />
      </g>
      <Flow x={185} y={99} length={42} />
      <text x="319" y="25">
        Image files
      </text>
      <rect
        className={styles.structure}
        x="245"
        y="44"
        width="120"
        height="84"
        rx="4"
      />
      <rect
        className={styles.structure}
        x="256"
        y="54"
        width="120"
        height="84"
        rx="4"
      />
      <Frame x={267} y={64} />
      <Flow x={405} y={99} length={42} />
      <text x="536" y="25">
        Session storage
      </text>
      <path
        className={styles.structure}
        d="M469 73l18 -22h101l17 22v59l-9 10H478l-9 -10Z"
      />
      <rect
        className={styles.paper}
        x="469"
        y="73"
        width="136"
        height="59"
        rx="6"
      />
      <path
        className={styles.line}
        d="M485 61h104 M482 67h111 M485 99h102 M485 108h102 M485 117h102"
      />
      <path className={styles.teal} d="M485 87h54" />
      <circle className={styles.dot} cx="584" cy="87" r="3" />
      <text x="102" y="182">
        Pixels × bit depth
      </text>
      <text x="319" y="182">
        Lights + calibration
      </text>
      <text className={styles.accent} x="536" y="182">
        Total size in GiB
      </text>
    </>
  );
}

export function IntegrationPlanner() {
  return (
    <>
      <text x="320" y="24">
        Capture sequence
      </text>
      {Array.from({ length: 8 }, (_, i) => {
        const rejected = i === 2 || i === 6;
        return (
          <g key={i} transform={`translate(${46 + i * 70} 40)`}>
            <rect
              className={rejected ? styles.guide : styles.glass}
              width="58"
              height="42"
              rx="3"
            />
            {rejected ? (
              <path className={styles.line} d="M16 10l26 22 M16 32l26 -22" />
            ) : (
              <>
                <path
                  className={styles.star}
                  d="M21 8l2 8 8 2 -8 2 -2 8 -2 -8 -8 -2 8 -2Z M40 22l1.5 4 4 1.5 -4 1.5 -1.5 4 -1.5 -4 -4 -1.5 4 -1.5Z"
                />
                <path
                  className={styles.thin}
                  d="M10 33h1 M35 11h1 M48 17h1 M30 29h1"
                />
              </>
            )}
            {!rejected && (
              <path
                className={styles.trace}
                d={`M29 49l${(i < 2 ? 1 : i < 6 ? 0 : -1) * 70} 29`}
              />
            )}
          </g>
        );
      })}
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect
          key={i}
          className={styles.emphasis}
          x={116 + i * 70}
          y="121"
          width="58"
          height="23"
          rx="3"
        />
      ))}
      <path className={styles.line} d="M116 152v6h408v-6 M320 158v7" />
      <text x="320" y="184" className={styles.accent}>
        Total integration from six accepted frames
      </text>
    </>
  );
}

export function FilterExposurePlanner() {
  return (
    <>
      <text x="117" y="24">
        Filter wheel
      </text>
      <circle className={styles.structure} cx="117" cy="103" r="65" />
      <circle className={styles.line} cx="117" cy="103" r="59" />
      <circle className={styles.paper} cx="117" cy="103" r="9" />
      <path
        className={styles.thin}
        d="M113 103h8 M117 99v8 M117 47v7 M68 130l6 -3 M166 130l-6 -3"
      />
      {[
        [117, 68],
        [86, 121],
        [148, 121],
      ].map(([x, y], i) => (
        <g key={i}>
          <circle className={styles.optic} cx={x} cy={y} r="21" />
          <text className={styles.label} x={x} y={Number(y) + 5}>
            {i + 1}
          </text>
        </g>
      ))}
      <Flow x={205} y={103} length={51} />
      <text x="445" y="24">
        Time per channel
      </text>
      {[168, 272, 216].map((width, i) => (
        <g key={i} transform={`translate(309 ${44 + i * 38})`}>
          <text x="-20" y="18">
            {i + 1}
          </text>
          <rect className={styles.glass} width={width} height="25" rx="3" />
          <path
            className={styles.teal}
            strokeDasharray="1 11"
            d={`M12 19h${width - 20}`}
          />
          <path className={styles.trace} d={`M${width} 1v23`} />
        </g>
      ))}
      <path className={styles.line} d="M309 153v6h272v-6 M445 159v7" />
      <text x="445" y="184" className={styles.accent}>
        Lower transmission needs more time
      </text>
    </>
  );
}

// One time axis links the three examples to the minimum and maximum exposure.
function ExposureRange({ guiding }: { guiding: boolean }) {
  const states = guiding
    ? ["Too little signal", "Measurable star", "Mount drift"]
    : ["Read noise dominates", "Faint detail visible", "Clipped highlights"];
  return (
    <>
      {states.map((label, i) => (
        <g key={label} transform={`translate(${110 + i * 210} 73)`}>
          <text className={i === 1 ? styles.accent : styles.label} y="-47">
            {label}
          </text>
          <rect
            className={styles.structure}
            x="-61"
            y="-32"
            width="122"
            height="64"
            rx="6"
          />
          <rect
            className={styles.paper}
            x="-55"
            y="-26"
            width="110"
            height="52"
            rx="2"
          />
          {guiding ? (
            <>
              <path className={styles.guide} d="M-45 0h90 M0 -22v44" />
              <circle className={styles.teal} r="16" />
              {i === 2 ? (
                <>
                  <path
                    className={styles.trace}
                    strokeWidth="6"
                    opacity=".65"
                    d="M0 0l31 -11"
                  />
                  <circle className={styles.dot} cx="31" cy="-11" r="4" />
                </>
              ) : (
                <circle
                  className={styles.dot}
                  r={i === 0 ? 2 : 5}
                  opacity={i === 0 ? 0.45 : 1}
                />
              )}
            </>
          ) : (
            <>
              <path
                className={styles.thin}
                strokeDasharray="1 6 1 14 1 11"
                opacity={i === 0 ? 1 : 0.4}
                d="M-50 -20H50v7H-50v7H50v7H-50v7H50v7H-50v6H50"
              />
              <g opacity={i === 0 ? 0.28 : 1}>
                <circle
                  className={styles.dot}
                  cx="-15"
                  cy="3"
                  r={i === 2 ? 15 : 4}
                />
                <path className={styles.trace} d="M-15 -14v34 M-32 3h34" />
                <circle
                  className={styles.star}
                  cx="20"
                  cy="-9"
                  r={i === 2 ? 7 : 2.5}
                />
                <circle className={styles.star} cx="35" cy="13" r="1.6" />
                <circle className={styles.star} cx="-35" cy="-15" r="1.4" />
                <ellipse
                  className={styles.glass}
                  transform="rotate(-19 18 10)"
                  cx="18"
                  cy="10"
                  rx="12"
                  ry="4"
                />
              </g>
            </>
          )}
        </g>
      ))}
      <path className={styles.line} d="M36 133H604l-7 -5 M604 133l-7 5" />
      <path
        className={styles.thin}
        strokeDasharray="1 13"
        d="M40 134H590"
        strokeWidth="6"
      />
      <rect
        className={styles.glass}
        x="215"
        y="122"
        width="210"
        height="22"
        rx="2"
      />
      <path className={styles.trace} d="M215 115v36 M425 115v36" />
      <text x="215" y="169">
        {guiding ? "SNR limit" : "Noise floor"}
      </text>
      <text x="425" y="169">
        {guiding ? "Motion limit" : "Saturation limit"}
      </text>
      <text className={styles.small} x="320" y="189">
        Exposure time →
      </text>
    </>
  );
}
export function OptimalSubExposure() {
  return <ExposureRange guiding={false} />;
}
export function GuidingExposure() {
  return <ExposureRange guiding />;
}

export function StarSaturation() {
  return (
    <>
      <text x="158" y="25">
        Star profile across pixels
      </text>
      <path className={styles.line} d="M42 43v105h235" />
      <path className={styles.guide} d="M43 45H276 M43 70H276" />
      {[5, 11, 24, 49, 80, 96, 80, 49, 24, 11, 5].map((height, i) => (
        <rect
          key={i}
          className={i === 5 ? styles.emphasis : styles.glass}
          x={51 + i * 20}
          y={147 - height}
          width="16"
          height={height}
        />
      ))}
      <path
        className={styles.trace}
        d="M49 142 C115 138 126 51 159 51 S205 138 270 142"
      />
      <circle className={styles.dot} cx="159" cy="51" r="3.5" />
      <text className={styles.accent} x="159" y="181">
        Peak pixel
      </text>
      <path className={styles.guide} d="M167 51L362 45 M167 147H362" />
      <text className={styles.accent} x="422" y="25">
        Pixel well
      </text>
      <path className={styles.structure} d="M354 43h12v98h112V43h12v110H354Z" />
      <rect
        className={styles.emphasis}
        x="366"
        y="45"
        width="112"
        height="25"
      />
      <path className={styles.guide} d="M367 70H478" />
      {[0, 1, 2, 3, 4].map((i) => (
        <path
          key={i}
          className={styles.teal}
          strokeWidth="6"
          strokeDasharray="1 12"
          d={`M375 ${132 - i * 12}h96`}
        />
      ))}
      <path
        className={styles.trace}
        d="M369 51H475 M498 45h6v25h-6 M504 57h12"
      />
      <path className={styles.line} d="M498 80h6v61h-6 M504 110h12" />
      <text x="522" y="62" textAnchor="start">
        Headroom
      </text>
      <text x="522" y="115" textAnchor="start">
        Usable well
      </text>
      <text x="422" y="181">
        Peak exceeds target
      </text>
    </>
  );
}

export function AutofocusPlanning() {
  return (
    <>
      <text x="131" y="24">
        Focuser travel
      </text>
      <path
        className={styles.line}
        d="M75 48h115 M81 43l-6 5 6 5 M184 43l6 5 -6 5"
      />
      <path
        className={styles.structure}
        d="M33 66h91v13h64v8H33Z M33 134h91v-13h64v-8H33Z"
      />
      <path
        className={styles.thin}
        d="M46 66v21 M53 66v21 M46 113v21 M53 113v21 M103 66v21 M103 113v21"
      />
      <path
        className={styles.paper}
        d="M174 72h20v-9h39l10 10v54l-10 10h-39v-9h-20Z"
      />
      <path className={styles.teal} d="M203 80v40 M222 76v48 M228 76v48" />
      <path className={styles.beam} d="M32 89L203 100 32 111Z" />
      <path className={styles.trace} d="M32 89L203 100 32 111" />
      <path className={styles.guide} d="M186 85v30 M216 85v30" />
      <path className={styles.teal} d="M186 142v8h30v-8 M201 150v9" />
      <text x="186" y="181">
        Critical focus zone
      </text>
      <text x="442" y="24">
        Star size
      </text>
      <path className={styles.line} d="M285 38v114h319l-6 -5 M604 152l-6 5" />
      <rect className={styles.glass} x="423" y="39" width="44" height="113" />
      <path className={styles.trace} d="M310 60 Q445 206 580 60" />
      {Array.from({ length: 7 }, (_, i) => {
        const distance = Math.abs(i - 3);
        const x = 310 + i * 45;
        const y = 133 - 73 * (distance / 3) ** 2;
        return (
          <g key={i}>
            <circle className={styles.dot} cx={x} cy={y} r="3.5" />
            <circle
              className={styles.glass}
              cx={x}
              cy={y - 22}
              r={4 + distance * 2.4}
            />
            <circle className={styles.star} cx={x} cy={y - 22} r="1.8" />
          </g>
        );
      })}
      <text x="445" y="181" className={styles.accent}>
        Best focus
      </text>
    </>
  );
}
