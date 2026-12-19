/**
 * Mo nhanh 1 ca ben app DVBH de tra cuu (chu he thong 2026-12-19: "khi xem ca chi tiet, hien 1 nut mo nhanh ca do ben dvbh").
 * App DVBH ho tro san link "?ca=<ma ca>" (mo popup chi tiet ca, F5 / dan link van mo dung ca). Nguoi xem can co tai khoan DVBH.
 */
export const DVBH_WEB = "https://dvbh.dichvu3t.workers.dev";
export const linkCaDvbh = (id: string) => `${DVBH_WEB}/?${new URLSearchParams({ ca: id }).toString()}`;

/** Nut vien thuoc "↗ Mo ca ben DVBH" - dung trong tam chi tiet ca. */
export function NutMoCaDvbh({ id }: { id: string }) {
  return (
    <a className="btn" href={linkCaDvbh(id)} target="_blank" rel="noopener noreferrer" title={`Mở ca ${id} trên app DVBH (tab mới)`}>
      ↗ Mở ca bên DVBH
    </a>
  );
}

/** Ma ca + mui ten nho mo ben DVBH - dung trong o "Ma ca" cua bang (khong kich hoat bam dong). */
export function MaCaDvbh({ id }: { id: string }) {
  return (
    <span style={{ whiteSpace: "nowrap" }}>
      {id}{" "}
      <a className="lnk" style={{ padding: "2px 6px" }} href={linkCaDvbh(id)} target="_blank" rel="noopener noreferrer"
        title={`Mở ca ${id} trên app DVBH (tab mới)`} onClick={(e) => e.stopPropagation()}>↗</a>
    </span>
  );
}
