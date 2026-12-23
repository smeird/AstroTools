import styles from "./imaging-train-diagram.module.css";

export type FrontFocusDesign = "hyperstar" | "rasa";

const hyperStarPreset = "fastar-hyperstar-f-2-edgehd-1100";

// A multiplier alone does not tell us which end of the tube holds the camera.
export function frontFocusDesign(
  telescopeSlug: string | null,
  modifiers: readonly (string | null)[],
): FrontFocusDesign | null {
  if (
    telescopeSlug === "edgehd-11-optical-tube-assembly" &&
    modifiers.includes(hyperStarPreset)
  )
    return "hyperstar";
  if (telescopeSlug && /^rasa-(8|11|14)$/.test(telescopeSlug)) return "rasa";
  return null;
}

export const frontFocusDescription = {
  hyperstar:
    "The HyperStar lens replaces the secondary mirror. The primary mirror returns light through the lens to the front-mounted camera.",
  rasa: "The primary mirror returns light through the built-in RASA lens group to the front-mounted camera.",
};

export function FrontFocusDiagram({
  design,
  description,
  aperture,
}: {
  design: FrontFocusDesign;
  description: string;
  aperture?: string;
}) {
  const hyperStar = design === "hyperstar";
  return (
    <div
      role="img"
      aria-label={description}
      data-optical-family={design}
      className={`${styles.viewport} ${styles.frontFocus}`}
    >
      <svg viewBox="0 -8 640 260" aria-hidden="true">
        <g data-light-path={design}>
          <path className={styles.link} d="M45 120 H585" />
          {/* Incoming light clears the camera body on both sides of the aperture. */}
          <path
            className={styles.beam}
            d="M45 70H543L545 84H45Z M45 170H543L545 156H45Z"
          />
          <path
            className={styles.beam}
            d="M543 70L230 107L129 120L230 133L543 170Z"
          />

          {/* Front retaining cell, tube rails and the ribbed rear casting. */}
          <path
            className={styles.tube}
            d="M210 43h48l14 6h221l12-6h48l24 23v108l-24 23h-48l-12-6H272l-14 6h-48v-15h48l14-1h239l10 4h26l15-15V70l-15-15h-26l-10 4H272l-14-1h-48Z"
            fillRule="evenodd"
          />
          <path
            className={styles.detail}
            d="M218 43v15 M241 43v15 M249 43v15 M218 182v15 M241 182v15 M249 182v15 M511 43v15 M520 43v12 M511 182v15 M520 185v12 M567 80v80 M572 88v64"
          />
          <path
            className={styles.tube}
            d="M267 192h234v7H267Z M276 199h216l6 6H270Z M279 49v-6h17v6 M473 49v-6h17v6"
          />
          <path
            className={styles.detail}
            d="M293 195h25 M451 195h25 M326 195h8 M435 195h8"
          />
          {hyperStar ? (
            <>
              <path
                className={styles.tube}
                d="M547 111H421v5h126 M547 129H421v-5h126 M577 106h10v28h-10Z M587 109h6v22h-6Z"
              />
              <path
                className={styles.optic}
                d="M533 56Q550 79 550 109h7Q556 80 540 56Z M533 184Q550 161 550 131h7Q556 160 540 184Z"
              />
            </>
          ) : (
            <path
              className={styles.optic}
              d="M533 56Q570 120 533 184H541Q578 120 541 56Z"
            />
          )}
          <path
            className={styles.optic}
            d="M230 58Q226 78 230 98 M230 142Q226 162 230 182"
          />

          {/* HyperStar sits in the secondary socket. RASA carries its own lens group. */}
          <path
            className={styles.tube}
            d="M141 104h23v-5h48v-5h28v5h20v7H141Z M141 136h23v5h48v5h28v-5h20v-7H141Z"
          />
          <path
            className={styles.detail}
            d="M154 104v32 M160 104v32 M173 99v7 M173 134v7 M181 99v7 M181 134v7 M188 99v7 M188 134v7 M216 94v12 M216 134v12 M239 94v12 M239 134v12"
          />
          {hyperStar ? (
            <path
              className={styles.optic}
              d="M192 106Q183 120 192 134Q201 120 192 106Z M211 106Q203 120 211 134H215Q210 120 215 106Z M234 106Q222 120 234 134H238Q232 120 238 106Z"
            />
          ) : (
            <>
              <path
                className={styles.tube}
                d="M258 99h38v3h-38Z M258 141h38v-3h-38Z"
              />
              <path
                className={styles.optic}
                d="M213 106Q204 120 213 134Q222 120 213 106Z M236 106Q229 120 236 134H241Q236 120 241 106Z M258 105Q247 120 258 135Q266 120 258 105Z M283 102Q268 120 283 138H287Q279 120 287 102Z"
              />
            </>
          )}

          <g data-camera-position="front">
            <path
              className={styles.tube}
              d="M60 95h66l11 8h9v34h-9l-11 8H60l-8-8v-34Z"
            />
            <path
              className={styles.detail}
              d="M61 99v42 M68 95v50 M76 95v50 M84 95v50 M92 95v50 M102 95v50 M110 95v50 M116 99v42 M56 112v16"
            />
            <path className={styles.optic} d="M124 108h5v24h-5Z" />
          </g>
          <path
            className={styles.ray}
            d="M45 70H542L240 106L129 120L240 134L542 170H45"
          />
          <path
            className={styles.ray}
            d="M99 66l7 4-7 4 M99 166l7 4-7 4 M355 66l7 4-7 4 M355 166l7 4-7 4 M388 84l-8 5 9 3 M388 156l-8-5 9-3"
          />

          <path
            className={styles.detail}
            d="M230 31v11 M536 31v12 M85 145v67"
          />
          <path
            className={styles.detail}
            d={
              hyperStar
                ? "M209 141L183 158V212H310"
                : "M274 141L196 158V212H310"
            }
          />
          <text x="230" y="23" textAnchor="middle">
            Corrector plate
          </text>
          <text x="518" y="23" textAnchor="middle">
            Primary mirror
          </text>
          <text
            x="85"
            y="234"
            textAnchor="middle"
            className={styles.focusLabel}
          >
            Front camera
          </text>
          <text
            x="310"
            y="234"
            textAnchor="middle"
            className={styles.focusLabel}
          >
            {hyperStar ? "HyperStar lens" : "RASA lens group"}
          </text>
          <g className={styles.fineLabels}>
            <text x="94" y="57" textAnchor="middle">
              Starlight
            </text>
            <path className={styles.detail} d="M127 133v22l31 33v24" />
            <text x="158" y="234" textAnchor="middle">
              Sensor
            </text>
            {aperture && (
              <text
                transform="translate(26 120) rotate(-90)"
                textAnchor="middle"
              >
                {aperture}
              </text>
            )}
          </g>
        </g>
      </svg>
    </div>
  );
}
