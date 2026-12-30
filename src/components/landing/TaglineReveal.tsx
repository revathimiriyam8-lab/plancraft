import { useEffect, useRef, useState } from 'react';

const TAGLINE_LINES = [
  'Every wall drawn with exact measure',
  'Every room balanced for light and flow',
  'Every plan ready to share or build',
];

export function TaglineReveal() {
  const sectionRef = useRef<HTMLElement>(null);
  const [progress, setProgress] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (reducedMotion) {
      setProgress(1);
      return;
    }

    let rafId = 0;
    const updateProgress = () => {
      rafId = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const start = vh * 0.85;
      const end = vh * 0.25;
      const raw = (start - rect.top) / Math.max(1, start - end);
      setProgress(Math.max(0, Math.min(1, raw)));
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [reducedMotion]);

  const allWords = TAGLINE_LINES.flatMap((line, lineIdx) =>
    line.split(' ').map((word, wordIdx) => ({ word, lineIdx, wordIdx }))
  );
  const totalWords = allWords.length;

  let runningIndex = 0;

  return (
    <section
      ref={sectionRef}
      aria-label="Design philosophy"
      className="py-24 md:py-24 bg-[#F5F2EB] border-y border-[#D4CEC0]"
    >
      <div className="max-w-5xl mx-auto px-6 md:px-10">
        <div className="max-w-[680px]">
          <p className="caption-3 text-[#964933] mb-6">Built for measured work</p>
          <div className="heading-2 flex flex-col gap-2">
            {TAGLINE_LINES.map((line, lineIdx) => (
              <span key={lineIdx} className="block">
                {line.split(' ').map((word, wordIdx) => {
                  const idx = runningIndex++;
                  const threshold = idx / Math.max(1, totalWords - 1);
                  const active = reducedMotion || progress >= threshold * 0.92;
                  return (
                    <span
                      key={`${lineIdx}-${wordIdx}`}
                      style={{
                        opacity: active ? 1 : 0.28,
                        transition: reducedMotion
                          ? 'none'
                          : 'opacity 500ms cubic-bezier(0.22, 1, 0.36, 1)',
                      }}
                      className="inline-block mr-[0.28em] text-[#282A29]"
                    >
                      {word}
                    </span>
                  );
                })}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
