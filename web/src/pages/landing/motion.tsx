import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cx } from '../../components/ui';

/** True once the element has scrolled into view (and stays true). */
export function useInView<T extends Element>(threshold = 0.2) {
  const ref = useRef<T | null>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setInView(true);
      },
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold, inView]);
  return { ref, inView };
}

/** Index of the last child marked data-beat whose top has passed the reading line; 0 before the first. */
export function useActiveBeat<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [active, setActive] = useState(0);
  useScroll(() => {
    // On phones the drawing covers the top of the screen, so text is read lower down.
    const line = window.innerHeight * (window.innerWidth < 1024 ? 0.82 : 0.62);
    const beats = [...(ref.current?.querySelectorAll('[data-beat]') ?? [])];
    setActive(beats.filter((b) => b.getBoundingClientRect().top < line).length);
  });
  return { ref, active };
}

/** How far (0 to 1) a tall section has been scrolled through while its content is pinned. */
export function usePinProgress<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  const [progress, setProgress] = useState(0);
  useScroll(() => {
    const box = ref.current?.getBoundingClientRect();
    if (box) setProgress(Math.min(1, Math.max(0, -box.top / (box.height - window.innerHeight))));
  });
  return { ref, progress };
}

/** Runs once per frame at most while the page scrolls or resizes. */
function useScroll(measure: () => void) {
  const latest = useRef(measure);
  useEffect(() => {
    latest.current = measure;
  });
  useEffect(() => {
    let frame = 0;
    const onScroll = () => {
      if (!frame) {
        frame = requestAnimationFrame(() => {
          frame = 0;
          latest.current();
        });
      }
    };
    latest.current();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
}

/** Headline whose words rise into place one after another. */
export function RisingWords({ text }: { text: string }) {
  const { ref, inView } = useInView<HTMLSpanElement>(0.4);
  return (
    <span ref={ref} className={cx('rising', inView && 'is-visible')}>
      {text.split(' ').map((word, i) => (
        <span key={i}>
          <span className="rising-word">
            <span style={{ transitionDelay: `${i * 60}ms` }}>{word}</span>
          </span>{' '}
        </span>
      ))}
    </span>
  );
}

export function FadeIn({ children, className }: { children: ReactNode; className?: string }) {
  const { ref, inView } = useInView<HTMLDivElement>(0.3);
  return (
    <div ref={ref} className={cx('fade-in', inView && 'is-visible', className)}>
      {children}
    </div>
  );
}
