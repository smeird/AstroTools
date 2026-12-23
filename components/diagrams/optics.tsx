import type { ReactNode } from "react";
import styles from "./calculator-line-diagram.module.css";

// A section through the axis exposes matching walls above and below the light path.
function Walls({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <g transform="scale(1 -1)">{children}</g>
    </>
  );
}

function Objective() {
  return (
    <>
      <path
        className={styles.optic}
        d="M-3 -35 Q-24 0 -3 35 H4 Q23 0 4 -35 Z"
      />
      <path className={styles.teal} d="M-3 -35 Q12 0 -3 35" />
    </>
  );
}

// The objective sits at the origin. The camera shoulder is 255 units behind it.
function Refractor() {
  return (
    <>
      <Walls>
        <path
          className={styles.structure}
          d="M-51 -46 H14 L30 -41 H168 L202 -34 H255 V-27 H201 L167 -34 H28 L13 -38 H-51 Z"
        />
        <path
          className={styles.structure}
          d="M-10 -48 H12 V-35 H-10 Z M203 -37 H221 V-27 H203 Z"
        />
        <path
          className={styles.thin}
          d="M-43 -45 V-39 M-5 -46 V-38 M1 -46 V-38 M7 -46 V-38 M209 -35 V-29 M215 -35 V-29"
        />
      </Walls>
      <Objective />
    </>
  );
}

// The illuminated face of the sensor is the local origin.
function Camera() {
  return (
    <>
      <path
        className={styles.structure}
        d="M-35 -31 H-20 V-44 H27 L36 -35 V35 L27 44 H-20 V31 H-35 V26 H0 V-26 H-35 Z"
      />
      <path
        className={styles.line}
        d="M-13 -43 V-28 M-13 43 V28 M13 -43 V43 M21 -31 V31 M28 -27 V27"
      />
      <path className={styles.optic} d="M0 -26 H6 V26 H0 Z" />
    </>
  );
}

function SensorFace() {
  return (
    <>
      <rect
        className={styles.structure}
        x="-54"
        y="-44"
        width="108"
        height="88"
        rx="6"
      />
      <rect
        className={styles.paper}
        x="-47"
        y="-34"
        width="94"
        height="68"
        rx="3"
      />
      <rect className={styles.glass} x="-39" y="-26" width="78" height="52" />
      <path
        className={styles.thin}
        d="M-13 -26 V26 M13 -26 V26 M-39 -9 H39 M-39 9 H39"
      />
      <Walls>
        <path
          className={styles.line}
          d="M-24 -39 H-18 M-10 -39 H-4 M4 -39 H10 M18 -39 H24"
        />
      </Walls>
    </>
  );
}

export function FieldOfView() {
  return (
    <>
      <g transform="translate(150 100)">
        <Refractor />
      </g>
      <g transform="translate(440 100)">
        <Camera />
      </g>
      <path className={styles.guide} d="M24 100 H440 M476 100 H502" />
      <path
        className={styles.beam}
        d="M24 89 L150 100 L440 75 V125 L150 100 L24 111 Z"
      />
      <path
        className={styles.trace}
        d="M24 89 L440 125 M24 111 L440 75 M59 92 Q57 100 59 108"
      />
      <path
        className={styles.trace}
        opacity=".65"
        d="M24 58 L150 69 L440 125 M24 142 L150 131 L440 75"
      />
      <path
        className={styles.trace}
        d="M64 58 L70 62 L63 65 M64 142 L70 138 L63 135"
      />
      <path
        className={styles.thin}
        d="M58 33 V52 M150 151 V166 M440 147 V166 M150 32 V46 M440 32 V50"
      />
      <path
        className={styles.line}
        d="M150 38 H440 M156 35 L150 38 L156 41 M434 35 L440 38 L434 41"
      />
      <g transform="translate(556 100)">
        <SensorFace />
        <path className={styles.trace} d="M-39 -26 H39 M-39 26 H39" />
        <circle className={styles.dot} cx="-16" cy="26" r="3" />
        <circle className={styles.dot} cx="23" cy="-26" r="3" />
      </g>
      <text x="58" y="24" className={styles.accent}>
        Sky angle
      </text>
      <text x="295" y="24">
        Focal length
      </text>
      <text x="556" y="24">
        Sensor face
      </text>
      <text x="150" y="184">
        Objective
      </text>
      <text x="440" y="184">
        Sensor plane
      </text>
    </>
  );
}

