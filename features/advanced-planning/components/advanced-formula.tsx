import type { AdvancedCalculatorKind } from "../advanced-calculator-definitions";

export function AdvancedFormula({ kind }: { kind: AdvancedCalculatorKind }) {
  switch (kind) {
    case "optimal-sub-exposure":
      return (
        <mrow>
          <msub>
            <mi>t</mi>
            <mi>min</mi>
          </msub>
          <mo>=</mo>
          <mfrac>
            <mrow>
              <mi>k</mi>
              <msup>
                <mi>R</mi>
                <mn>2</mn>
              </msup>
            </mrow>
            <mrow>
              <mi>S</mi>
              <mo>+</mo>
              <mi>D</mi>
            </mrow>
          </mfrac>
        </mrow>
      );
    case "integration-planner":
      return (
        <mrow>
          <mi>SNR</mi>
          <mo>∝</mo>
          <msqrt>
            <mi>T</mi>
          </msqrt>
        </mrow>
      );
    case "filter-exposure-planner":
      return (
        <mrow>
          <msub>
            <mi>T</mi>
            <mi>i</mi>
          </msub>
          <mo>=</mo>
          <mi>T</mi>
          <mo>×</mo>
          <mfrac>
            <mrow>
              <msub>
                <mi>w</mi>
                <mi>i</mi>
              </msub>
              <mo>/</mo>
              <msub>
                <mi>η</mi>
                <mi>i</mi>
              </msub>
            </mrow>
            <mrow>
              <mo>Σ</mo>
              <mo>(</mo>
              <mi>w</mi>
              <mo>/</mo>
              <mi>η</mi>
              <mo>)</mo>
            </mrow>
          </mfrac>
        </mrow>
      );
    case "star-saturation":
      return (
        <mrow>
          <mi>t</mi>
          <mo>=</mo>
          <mfrac>
            <mrow>
              <mi>W</mi>
              <mo>(</mo>
              <mn>1</mn>
              <mo>−</mo>
              <mi>h</mi>
              <mo>)</mo>
            </mrow>
            <mi>F</mi>
          </mfrac>
        </mrow>
      );
    case "guiding-exposure":
      return (
        <mrow>
          <mi>SNR</mi>
          <mo>=</mo>
          <mfrac>
            <mrow>
              <mi>F</mi>
              <mi>t</mi>
            </mrow>
            <msqrt>
              <mo>(</mo>
              <mi>F</mi>
              <mo>+</mo>
              <mi>B</mi>
              <mo>)</mo>
              <mi>t</mi>
              <mo>+</mo>
              <msup>
                <mi>R</mi>
                <mn>2</mn>
              </msup>
            </msqrt>
          </mfrac>
        </mrow>
      );
    case "plate-solving-scale":
      return (
        <mrow>
          <mi>s</mi>
          <mo>=</mo>
          <mfrac>
            <mrow>
              <mn>206.265</mn>
              <mi>p</mi>
            </mrow>
            <mi>f</mi>
          </mfrac>
        </mrow>
      );
    case "imaging-window":
      return (
        <mrow>
          <mi>cos</mi>
          <mi>H</mi>
          <mo>=</mo>
          <mfrac>
            <mrow>
              <mi>sin</mi>
              <mi>a</mi>
              <mo>−</mo>
              <mi>sin</mi>
              <mi>φ</mi>
              <mi>sin</mi>
              <mi>δ</mi>
            </mrow>
            <mrow>
              <mi>cos</mi>
              <mi>φ</mi>
              <mi>cos</mi>
              <mi>δ</mi>
            </mrow>
          </mfrac>
        </mrow>
      );
    case "atmospheric-extinction":
      return (
        <mrow>
          <mi>Δm</mi>
          <mo>=</mo>
          <mi>k</mi>
          <mi>X</mi>
          <mo>,</mo>
          <mi>T</mi>
          <mo>=</mo>
          <msup>
            <mn>10</mn>
            <mrow>
              <mo>−</mo>
              <mn>0.4</mn>
              <mi>Δm</mi>
            </mrow>
          </msup>
        </mrow>
      );
    case "calibration-frames":
      return (
        <mrow>
          <msub>
            <mi>σ</mi>
            <mi>master</mi>
          </msub>
          <mo>=</mo>
          <mfrac>
            <mi>σ</mi>
            <msqrt>
              <mi>N</mi>
            </msqrt>
          </mfrac>
        </mrow>
      );
    case "drizzle-planner":
      return (
        <mrow>
          <msub>
            <mi>N</mi>
            <mi>out</mi>
          </msub>
          <mo>=</mo>
          <msub>
            <mi>N</mi>
            <mi>in</mi>
          </msub>
          <mo>×</mo>
          <msup>
            <mi>d</mi>
            <mn>2</mn>
          </msup>
        </mrow>
      );
    case "field-rotation":
      return (
        <mrow>
          <mi>Δs</mi>
          <mo>=</mo>
          <mi>r</mi>
          <mi>θ</mi>
        </mrow>
      );
    case "autofocus-planning":
      return (
        <mrow>
          <mi>CFZ</mi>
          <mo>≈</mo>
          <mn>2.2</mn>
          <mi>λ</mi>
          <msup>
            <mi>N</mi>
            <mn>2</mn>
          </msup>
        </mrow>
      );
  }
}
