const SCALE = 0.85;
const PAGE_W = 8.5 * 96; // 816px, the real page width
const PAGE_H = 11 * 96; // 1056px

export default function ScaledPage({ children }: { children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto print:overflow-visible">
      <div
        className="scaled-outer mx-auto"
        style={{ width: PAGE_W * SCALE, height: PAGE_H * SCALE }}
      >
        <div
          className="scaled-inner"
          style={{
            width: PAGE_W,
            transform: `scale(${SCALE})`,
            transformOrigin: "top left",
          }}
        >
          {children}
        </div>
      </div>
    </div>
  );
}