export function ModifierEffects() {
  return (
    <>
      {[true, false].map((reducer) => {
        const focus = reducer ? 332 : 572;
        return (
          <g key={focus} transform={`translate(0 ${reducer ? 63 : 137})`}>
            <Walls>
              <path
                className={styles.structure}
                d="M118 -29 H202 V-31 H254 V-24 H281 V-18 H198 V-23 H118 Z"
              />
              <path
                className={styles.thin}
                d="M129 -29 V-23 M136 -29 V-23 M209 -29 V-20 M216 -29 V-20 M245 -29 V-20"
              />
            </Walls>
            <path
              className={styles.guide}
              d="M28 0 H606 M236 -12 L428 0 L236 12"
            />
            <path
              className={styles.optic}
              d={
                reducer
                  ? "M233 -18 Q218 0 233 18 H239 Q254 0 239 -18 Z"
                  : "M225 -18 Q240 0 225 18 H247 Q232 0 247 -18 Z"
              }
            />
            <path
              className={styles.beam}
              d={`M28 -25 L236 -12 L${focus} 0 L236 12 L28 25 Z`}
            />
            <path
              className={styles.trace}
              d={`M28 -25 L236 -12 L${focus} 0 L236 12 L28 25`}
            />
            <path
              className={styles.trace}
              d="M73 -26 L80 -22 L73 -19 M73 26 L80 22 L73 19"
            />
            <path className={styles.teal} d={`M${focus} -15 v30`} />
            <circle className={styles.paper} cx="428" cy="0" r="4" />
            <circle className={styles.dot} cx={focus} cy="0" r="4" />
          </g>
        );
      })}
      <path
        className={styles.guide}
        d="M428 32 V55 M428 71 V129 M428 145 V166"
      />
      <path className={styles.thin} d="M332 32 V44 M572 156 V166" />
      <text x="174" y="24">
        Focal reducer
      </text>
      <text x="323" y="24" className={styles.accent}>
        Nearer focus
      </text>
      <text x="446" y="24">
        Native focus
      </text>
      <text x="174" y="184">
        Barlow lens
      </text>
      <text x="565" y="184" className={styles.accent}>
        Farther focus
      </text>
    </>
  );
}

function PixelGrid({
  columns,
  rows,
  pitch,
}: {
  columns: number;
  rows: number;
  pitch: number;
}) {
  const width = columns * pitch;
  const height = rows * pitch;
  return (
    <g transform={`translate(${-width / 2} ${-height / 2})`}>
      <rect
        className={styles.structure}
        x="-6"
        y="-6"
        width={width + 12}
        height={height + 12}
        rx="5"
      />
      <rect className={styles.paper} width={width} height={height} />
      <path
        className={styles.thin}
        d={
          Array.from(
            { length: columns - 1 },
            (_, i) => `M${(i + 1) * pitch} 0 V${height}`,
          ).join(" ") +
          Array.from(
            { length: rows - 1 },
            (_, i) => `M0 ${(i + 1) * pitch} H${width}`,
          ).join(" ")
        }
      />
    </g>
  );
}

