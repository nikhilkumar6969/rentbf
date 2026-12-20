import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 420);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Scroll back to top"
      className="animate-fade-in fixed bottom-6 right-5 z-30 flex h-11 w-11 items-center justify-center rounded-full border border-stoneLine bg-white/95 text-ink shadow-card backdrop-blur transition-all duration-300 ease-editorial hover:-translate-y-0.5 hover:border-ink hover:bg-ink hover:text-white"
    >
      <ArrowUp className="h-4 w-4" />
    </button>
  );
}
