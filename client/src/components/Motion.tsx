import React, { useEffect, useRef, useState } from 'react';

/**
 * Плавный passive-хук скролла для состояния парящей шапки и лёгкого параллакса.
 */
export function useScrollY(): number {
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        setScrollY(window.scrollY || 0);
        raf = 0;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  return scrollY;
}

/**
 * Плавное появление блока при попадании в область видимости.
 */
export const Reveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className = '' }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisible(true);
          obs.disconnect();
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delay}ms` }}
      className={`sber-reveal ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

/**
 * Интерактивная карточка в стиле Bento-блоков Сбера:
 * при движении курсора слегка смещает 3D-иллюстрацию и выделяет кнопку-стрелку.
 */
export const InteractiveBentoCard: React.FC<{
  title: string;
  description: string;
  visual: React.ReactNode;
  onClick: () => void;
  actionLabel?: string;
}> = ({ title, description, visual, onClick, actionLabel = 'Открыть' }) => {
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width - 0.5;
    const ry = (e.clientY - rect.top) / rect.height - 0.5;
    setOffset({ x: rx * 10, y: ry * 10 });
  };

  const resetOffset = () => setOffset({ x: 0, y: 0 });

  return (
    <button
      type="button"
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetOffset}
      className="sber-bento-card group relative w-full min-h-[248px] p-7 text-left flex flex-col justify-between overflow-hidden cursor-pointer"
      aria-label={actionLabel}
    >
      <div className="relative z-10 max-w-[78%] space-y-2.5">
        <h3 className="text-xl font-semibold tracking-tight text-[#14171A] leading-snug">
          {title}
        </h3>
        <p className="text-[14px] text-[#5A6570] leading-relaxed">
          {description}
        </p>
      </div>

      <div className="relative z-10 pt-6 flex items-center justify-between">
        <span className="sber-bento-arrow" aria-hidden="true">
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path
              d="M6 3.5L10.5 8L6 12.5"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </div>

      {/* Парящий 3D-объект в правом нижнем углу */}
      <div
        className="pointer-events-none absolute -bottom-2 right-2 w-32 h-32 sm:w-36 sm:h-36 transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${
            offset.x !== 0 || offset.y !== 0 ? 1.04 : 1
          })`,
        }}
      >
        {visual}
      </div>
    </button>
  );
};

/**
 * Плавный счётчик чисел для ленты ключевых показателей.
 */
export const AnimatedStat: React.FC<{
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
}> = ({ value, decimals = 0, prefix = '', suffix = '' }) => {
  const ref = useRef<HTMLSpanElement | null>(null);
  const [display, setDisplay] = useState(value);
  const animatedRef = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const runAnimation = () => {
      if (animatedRef.current) {
        setDisplay(value);
        return;
      }
      animatedRef.current = true;
      const start = performance.now();
      const duration = 680;
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setDisplay(value * eased);
        if (t < 1) {
          window.requestAnimationFrame(step);
        } else {
          setDisplay(value);
        }
      };
      window.requestAnimationFrame(step);
    };

    if (typeof IntersectionObserver === 'undefined') {
      runAnimation();
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          runAnimation();
          obs.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [value]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals).replace('.', ',')
      : Math.round(display).toString();

  return (
    <span ref={ref}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
};