export function ResolutionSampling() {
  return (
    <>
      <g transform="translate(90 100) scale(.5 .9)">
        <Refractor />
      </g>
      <g transform="translate(235 100) scale(.5 .9)">
        <Camera />
      </g>
      <path
        className={styles.guide}
        d="M24 100 H235 M238 96 L319 61 M238 104 L319 139"
      />
      <path className={styles.beam} d="M24 74 H90 L235 100 L90 126 H24 Z" />
      <path className={styles.trace} d="M24 74 H90 L235 100 L90 126 H24" />
      <circle className={styles.dot} cx="235" cy="100" r="3" />
      <g transform="translate(358 100)">
        <circle className={styles.guide} r="55" />
        <circle className={styles.beam} r="49" />
        <circle className={styles.teal} r="35" opacity=".6" />
        <circle className={styles.teal} r="24" />
        <circle className={styles.emphasis} r="13" />
        <circle className={styles.dot} r="7" />
      </g>
      <path
        className={styles.line}
        d="M431 100 H466 L459 95 M466 100 L459 105"
      />
      <g transform="translate(544 100)">
        <PixelGrid columns={7} rows={7} pitch={14} />
        <path
          className={styles.beam}
          d="M-21 -35 H21 V-21 H35 V21 H21 V35 H-21 V21 H-35 V-21 H-21 Z"
        />
        <rect
          className={styles.emphasis}
          x="-21"
          y="-21"
          width="42"
          height="42"
        />
        <rect className={styles.dot} x="-7" y="-7" width="14" height="14" />
        <path className={styles.trace} d="M-7 58 V68 M-7 63 H7 M7 58 V68" />
      </g>
      <path
        className={styles.thin}
        d="M90 32 V52 M235 145 V166 M358 32 V61 M358 156 V166"
      />
      <text x="90" y="24">
        Aperture
      </text>
      <text x="235" y="184">
        Sensor
      </text>
      <text x="358" y="24">
        Diffraction rings
      </text>
      <text x="358" y="184">
        Seeing disc
      </text>
      <text x="544" y="24">
        Sampled star
      </text>
      <text x="544" y="184" className={styles.accent}>
        Pixel pitch
      </text>
    </>
  );
}

export function SensorTilt() {
  return (
    <>
      <g transform="translate(103 100)">
        <Walls>
          <path
            className={styles.structure}
            d="M-35 -44 H18 L31 -40 H127 V-34 H31 L18 -35 H-35 Z"
          />
          <path
            className={styles.line}
            d="M-17 -44 V-35 M-11 -44 V-35 M110 -40 V-34 M117 -40 V-34"
          />
        </Walls>
        <Objective />
      </g>
      <path
        className={styles.guide}
        d="M22 100 H421 M340 33 V164 M324 51 L470 40 M375 149 L470 160"
      />
      <path
        className={styles.beam}
        d="M103 71 L340 100 L103 129 Z M103 71 L323 66 L325 71 L103 129 Z M103 71 L340 134 L103 129 Z"
      />
      <path className={styles.trace} d="M22 71 H103 L340 100 L103 129 H22" />
      <path
        className={styles.trace}
        opacity=".7"
        d="M103 71 L323 66 M103 129 L325 71 M103 71 L340 134 L357 139 M103 129 L340 134 L357 134"
      />
      <path
        className={styles.structure}
        d="M323 46 L336 40 L386 140 L373 146 Z"
      />
      <path className={styles.optic} d="M315 50 L323 46 L373 146 L365 150 Z" />
      <path
        className={styles.trace}
        d="M315 40 H340 M315 35 V45 M365 160 H340 M365 155 V165"
      />
      <circle className={styles.dot} cx="340" cy="100" r="3" />
      <g transform="translate(540 100) scale(1.25)">
        <SensorFace />
        <circle className={styles.emphasis} cx="-24" cy="-16" r="7" />
        <circle className={styles.emphasis} cx="24" cy="-16" r="7" />
        <circle className={styles.dot} r="2.5" />
        <circle className={styles.emphasis} cx="-24" cy="16" r="7" />
        <circle className={styles.emphasis} cx="24" cy="16" r="7" />
      </g>
      <path className={styles.thin} d="M103 148 V166 M384 148 L397 165" />
      <text x="340" y="24">
        Ideal focal plane
      </text>
      <text x="540" y="24">
        Defocused edges
      </text>
      <text x="103" y="184">
        Objective
      </text>
      <text x="397" y="184">
        Tilted sensor
      </text>
      <text x="540" y="184" className={styles.accent}>
        Sharp centre
      </text>
    </>
  );
}

