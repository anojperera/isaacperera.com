import { useCallback, useEffect, useMemo, useRef, useState } from "react";

export type ShowcaseItem = {
  id: string;
  type: "image" | "video";
  src: string;
  thumb: string;
  poster?: string;
  width: number;
  height: number;
  alt: string;
  role?: "hero" | "reel" | "photo";
  date?: string;
};

type Props = {
  items: ShowcaseItem[];
};

function dayKey(date?: string) {
  if (!date) return "";
  return date.split(" ")[0]?.replace(/:/g, "-") ?? "";
}

function dayLabel(key: string) {
  if (!key) return "";
  const dt = new Date(`${key}T12:00:00Z`);
  if (Number.isNaN(dt.getTime())) return key;
  return dt.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function isPortrait(item: ShowcaseItem) {
  return item.height > item.width;
}

export default function MediaShowcase({ items }: Props) {
  const hero = items.find(i => i.role === "hero");
  const rest = items.filter(i => i.role !== "hero");

  const groups = useMemo(() => {
    const map = new Map<string, ShowcaseItem[]>();
    for (const item of rest) {
      const key = dayKey(item.date) || "trip";
      const list = map.get(key) ?? [];
      list.push(item);
      map.set(key, list);
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""));
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [rest]);

  const linear = useMemo(() => {
    const ordered = groups.flatMap(([, group]) => group);
    return hero ? [hero, ...ordered] : ordered;
  }, [hero, groups]);

  const [active, setActive] = useState<number | null>(null);
  const touchX = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const openAt = useCallback(
    (item: ShowcaseItem) => {
      const idx = linear.findIndex(i => i.id === item.id);
      setActive(idx >= 0 ? idx : 0);
    },
    [linear]
  );

  const close = useCallback(() => setActive(null), []);
  const prev = useCallback(
    () =>
      setActive(i =>
        i === null ? i : (i + linear.length - 1) % linear.length
      ),
    [linear.length]
  );
  const next = useCallback(
    () => setActive(i => (i === null ? i : (i + 1) % linear.length)),
    [linear.length]
  );

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (active !== null) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [active]);

  useEffect(() => {
    if (active === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, close, prev, next]);

  const current = active !== null ? linear[active] : null;

  const playsInlineAttrs = {
    playsInline: true,
    ...{ "webkit-playsinline": "true" as const },
  };

  useEffect(() => {
    if (active === null) return;
    const video = dialogRef.current?.querySelector("video");
    if (!video) return;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "true");
    const play = video.play();
    if (play) play.catch(() => {});
  }, [active, current?.id]);

  return (
    <section className="ms" aria-label="Lapland photos and videos">
      {hero && (
        <div className="ms-hero hud-bracket">
          <video
            className="ms-hero__video"
            controls
            preload="metadata"
            poster={hero.poster}
            width={hero.width}
            height={hero.height}
            {...playsInlineAttrs}
          >
            <source src={hero.src} type="video/mp4" />
          </video>
        </div>
      )}

      {groups.map(([key, group], gi) => (
        <div key={key} className="ms-day">
          {dayLabel(key) && <p className="ms-day__label">{dayLabel(key)}</p>}
          <div className="ms-grid">
            {group.map(item => {
              const portrait = isPortrait(item);
              const span = !portrait
                ? "ms-tile--wide"
                : item.role === "reel"
                  ? "ms-tile--reel"
                  : "";
              const eager = gi < 2;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`ms-tile ${span}`}
                  onClick={() => openAt(item)}
                  aria-label={`Open ${item.alt}`}
                >
                  {item.type === "video" ? (
                    <>
                      <img
                        src={item.thumb}
                        alt=""
                        width={item.width}
                        height={item.height}
                        loading={eager ? "eager" : "lazy"}
                        decoding="async"
                      />
                      <span className="ms-tile__play" aria-hidden="true">
                        ▶
                      </span>
                    </>
                  ) : (
                    <img
                      src={item.thumb}
                      srcSet={`${item.thumb} 720w, ${item.src} 1600w`}
                      sizes="(max-width: 640px) 48vw, (max-width: 1100px) 30vw, 260px"
                      alt={item.alt}
                      width={item.width}
                      height={item.height}
                      loading={eager ? "eager" : "lazy"}
                      decoding="async"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      <dialog
        ref={dialogRef}
        className="ms-lightbox"
        onClose={close}
        onClick={e => {
          if (e.target === dialogRef.current) close();
        }}
        onTouchStart={e => {
          touchX.current = e.changedTouches[0]?.clientX ?? null;
        }}
        onTouchEnd={e => {
          const start = touchX.current;
          const end = e.changedTouches[0]?.clientX;
          touchX.current = null;
          if (start == null || end == null) return;
          const dx = end - start;
          if (dx > 50) prev();
          if (dx < -50) next();
        }}
      >
        {current && (
          <div className="ms-lightbox__stage">
            <button
              type="button"
              className="ms-lightbox__close"
              onClick={close}
              aria-label="Close"
            >
              ×
            </button>
            <button
              type="button"
              className="ms-lightbox__nav ms-lightbox__nav--prev"
              onClick={prev}
              aria-label="Previous"
            >
              ‹
            </button>
            {current.type === "video" ? (
              <video
                key={current.id}
                className="ms-lightbox__media"
                controls
                preload="metadata"
                poster={current.poster}
                width={current.width}
                height={current.height}
                {...playsInlineAttrs}
              >
                <source src={current.src} type="video/mp4" />
              </video>
            ) : (
              <img
                key={current.id}
                className="ms-lightbox__media"
                src={current.src}
                alt={current.alt}
                width={current.width}
                height={current.height}
              />
            )}
            <button
              type="button"
              className="ms-lightbox__nav ms-lightbox__nav--next"
              onClick={next}
              aria-label="Next"
            >
              ›
            </button>
            <p className="ms-lightbox__cap">
              {active !== null ? `${active + 1} / ${linear.length}` : ""} ·{" "}
              {current.alt}
            </p>
          </div>
        )}
      </dialog>
    </section>
  );
}
