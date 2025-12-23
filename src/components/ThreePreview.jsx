import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'

const toSceneUnits = (cm) => Math.max(1, Number(cm) || 1) / 10

const createTopCanvas = () => {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  return canvas
}

const drawTopTexture = ({ canvas, topColor, logoImage, logoSize }) => {
  const ctx = canvas.getContext('2d')
  if (!ctx) return

  const size = canvas.width
  ctx.clearRect(0, 0, size, size)
  ctx.fillStyle = topColor
  ctx.fillRect(0, 0, size, size)

  if (!logoImage) return

  const padding = Math.round(size * 0.18)
  const maxW = size - padding * 2
  const maxH = size - padding * 2
  let drawW
  let drawH
  if (logoSize && Number(logoSize.width) && Number(logoSize.height)) {
    drawW = Math.min(maxW, Math.max(10, Math.floor(logoSize.width)))
    drawH = Math.min(maxH, Math.max(10, Math.floor(logoSize.height)))
  } else {
    const scale = Math.min(maxW / logoImage.width, maxH / logoImage.height, 1)
    drawW = Math.round(logoImage.width * scale)
    drawH = Math.round(logoImage.height * scale)
  }
  const x = Math.round((size - drawW) / 2)
  const y = Math.round((size - drawH) / 2)

  ctx.save()
  ctx.globalAlpha = 0.92
  ctx.shadowColor = 'rgba(0, 0, 0, 0.14)'
  ctx.shadowBlur = Math.round(size * 0.028)
  ctx.shadowOffsetY = Math.round(size * 0.01)
  ctx.drawImage(logoImage, x, y, drawW, drawH)
  ctx.restore()
}

