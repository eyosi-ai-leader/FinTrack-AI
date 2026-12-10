export default function Logo({ size = "md" }) {
  const box = size === "lg" ? "h-10 w-10 text-lg" : "h-8 w-8 text-base";
  const text = size === "lg" ? "text-2xl" : "text-xl";

  return (
    <div className="flex items-center gap-2.5 font-display font-semibold">
      <span
        className={`grid place-items-center rounded-[10px] bg-linear-to-br from-green to-blue text-on shadow-[0_0_20px_var(--glow)] ${box}`}
      >
        ◆
      </span>
      <span className={text}>FinTrack</span>
    </div>
  );
}