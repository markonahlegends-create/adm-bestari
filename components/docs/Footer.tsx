import type { Brand, Company } from "@/lib/types";

export function Footer({ brand, company, flow = false }: { brand: Brand; company: Company; flow?: boolean }) {
  const isKids = brand.key !== "swara-bestari";
  const accent = isKids ? "#a63d28" : "#7d5c22";
  const ink = isKids ? "#1f2a44" : "#14120f";
  const contact = [brand.address, brand.phone, brand.email, brand.website.replace(/^https?:\/\//, "")].filter(Boolean).join("  ·  ");
  return (
    <footer className={flow ? "relative mt-auto w-full shrink-0" : "absolute inset-x-0 bottom-0"}>
      {/* Ornamen bawah */}
      {isKids ? (
        <svg viewBox="0 0 800 34" preserveAspectRatio="none" className="block h-[26px] w-full" aria-hidden="true">
          <path d="M0 26 C 130 4, 250 34, 400 16 S 680 2, 800 24" fill="none" stroke="#e3a72f" strokeWidth="1.6" opacity=".8" />
          <path d="M0 32 C 160 16, 300 36, 420 24 S 660 14, 800 30" fill="none" stroke="#a63d28" strokeWidth="1.2" opacity=".55" />
          {[[90, 14, 24, "#2f6b4a"], [210, 14, -18, "#a63d28"], [330, 22, 10, "#2f6690"], [470, 26, -8, "#e3a72f"], [600, 20, 16, "#2f6b4a"], [720, 16, -22, "#a63d28"]].map(([x, y, r, c], i) => (
            <ellipse key={i} cx={Number(x)} cy={Number(y)} rx="11" ry="3.6" fill={String(c)} opacity=".78" transform={`rotate(${r} ${x} ${y})`} />
          ))}
        </svg>
      ) : (
        <div className="relative px-8">
          <div className="flex items-center gap-2 pb-1">
            <span className="h-px flex-1" style={{ background: "#b08736", opacity: 0.7 }} />
            <svg width="18" height="9" viewBox="0 0 18 9" aria-hidden="true">
              <path d="M9 1 L13 4.5 L9 8 L5 4.5 Z" fill="#b08736" />
            </svg>
            <span className="h-px flex-1" style={{ background: "#b08736", opacity: 0.7 }} />
          </div>
        </div>
      )}
      <div className="px-8 pb-4 pt-1 text-center" style={{ background: isKids ? "rgba(31,42,68,.04)" : "rgba(20,18,15,.05)" }}>
        <p className={`text-[8.5px] font-semibold leading-snug ${isKids ? "" : "font-sb-sans tracking-[0.03em]"}`} style={{ color: isKids ? "#2f3a50" : "#3d3830" }}>
          {brand.name} · {contact}
        </p>
        <p className="mt-0.5 text-[8px] font-bold uppercase tracking-[0.2em]" style={{ color: accent }}>
          {company.legal_name || company.name}
        </p>
      </div>
    </footer>
  );
}
