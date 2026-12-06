const STAGES = ["Scheduled", "Requested", "In review", "Ready for pickup", "Collected"] as const;

const STAGE_BY_STATUS: Record<string, number> = {
  requested: 1,
  reviewing: 2,
  ready: 3,
  completed: 4,
};

/** Where an order sits between the plan being scheduled and the medicine being collected. */
export function stageForStatus(status: string | null | undefined) {
  return status ? STAGE_BY_STATUS[status] ?? 0 : 0;
}

export default function StageBar({ status, compact = false }: { status: string | null | undefined; compact?: boolean }) {
  const current = stageForStatus(status);
  return (
    <ol className="stage-bar" aria-label={`Progress: ${STAGES[current]}`}>
      {STAGES.map((stage, index) => (
        <li
          className={`stage-bar__step${index <= current ? " stage-bar__step--done" : ""}${index === current ? " stage-bar__step--current" : ""}`}
          key={stage}
          aria-current={index === current ? "step" : undefined}
        >
          <span className="stage-bar__line" aria-hidden="true" />
          <span className={compact ? "sr-only" : "stage-bar__label"}>{stage}</span>
        </li>
      ))}
    </ol>
  );
}
