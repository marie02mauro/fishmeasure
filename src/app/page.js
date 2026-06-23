'use client'
import { useState, useCallback, useRef } from 'react'
import styles from './page.module.css'

const STATUS = { PENDING: 'pending', PROCESSING: 'processing', DONE: 'done', ERROR: 'error' }

export default function Home() {
  const [queue, setQueue] = useState([])
  const [isProcessing, setIsProcessing] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef(null)

  const addFiles = useCallback((files) => {
    const imageFiles = Array.from(files).filter(f => f.type.startsWith('image/'))
    imageFiles.forEach(file => {
      const reader = new FileReader()
      reader.onload = (e) => {
        setQueue(prev => [...prev, {
          id: `${Date.now()}-${Math.random()}`,
          file,
          dataUrl: e.target.result,
          status: STATUS.PENDING,
          result: null,
          error: null
        }])
      }
      reader.readAsDataURL(file)
    })
  }, [])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragging(false)
    addFiles(e.dataTransfer.files)
  }, [addFiles])

  const removeItem = useCallback((id) => {
    setQueue(prev => prev.filter(i => i.id !== id))
  }, [])

  const analyzeAll = async () => {
    const pending = queue.filter(i => i.status === STATUS.PENDING)
    if (!pending.length || isProcessing) return
    setIsProcessing(true)

    for (const item of pending) {
      setQueue(prev => prev.map(i => i.id === item.id ? { ...i, status: STATUS.PROCESSING } : i))

      try {
        const base64 = item.dataUrl.split(',')[1]
        const mediaType = item.file.type || 'image/jpeg'

        const res = await fetch('/api/analyze', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageData: base64, mediaType, filename: item.file.name })
        })

        const data = await res.json()
        if (!res.ok || !data.success) throw new Error(data.error || 'Analysis failed')

        setQueue(prev => prev.map(i =>
          i.id === item.id ? { ...i, status: STATUS.DONE, result: data.result } : i
        ))
      } catch (err) {
        setQueue(prev => prev.map(i =>
          i.id === item.id ? { ...i, status: STATUS.ERROR, error: err.message } : i
        ))
      }
    }
    setIsProcessing(false)
  }

  const exportCSV = () => {
    const rows = [['filename', 'length_cm', 'confidence', 'species', 'notes', 'card_visible']]
    queue.filter(i => i.status === STATUS.DONE).forEach(item => {
      const r = item.result
      rows.push([item.file.name, r.length_cm ?? '', r.confidence ?? '', r.species ?? '', (r.notes ?? '').replace(/,/g, ';'), r.card_visible ?? ''])
    })
    const csv = rows.map(r => r.join(',')).join('\n')
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    a.download = `fishmeasure_${new Date().toISOString().slice(0, 10)}.csv`
    a.click()
  }

  const completed = queue.filter(i => i.status === STATUS.DONE && i.result?.length_cm)
  const lengths = completed.map(i => i.result.length_cm)
  const avg = lengths.length ? (lengths.reduce((a, b) => a + b, 0) / lengths.length).toFixed(1) : null
  const min = lengths.length ? Math.min(...lengths).toFixed(1) : null
  const max = lengths.length ? Math.max(...lengths).toFixed(1) : null
  const pending = queue.filter(i => i.status === STATUS.PENDING)
  const progress = queue.length > 0 ? (queue.filter(i => i.status === STATUS.DONE || i.status === STATUS.ERROR).length / queue.length) * 100 : 0

  return (
    <main className={styles.main}>
      <div className={styles.scanLine} />

      <div className={styles.container}>
        {/* Header */}
        <header className={styles.header}>
          <div className={styles.fishSvg}>
            <svg viewBox="0 0 60 34" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M52 17C52 17 60 10 60 17C60 24 52 17 52 17Z" fill="#00e5ff" opacity="0.9"/>
              <ellipse cx="27" cy="17" rx="25" ry="13" fill="rgba(0,229,255,0.08)" stroke="#00e5ff" strokeWidth="1.5"/>
              <circle cx="40" cy="13" r="2.5" fill="#00e5ff"/>
              <path d="M2 17C10 7 20 4 27 4" stroke="#00e5ff" strokeWidth="1" opacity="0.35"/>
            </svg>
          </div>
          <h1 className={styles.h1}>FishMeasure</h1>
          <p className={styles.tagline}>AI Length Estimation · Credit Card Scale</p>
          <div className={styles.badge}>
            <span className={styles.dot} />
            RI DEM · Albie &amp; Bonito Volunteer Survey
          </div>
        </header>

        {/* Drop Zone */}
        <div
          className={`${styles.dropZone} ${isDragging ? styles.dragging : ''}`}
          onClick={() => fileInputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true) }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
        >
          <span className={styles.dropEmoji}>🐟</span>
          <div className={styles.dropTitle}>Drop catch photos here</div>
          <p className={styles.dropSub}>
            Tap to browse · Multiple files OK<br />
            <span>Credit card must be visible on the fish</span>
          </p>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            capture="environment"
            style={{ display: 'none' }}
            onChange={e => addFiles(e.target.files)}
          />
        </div>

        <div className={styles.infoBox}>
          <strong>How to photograph:</strong> Place your loyalty/credit card flat on the fish, shoot straight down. Keep the whole fish and card in frame for best accuracy.
        </div>

        {/* Queue */}
        {queue.length > 0 && (
          <div className={styles.queueSection}>
            <div className={styles.queueHeader}>
              <span className={styles.queueLabel}>{queue.length} photo{queue.length !== 1 ? 's' : ''}</span>
              <div className={styles.queueActions}>
                <button className={styles.btnGhost} onClick={() => setQueue([])} disabled={isProcessing}>Clear</button>
                <button className={styles.btnPrimary} onClick={analyzeAll} disabled={isProcessing || pending.length === 0}>
                  {isProcessing ? 'Analyzing...' : `Analyze ${pending.length > 0 ? pending.length : 'All'} →`}
                </button>
              </div>
            </div>

            {isProcessing && (
              <div className={styles.progressTrack}>
                <div className={styles.progressFill} style={{ width: `${progress}%` }} />
              </div>
            )}

            <div className={styles.grid}>
              {queue.map(item => (
                <div key={item.id} className={styles.card}>
                  <img src={item.dataUrl} alt={item.file.name} className={styles.cardImg} />
                  {item.status === STATUS.PROCESSING && <div className={styles.shimmer} />}
                  <div className={styles.cardOverlay}>
                    <div className={styles.cardFilename}>{item.file.name}</div>
                    <div className={`${styles.cardStatus} ${styles[item.status]}`}>
                      {item.status === STATUS.PENDING && 'PENDING'}
                      {item.status === STATUS.PROCESSING && 'ANALYZING…'}
                      {item.status === STATUS.DONE && 'MEASURED'}
                      {item.status === STATUS.ERROR && 'ERROR'}
                    </div>
                    {item.result?.length_cm && (
                      <div className={styles.cardLength}>{item.result.length_cm} cm</div>
                    )}
                  </div>
                  {item.status === STATUS.PENDING && (
                    <button className={styles.cardRemove} onClick={() => removeItem(item.id)}>✕</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Results */}
        {completed.length > 0 && (
          <div className={styles.resultsSection}>
            <div className={styles.resultsHeader}>
              <h2 className={styles.resultsTitle}>Results</h2>
              <button className={styles.exportBtn} onClick={exportCSV}>↓ Export CSV</button>
            </div>

            <div className={styles.statsBar}>
              <div className={styles.statCell}>
                <div className={styles.statValue}>{completed.length}</div>
                <div className={styles.statLabel}>Measured</div>
              </div>
              <div className={styles.statCell}>
                <div className={styles.statValue}>{avg}</div>
                <div className={styles.statLabel}>Avg (cm)</div>
              </div>
              <div className={styles.statCell}>
                <div className={styles.statValue}>{min}–{max}</div>
                <div className={styles.statLabel}>Range (cm)</div>
              </div>
            </div>

            <div className={styles.tableWrap}>
              <table className={styles.table}>
                <thead>
                  <tr>
                    <th>Photo</th>
                    <th>Length</th>
                    <th>Confidence</th>
                    <th className={styles.hideSmall}>Species / Notes</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.filter(i => i.status === STATUS.DONE || i.status === STATUS.ERROR).map(item => {
                    const r = item.result || {}
                    const conf = r.confidence || 0
                    const confClass = conf >= 70 ? styles.barHigh : conf >= 40 ? styles.barMed : styles.barLow
                    return (
                      <tr key={item.id}>
                        <td><img src={item.dataUrl} alt="" className={styles.thumb} /></td>
                        <td>
                          {r.length_cm
                            ? <><span className={styles.lengthVal}>{r.length_cm}</span><span className={styles.unit}> cm</span></>
                            : <span className={styles.errorText}>—</span>
                          }
                        </td>
                        <td>
                          <div className={styles.confBar}>
                            <div className={styles.barTrack}>
                              <div className={`${styles.barFill} ${confClass}`} style={{ width: `${conf}%` }} />
                            </div>
                            <span className={styles.confNum}>{conf}%</span>
                          </div>
                        </td>
                        <td className={`${styles.notesCell} ${styles.hideSmall}`}>
                          {r.species && <div className={styles.speciesName}>{r.species}</div>}
                          <div className={styles.notesText}>{r.notes || (item.error ? <span className={styles.errorText}>{item.error}</span> : '—')}</div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <footer className={styles.footer}>
          <p>FishMeasure · RI DEM Albie &amp; Bonito Volunteer Program</p>
          <p>Submit catches: <a href="mailto:DEM.AlbiesBonito@dem.ri.gov">DEM.AlbiesBonito@dem.ri.gov</a></p>
        </footer>
      </div>
    </main>
  )
}
