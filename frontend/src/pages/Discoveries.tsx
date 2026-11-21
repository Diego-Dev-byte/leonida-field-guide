import { useEffect, useRef, useState } from 'react';
import { Camera, Download } from 'lucide-react';
import { useLanguage } from '../i18n/locale';

type Marker = { x: number; y: number; label: string };
export default function Discoveries() {
  const en = useLanguage() === 'en';
  const [photo, setPhoto] = useState<HTMLImageElement>();
  const [marks, setMarks] = useState<Marker[]>([]);
  const [error, setError] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const sequence = useRef(0);
  async function load(file?: File) {
    if (!file) return;
    const id = ++sequence.current;
    const url = URL.createObjectURL(file);
    try {
      const img = new Image();
      img.src = url;
      await img.decode();
      if (id === sequence.current) { setPhoto(img); setMarks([]); setError(''); }
    } catch {
      if (id === sequence.current) setError(en ? 'Choose a readable image.' : 'Escolha uma imagem que possa ser aberta.');
    } finally { URL.revokeObjectURL(url); }
  }
  useEffect(() => {
    const el = canvas.current;
    const ctx = el?.getContext('2d');
    if (!photo || !el || !ctx) return;
    const scale = Math.min(1, 1920 / Math.max(photo.width, photo.height));
    el.width = Math.max(1, Math.round(photo.width * scale));
    el.height = Math.max(1, Math.round(photo.height * scale));
    ctx.drawImage(photo, 0, 0, el.width, el.height);
    const radius = Math.max(3, Math.min(el.width, el.height) / 38);
    marks.forEach(({x,y}, i) => {
      const cx = Math.max(radius, Math.min(el.width-radius, x*el.width));
      const cy = Math.max(radius, Math.min(el.height-radius, y*el.height));
      ctx.beginPath(); ctx.arc(cx,cy,radius,0,Math.PI*2);
      ctx.fillStyle = '#d7ff59'; ctx.fill(); ctx.strokeStyle = '#101611'; ctx.stroke();
      ctx.fillStyle = '#101611'; ctx.font = 'bold '+radius+'px sans-serif';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i+1),cx,cy);
    });
  }, [photo, marks]);
  function save() {
    const source = canvas.current;
    if (!source) return;
    const out = document.createElement('canvas');
    out.width = Math.max(720, source.width);
    const height = Math.round(source.height * Math.min(1,out.width/source.width));
    out.height = height + 56 + marks.length * 38;
    const ctx = out.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#17221f'; ctx.fillRect(0,0,out.width,out.height);
    ctx.drawImage(source,(out.width-source.width)/2,0);
    ctx.fillStyle = '#d7ff59'; ctx.font = 'bold 20px sans-serif';
    ctx.fillText('LEONIDA / FIELD GUIDE',20,height+34);
    ctx.fillStyle = 'white'; ctx.font = '18px sans-serif';
    marks.forEach((m,i) => ctx.fillText((i+1)+'   '+m.label,20,height+72+i*38,out.width-40));
    const link = document.createElement('a'); link.download = 'leonida-captura.png';
    link.href = out.toDataURL('image/png'); link.click();
  }
  return <section className="workspace-page capture" data-no-translate>
    <header><Camera size={30}/><h1>{en ? 'Capture studio' : 'Estúdio de capturas'}</h1>
    <p>{en ? 'Turn a screenshot into an illustrated guide. Your image stays in this browser.' : 'Transforme um print em um guia ilustrado. Sua imagem fica neste navegador.'}</p></header>
    <label className="panel field-label">{en ? 'Open a screenshot' : 'Abrir um print do jogo'}
      <input type="file" accept="image/png,image/jpeg,image/webp" onChange={e => { void load(e.target.files?.[0]); e.target.value=''; }}/>
    </label>
    {error && <p role="alert">{error}</p>}
    {photo && <><p>{en ? 'Tap the image to place a pin, then describe it below.' : 'Toque na imagem para colocar um pino e descreva o detalhe abaixo.'}</p>
    <canvas ref={canvas} aria-label={en ? 'Annotated screenshot' : 'Captura anotada'} onClick={e => {
      const r = e.currentTarget.getBoundingClientRect();
      const mark = {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height,label:''};
      setMarks(prev => [...prev, mark]);
    }}/>
    <button className="button outline" onClick={() => setMarks(prev => [...prev,{x:.5,y:.5,label:''}])}>{en ? 'Add pin at center' : 'Adicionar pino no centro'}</button>
    {marks.map((m,i) => <fieldset className="panel" key={i}><legend>{en ? 'Pin' : 'Pino'} {i+1}</legend>
      <input aria-label={en ? 'Description' : 'Descrição'} placeholder={en ? 'Describe the detail' : 'Descreva o detalhe'} maxLength={110} value={m.label} onChange={e => setMarks(marks.map((v,j) => j===i ? {...v,label:e.target.value} : v))}/>
      {(['x','y'] as const).map(axis => <label key={axis}>{axis==='x' ? 'Horizontal' : 'Vertical'} <input type="range" min="0" max="100" value={Math.round(m[axis]*100)} onChange={e => setMarks(marks.map((v,j) => j===i ? {...v,[axis]:Number(e.target.value)/100} : v))}/></label>)}
      <button className="text-button" onClick={() => setMarks(marks.filter((_,j) => i!==j))}>{en ? 'Remove' : 'Remover'}</button></fieldset>)}
    <button className="button lime" onClick={save}><Download size={16}/>{en ? 'Download annotated PNG' : 'Baixar captura anotada'}</button></>}
  </section>;
}
