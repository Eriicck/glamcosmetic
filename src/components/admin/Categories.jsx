import React from 'react';
import { Plus, Trash2, ChevronUp, ChevronDown, Image, Upload } from 'lucide-react';
import { S, Field, Toggle, PageHeader } from './ui';
import { uploadToCloudinary } from '../../lib/firebase';
import { uid } from '../../lib/siteConfig';

// ─── CATEGORÍAS ────────────────────────────────────────────
export default function CategoriesSection({ config, onChange }) {
  const cats = config.categories || [];
  const upd    = nw => onChange({ ...config, categories: nw });
  const move   = (i,d) => { const arr=[...cats],j=i+d; if(j<0||j>=arr.length)return; [arr[i],arr[j]]=[arr[j],arr[i]]; upd(arr); };
  const edit   = (i,k,v) => upd(cats.map((c,idx)=>idx===i?{...c,[k]:v}:c));
  const remove = i => upd(cats.filter((_,idx)=>idx!==i));
  const add    = () => upd([...cats,{id:uid(),label:'Nueva categoría',img:'',visible:true}]);

  return (
    <div className="space-y-4">
      <PageHeader title="Categorías" subtitle="Aparecen en la portada (sección «Compra por categoría») en este orden. Toca Guardar para publicar."
        actions={<button onClick={add} className={`${S.btn} ${S.btnPrimary}`}><Plus size={16}/> Nueva categoría</button>}/>
      {cats.map((cat,i)=>(
        <div key={cat.id} className={`${S.card} ${!cat.visible?'opacity-50':''}`}>
          <div className="flex items-center gap-4">
            <div className="flex flex-col gap-0.5">
              <button onClick={()=>move(i,-1)} className="text-gray-300 hover:text-[#D2006E]"><ChevronUp size={16}/></button>
              <span className="text-[12px] md:text-[10px] text-center text-gray-400 font-bold">{i+1}</span>
              <button onClick={()=>move(i,1)} className="text-gray-300 hover:text-[#D2006E]"><ChevronDown size={16}/></button>
            </div>
            <div className="w-12 h-16 rounded-xl overflow-hidden bg-pink-50 flex-shrink-0 border border-pink-100">
              {cat.img
                ? <img src={cat.img} className="w-full h-full object-cover" alt={`Categoría ${cat.label}`} onError={e=>e.target.style.display='none'}/>
                : <div className="w-full h-full flex items-center justify-center"><Image size={16} className="text-pink-200"/></div>}
            </div>
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-3">
              <Field label="Nombre"><input className={S.input} value={cat.label||''} onChange={e=>edit(i,'label',e.target.value)}/></Field>
              <Field label="URL imagen">
                <div className="flex gap-1">
                  <input className={`${S.input} flex-1`} value={cat.img||''} onChange={e=>edit(i,'img',e.target.value)} placeholder="https://..."/>
                  <label className={`${S.btn} ${S.btnGhost} text-xs cursor-pointer px-2 flex-shrink-0`}>
                    <Upload size={12}/>
                    <input type="file" accept="image/*" className="hidden" onChange={async e=>{
                      const f=e.target.files[0]; if(!f) return;
                      try { const url=await uploadToCloudinary(f); edit(i,'img',url); }
                      catch { alert('Error subiendo'); }
                      e.target.value='';
                    }}/>
                  </label>
                </div>
              </Field>
            </div>
            <div className="flex flex-col gap-3 items-end">
              <Toggle value={cat.visible} onChange={v=>edit(i,'visible',v)} label="Visible"/>
              <button onClick={()=>remove(i)} className={S.btnDanger}><Trash2 size={15}/></button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
