import { Link, useLocation, useNavigate } from "react-router";
import { ArrowLeft, Dices, Plus, Search, Sparkles, Users } from "lucide-react";

interface SocialHubSubHeaderProps {
  section: string;
  subtitle?: string;
  backToCircleId?: number;
  backToCircleName?: string;
}

/**
 * Shared top breadcrumb & navigation bar for Kitty & Play / Tambola routes so
 * users redirected from Social Hub always have one-click return navigation
 * and consistent Mana Community theme tokens (`bg-card`, `border-border`, `Plus Jakarta Sans`).
 */
export function SocialHubSubHeader({
  section,
  subtitle,
  backToCircleId,
  backToCircleName,
}: SocialHubSubHeaderProps) {
  const location = useLocation();
  const navigate = useNavigate();

  const isKittyHome = location.pathname === "/kitty-party";
  const isDiscover = location.pathname === "/kitty-party/discover";
  const isHousie = location.pathname.endsWith("/housie");

  return (
    <div className="text-left font-sans rounded-2xl border border-border bg-card px-4 py-2.5 shadow-2xs">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/social-hub"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background px-2.5 py-1 text-xs font-bold text-primary transition hover:bg-primary/10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Social Hub
          </Link>

          {backToCircleId ? (
            <Link
              to={`/kitty-party/${backToCircleId}`}
              className="inline-flex items-center gap-1 rounded-xl border border-border bg-muted/60 px-2.5 py-1 text-xs font-semibold text-foreground transition hover:bg-muted"
            >
              <ArrowLeft className="h-3 w-3" />
              {backToCircleName || "Back to Circle"}
            </Link>
          ) : null}

          <span className="text-muted-foreground/40 text-xs hidden sm:inline">/</span>

          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="text-xs font-bold text-foreground">{section}</span>
            {isHousie && (
              <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">
                Mana Play
              </span>
            )}
            {subtitle ? (
              <span className="hidden xl:inline text-[11px] text-muted-foreground truncate">
                · {subtitle}
              </span>
            ) : null}
          </div>
        </div>

        <nav aria-label="Social Hub quick links" className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => navigate("/social-hub")}
            className="inline-flex items-center gap-1 rounded-xl bg-muted/70 px-2.5 py-1 text-xs font-semibold text-foreground transition hover:bg-muted cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Hub Dashboard
          </button>
          <button
            type="button"
            onClick={() => navigate("/social-hub?tab=discover")}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              isDiscover
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "bg-muted/70 text-foreground hover:bg-muted"
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            Discover Circles
          </button>
          <button
            type="button"
            onClick={() => navigate("/kitty-party")}
            className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
              isKittyHome || isHousie
                ? "bg-primary text-primary-foreground shadow-2xs"
                : "bg-muted/70 text-foreground hover:bg-muted"
            }`}
          >
            {isHousie ? <Dices className="h-3.5 w-3.5" /> : <Users className="h-3.5 w-3.5" />}
            Kitty &amp; Play
          </button>
          <button
            type="button"
            onClick={() => navigate("/social-hub?create=1")}
            className="inline-flex items-center gap-1 rounded-xl bg-[#FF5722] px-2.5 py-1 text-xs font-bold text-white shadow-2xs transition hover:bg-[#E64A19] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Circle
          </button>
        </nav>
      </div>
    </div>
  );
}
