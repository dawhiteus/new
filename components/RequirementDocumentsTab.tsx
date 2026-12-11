import React, { useRef, useState } from 'react';
import { Upload, FileText, MoreHorizontal, Download, Trash2 } from 'lucide-react';
import { toast } from './ui/toast';
import { confirmAction } from './ui/confirm';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator } from './ui/dropdown-menu';
import type { RequirementDocument } from './data/mvpRequirements';
import '../styles/tm-v5.css';

const fmtSize = (b: number) => {
  const kb = b / 1024;
  return kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${Number(kb.toFixed(2))} KB`;
};
const today = () => new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

function DocMenu({ name, onDownload, onRemove }: { name: string; onDownload: () => void; onRemove: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button type="button" className="tm-kebab" aria-label={`Actions for ${name}`}><MoreHorizontal aria-hidden="true" /></button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onDownload}><Download aria-hidden="true" />Download</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={onRemove}><Trash2 aria-hidden="true" />Remove</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

interface Props {
  documents: RequirementDocument[];
  onChange: (docs: RequirementDocument[]) => void;
}

export function RequirementDocumentsTab({ documents, onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [drag, setDrag] = useState(false);

  const addFiles = (files: FileList | File[]) => {
    const list = Array.from(files);
    if (!list.length) return;
    const added: RequirementDocument[] = list.map((f, i) => ({
      id: `doc-${Date.now()}-${i}`,
      name: f.name,
      sizeBytes: f.size,
      uploadedAt: today(),
      url: URL.createObjectURL(f),
    }));
    onChange([...documents, ...added]);
    toast.success(added.length === 1 ? `${added[0].name} uploaded` : `${added.length} documents uploaded`);
  };

  const download = (d: RequirementDocument) => {
    if (!d.url) {
      toast.info('This sample document is not downloadable in the demo.');
      return;
    }
    const a = document.createElement('a');
    a.href = d.url;
    a.download = d.name;
    a.click();
  };

  const remove = async (d: RequirementDocument) => {
    const ok = await confirmAction({ title: `Remove ${d.name}?`, body: 'It comes off this requirement. The timeline keeps a record.', confirmLabel: 'Remove document' });
    if (!ok) return;
    onChange(documents.filter((x) => x.id !== d.id));
    toast.success(`${d.name} removed`);
  };

  return (
    <div style={{ display: 'grid', gap: 20 }}>
      <div
        role="button"
        tabIndex={0}
        aria-label="Upload documents: drop files here or press to browse"
        className={`tm-drop${drag ? ' is-over' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
      >
        <Upload aria-hidden="true" />
        <div className="tm-h">Upload documents</div>
        <div className="tm-sub" style={{ margin: 0 }}>Drag and drop files here, or choose them from your computer.</div>
        <span className="ls-btn ls-btn--secondary ls-btn--sm" aria-hidden="true" style={{ marginTop: 4 }}>Choose files</span>
        <input ref={inputRef} type="file" multiple className="hidden" tabIndex={-1} onClick={(e) => e.stopPropagation()}
          onChange={(e) => { if (e.target.files) addFiles(e.target.files); e.target.value = ''; }} />
      </div>

      {documents.length > 0 ? (
        <section aria-label="Documents">
          <h3 className="tm-h" style={{ marginBottom: 10 }}>Documents <span className="tm-count">{documents.length}</span></h3>
          {documents.map((d) => (
            <div key={d.id} className="tm-item" style={{ alignItems: 'center' }}>
              <FileText aria-hidden="true" style={{ width: 20, height: 20, color: 'var(--ls-ocean-500)', flex: 'none' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="tm-item__title" title={d.name}>{d.name}</div>
                <div className="tm-meta" style={{ marginTop: 2 }}>{fmtSize(d.sizeBytes)} · {d.uploadedAt}</div>
              </div>
              <DocMenu name={d.name} onDownload={() => download(d)} onRemove={() => void remove(d)} />
            </div>
          ))}
        </section>
      ) : (
        <p className="tm-meta" style={{ margin: 0, fontSize: 13, textAlign: 'center' }}>No documents yet.</p>
      )}
    </div>
  );
}
