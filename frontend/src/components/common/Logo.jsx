export default function Logo({ size = "md" }) {
  const box = size === "lg" ? "ft-h-10 ft-w-10 fs-5" : "ft-h-8 ft-w-8 fs-6";
  const text = size === "lg" ? "fs-4" : "fs-5";

  return (
    <div className="d-flex align-items-center gap-2 font-display fw-semibold">
      <span
        className={`logo-box d-grid place-items-center rounded-3 ${box}`}
      >
        ◆
      </span>
      <span className={text}>FinTrack</span>
    </div>
  );
}