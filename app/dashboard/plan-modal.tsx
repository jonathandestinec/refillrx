"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { Capsule } from "@/app/components/icons";
import NewPlanForm, { type MedicineOption } from "@/app/dashboard/plans/new/new-plan-form";

// Registration happens in a modal on the dashboard: the patient picks the
// medicine and routine, saves the draft, and is returned to the dashboard where
// the payment step waits. The /dashboard/plans/new page stays as the standalone
// route (used by the header link and as a no-JS fallback).
export default function NewPlanModal({
  medicines,
  label = "Register a refill plan",
  className = "start-cta start-cta--compact",
  variant = "primary",
}: {
  medicines: MedicineOption[];
  label?: string;
  className?: string;
  /** "secondary" is the outlined pill used for "Add another medicine". */
  variant?: "primary" | "secondary";
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const close = () => setOpen(false);
  const handleSuccess = useCallback(() => {
    setOpen(false);
    router.refresh();
  }, [router]);

  return (
    <>
      {variant === "secondary" ? (
        <button className="app-sec" type="button" onClick={() => setOpen(true)}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
          {label}
        </button>
      ) : (
        <button className={className} type="button" onClick={() => setOpen(true)}>
          <span className="start-cta__label">{label}</span>
          <span className="start-cta__arrow"><Capsule /></span>
        </button>
      )}
      <dialog
        className="plan-modal"
        ref={dialogRef}
        aria-labelledby="plan-modal-title"
        onCancel={(event) => {
          // Esc closes via the native event; intercept to keep React state in sync.
          event.preventDefault();
          close();
        }}
      >
        <div className="plan-modal__heading">
          <div>
            <p className="account-eyebrow">Register a refill plan</p>
            <h2 id="plan-modal-title">Save the routine once.</h2>
          </div>
          <button className="plan-modal__close" type="button" aria-label="Close" onClick={close}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <p className="plan-modal__lede">
          Tell Mani what you take and when you expect to need it. Availability and pricing are confirmed privately after review.
        </p>
        {medicines.length === 0 ? (
          <p className="form-error" role="alert">The medicine list could not load. Refresh the page and try again.</p>
        ) : (
          <NewPlanForm medicines={medicines} onSuccess={handleSuccess} />
        )}
      </dialog>
    </>
  );
}
