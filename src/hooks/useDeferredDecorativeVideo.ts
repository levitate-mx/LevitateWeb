import { useEffect, useRef, useState } from "react";

type BrowserConnection = EventTarget & {
  effectiveType?: string;
  saveData?: boolean;
};

export function useDeferredDecorativeVideo(src: string, mobileSrc: string, deferred: boolean) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [videoSrc, setVideoSrc] = useState<string>();
  const [allowAutoplay, setAllowAutoplay] = useState(false);

  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const connection = (navigator as Navigator & { connection?: BrowserConnection }).connection;
    const container = containerRef.current;
    let nearViewport = !deferred || !container || !("IntersectionObserver" in window);

    function updateSource() {
      if (!nearViewport) return;
      const speed = connection?.effectiveType;
      const saveBandwidth = connection?.saveData || speed === "2g" || speed === "slow-2g";
      const compact = saveBandwidth || speed === "3g" || window.matchMedia("(max-width: 760px)").matches;
      setVideoSrc(compact ? mobileSrc : src);
      setAllowAutoplay(!motion.matches && !saveBandwidth);
    }

    let observer: IntersectionObserver | undefined;
    if (!nearViewport && container) {
      observer = new IntersectionObserver((entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          nearViewport = true;
          updateSource();
          observer?.disconnect();
        }
      }, { rootMargin: "700px" });
      observer.observe(container);
    }
    updateSource();
    motion.addEventListener("change", updateSource);
    connection?.addEventListener("change", updateSource);
    return () => {
      observer?.disconnect();
      motion.removeEventListener("change", updateSource);
      connection?.removeEventListener("change", updateSource);
    };
  }, [deferred, mobileSrc, src]);

  return { containerRef, videoSrc, allowAutoplay };
}