export default function ThreePreview({
  dimensions,
  topColor,
  sideColor,
  logoImage,
  logoSize,
  previewVisible,
  isGenerating,
}) {
  const containerRef = useRef(null)

  const rendererRef = useRef(null)
  const sceneRef = useRef(null)
  const cameraRef = useRef(null)
  const meshRef = useRef(null)
  const ambientRef = useRef(null)
  const keyLightRef = useRef(null)

  const sideMaterialRef = useRef(null)
  const topMaterialRef = useRef(null)
  const topCanvasRef = useRef(null)
  const topTextureRef = useRef(null)

  const animationFrameRef = useRef(null)
  const resizeObserverRef = useRef(null)
  const baseScaleRef = useRef(1)

  const pointerRef = useRef({ x: 0, y: 0, active: false })
  const opacityRef = useRef(0)
  const targetOpacityRef = useRef(0)

  const targetSideColorRef = useRef(new THREE.Color(sideColor))
  const currentSideColorRef = useRef(new THREE.Color(sideColor))

  const latestTopColorRef = useRef(topColor)
  const latestSideColorRef = useRef(sideColor)
  const latestLogoImageRef = useRef(logoImage)
  const latestLogoSizeRef = useRef(logoSize)

  const lastDrawRef = useRef({
    topColor: null,
    logoImage: null,
    logoSize: null,
  })
  const pointersRef = useRef(new Map())
  const interactionRef = useRef({
    selected: false,
    mode: null,
    lastPos: { x: 0, y: 0 },
    offsetTarget: new THREE.Vector3(0, 0, 0),
    offsetCurrent: new THREE.Vector3(0, 0, 0),
    rotationTarget: new THREE.Vector2(0, 0),
    rotationCurrent: new THREE.Vector2(0, 0),
    scaleTarget: 1,
    scaleCurrent: 1,
    pinch: {
      active: false,
      startDist: 0,
      startAngle: 0,
      startScale: 1,
      startRotY: 0,
    },
  })

  const boxDimensions = useMemo(() => {
    const w = toSceneUnits(dimensions.width)
    const h = toSceneUnits(dimensions.height)
    const l = toSceneUnits(dimensions.length)
    return { w, h, l }
  }, [dimensions.height, dimensions.length, dimensions.width])

  useEffect(() => {
    targetOpacityRef.current = previewVisible ? 1 : 0
  }, [previewVisible])

  useEffect(() => {
    targetSideColorRef.current.set(sideColor)
    latestSideColorRef.current = sideColor
  }, [sideColor])

  useEffect(() => {
    latestTopColorRef.current = topColor
    latestLogoImageRef.current = logoImage
  }, [logoImage, topColor])

  useEffect(() => {
    latestLogoSizeRef.current = logoSize
  }, [logoSize])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const scene = new THREE.Scene()
    sceneRef.current = scene

    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 50)
    camera.position.set(2.4, 1.65, 2.55)
    camera.lookAt(0, 0, 0)
    cameraRef.current = camera

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x000000, 0)
    rendererRef.current = renderer
    container.appendChild(renderer.domElement)

    const ambient = new THREE.AmbientLight(0xffffff, 0.72)
    ambientRef.current = ambient
    scene.add(ambient)

    const keyLight = new THREE.DirectionalLight(0xffffff, 1.05)
    keyLight.position.set(2.2, 2.6, 1.2)
    keyLightRef.current = keyLight
    scene.add(keyLight)

    const topCanvas = createTopCanvas()
    topCanvasRef.current = topCanvas
    drawTopTexture({
      canvas: topCanvas,
      topColor: latestTopColorRef.current,
      logoImage: latestLogoImageRef.current,
      logoSize: latestLogoSizeRef.current,
    })

    const topTexture = new THREE.CanvasTexture(topCanvas)
    topTextureRef.current = topTexture
    topTexture.colorSpace = THREE.SRGBColorSpace
    topTexture.anisotropy = 8

    const sideMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(latestSideColorRef.current),
      roughness: 0.58,
      metalness: 0.02,
      transparent: true,
      opacity: 0,
    })
    sideMaterialRef.current = sideMaterial

    const topMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffffff'),
      roughness: 0.55,
      metalness: 0.02,
      map: topTexture,
      transparent: true,
      opacity: 0,
    })
    topMaterialRef.current = topMaterial

    currentSideColorRef.current.set(latestSideColorRef.current)
    targetSideColorRef.current.set(latestSideColorRef.current)
    opacityRef.current = 0
    targetOpacityRef.current = 0
    lastDrawRef.current.topColor = latestTopColorRef.current
    lastDrawRef.current.logoImage = latestLogoImageRef.current
    lastDrawRef.current.logoSize = latestLogoSizeRef.current

    const geometry = new THREE.BoxGeometry(1, 1, 1, 1, 1, 1)
    const materials = [sideMaterial, sideMaterial, topMaterial, sideMaterial, sideMaterial, sideMaterial]
    const mesh = new THREE.Mesh(geometry, materials)
    mesh.rotation.y = 0.55
    mesh.rotation.x = 0.12
    meshRef.current = mesh
    scene.add(mesh)

    const applySize = () => {
      const rect = container.getBoundingClientRect()
      const width = Math.max(1, Math.floor(rect.width))
      const height = Math.max(1, Math.floor(rect.height))
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }

    resizeObserverRef.current = new ResizeObserver(() => applySize())
    resizeObserverRef.current.observe(container)
    applySize()

    const getPos = (e) => {
      const rect = container.getBoundingClientRect()
      const px = (e.clientX - rect.left)
      const py = (e.clientY - rect.top)
      return { x: px, y: py, w: rect.width, h: rect.height }
    }

    const onPointerMove = (e) => {
      const p = getPos(e)
      const nx = p.x / p.w
      const ny = p.y / p.h
      pointerRef.current.x = (nx - 0.5) * 2
      pointerRef.current.y = (ny - 0.5) * 2
      pointerRef.current.active = true

      const interaction = interactionRef.current
      if (!interaction.selected) return

      const dx = p.x - interaction.lastPos.x
      const dy = p.y - interaction.lastPos.y
      interaction.lastPos = { x: p.x, y: p.y }

      if (interaction.mode === 'move') {
        const s = 0.012
        interaction.offsetTarget.x += dx * s
        interaction.offsetTarget.y += -dy * s
      } else if (interaction.mode === 'rotate') {
        const r = 0.01
        interaction.rotationTarget.y += dx * r
        interaction.rotationTarget.x += dy * r
      } else if (interaction.mode === 'pinch' && interaction.pinch.active) {
        pointersRef.current.set(e.pointerId, p)
        if (pointersRef.current.size === 2) {
          const arr = Array.from(pointersRef.current.values())
          const dxp = arr[1].x - arr[0].x
          const dyp = arr[1].y - arr[0].y
          const dist = Math.hypot(dxp, dyp)
          const angle = Math.atan2(dyp, dxp)
          const ratio = dist / interaction.pinch.startDist
          const nextScale = Math.min(3, Math.max(0.5, interaction.pinch.startScale * ratio))
          interaction.scaleTarget = nextScale
          const angleDiff = angle - interaction.pinch.startAngle
          interaction.rotationTarget.y = interaction.pinch.startRotY + angleDiff
        }
      }
    }

    const onPointerLeave = () => {
      pointerRef.current.active = false
    }

    const onPointerDown = (e) => {
      container.setPointerCapture(e.pointerId)
      const p = getPos(e)
      interactionRef.current.selected = true
      interactionRef.current.lastPos = { x: p.x, y: p.y }
      if (e.pointerType === 'mouse') {
        if (e.button === 2) {
          interactionRef.current.mode = 'rotate'
        } else {
          interactionRef.current.mode = 'move'
        }
      } else {
        pointersRef.current.set(e.pointerId, p)
        if (pointersRef.current.size === 1) {
          interactionRef.current.mode = 'move'
        } else if (pointersRef.current.size === 2) {
          const arr = Array.from(pointersRef.current.values())
          const dxp = arr[1].x - arr[0].x
          const dyp = arr[1].y - arr[0].y
          const dist = Math.hypot(dxp, dyp)
          const angle = Math.atan2(dyp, dxp)
          interactionRef.current.mode = 'pinch'
          interactionRef.current.pinch.active = true
          interactionRef.current.pinch.startDist = dist
          interactionRef.current.pinch.startAngle = angle
          interactionRef.current.pinch.startScale = interactionRef.current.scaleTarget
          interactionRef.current.pinch.startRotY = interactionRef.current.rotationTarget.y
        }
      }
    }

    const onPointerUp = (e) => {
      if (typeof container.hasPointerCapture === 'function') {
        if (container.hasPointerCapture(e.pointerId)) {
          container.releasePointerCapture(e.pointerId)
        }
      }
      if (e.pointerType !== 'mouse') {
        pointersRef.current.delete(e.pointerId)
        if (pointersRef.current.size < 2) {
          interactionRef.current.pinch.active = false
        }
        if (pointersRef.current.size === 1) {
          interactionRef.current.mode = 'move'
          const rest = Array.from(pointersRef.current.values())[0]
          interactionRef.current.lastPos = { x: rest.x, y: rest.y }
        }
        if (pointersRef.current.size === 0) {
          interactionRef.current.selected = false
          interactionRef.current.mode = null
        }
      } else {
        interactionRef.current.selected = false
        interactionRef.current.mode = null
      }
    }

    const onWheel = (e) => {
      e.preventDefault()
      const s = interactionRef.current.scaleTarget + (e.deltaY < 0 ? 0.08 : -0.08)
      interactionRef.current.scaleTarget = Math.min(3, Math.max(0.5, s))
    }

    const onContext = (e) => {
      e.preventDefault()
    }

    container.addEventListener('pointermove', onPointerMove)
    container.addEventListener('pointerleave', onPointerLeave)
    container.addEventListener('pointerdown', onPointerDown)
    container.addEventListener('pointerup', onPointerUp)
    container.addEventListener('wheel', onWheel, { passive: false })
    container.addEventListener('contextmenu', onContext)

    const clock = new THREE.Clock()
    const baseCamera = new THREE.Vector3(2.4, 1.65, 2.55)
    const lookAt = new THREE.Vector3(0, 0, 0)

    const tick = () => {
      const t = clock.getElapsedTime()

      const opacityTarget = targetOpacityRef.current
      opacityRef.current += (opacityTarget - opacityRef.current) * 0.08

      const sideMat = sideMaterialRef.current
      const topMat = topMaterialRef.current

      if (sideMat) sideMat.opacity = opacityRef.current
      if (topMat) topMat.opacity = opacityRef.current

      currentSideColorRef.current.lerp(targetSideColorRef.current, 0.08)
      if (sideMat) sideMat.color.copy(currentSideColorRef.current)

      const interaction = interactionRef.current
      container.dataset.selected = interaction.selected ? 'true' : 'false'

      interaction.offsetCurrent.lerp(interaction.offsetTarget, 0.18)
      interaction.rotationCurrent.x += (interaction.rotationTarget.x - interaction.rotationCurrent.x) * 0.14
      interaction.rotationCurrent.y += (interaction.rotationTarget.y - interaction.rotationCurrent.y) * 0.14
      interaction.scaleCurrent += (interaction.scaleTarget - interaction.scaleCurrent) * 0.18

      if (!interaction.selected) {
        interaction.offsetTarget.multiplyScalar(0.92)
        interaction.rotationTarget.multiplyScalar(0.92)
      }

      if (meshRef.current) {
        const autoFactor = interaction.selected ? 0.4 : 1
        meshRef.current.rotation.y += 0.0048 * autoFactor
        meshRef.current.rotation.x = 0.12 + Math.sin(t * 0.33) * 0.02 * autoFactor + interaction.rotationCurrent.x
        meshRef.current.rotation.y += interaction.rotationCurrent.y
        meshRef.current.position.x = interaction.offsetCurrent.x
        meshRef.current.position.y = interaction.offsetCurrent.y
        const scaled = Math.max(0.5, Math.min(3, interaction.scaleCurrent))
        meshRef.current.scale.setScalar(baseScaleRef.current * scaled)
      }

      if (keyLightRef.current) {
        keyLightRef.current.intensity = 1.02 + Math.sin(t * 0.6) * 0.08
      }

      const pointer = pointerRef.current
      const parallaxX = pointer.active ? pointer.x : 0
      const parallaxY = pointer.active ? pointer.y : 0

      camera.position.x =
        baseCamera.x + Math.sin(t * 0.22) * 0.06 + parallaxX * 0.12
      camera.position.y =
        baseCamera.y + Math.cos(t * 0.18) * 0.05 + parallaxY * -0.08
      camera.position.z = baseCamera.z + Math.sin(t * 0.16) * 0.05
      camera.lookAt(lookAt)

      renderer.render(scene, camera)
      animationFrameRef.current = window.requestAnimationFrame(tick)
    }

    animationFrameRef.current = window.requestAnimationFrame(tick)

    return () => {
      if (animationFrameRef.current) window.cancelAnimationFrame(animationFrameRef.current)
      container.removeEventListener('pointermove', onPointerMove)
      container.removeEventListener('pointerleave', onPointerLeave)
      container.removeEventListener('pointerdown', onPointerDown)
      container.removeEventListener('pointerup', onPointerUp)
      container.removeEventListener('wheel', onWheel)
      container.removeEventListener('contextmenu', onContext)
      resizeObserverRef.current?.disconnect()

      if (meshRef.current) {
        scene.remove(meshRef.current)
        meshRef.current.geometry?.dispose()
      }

      sideMaterialRef.current?.dispose()
      topMaterialRef.current?.dispose()
      topTextureRef.current?.dispose()

      renderer.dispose()
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement)
    }
  }, [])

  useEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return

    const nextGeometry = new THREE.BoxGeometry(
      boxDimensions.w,
      boxDimensions.h,
      boxDimensions.l,
      1,
      1,
      1,
    )
    const prev = mesh.geometry
    mesh.geometry = nextGeometry
    prev?.dispose()

    const maxDim = Math.max(boxDimensions.w, boxDimensions.h, boxDimensions.l)
    const fitScale = maxDim > 0 ? 1.75 / maxDim : 1
    mesh.scale.setScalar(fitScale)
    baseScaleRef.current = fitScale
    interactionRef.current.scaleTarget = 1
    interactionRef.current.scaleCurrent = 1
  }, [boxDimensions.h, boxDimensions.l, boxDimensions.w])

  useEffect(() => {
    const topCanvas = topCanvasRef.current
    const topTexture = topTextureRef.current
    if (!topCanvas || !topTexture) return

    const needsRedraw =
      lastDrawRef.current.topColor !== topColor ||
      lastDrawRef.current.logoImage !== logoImage ||
      lastDrawRef.current.logoSize !== logoSize
    if (!needsRedraw) return

    drawTopTexture({ canvas: topCanvas, topColor, logoImage, logoSize })
    topTexture.needsUpdate = true
    lastDrawRef.current.topColor = topColor
    lastDrawRef.current.logoImage = logoImage
    lastDrawRef.current.logoSize = logoSize
  }, [logoImage, logoSize, topColor])

  useEffect(() => {
    if (!isGenerating) return
    targetOpacityRef.current = 0
  }, [isGenerating])

  return <div ref={containerRef} className="threeContainer" />
}
