'use client';
import { useState } from 'react';

const HF_URL = process.env.NEXT_PUBLIC_HF_API_URL || '';
const CLASSES: Record<string, { label: string; color: string }> = {
  D00: { label: 'D00 — Longitudinal crack', color: '#f59e0b' },
  D10: { label: 'D10 — Transverse crack', color: '#3b82f6' },
  D20: { label: 'D20 — Alligator crack', color: '#ef4444' },
  D40: { label: 'D40 — Pothole', color: '#10b981' },
};

type Detection = { class: string; confidence: number; bbox: number[] };

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string>('');
  const [model, setModel] = useState<'yolo11n' | 'yolo11s'>('yolo11n');
  const [conf, setConf] = useState(0.25);
  const [result, setResult] = useState<{ image: string; detections: Detection[]; inference_ms: number; model: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onFile = (f: File | undefined) => {
    if (!f) return;
    setFile(f); setResult(null); setError('');
    setPreview(URL.createObjectURL(f));
  };

  const detect = async () => {
    if (!file) { setError('Pehle ek road image upload karein.'); return; }
    if (!HF_URL) { setError('HF API URL set nahi hai. Vercel mein NEXT_PUBLIC_HF_API_URL set karein.'); return; }
    setLoading(true); setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('model', model);
      fd.append('conf', String(conf));
      const res = await fetch(`${HF_URL.replace(/\/$/, '')}/predict`, { method: 'POST', body: fd });
      if (!res.ok) throw new Error(`HF Space error: ${res.status}`);
      setResult(await res.json());
    } catch (e: any) { setError(e.message || 'Detection fail ho gayi.'); }
    finally { setLoading(false); }
  };

  const counts = result ? result.detections.reduce((a, d) => { a[d.class] = (a[d.class] || 0) + 1; return a; }, {} as Record<string, number>) : {};

  return (
    <main style={{ maxWidth: 980, margin: '0 auto', padding: 24, fontFamily: 'system-ui, sans-serif' }}>
      <h1>Road Damage Detection — YOLO11</h1>
      <p>Capacity, Efficiency and Robustness of YOLO11 Variants for Multinational Road Damage Detection · RDD2020 / RDD2022 · Riphah International University</p>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <section style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: 16 }}>
          <h2>1 · Image upload karein</h2>
          <input type="file" accept="image/*" onChange={e => onFile(e.target.files?.[0])} />
          {preview && <img src={preview} alt="preview" style={{ width: '100%', marginTop: 12, borderRadius: 8 }} />}
          <h2 style={{ marginTop: 20 }}>2 · Model choose karein</h2>
          <label><input type="radio" checked={model === 'yolo11n'} onChange={() => setModel('yolo11n')} /> YOLO11n — Fast screening · 6.4 GFLOPs · mAP@0.5 45.14%</label><br />
          <label><input type="radio" checked={model === 'yolo11s'} onChange={() => setModel('yolo11s')} /> YOLO11s — Accurate verification · 21.4 GFLOPs · mAP@0.5 48.67%</label>
          <div style={{ marginTop: 12 }}>
            <label>Confidence: {conf.toFixed(2)} (paper mein fixed 0.25 ki bajaye validation-calibrated threshold recommend kiya gaya hai)</label>
            <input type="range" min={0.05} max={0.85} step={0.01} value={conf} onChange={e => setConf(Number(e.target.value))} style={{ width: '100%' }} />
          </div>
          <button onClick={detect} disabled={loading} style={{ marginTop: 16, padding: '10px 18px', background: '#111827', color: '#fff', borderRadius: 8, border: 0, cursor: 'pointer' }}>
            {loading ? 'Detecting…' : 'Detect Damage'}
          </button>
          {error && <p style={{ color: '#dc2626' }}>{error}</p>}
        </section>

        <section style={{ border: '1px solid #e5e7eb', borderRadius: 12, padding: 16 }}>
          <h2>Result</h2>
          {result ? (<>
            <img src={`data:image/jpeg;base64,${result.image}`} alt="detection" style={{ width: '100%', borderRadius: 8 }} />
            <p>Model: {result.model} · Inference: {result.inference_ms.toFixed(1)} ms · Total detections: {result.detections.length}</p>
            <ul>{Object.entries(counts).map(([k, v]) => <li key={k}><b>{k}</b> — {CLASSES[k]?.label || k}: {v}</li>)}</ul>
            <ul>{result.detections.map((d, i) => <li key={i}>{d.class} — {(d.confidence * 100).toFixed(1)}%</li>)}</ul>
          </>) : <p>Abhi tak koi result nahi. Image upload karke Detect dabayein.</p>}
        </section>
      </div>

      <section style={{ marginTop: 24, border: '1px solid #e5e7eb', borderRadius: 12, padding: 16 }}>
        <h2>Paper comparison — YOLO11n vs YOLO11s (RDD2022, 3 seeds)</h2>
        <p>YOLO11s: mAP@0.5 <b>48.67% ± 0.74%</b> · YOLO11n: <b>45.14% ± 0.51%</b> (+3.53 pp gain) · YOLO11n 3.3× fewer FLOPs, 2.4–2.8× faster · D20 easiest, D10 / D40 hardest · Norway &amp; India mein sab se kam performance — local validation zaroori hai.</p>
        <p>Classes: D00 Longitudinal crack · D10 Transverse crack · D20 Alligator crack · D40 Pothole</p>
      </section>
    </main>
  );
}
