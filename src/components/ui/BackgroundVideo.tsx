import { Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useDeferredDecorativeVideo } from "../../hooks/useDeferredDecorativeVideo";

type BackgroundVideoProps = {
  className: string;
  src: string;
  mobileSrc: string;
  poster: string;
  deferred?: boolean;
};

export function BackgroundVideo({ className, src, mobileSrc, poster, deferred = false }: BackgroundVideoProps) {
  const { containerRef, videoSrc, allowAutoplay } = useDeferredDecorativeVideo(src, mobileSrc, deferred);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [needsPlay, setNeedsPlay] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    setNeedsPlay(false);
    setPlaying(false);
    if (!video || !allowAutoplay) return;

    let active = true;
    video.muted = true;
    video.play().catch((error: DOMException) => {
      if (active && error.name === "NotAllowedError") setNeedsPlay(true);
    });
    return () => { active = false; };
  }, [videoSrc, allowAutoplay]);

  function playManually() {
    const video = videoRef.current;
    if (!video || !videoSrc) return;
    // Set the source and play within the same tap on browsers that require a gesture.
    if (!video.hasAttribute("src")) video.src = videoSrc;
    else if (video.error) video.load();
    void video.play().catch(() => setNeedsPlay(true));
  }

  return (
    <>
      <div aria-hidden="true" className={`background-video ${className}`} ref={containerRef}>
        {videoSrc && (
          <video
            key={`${videoSrc}-${allowAutoplay}`}
            ref={videoRef}
            src={allowAutoplay ? videoSrc : undefined}
            muted
            playsInline
            loop
            disablePictureInPicture
            preload={allowAutoplay ? "auto" : "none"}
            onPlaying={() => { setPlaying(true); setNeedsPlay(false); }}
            onError={() => { setPlaying(false); setNeedsPlay(true); }}
          />
        )}
        <img
          alt=""
          className={videoSrc && playing ? "background-video__poster is-playing" : "background-video__poster"}
          src={poster}
          fetchPriority={deferred ? "auto" : "high"}
          loading={deferred ? "lazy" : "eager"}
        />
      </div>
      {videoSrc && (needsPlay || (!allowAutoplay && !playing)) && (
        <button className="background-video__play" onClick={playManually} type="button">
          <Play aria-hidden="true" size={16} /> Reproducir video
        </button>
      )}
    </>
  );
}
