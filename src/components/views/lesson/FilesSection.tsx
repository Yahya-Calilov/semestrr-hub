"use client";

import { useRef, useState } from "react";
import { useData } from "@/components/providers/DataProvider";
import { useToast } from "@/components/providers/ToastProvider";
import { isPlaceholderPath } from "@/lib/backup";
import { validateFile } from "@/lib/files";
import { fileIcon, formatBytes } from "@/lib/format";
import { Icon } from "@/lib/icons";

export function FilesSection({ lessonId }: { lessonId: string }) {
  const { ws, uploadFile, removeFile, openFile } = useData();
  const { toast } = useToast();
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const files = ws.files
    .filter((f) => f.lesson_id === lessonId)
    .sort((a, b) => a.file_name.localeCompare(b.file_name, "az"));

  const handleFiles = async (list: FileList | null) => {
    if (!list || !list.length) return;
    setBusy(true);
    const seen = new Set<string>();
    for (const file of Array.from(list)) {
      const v = validateFile(file.name, file.type, file.size);
      if (!v.ok) {
        toast(v.error || "Fayl qəbul edilmədi.", "danger");
        continue;
      }
      const key = `${file.name}::${file.size}`;
      const dup =
        seen.has(key) ||
        files.some(
          (f) =>
            f.file_name === file.name && Number(f.size_bytes) === file.size,
        );
      const allowDup =
        dup &&
        window.confirm(
          `"${file.name}" (${formatBytes(
            file.size,
          )}) bu dərsdə artıq var. Yenə də yüklənsin?`,
        );
      if (dup && !allowDup) continue;
      seen.add(key);
      await uploadFile(lessonId, file, allowDup);
    }
    setBusy(false);
  };

  return (
    <div className="jsec">
      <div className="jsec__head">
        <span className="jsec__t">
          <Icon name="file" size={13} /> Fayllar
        </span>
        <span className="jsec__n">{files.length}</span>
      </div>
      <div className="jsec__body">
        {files.length ? (
          <div className="flist">
            {files.map((f) => {
              const missing = isPlaceholderPath(f.storage_path);
              return (
                <div className="frow" key={f.id}>
                  <span className="frow__i">{fileIcon(f.file_name)}</span>
                  <button
                    className="frow__n"
                    style={{ textAlign: "left" }}
                    onClick={() => openFile(f)}
                    title={missing ? "Fayl mövcud deyil (bərpa)" : "Aç / yüklə"}
                  >
                    {f.file_name}
                    {missing ? (
                      <span className="tag" style={{ marginLeft: 6 }}>
                        bərpa
                      </span>
                    ) : null}
                  </button>
                  <span className="frow__m">{formatBytes(f.size_bytes)}</span>
                  <span className="frow__a">
                    <button
                      className="icb"
                      title="Aç"
                      onClick={() => openFile(f)}
                    >
                      <Icon name="down" size={13} />
                    </button>
                    <button
                      className="icb icb--del"
                      title="Sil"
                      onClick={() => {
                        if (window.confirm(`"${f.file_name}" silinsin?`))
                          removeFile(f.id);
                      }}
                    >
                      <Icon name="trash" size={13} />
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="jsec__empty">Hələ fayl yoxdur.</div>
        )}

        <div
          className={"dropzone" + (over ? " is-over" : "")}
          style={{ marginTop: files.length ? 10 : 0 }}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void handleFiles(e.dataTransfer.files);
          }}
        >
          <Icon name="up" size={15} />
          <span>
            {busy
              ? "Yüklənir…"
              : "Faylları buraya dart və ya kliklə seç (PDF, PPTX, DOCX, XLSX, ZIP, kod, şəkil — maks 25 MB)"}
          </span>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          hidden
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
