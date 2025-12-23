import { useMemo } from 'react'

const clampNumber = (value, min, max) => {
  if (!Number.isFinite(value)) return min
  return Math.min(max, Math.max(min, value))
}

const parseDimension = (raw) => {
  const next = Number.parseFloat(raw)
  return clampNumber(next, 1, 200)
}

export default function ControlsPanel({
  draftDimensions,
  setDraftDimensions,
  topColor,
  setTopColor,
  sideColor,
  setSideColor,
  onGenerate,
  isGenerating,
  onLogoFileSelected,
  logoSize,
  setLogoSize,
  logoMaintainAspect,
  setLogoMaintainAspect,
  logoOriginalSize,
  onResetLogoSize,
}) {
  const isValid = useMemo(() => {
    const w = Number(draftDimensions.width)
    const h = Number(draftDimensions.height)
    const l = Number(draftDimensions.length)
    return Number.isFinite(w) && Number.isFinite(h) && Number.isFinite(l) && w > 0 && h > 0 && l > 0
  }, [draftDimensions.height, draftDimensions.length, draftDimensions.width])

  const canSize = Boolean(logoOriginalSize?.width && logoOriginalSize?.height)

  const clampPx = (n) => {
    const v = Math.max(10, Math.min(1000, Math.floor(Number(n) || 0)))
    return v
  }

  const aspect = useMemo(() => {
    if (!canSize) return 1
    const w = Number(logoOriginalSize.width)
    const h = Number(logoOriginalSize.height)
    if (!w || !h) return 1
    return h / w
  }, [canSize, logoOriginalSize.height, logoOriginalSize.width])

  const setWidthPx = (raw) => {
    const w = clampPx(raw)
    if (logoMaintainAspect) {
      const h = clampPx(Math.round(w * aspect))
      setLogoSize({ width: w, height: h })
    } else {
      setLogoSize((prev) => ({ ...prev, width: w }))
    }
  }

  const setHeightPx = (raw) => {
    const h = clampPx(raw)
    if (logoMaintainAspect) {
      const w = clampPx(Math.round(h / aspect))
      setLogoSize({ width: w, height: h })
    } else {
      setLogoSize((prev) => ({ ...prev, height: h }))
    }
  }

  return (
    <>
      <div className="section">
        <div className="sectionTitle">Dimensions</div>
        <div className="grid3">
          <div className="field">
            <div className="labelRow">
              <div className="label">Width</div>
              <div className="unit">cm</div>
            </div>
            <input
              className="input"
              inputMode="decimal"
              min={1}
              max={200}
              step={1}
              type="number"
              value={draftDimensions.width}
              onChange={(e) =>
                setDraftDimensions((prev) => ({
                  ...prev,
                  width: parseDimension(e.target.value),
                }))
              }
            />
          </div>

          <div className="field">
            <div className="labelRow">
              <div className="label">Height</div>
              <div className="unit">cm</div>
            </div>
            <input
              className="input"
              inputMode="decimal"
              min={1}
              max={200}
              step={1}
              type="number"
              value={draftDimensions.height}
              onChange={(e) =>
                setDraftDimensions((prev) => ({
                  ...prev,
                  height: parseDimension(e.target.value),
                }))
              }
            />
          </div>

          <div className="field">
            <div className="labelRow">
              <div className="label">Length</div>
              <div className="unit">cm</div>
            </div>
            <input
              className="input"
              inputMode="decimal"
              min={1}
              max={200}
              step={1}
              type="number"
              value={draftDimensions.length}
              onChange={(e) =>
                setDraftDimensions((prev) => ({
                  ...prev,
                  length: parseDimension(e.target.value),
                }))
              }
            />
          </div>
        </div>
      </div>

      <div className="section">
        <div className="sectionTitle">Colors</div>

        <div className="row">
          <div className="swatch">
            <input
              aria-label="Top color"
              className="colorInput"
              type="color"
              value={topColor}
              onChange={(e) => setTopColor(e.target.value)}
            />
          </div>
          <div className="field" style={{ flex: 1 }}>
            <div className="labelRow">
              <div className="label">Top</div>
              <div className="unit">{topColor.toUpperCase()}</div>
            </div>
          </div>
        </div>

        <div className="row">
          <div className="swatch">
            <input
              aria-label="Sides color"
              className="colorInput"
              type="color"
              value={sideColor}
              onChange={(e) => setSideColor(e.target.value)}
            />
          </div>
          <div className="field" style={{ flex: 1 }}>
            <div className="labelRow">
              <div className="label">Sides</div>
              <div className="unit">{sideColor.toUpperCase()}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="section">
        <div className="sectionTitle">Logo</div>
        <label className="fileInput">
          <input
            accept="image/*"
            type="file"
            onChange={(e) => onLogoFileSelected(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>

      <div className="section">
        <div className="sectionTitle">Logo size</div>
        <div className="grid2">
          <div className="field">
            <div className="labelRow">
              <div className="label">Width (px)</div>
            </div>
            <input
              className="input"
              inputMode="numeric"
              min={10}
              max={1000}
              step={1}
              type="number"
              value={logoSize?.width ?? ''}
              onChange={(e) => setWidthPx(e.target.value)}
              disabled={!canSize}
            />
          </div>
          <div className="field">
            <div className="labelRow">
              <div className="label">Height (px)</div>
            </div>
            <input
              className="input"
              inputMode="numeric"
              min={10}
              max={1000}
              step={1}
              type="number"
              value={logoSize?.height ?? ''}
              onChange={(e) => setHeightPx(e.target.value)}
              disabled={!canSize}
            />
          </div>
        </div>

        <div className="row checkRow">
          <label style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <input
              type="checkbox"
              checked={logoMaintainAspect}
              onChange={(e) => setLogoMaintainAspect(e.target.checked)}
              disabled={!canSize}
            />
            <span className="label">Maintain aspect ratio</span>
          </label>
          <button
            className="secondaryButton"
            type="button"
            onClick={onResetLogoSize}
            disabled={!canSize}
          >
            Reset
          </button>
        </div>
      </div>

      <div className="actions">
        <button
          className="primaryButton"
          disabled={!isValid || isGenerating}
          type="button"
          onClick={onGenerate}
        >
          {isGenerating ? 'Generating…' : 'Generate Preview'}
        </button>
      </div>
    </>
  )
}
