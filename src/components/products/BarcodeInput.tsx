import { useState } from 'react';
import { ScanBarcode } from 'lucide-react';
import { ScanDialog } from '../inventory/ScanDialog';
import { formInput } from '../ui';

/** A barcode, typed or scanned. */
export function BarcodeInput({ id, label, value, onChange, placeholder, className = '' }: {
    id?: string;
    /** For screen readers, where there is no label beside it. */
    label?: string;
    value: string;
    onChange: (value: string) => void;
    placeholder: string;
    className?: string;
}) {
    const [scanning, setScanning] = useState(false);
    return (
        <div className={`flex gap-2 ${className}`}>
            <input id={id} aria-label={label} maxLength={32} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className={`${formInput} mt-0! min-w-0 flex-1`} />
            {/* Not there when the form is only for looking. */}
            <button type="button" title="Scan barcode" aria-label={`Scan: ${label ?? 'barcode'}`} onClick={() => setScanning(true)} className="inline-flex shrink-0 items-center rounded-lg border border-gray-300 px-3 text-gray-700 hover:bg-gray-50 disabled:hidden">
                <ScanBarcode className="h-5 w-5" />
            </button>
            {scanning && (
                <ScanDialog
                    onCode={(code) => { onChange(code); setScanning(false); return true; }}
                    onClose={() => setScanning(false)}
                />
            )}
        </div>
    );
}
