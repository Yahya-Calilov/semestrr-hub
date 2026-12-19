"use client";

import { useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { isSnippet } from "@/lib/constants";
import { linkIcon } from "@/lib/format";
import { Icon } from "@/lib/icons";

export function LinksSection({ lessonId }: { lessonId: string }) {
  const { ws, addLink, removeLink } = useData();
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  const links = ws.links.filter(
    (l) => l.lesson_id === lessonId && !isSnippet(l),
  );

  const add = async () => {
    if (!url.trim() && !label.trim()) return;
    setBusy(true);
    const okRes = await addLink(lessonId, { label, url });
    setBusy(false);
    if (okRes) {
      setLabel("");
      setUrl("");
    }
  };

  return (
    <>
      {links.length ? (
        links.map((l) => (
          <div className="lnk" key={l.id}>
            <span className="lnk__ico">{linkIcon(l.url)}</span>
            <span className="lnk__main">
              <span className="lnk__t">{l.label}</span>
              <a
                className="lnk__u"
                href={l.url}
                target="_blank"
                rel="noopener noreferrer"
                title={l.url}
              >
                {l.url}
              </a>
            </span>
            <button
              className="icb icb--del"
              title="Sil"
              onClick={() => removeLink(l.id)}
            >
              <Icon name="trash" size={13} />
            </button>
          </div>
        ))
      ) : (
        <div className="jsec__empty" style={{ padding: "4px 0" }}>
          Link yoxdur.
        </div>
      )}

      <div className="inline-form">
        <input
          className="input"
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="Başlıq (məs. MDN sənədləri)"
        />
        <input
          className="input"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://…"
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
        />
        <button className="btn btn--sm" onClick={add} disabled={busy}>
          <Icon name="plus" size={12} /> Link
        </button>
      </div>
    </>
  );
}
