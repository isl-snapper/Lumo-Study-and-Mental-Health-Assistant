'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LINKS = [
  { href: '/', label: 'Study' },
  { href: '/chat', label: 'Chat' },
  { href: '/wellness', label: 'Wellness' },
];

export default function NavBar() {
  const path = usePathname();
  return (
    <header className="nav">
      <Link href="/" className="brand">Lumo</Link>
      <nav>
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={path === l.href ? 'active' : ''}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