export function BackfocusSpacing() {
  return (
    <>
      <g transform="translate(0 96)">
        <Walls>
          <path
            className={styles.structure}
            d="M30 -38 H105 V-44 H124 V-27 H30 Z M124 -33 H209 V-24 H124 Z"
          />
          <path className={styles.structure} d="M209 -39 H318 V-19 H209 Z" />
          <path className={styles.emphasis} d="M318 -30 H449 V-19 H318 Z" />
          <path
            className={styles.trace}
            d="M331 -30 V-19 M337 -30 V-19 M430 -30 V-19 M436 -30 V-19"
          />
          <path
            className={styles.thin}
            d="M40 -38 V-27 M46 -38 V-27 M52 -38 V-27 M141 -33 V-24 M192 -33 V-24 M221 -39 V-19 M306 -39 V-19"
          />
        </Walls>
        <path
          className={styles.optic}
          d="M73 -27 Q56 0 73 27 H81 Q98 0 81 -27 Z"
        />
        <rect
          className={styles.structure}
          x="240"
          y="-49"
          width="47"
          height="10"
          rx="2"
        />
        <path className={styles.optic} d="M260 -19 H267 V19 H260 Z" />
        <path
          className={styles.structure}
          d="M449 -34 H470 V-44 H596 L607 -33 V33 L596 44 H470 V34 H449 V19 H491 V29 H539 V-29 H491 V-19 H449 Z"
        />
        <path
          className={styles.line}
          d="M462 -34 V-19 M462 34 V19 M483 -44 V-19 M483 19 V44 M557 -44 V44 M571 -32 V32 M580 -32 V32 M589 -32 V32"
        />
        <path className={styles.glass} d="M496 -29 H502 V29 H496 Z" />
        <path className={styles.optic} d="M539 -28 H546 V28 H539 Z" />
        <path className={styles.guide} d="M22 0 H539" />
        <path className={styles.beam} d="M22 -20 H76 L539 0 L76 20 H22 Z" />
        <path className={styles.trace} d="M22 -20 H76 L539 0 L76 20 H22" />
      </g>
      <path
        className={styles.thin}
        d="M124 32 V49 M264 32 V43 M383 32 V62 M539 32 V65 M124 144 V166 M539 144 V166 M209 139 V160 M318 139 V160 M449 134 V160"
      />
      <path
        className={styles.line}
        d="M124 155 H539 M131 151 L124 155 L131 159 M532 151 L539 155 L532 159"
      />
      <path className={styles.trace} d="M318 155 H449" />
      <text x="124" y="24">
        Shoulder
      </text>
      <text x="264" y="24">
        Filter drawer
      </text>
      <text x="383" y="24" className={styles.accent}>
        Spacer
      </text>
      <text x="539" y="24">
        Sensor
      </text>
      <text x="332" y="184">
        Total back focus
      </text>
    </>
  );
}

export function GuidingRatio() {
  return (
    <>
      {[1, 0.5].map((scale) => {
        const objective = 374 - 290 * scale;
        const shift = 64 * scale;
        return (
          <g key={scale} transform={`translate(0 ${scale === 1 ? 63 : 137})`}>
            <g
              transform={`translate(${objective} 0) scale(${scale} ${scale === 1 ? 0.61 : 0.46})`}
            >
              <Refractor />
            </g>
            <g
              transform={`translate(374 0) scale(${scale} ${scale === 1 ? 0.61 : 0.46})`}
            >
              <Camera />
            </g>
            <path className={styles.guide} d="M24 0 H374 M415 0 H443" />
            <path
              className={styles.beam}
              d={`M24 -13 H${objective} L374 0 L${objective} 13 H24 Z`}
            />
            <path
              className={styles.trace}
              d={`M24 -13 H${objective} L374 0 L${objective} 13 H24`}
            />
            <g transform="translate(527 0)">
              <PixelGrid columns={9} rows={3} pitch={16} />
              <circle className={styles.teal} cx="-32" r="5" />
              <path
                className={styles.trace}
                d={`M-26 0 H${shift - 40} l-6 -4 m6 4 l-6 4`}
              />
              <circle className={styles.dot} cx={shift - 32} r="4" />
            </g>
          </g>
        );
      })}
      <text x="203" y="24">
        Imaging telescope
      </text>
      <text x="527" y="24" className={styles.accent}>
        Larger pixel shift
      </text>
      <text x="277" y="184">
        Guide scope
      </text>
      <text x="527" y="184" className={styles.accent}>
        Smaller pixel shift
      </text>
    </>
  );
}

