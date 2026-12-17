import React, { useEffect, useState } from "react";
import { Row, SectionHead, SpecRow } from "./common/Board.jsx";
import Button from "./common/Button.jsx";
import Modal from "./common/Modal.jsx";
import { AdminSection, adminRpc } from "../admin/adminRpc.jsx";
import { formatDate } from "../services/dateFormat.js";

/* 화면 오류 (docs/db/handover_features.sql, 2026-11-22): what broke on visitors' screens, newest first, for operators only, so a fault
   nobody reported is still seen. Rows as 최근 변경 beside it. Until that SQL has run (no such function), or with nothing to show, none. */
const readClientErrors = () => adminRpc("admin_client_errors", { p_limit: 20 }, "화면 오류를 불러오지 못했습니다.");

export default function ClientErrors({ id = "ad-errors-h" }) {
  const [rows, setRows] = useState(null);
  const [note, setNote] = useState("");
  const [picked, setPicked] = useState(null);
  useEffect(() => { readClientErrors().then(setRows, error => setNote(error.message)); }, []);
  if (!note && !rows?.length) return null;
  return (
    <AdminSection id={id} title="화면 오류" note={note}>
      <div className="stack">{rows.map(row => <Row key={row.id} title={row.message.split("\n")[0].slice(0, 120)}
        line={[formatDate(row.created_at, { time: true }), row.url, row.build].filter(Boolean).join(", ")}
        onClick={() => setPicked(row)} />)}</div>
      {picked && <Modal title="화면 오류 상세" onClose={() => setPicked(null)}>
        <div className="stack">
          <SpecRow label="시각" value={formatDate(picked.created_at, { time: true })} />
          {picked.url && <SpecRow label="주소" value={picked.url} />}
          {picked.build && <SpecRow label="빌드" value={picked.build} />}
          {picked.agent && <div className="pn spec-row"><span className="t12 dim">브라우저</span><span className="t12 dim">{picked.agent}</span></div>}
        </div>
        <SectionHead title="메시지" />
        <p className="read">{picked.message}</p>
        {picked.stack && <>
          <SectionHead title="스택" />
          <p className="t12 dim">{picked.stack}</p>
        </>}
        <div className="modal-actions"><Button variant="main" onClick={() => setPicked(null)}>닫기</Button></div>
      </Modal>}
    </AdminSection>
  );
}
