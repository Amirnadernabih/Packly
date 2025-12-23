export default function LoadingOverlay({ visible }) {
  if (!visible) return null

  return (
    <div className="loadingOverlay" role="status" aria-live="polite" aria-label="Generating preview">
      <div className="loadingCard">
        <div className="spinner" />
        <div className="loadingText">Preparing preview</div>
      </div>
    </div>
  )
}

