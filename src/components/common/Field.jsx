import React, { cloneElement, isValidElement, useId } from "react";

export const Bang = () => <span className="bang" aria-hidden="true">!</span>;

/* 라벨은 늘 보이고 입력창과 이어진다. 도움말과 에러는 입력창 바로 아래, 에러가 있으면 도움말 자리를 대신한다.
   control 하나를 children으로 받아 id와 aria-describedby를 건다. flush는 마지막 칸의 아래 여백을 지운다. */
export default function Field({ id: givenId, label, required = false, group = false, hint, error, flush = false, className = "", children }) {
  const auto = useId();
  const childId = isValidElement(children) ? children.props.id : undefined;
  const id = givenId || childId || auto;
  const note = error || hint;
  const Label = group ? "span" : "label";
  const labelCls = className === "q" ? "q-label t12 dim" : "field-label";
  const rootCls = (className || "field") + (flush ? " field--flush" : "") + (error ? " has-error" : "");
  return (
    <div className={rootCls} role={group ? "group" : undefined} aria-labelledby={group ? `${id}-label` : undefined}>
      <Label className={group || className === "q" ? labelCls : undefined} id={`${id}-label`} htmlFor={group ? undefined : id}>
        {label}{required && " *"}
      </Label>
      {!group && isValidElement(children)
        ? cloneElement(children, { id, "aria-describedby": note ? `${id}-note` : undefined, "aria-invalid": error ? true : undefined })
        : children}
      {error ? <FormError id={`${id}-note`} className={className === "q" ? "q-error t12" : undefined}>{error}</FormError> : hint && <p className="hint" id={`${id}-note`}>{hint}</p>}
    </div>
  );
}

/* 폼의 에러 한 줄: 색이 아니라 반전된 ! 칸과 문장으로 알린다. 입력 시점이 아니라 제출할 때 나타난다. */
export function FormError({ id, className = "form-error", children }) {
  return <p className={className} id={id} role="alert"><Bang />{children}</p>;
}
