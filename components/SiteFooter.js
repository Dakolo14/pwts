import Logo from '@/components/Logo';
import { EVENT } from '@/lib/event';

export default function SiteFooter() {
  return (
    <footer className="footer">
      <div className="wrap footer-row">
        <Logo className="logo-lg" />
        <p className="phones">
          {EVENT.phones.map((p) => (
            <a key={p} href={`tel:${p.replace(/\s/g, '')}`}>{p}</a>
          ))}
        </p>
      </div>
    </footer>
  );
}
