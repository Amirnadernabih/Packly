import './App.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import ControlsPanel from './components/ControlsPanel.jsx'
import LoadingOverlay from './components/LoadingOverlay.jsx'
import ThreePreview from './components/ThreePreview.jsx'

function App() {
  const [draftDimensions, setDraftDimensions] = useState({
    width: 32,
    height: 18,
    length: 42,
  })
  const [dimensions, setDimensions] = useState(draftDimensions)
  const [topColor, setTopColor] = useState('#E8EAED')
  const [sideColor, setSideColor] = useState('#D7DADE')
  const [previewVisible, setPreviewVisible] = useState(false)
  const [isGenerating, setIsGenerating] = useState(false)
  const [logoImage, setLogoImage] = useState(null)
  const [logoOriginalSize, setLogoOriginalSize] = useState({ width: null, height: null })
  const [logoSize, setLogoSize] = useState({ width: null, height: null })
  const [logoMaintainAspect, setLogoMaintainAspect] = useState(true)
  const generateTimeoutRef = useRef(null)

  const dimensionLabel = useMemo(() => {
    const w = Number(dimensions.width || 0)
    const h = Number(dimensions.height || 0)
    const l = Number(dimensions.length || 0)
    return `W ${w} × H ${h} × L ${l}`
  }, [dimensions.height, dimensions.length, dimensions.width])

  useEffect(() => {
    return () => {
      if (generateTimeoutRef.current) window.clearTimeout(generateTimeoutRef.current)
    }
  }, [])

  const onGenerate = () => {
    if (generateTimeoutRef.current) window.clearTimeout(generateTimeoutRef.current)

    setIsGenerating(true)
    setPreviewVisible(false)
    setDimensions(draftDimensions)

    generateTimeoutRef.current = window.setTimeout(() => {
      setIsGenerating(false)
      setPreviewVisible(true)
    }, 900)
  }

  const onLogoFileSelected = async (file) => {
    if (!file) {
      setLogoImage(null)
      setLogoOriginalSize({ width: null, height: null })
      setLogoSize({ width: null, height: null })
      return
    }

    const objectUrl = URL.createObjectURL(file)
    try {
      const img = new Image()
      img.decoding = 'async'
      img.src = objectUrl
      await img.decode()
      setLogoImage(img)
      const natW = img.naturalWidth || img.width || 0
      const natH = img.naturalHeight || img.height || 0
      const clampPx = (n) => Math.max(10, Math.min(1000, Math.floor(Number(n) || 0)))
      setLogoOriginalSize({ width: natW, height: natH })
      setLogoSize({ width: clampPx(natW), height: clampPx(natH) })
      setLogoMaintainAspect(true)
    } finally {
      URL.revokeObjectURL(objectUrl)
    }
  }
  const onResetLogoSize = () => {
    const clampPx = (n) => Math.max(10, Math.min(1000, Math.floor(Number(n) || 0)))
    if (!logoOriginalSize.width || !logoOriginalSize.height) return
    setLogoSize({
      width: clampPx(logoOriginalSize.width),
      height: clampPx(logoOriginalSize.height),
    })
  }

  return (
    <div className="app">
      <div className="shell">
        <aside className="panel">
          <div className="panelInner">
            <div className="brandRow">
              <div className="brandTitle">Packly</div>
              <div className="brandMeta">Real-time 3D packaging preview</div>
            </div>

            <ControlsPanel
              draftDimensions={draftDimensions}
              onGenerate={onGenerate}
              onLogoFileSelected={onLogoFileSelected}
              setDraftDimensions={setDraftDimensions}
              setSideColor={setSideColor}
              setTopColor={setTopColor}
              sideColor={sideColor}
              topColor={topColor}
              isGenerating={isGenerating}
              logoSize={logoSize}
              setLogoSize={setLogoSize}
              logoMaintainAspect={logoMaintainAspect}
              setLogoMaintainAspect={setLogoMaintainAspect}
              logoOriginalSize={logoOriginalSize}
              onResetLogoSize={onResetLogoSize}
            />
          </div>
        </aside>

        <section className="panel">
          <div className="previewWrap">
            <div className="previewSurface">
              <div className={`dimChip ${previewVisible ? 'dimChipVisible' : ''}`}>
                {dimensionLabel} cm
              </div>
              <LoadingOverlay visible={isGenerating} />
              <ThreePreview
                dimensions={dimensions}
                isGenerating={isGenerating}
                logoImage={logoImage}
                previewVisible={previewVisible}
                sideColor={sideColor}
                topColor={topColor}
                logoSize={logoSize}
              />
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default App
