'use client';
import { useState, useRef } from 'react';

const HF_URL = process.env.NEXT_PUBLIC_HF_API_URL || '';
const CLASSES: Record<string, { label: string; color: string }> = {
  D00: { label: 'D00 — Longitudinal crack', color: '#d97706' },
  D10: { label: 'D10 — Transverse crack', color: '#2563eb' },
  D20: { label: 'D20 — Alligator crack', color: '#dc2626' },
  D40: { label: 'D40 — Pothole', color: '#059669' },
};

const MODELS = [
  { id: 'yolo11n' as const, name: 'YOLO11n', tag: 'Fast screening', map: '45.14%', gflops: '6.4 GFLOPs', params: '2.58M params', speed: '2.4–2.8× faster' },
  { id: 'yolo11s' as const, name: 'YOLO11s', tag: 'Accurate verification', map: '48.67%', gflops: '21.4 GFLOPs', params: '9.41M params', speed: 'Higher accuracy' },
];

type Detection = { class: string; confidence: number; bbox: number[] };

const card: React.CSSProperties = { background: '#fff', border: '1px solid #e2e8f0', borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(15,23,42,0.06)' };
const stepBadge: React.CSSProperties = { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 28, height: 28, borderRadius: '50%', background: '#0f172a', color: '#fff', fontSize: 14, fontWeight: 700, marginRight: 10 };
const chip: React.CSSProperties = { display: 'inline-block', background: '#f1f5f9', border: '1px solid #e2e8f0', borderRadius: 999, padding: '4px 12px', fontSize: 13, fontWeight: 600, color: '#334155', marginRight: 8, marginBottom: 8 };

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [model, setModel] = useState<'yolo11n' | 'yolo11s'>('yolo11n');
  const [conf, setConf] = useState(0.25);
  const [result, setResult] = useState<{ image: string; detections: Detection[]; inference_ms: number; model: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [converting, setConverting] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const isHeic = (f: File) => /heic|heif/i.test(f.type) || /\.hei[cf]$/i.test(f.name);

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    setResult(null); setError('');
    let uploadFile = f;
    if (isHeic(f)) {
      // iPhone photos are HEIC: browsers cannot preview them and the
      // backend cannot read them, so convert to JPEG in the browser first.
      setConverting(true);
      try {
        const heic2any = (await import('heic2any')).default;
        const out = await heic2any({ blob: f, toType: 'image/jpeg', quality: 0.9 });
        const blob = Array.isArray(out) ? out[0] : out;
        uploadFile = new File([blob], f.name.replace(/\.hei[cf]$/i, '.jpg'), { type: 'image/jpeg' });
      } catch {
        setError('This iPhone photo (HEIC) could not be converted. Please upload a JPG or PNG photo instead — or take a screenshot of the photo and upload that.');
        setConverting(false);
        return;
      }
      setConverting(false);
    }
    setFile(uploadFile);
    setPreview(URL.createObjectURL(uploadFile));
  };

  const detect = async () => {
    if (!file) { setError('Please upload a road image first.'); return; }
    if (!HF_URL) { setError('Backend API URL is not set. Please set NEXT_PUBLIC_HF_API_URL in Vercel.'); return; }
    setLoading(true); setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('model', model);
      fd.append('conf', String(conf));
      const res = await fetch(`${HF_URL.replace(/\/$/, '')}/predict`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error(`Backend error: ${res.status}. Please try again.`);
      setResult(await res.json());
    } catch (e: any) {
      const msg = e?.message || '';
      setError(msg.includes('Failed to fetch')
        ? 'Could not reach the backend — it may be waking up (free plan). Please wait about a minute and press Detect again.'
        : (msg || 'Detection failed. Please try again.'));
    }
    finally { setLoading(false); }
  };

  const counts = result ? result.detections.reduce((a, d) => { a[d.class] = (a[d.class] || 0) + 1; return a; }, {} as Record<string, number>) : {};

  return (
    <div style={{ minHeight: '100vh', background: '#f1f5f9', color: '#0f172a', fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif' }}>
      <style>{`@media (max-width: 860px){ .rd-grid{grid-template-columns:1fr !important;} .rd-stats{grid-template-columns:1fr 1fr !important;} }`}</style>

      {/* Header */}
      <header style={{ background: '#0f172a', color: '#fff', padding: '36px 24px 28px' }}>
        <div style={{ maxWidth: 1080, margin: '0 auto' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            <span style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}>RDD2020 · RDD2022</span>
            <span style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}>YOLO11n vs YOLO11s</span>
            <span style={{ background: '#1e293b', border: '1px solid #334155', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 600 }}>Riphah International University</span>
          </div>
          <h1 style={{ margin: 0, fontSize: 34, lineHeight: 1.2, letterSpacing: '-0.5px' }}>Road Damage Detection — YOLO11</h1>
          <p style={{ margin: '10px 0 0', color: '#cbd5e1', fontSize: 16, maxWidth: 760, lineHeight: 1.6 }}>
            Capacity, Efficiency and Robustness of YOLO11 Variants for Multinational Road Damage Detection.
            Upload a road image and detect longitudinal cracks, transverse cracks, alligator cracks and potholes.
          </p>
        </div>
      </header>

      <main style={{ maxWidth: 1080, margin: '0 auto', padding: '24px 24px 48px' }}>
        <div className="rd-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, alignItems: 'start' }}>

          {/* Left — controls */}
          <section style={card}>
            <h2 style={{ margin: '0 0 12px', fontSize: 18 }}><span style={stepBadge}>1</span>Upload an image</h2>
            <div
              onClick={() => inputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={e => { e.preventDefault(); setDragOver(false); onFile(e.dataTransfer.files?.[0]); }}
              style={{ border: `2px dashed ${dragOver ? '#2563eb' : '#cbd5e1'}`, borderRadius: 12, padding: 24, textAlign: 'center', cursor: 'pointer', background: dragOver ? '#eff6ff' : '#f8fafc' }}
            >
              <div style={{ fontSize: 28 }}>📷</div>
              <p style={{ margin: '8px 0 4px', fontWeight: 600 }}>{converting ? 'Converting iPhone photo…' : (file ? file.name : 'Click to browse, or drag & drop a road image here')}</p>
              <p style={{ margin: 0, fontSize: 13, color: '#64748b' }}>JPG, PNG — iPhone (HEIC) photos are converted automatically</p>
              <input ref={inputRef} type="file" accept="image/*" hidden onChange={e => onFile(e.target.files?.[0])} />
            </div>
            {preview && (
              <div>
                <img src={preview} alt="preview" style={{ width: '100%', marginTop: 14, borderRadius: 12, border: '1px solid #e2e8f0' }} />
                <button onClick={() => { setFile(null); setPreview(''); setResult(null); }} style={{ marginTop: 10, background: 'none', border: 0, color: '#dc2626', cursor: 'pointer', fontSize: 14, padding: 0 }}>Remove image</button>
              </div>
            )}

            <h2 style={{ margin: '24px 0 12px', fontSize: 18 }}><span style={stepBadge}>2</span>Choose a model</h2>
            <div style={{ display: 'grid', gap: 10 }}>
              {MODELS.map(m => (
                <label key={m.id} onClick={() => setModel(m.id)} style={{ display: 'block', border: `2px solid ${model === m.id ? '#2563eb' : '#e2e8f0'}`, borderRadius: 12, padding: '12px 14px', cursor: 'pointer', background: model === m.id ? '#eff6ff' : '#fff' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <b style={{ fontSize: 15 }}>{m.name} <span style={{ fontWeight: 500, color: '#64748b' }}>— {m.tag}</span></b>
                    <span style={{ fontSize: 13, fontWeight: 700, color: '#2563eb' }}>mAP@0.5 {m.map}</span>
                  </div>
                  <div style={{ fontSize: 13, color: '#64748b', marginTop: 4 }}>{m.gflops} · {m.params} · {m.speed}</div>
                </label>
              ))}
            </div>

            <div style={{ marginTop: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ fontWeight: 600, fontSize: 14 }}>Confidence threshold</label>
                <span style={{ background: '#0f172a', color: '#fff', borderRadius: 999, padding: '2px 10px', fontSize: 13, fontWeight: 700 }}>{conf.toFixed(2)}</span>
              </div>
              <input type="range" min={0.05} max={0.85} step={0.01} value={conf} onChange={e => setConf(Number(e.target.value))} style={{ width: '100%', marginTop: 10, accentColor: '#2563eb' }} />
              <p style={{ margin: '6px 0 0', fontSize: 13, color: '#64748b' }}>The paper recommends a validation-calibrated threshold instead of a fixed 0.25.</p>
            </div>

            <button onClick={detect} disabled={loading || converting || !file} style={{ marginTop: 20, width: '100%', padding: '13px 18px', background: loading || converting || !file ? '#94a3b8' : '#2563eb', color: '#fff', borderRadius: 10, border: 0, cursor: loading || converting || !file ? 'not-allowed' : 'pointer', fontSize: 16, fontWeight: 700 }}>
              {loading ? 'Detecting… please wait' : (converting ? 'Converting photo…' : 'Detect Damage')}
            </button>
            {loading && <p style={{ fontSize: 13, color: '#64748b', margin: '10px 0 0', textAlign: 'center' }}>First request can take up to a minute while the free backend wakes up.</p>}
            {error && <p style={{ color: '#dc2626', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: '10px 12px', fontSize: 14 }}>{error}</p>}
          </section>

          {/* Right — result */}
          <section style={card}>
            <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>Result</h2>
            {result ? (<>
              <img src={`data:image/jpeg;base64,${result.image}`} alt="detection" style={{ width: '100%', borderRadius: 12, border: '1px solid #e2e8f0' }} />
              <div style={{ marginTop: 14 }}>
                <span style={chip}>Model: {result.model}</span>
                <span style={chip}>Inference: {result.inference_ms.toFixed(1)} ms</span>
                <span style={chip}>Total detections: {result.detections.length}</span>
              </div>
              {result.detections.length === 0 ? (
                <p style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: '10px 12px' }}>No damage detected at this confidence. Try a lower confidence threshold.</p>
              ) : (<>
                <h3 style={{ fontSize: 15, margin: '16px 0 8px' }}>Damage counts</h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {Object.entries(counts).map(([k, v]) => (
                    <li key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #f1f5f9' }}>
                      <span><span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', background: CLASSES[k]?.color || '#64748b', marginRight: 8 }} />{CLASSES[k]?.label || k}</span>
                      <b>{v}</b>
                    </li>
                  ))}
                </ul>
                <h3 style={{ fontSize: 15, margin: '16px 0 8px' }}>Detections</h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                  {result.detections.map((d, i) => (
                    <li key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #f1f5f9', fontSize: 14 }}>
                      <span>{d.class} — {CLASSES[d.class]?.label.split('— ')[1] || ''}</span>
                      <b>{(d.confidence * 100).toFixed(1)}%</b>
                    </li>
                  ))}
                </ul>
              </>)}
              <a href={`data:image/jpeg;base64,${result.image}`} download="road-damage-result.jpg" style={{ display: 'inline-block', marginTop: 16, color: '#2563eb', fontWeight: 600, fontSize: 14 }}>Download annotated image ↓</a>
            </>) : (
              <div style={{ border: '2px dashed #e2e8f0', borderRadius: 12, padding: '48px 20px', textAlign: 'center', color: '#64748b' }}>
                <div style={{ fontSize: 32 }}>🔍</div>
                <p style={{ margin: '10px 0 0', fontWeight: 600, color: '#334155' }}>No result yet</p>
                <p style={{ margin: '6px 0 0', fontSize: 14 }}>Upload an image and click Detect to see the annotated result here.</p>
              </div>
            )}
          </section>
        </div>

        {/* Paper comparison */}
        <section style={{ ...card, marginTop: 20 }}>
          <h2 style={{ margin: '0 0 4px', fontSize: 18 }}>Paper comparison — YOLO11n vs YOLO11s</h2>
          <p style={{ margin: '0 0 16px', fontSize: 14, color: '#64748b' }}>RDD2022, 3 seeds · mAP@0.5 · Two-stage idea: YOLO11n for fast screening, YOLO11s for verification.</p>
          <div className="rd-stats" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
            {[
              { v: '48.67%', l: 'YOLO11s mAP@0.5 (± 0.74%)' },
              { v: '45.14%', l: 'YOLO11n mAP@0.5 (± 0.51%)' },
              { v: '+3.53 pp', l: 'Accuracy gain (YOLO11s)' },
              { v: '2.4–2.8×', l: 'YOLO11n faster' },
            ].map(s => (
              <div key={s.l} style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 12, padding: 14 }}>
                <div style={{ fontSize: 22, fontWeight: 800 }}>{s.v}</div>
                <div style={{ fontSize: 13, color: '#64748b', marginTop: 2 }}>{s.l}</div>
              </div>
            ))}
          </div>
          <p style={{ fontSize: 14, color: '#475569', lineHeight: 1.6, marginBottom: 8 }}>YOLO11n uses 3.3× fewer FLOPs (6.4 vs 21.4 GFLOPs). D20 is easiest to detect; D10 / D40 are hardest. Norway &amp; India had the lowest performance — local validation is recommended before deployment.</p>
          <div>
            {Object.entries(CLASSES).map(([k, c]) => (
              <span key={k} style={chip}><span style={{ display: 'inline-block', width: 9, height: 9, borderRadius: '50%', background: c.color, marginRight: 6 }} />{c.label}</span>
            ))}
          </div>
        </section>

        <footer style={{ textAlign: 'center', color: '#64748b', fontSize: 13, marginTop: 28, lineHeight: 1.6 }}>
          Faculty of Computing, Riphah International University, Islamabad, Pakistan<br />
          Daniyal Asghar · Tajamul Shahzad · Hamza Rafiq · Usman Sharif · Daniyal Saeed · Syed Ahmad Ebrahim Hashmi
        </footer>
      </main>
    </div>
  );
}
