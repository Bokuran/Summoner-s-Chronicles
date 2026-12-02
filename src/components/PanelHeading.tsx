import type { ReactNode } from 'react';

type Props = { title: ReactNode; onClose: () => void; closeLabel?: string; eyebrow?: string };

export function PanelHeading({ title, onClose, closeLabel = 'Закрыть', eyebrow }: Props) {
    return <div className="overlay-head">
        {eyebrow ? <div><div className="eyebrow">{eyebrow}</div><h2>{title}</h2></div> : <h2>{title}</h2>}
        <button type="button" className="subtle" onClick={onClose} aria-label={closeLabel}>×</button>
    </div>;
}
