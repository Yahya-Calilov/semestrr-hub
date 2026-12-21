"use client";

import { Icon } from "@/lib/icons";
import type { AttendanceStats } from "@/lib/selectors";

/** Limit və vəziyyətə uyğun rəng. */
function levelColor(level: AttendanceStats["level"]): string {
  if (level === "danger") return "var(--danger)";
  if (level === "warn") return "var(--warn)";
  return "var(--accent)";
}

function levelClass(level: AttendanceStats["level"]): string {
  if (level === "danger") return " is-danger";
  if (level === "warn") return " is-warn";
  return "";
}

/**
 * Fənnin jurnal səhifəsi üçün qayıb göstəricisi (kart/badge).
 * Limit varsa: "4 / 8 qayıb (2 cüt)" + progress bar + qalan limit.
 * Limitsizsə: "4 qayıb (2 cüt / 180 dəq)".
 */
export function AttendanceBadge({
  stats,
  onRecord,
}: {
  stats: AttendanceStats;
  onRecord: () => void;
}) {
  const { total_units, sessions, minutes, limit, remaining, percent, level } =
    stats;
  const color = levelColor(level);
  const width = Math.max(0, Math.min(100, percent));

  return (
    <div className={"att-badge" + levelClass(level)}>
      <div className="att-badge__ico" style={{ color }}>
        <Icon name="clock" size={16} />
      </div>

      <div className="att-badge__main">
        <div className="att-badge__t">Qayıb göstəricisi (2×45 dəq)</div>
        {limit !== null ? (
          <>
            <div className="att-badge__v">
              {total_units} / {limit} qayıb
              <small>({sessions} cüt)</small>
            </div>
            <div className="bar" style={{ marginTop: 6 }}>
              <i style={{ width: width + "%", background: color }} />
            </div>
            <div className="att-badge__t" style={{ marginTop: 4 }}>
              {remaining !== null && remaining > 0
                ? `Qalan limit: ${remaining} vahid`
                : remaining === 0
                  ? "Limitə çatdınız"
                  : `Limit ${Math.abs(remaining || 0)} vahid aşıldı`}
              {" · "}
              {percent}%
            </div>
          </>
        ) : (
          <>
            <div className="att-badge__v">
              {total_units} qayıb
              <small>
                ({sessions} cüt / {minutes} dəq)
              </small>
            </div>
            <div className="att-badge__t" style={{ marginTop: 4 }}>
              Bu fənn üçün qayıb limiti təyin edilməyib.
            </div>
          </>
        )}
      </div>

      <div className="att-badge__side">
        <button className="btn btn--sm" onClick={onRecord}>
          <Icon name="plus" size={13} /> Qayıb qeyd et
        </button>
      </div>
    </div>
  );
}
