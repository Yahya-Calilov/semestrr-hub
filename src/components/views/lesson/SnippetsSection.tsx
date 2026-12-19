"use client";

import { useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { isSnippet } from "@/lib/constants";
import { Icon } from "@/lib/icons";

export function SnippetsSection({ lessonId }: { lessonId: string }) {
  const { ws, addLink, removeLink } = useData();
  const { toast } = useToast();
  const [title, setTitle] = useState("");
  const [lang, setLang] = useState("sql");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const snippets = ws.links.filter(
    (l) => l.lesson_id === lessonId && isSnippet(l),
  );

  const add = async () => {
    if (!code.trim()) return;
    setBusy(true);
    const okRes = await addLink(lessonId, {
      label: title,
      snippet_code: code,
      snippet_lang: lang,
    });
    setBusy(false);
    if (okRes) {
      setTitle("");
      setCode("");
    }
  };

  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast("Kod kopyalandı.", "ok");
    } catch {
      toast("Kopyalamaq alınmadı.", "warn");
    }
  };

  return (
    <>
      {snippets.length ? (
        snippets.map((s) => (
          <div className="snip" key={s.id}>
            <div className="snip__head">
              <span className="snip__t">{s.label}</span>
              <span className="snip__l">{s.snippet_lang || "kod"}</span>
              <div className="right row gap4">
                <button
                  className="icb"
                  title="Kopyala"
                  onClick={() => copy(s.snippet_code)}
                >
                  <Icon name="copy" size={13} />
                </button>
                <button
                  className="icb icb--del"
                  title="Sil"
                  onClick={() => removeLink(s.id)}
                >
                  <Icon name="trash" size={13} />
                </button>
              </div>
            </div>
            <pre>{s.snippet_code}</pre>
          </div>
        ))
      ) : (
        <div className="jsec__empty" style={{ padding: "4px 0" }}>
          Kod parçası yoxdur.
        </div>
      )}

      <div className="inline-form">
        <input
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Başlıq (məs. JOIN nümunəsi)"
        />
        <input
          className="input"
          style={{ flex: "0 0 110px" }}
          value={lang}
          onChange={(e) => setLang(e.target.value)}
          placeholder="dil"
        />
        <textarea
          className="textarea"
          rows={4}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Kod / SQL parçası…"
        />
        <button className="btn btn--sm" onClick={add} disabled={busy}>
          <Icon name="plus" size={12} /> Parça əlavə et
        </button>
      </div>
    </>
  );
}
