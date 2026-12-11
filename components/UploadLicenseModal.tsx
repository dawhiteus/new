import React, { useRef, useState } from 'react';
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from './ui/dialog';
import { FileText, Upload } from 'lucide-react';
import '../styles/license-v5.css';

interface UploadLicenseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave?: (fileName: string) => void;
}

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'csv'];

/** Import licenses from a file: v5.2 small modal with a drop zone; problems with the file show under it. */
export function UploadLicenseModal({ isOpen, onClose, onSave }: UploadLicenseModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  const pick = (f?: File | null) => {
    if (!f) return;
    const ext = f.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ACCEPT.includes(ext)) { setFile(null); setError('Choose a PDF, DOC, DOCX, XLS, XLSX or CSV file'); return; }
    if (f.size > MAX_BYTES) { setFile(null); setError('That file is over 10 MB'); return; }
    setError('');
    setFile(f);
  };

  const reset = () => { setFile(null); setError(''); setIsDragging(false); };

  const handleSave = () => {
    if (!file) { setError('Choose a file to import'); return; }
    onSave?.(file.name);
    onClose();
    reset();
  };

  const handleCancel = () => { onClose(); reset(); };

  return (
    <Dialog open={isOpen} onOpenChange={(o) => { if (!o) handleCancel(); }}>
      <DialogContent size="sm" className="p-0">
        <DialogHeader>
          <DialogTitle>Import licenses</DialogTitle>
          <DialogDescription>Bulk-import license data from a CSV, XLS or PDF export.</DialogDescription>
        </DialogHeader>

        <DialogBody style={{ display: 'grid', gap: 8 }}>
          <div
            className={`lt-drop${isDragging ? ' is-over' : ''}`}
            role="button" tabIndex={0} aria-describedby="ul-hint"
            onClick={() => input.current?.click()}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.current?.click(); } }}
            onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => { e.preventDefault(); setIsDragging(false); pick(e.dataTransfer.files[0]); }}
          >
            <Upload aria-hidden="true" style={{ width: 24, height: 24, color: 'var(--ls-text-muted)' }} />
            <div style={{ font: '600 14px/1.4 var(--ls-font)', color: 'var(--ls-text-heading)' }}>Drag and drop a file here</div>
            <div style={{ fontSize: 13, color: 'var(--ls-text-muted)' }}>or</div>
            <span className="ls-btn ls-btn--secondary ls-btn--sm">Choose file</span>
          </div>
          <input ref={input} type="file" className="sr-only" tabIndex={-1} aria-hidden="true" accept={ACCEPT.map((x) => `.${x}`).join(',')}
            onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />

          {file && (
            <div className="lt-file">
              <FileText aria-hidden="true" style={{ width: 20, height: 20, color: 'var(--ls-ocean-500)', flex: 'none' }} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div title={file.name} style={{ fontWeight: 600, color: 'var(--ls-text-heading)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{file.name}</div>
                <div style={{ fontSize: 12, color: 'var(--ls-text-muted)' }}>{(file.size / 1024).toFixed(0)} KB · ready to import</div>
              </div>
              <button type="button" className="ls-btn ls-btn--ghost ls-btn--sm" onClick={() => setFile(null)}>Remove</button>
            </div>
          )}
          {error
            ? <div className="ls-field"><span className="ls-error" role="alert">{error}</span></div>
            : <div id="ul-hint" style={{ fontSize: 12, color: 'var(--ls-text-muted)' }}>PDF, DOC, DOCX, XLS, XLSX or CSV, up to 10 MB</div>}
        </DialogBody>

        <DialogFooter>
          <button type="button" className="ls-btn ls-btn--secondary" onClick={handleCancel}>Cancel</button>
          <button type="button" className="ls-btn ls-btn--primary" onClick={handleSave}>Import</button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