export function DewHeater() {
  return (
    <>
      <g transform="translate(195 100)">
        <Walls>
          <path
            className={styles.structure}
            d="M-86 -51 H20 L44 -46 H168 V-40 H42 L19 -42 H-86 Z"
          />
          <path
            className={styles.line}
            d="M-77 -51 V-42 M-70 -51 V-42 M148 -46 V-40 M155 -46 V-40"
          />
          <path className={styles.emphasis} d="M-38 -62 H21 V-51 H-38 Z" />
          <path
            className={styles.trace}
            d="M-31 -58 V-55 M-23 -58 V-55 M-15 -58 V-55 M-7 -58 V-55 M1 -58 V-55 M9 -58 V-55"
          />
        </Walls>
        <g transform="scale(1.3 1.2)">
          <Objective />
        </g>
        <Walls>
          <path
            className={styles.trace}
            d="M-25 -49 L-9 -24 M-16 -27 L-9 -24 L-9 -32 M22 -49 L8 -24 M8 -32 V-24 L15 -28"
          />
        </Walls>
      </g>
      {[78, 100, 122].map((y) => (
        <path
          key={y}
          className={styles.teal}
          transform={`translate(32 ${y})`}
          d="M0 0 q11 -10 22 0 t22 0 t22 0 t22 0 t22 0 M4 -7 L0 0 L8 2"
        />
      ))}
      <g transform="translate(510 100)">
        <HeaterRing front={false} />
      </g>
      <path
        className={styles.thin}
        d="M65 32 V63 M189 32 V36 M295 151 V166 M510 32 V35"
      />
      <text x="65" y="24">
        Heat loss
      </text>
      <text x="189" y="24" className={styles.accent}>
        Heater band
      </text>
      <text x="295" y="184">
        Lens cell
      </text>
      <text x="510" y="24">
        Front view
      </text>
      <text x="510" y="184" className={styles.accent}>
        Heat into the optic
      </text>
    </>
  );
}

function HeaterRing({ front }: { front: boolean }) {
  return (
    <>
      <circle className={styles.emphasis} r="63" />
      <circle className={styles.structure} r="52" />
      <circle className={styles.optic} r="43" />
      <path
        className={styles.teal}
        d="M-33 -7 A34 34 0 0 1 -6 -33 M-23 -14 Q-19 -21 -13 -23"
      />
      {[0, 90, 180, 270].map((angle) => (
        <path
          key={angle}
          className={styles.trace}
          transform={`rotate(${angle})`}
          d="M0 -58 V-25 L-4 -32 M0 -25 L4 -32"
        />
      ))}
      <path
        className={styles.line}
        d="M53 32 H81 Q95 32 95 46 V61 M53 37 H81 Q90 37 90 46 V61"
      />
      <rect
        className={styles.structure}
        x="47"
        y="27"
        width="18"
        height="15"
        rx="3"
      />

      {front && (
        <>
          <circle className={styles.structure} r="18" />
          <circle className={styles.paper} r="13" />
          <path className={styles.line} d="M-7 -5 H7 M-7 0 H7 M-7 5 H7" />
        </>
      )}
    </>
  );
}

export type OpticalDetailKind =
  | "modifier-effects"
  | "resolution-sampling"
  | "sensor-tilt"
  | "backfocus-spacing"
  | "guiding-ratio"
  | "dew-heater";

