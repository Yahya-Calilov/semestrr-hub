"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useData } from "@/components/providers/DataProvider";
import { highlightParts } from "@/lib/format";
import { typeShort } from "@/lib/constants";
import { Icon } from "@/lib/icons";
import { searchCount, searchWorkspace } from "@/lib/selectors";

function Marked({ text, q }: { text: string; q: string }) {
  const parts = highlightParts(text, q);
  return (
    <>
      {parts.map((p, i) =>
        p.hit ? <mark key={i}>{p.t}</mark> : <span key={i}>{p.t}</span>,
      )}
    </>
  );
}

export function CommandPalette({ onClose }: { onClose: () => void }) {
  const { ws } = useData();
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    const h = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [onClose]);

  const results = useMemo(() => searchWorkspace(ws, q), [ws, q]);

  const flat = useMemo(() => {
    const items: Array<{ key: string }> = [];
    results.courses.forEach((c) => items.push({ key: "c-" + c.id }));
    results.lessons.forEach(({ lesson }) =>
      items.push({ key: "l-" + lesson.id }),
    );
    results.files.forEach(({ file }) => items.push({ key: "f-" + file.id }));
    return items;
  }, [results]);

  useEffect(() => setCursor(0), [q]);

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setCursor((c) => Math.min(c + 1, flat.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setCursor((c) => Math.max(c - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const el = document.querySelector<HTMLElement>(
        `.cmdk__item[data-idx="${cursor}"]`,
      );
      if (el) {
        el.click();
        onClose();
      }
    }
  };

  const total = searchCount(results);

  return (
    <div
      className="scrim"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="cmdk" role="dialog" aria-modal="true">
        <div className="cmdk__row">
          <Icon name="search" size={16} />
          <input
            ref={inputRef}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder="Fənn, mövzu, qeyd, link və ya fayl axtar…"
            aria-label="Axtarış"
          />
          <kbd>Esc</kbd>
        </div>
        <div className="cmdk__list">
          {!q.trim() ? (
            <div className="cmdk__group">
              Nə axtarmaq istəyirsiniz? Yazmağa başlayın…
            </div>
          ) : total === 0 ? (
            <div className="cmdk__group">Nəticə tapılmadı.</div>
          ) : (
            <PaletteResults q={q} cursor={cursor} onClose={onClose} />
          )}
        </div>
        <div className="cmdk__foot">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> naviqasiya
          </span>
          <span>
            <kbd>Enter</kbd> aç
          </span>
          <span>
            <kbd>Esc</kbd> bağla
          </span>
          <span className="right">{total} nəticə</span>
        </div>
      </div>
    </div>
  );
}

function PaletteResults({
  q,
  cursor,
  onClose,
}: {
  q: string;
  cursor: number;
  onClose: () => void;
}) {
  const { ws } = useData();
  const router = useRouter();
  const results = useMemo(() => searchWorkspace(ws, q), [ws, q]);
  let idx = -1;

  return (
    <>
      {results.courses.length ? (
        <>
          <div className="cmdk__group">Fənnlər</div>
          {results.courses.map((c) => {
            idx++;
            const i = idx;
            return (
              <button
                key={c.id}
                data-idx={i}
                className={"cmdk__item" + (cursor === i ? " is-cur" : "")}
                onClick={() => {
                  router.push(`/journal?course=${c.id}`);
                  onClose();
                }}
              >
                <span className="cmdk__ico">📚</span>
                <span className="cmdk__main">
                  <span className="cmdk__t">
                    <Marked text={c.title} q={q} />
                  </span>
                  <span className="cmdk__s">
                    {c.code} · {c.instructor}
                  </span>
                </span>
                <span className="cmdk__go">jurnal ›</span>
              </button>
            );
          })}
        </>
      ) : null}

      {results.lessons.length ? (
        <>
          <div className="cmdk__group">Dərslər</div>
          {results.lessons.map(({ lesson, course, where }) => {
            idx++;
            const i = idx;
            return (
              <button
                key={lesson.id}
                data-idx={i}
                className={"cmdk__item" + (cursor === i ? " is-cur" : "")}
                onClick={() => {
                  router.push(
                    `/journal?course=${course.id}&lesson=${lesson.id}`,
                  );
                  onClose();
                }}
              >
                <span className="cmdk__ico">
                  {typeShort(lesson.lesson_type).slice(0, 1)}
                </span>
                <span className="cmdk__main">
                  <span className="cmdk__t">
                    <Marked text={lesson.title} q={q} />
                  </span>
                  <span className="cmdk__s">
                    {course.code} · {where}
                  </span>
                </span>
                <span className="cmdk__go">aç ›</span>
              </button>
            );
          })}
        </>
      ) : null}

      {results.files.length ? (
        <>
          <div className="cmdk__group">Fayllar</div>
          {results.files.map(({ file, course, lesson }) => {
            idx++;
            const i = idx;
            return (
              <button
                key={file.id}
                data-idx={i}
                className={"cmdk__item" + (cursor === i ? " is-cur" : "")}
                onClick={() => {
                  router.push(
                    `/journal?course=${course.id}&lesson=${lesson.id}`,
                  );
                  onClose();
                }}
              >
                <span className="cmdk__ico">📎</span>
                <span className="cmdk__main">
                  <span className="cmdk__t">
                    <Marked text={file.file_name} q={q} />
                  </span>
                  <span className="cmdk__s">
                    {course.code} · {lesson.title}
                  </span>
                </span>
                <span className="cmdk__go">aç ›</span>
              </button>
            );
          })}
        </>
      ) : null}
    </>
  );
}
