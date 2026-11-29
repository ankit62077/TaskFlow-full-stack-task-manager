import { Loader2 } from 'lucide-react';

export default function Spinner({ fullPage = false, label = 'Loading...' }) {
  return (
    <div className={fullPage ? 'spinner-page' : 'spinner-inline'} role="status">
      <Loader2 className="spin" size={fullPage ? 32 : 22} />
      <span>{label}</span>
    </div>
  );
}