function DetailLabel({
  x = 150,
  y,
  accent = false,
  children,
}: {
  x?: number;
  y: number;
  accent?: boolean;
  children: string;
}) {
  return (
    <text
      transform={`translate(${x} ${y}) scale(1.2)`}
      className={accent ? styles.accent : styles.label}
    >
      {children}
    </text>
  );
}

// Close-ups use their own 300 × 260 drawing area. Mirror the incoming beam
// for a front-mounted sensor while keeping labels upright.
export function OpticalDetail({
  kind,
  front,
}: {
  kind: OpticalDetailKind;
  front: boolean;
}) {
  const direction = front ? "translate(300 0) scale(-1 1)" : undefined;
  const labelX = (x: number) => (front ? 300 - x : x);
  switch (kind) {
    case "modifier-effects":
      return (
        <g>
          <g transform={direction}>
            {[true, false].map((reducer) => {
              const focus = reducer ? 143 : 268;
              return (
                <g key={focus} transform={`translate(0 ${reducer ? 72 : 188})`}>
                  <path
                    className={styles.guide}
                    d="M20 0 H280 M90 -15 L195 0 L90 15"
                  />
                  <path
                    className={styles.optic}
                    d={
                      reducer
                        ? "M87 -26 Q68 0 87 26 H93 Q112 0 93 -26 Z"
                        : "M77 -26 Q96 0 77 26 H103 Q84 0 103 -26 Z"
                    }
                  />
                  <path
                    className={styles.beam}
                    d={`M20 -25 L90 -15 L${focus} 0 L90 15 L20 25 Z`}
                  />
                  <path
                    className={styles.trace}
                    d={`M20 -25 L90 -15 L${focus} 0 L90 15 L20 25`}
                  />
                  <path className={styles.teal} d={`M${focus} -14 v28`} />
                  <circle className={styles.paper} cx="195" r="4" />
                  <circle className={styles.dot} cx={focus} r="4" />
                </g>
              );
            })}
            <path className={styles.guide} d="M195 81 V112 M195 145 V179" />
          </g>
          <DetailLabel x={labelX(77)} y={28}>
            Reducer
          </DetailLabel>
          <DetailLabel x={labelX(214)} y={28} accent>
            Nearer focus
          </DetailLabel>
          <DetailLabel x={labelX(195)} y={135}>
            Native focus
          </DetailLabel>
          <DetailLabel x={labelX(77)} y={242}>
            Barlow
          </DetailLabel>
          <DetailLabel x={labelX(214)} y={242} accent>
            Farther focus
          </DetailLabel>
        </g>
      );
    case "resolution-sampling":
      return (
        <g>
          <DetailLabel y={26}>Diffraction on the sensor</DetailLabel>
          <g transform="translate(150 123)">
            <PixelGrid columns={7} rows={7} pitch={22} />
            <circle className={styles.teal} opacity=".55" r="62" />
            <circle className={styles.teal} r="43" />
            <circle className={styles.emphasis} r="25" />
            <path
              className={styles.beam}
              d="M-11 -33 H11 V-11 H33 V11 H11 V33 H-11 V11 H-33 V-11 H-11 Z"
            />
            <rect
              className={styles.dot}
              x="-11"
              y="-11"
              width="22"
              height="22"
            />
            <path
              className={styles.trace}
              d="M-11 87 V99 M-11 93 H11 M11 87 V99"
            />
          </g>
          <DetailLabel y={244} accent>
            Pixel pitch
          </DetailLabel>
        </g>
      );
    case "sensor-tilt":
      return (
        <g>
          <DetailLabel x={labelX(168)} y={26}>
            Ideal focal plane
          </DetailLabel>
          <g transform={direction}>
            <path className={styles.guide} d="M23 130 H271 M168 36 V221" />
            <path
              className={styles.beam}
              d="M26 94 L168 130 L26 166 Z M26 48 L144 71 V83 L26 109 Z M26 151 L168 184 L26 212 Z"
            />
            <path
              className={styles.trace}
              d="M26 94 L168 130 L26 166 M26 48 L144 71 M26 109 L146 81 M26 151 L194 190 M26 212 L192 179"
            />
            <path
              className={styles.structure}
              d="M147 57 L160 51 L219 194 L206 200 Z"
            />
            <path
              className={styles.optic}
              d="M139 60 L147 57 L206 200 L197 204 Z"
            />
            <path
              className={styles.trace}
              d="M139 41 V51 M139 46 H168 M168 41 V51 M168 210 V220 M168 215 H197 M197 210 V220"
            />
            <circle className={styles.dot} cx="168" cy="130" r="4" />
          </g>
          <DetailLabel x={labelX(198)} y={244} accent>
            Tilted sensor
          </DetailLabel>
        </g>
      );
    case "backfocus-spacing":
      return (
        <g>
          <DetailLabel x={labelX(58)} y={28}>
            Shoulder
          </DetailLabel>
          <DetailLabel x={labelX(242)} y={28}>
            Sensor
          </DetailLabel>
          <g transform={direction}>
            <g transform="translate(0 125)">
              <Walls>
                <path
                  className={styles.structure}
                  d="M19 -47 H40 V-60 H58 V-34 H19 Z M58 -45 H108 V-29 H58 Z M180 -47 H215 V-57 H270 V-42 H212 V-29 H180 Z"
                />
                <path
                  className={styles.emphasis}
                  d="M108 -41 H180 V-29 H108 Z"
                />
                <path
                  className={styles.thin}
                  d="M67 -44 V-31 M73 -44 V-31 M193 -45 V-31 M200 -45 V-31"
                />
                <path
                  className={styles.trace}
                  d="M116 -41 V-29 M123 -41 V-29 M165 -41 V-29 M172 -41 V-29"
                />
              </Walls>
              <rect
                className={styles.optic}
                x="242"
                y="-42"
                width="10"
                height="84"
              />
              <path className={styles.guide} d="M19 0 H241" />
              <path className={styles.beam} d="M19 -26 L242 0 L19 26 Z" />
              <path className={styles.trace} d="M19 -26 L242 0 L19 26" />
            </g>
            <path
              className={styles.line}
              d="M58 38 V60 M242 38 V65 M58 190 V217 M242 185 V217 M58 206 H242 M66 201 L58 206 L66 211 M234 201 L242 206 L234 211"
            />
            <path
              className={styles.trace}
              d="M108 206 H180 M108 199 V213 M180 199 V213"
            />
          </g>
          <DetailLabel x={labelX(144)} y={72} accent>
            Spacer
          </DetailLabel>
          <DetailLabel y={241}>Back focus</DetailLabel>
        </g>
      );
    case "guiding-ratio":
      return (
        <g>
          <DetailLabel y={25}>Finer pixel scale</DetailLabel>
          {[6, 2].map((pixels) => (
            <g
              key={pixels}
              transform={`translate(150 ${pixels === 6 ? 73 : 187})`}
            >
              <PixelGrid columns={11} rows={3} pitch={20} />
              <circle className={styles.teal} cx="-60" r="6" />
              <path
                className={styles.trace}
                d={`M-52 0 H${pixels * 20 - 70} l-7 -5 m7 5 l-7 5`}
              />
              <circle className={styles.dot} cx={pixels * 20 - 60} r="5" />
            </g>
          ))}
          <DetailLabel y={136} accent>
            Same sky motion
          </DetailLabel>
          <DetailLabel y={247}>Coarser pixel scale</DetailLabel>
        </g>
      );
    case "dew-heater":
      return (
        <g>
          <DetailLabel y={27} accent>
            Heater band
          </DetailLabel>
          <g transform="translate(146 129) scale(1.36)">
            <HeaterRing front={front} />
          </g>
          <DetailLabel y={244}>Heat into the optic</DetailLabel>
        </g>
      );
  }
}
