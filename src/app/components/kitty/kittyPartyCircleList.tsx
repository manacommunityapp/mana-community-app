import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Plus, Search, Users } from "lucide-react";
import { kittyPartyService } from "../../../services/kittyPartyService";
import type { KittyPartyCircleSummary, CircleCategory } from "../../../types/kittyPartyTypes";
import { SocialHubSubHeader } from "../social/SocialHubSubHeader";

const CATEGORIES: { code: CircleCategory | "ALL"; label: string }[] = [
  { code: "ALL", label: "All Circles" },
  { code: "KITTY_PARTY", label: "Monthly Kitty" },
  { code: "LADIES_CLUB", label: "Ladies Club" },
  { code: "BOOK_CLUB", label: "Book Club" },
  { code: "FITNESS_SPORTS", label: "Fitness & Sports" },
  { code: "SENIOR_CITIZENS", label: "Senior Citizens" },
  { code: "GENERAL_SOCIAL", label: "General Social" },
];

export const KittyPartyCircleList: React.FC = () => {
  const navigate = useNavigate();
  const [circles, setCircles] = useState<KittyPartyCircleSummary[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCircles();
  }, [selectedCategory]);

  const loadCircles = async () => {
    try {
      setLoading(true);
      const cat = selectedCategory === "ALL" ? undefined : selectedCategory;
      const res = await kittyPartyService.discoverCircles(cat);
      if (res?.content) {
        setCircles(res.content);
      }
    } catch (e) {
      console.error("Failed to load circles", e);
    } finally {
      setLoading(false);
    }
  };

  const filtered = circles.filter((c) =>
    c.circleName.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.description?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl space-y-3.5 text-left font-sans">
      <SocialHubSubHeader
        section="Discover Circles"
        subtitle="Browse active kitty groups, hobby clubs, and neighborhood circles."
      />

      {/* Compact Top Header */}
      <div className="bg-card rounded-2xl px-5 py-3.5 border border-border shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="m-0 text-lg sm:text-xl font-extrabold text-foreground">Discover Social Circles</h1>
          <p className="m-0 text-xs text-muted-foreground mt-0.5">
            Browse active kitty groups, ladies circles, and neighborhood clubs in your community.
          </p>
        </div>
        <Link
          to="/kitty-party/create"
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-primary text-primary-foreground font-bold rounded-xl text-xs shadow-2xs hover:opacity-90 transition w-fit"
        >
          <Plus className="w-3.5 h-3.5" />
          Create New Circle
        </Link>
      </div>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col md:flex-row gap-4 justify-between items-center bg-card p-4 rounded-2xl border border-border shadow-sm">
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat.code}
              onClick={() => setSelectedCategory(cat.code)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition ${
                selectedCategory === cat.code
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            placeholder="Search circles by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3.5 py-1.5 text-sm bg-input-background border border-border rounded-xl text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      {/* Circle Cards Grid */}
      {loading ? (
        <div className="py-16 text-center text-muted-foreground text-sm">Discovering circles...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-card rounded-2xl border border-border shadow-sm">
          <div className="mx-auto mb-3 w-11 h-11 rounded-xl bg-indigo-50 text-primary flex items-center justify-center">
            <Search className="w-5 h-5" />
          </div>
          <p className="m-0 text-foreground font-semibold">No circles match your selection</p>
          <p className="m-0 text-xs text-muted-foreground mt-1">Try selecting another category or create a new circle.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((circle) => (
            <div
              key={circle.id}
              onClick={() => navigate(`/kitty-party/${circle.id}`)}
              className="cursor-pointer border border-border rounded-2xl p-5 hover:border-primary/50 hover:shadow-md transition bg-card flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200/70">
                    {circle.categoryCode}
                  </span>
                  <span className="text-[11px] text-muted-foreground uppercase font-medium">
                    {circle.privacyType.replace("_", " ")}
                  </span>
                </div>
                <h3 className="m-0 text-base font-bold text-foreground">{circle.circleName}</h3>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                  {circle.description || "Active community circle."}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <Users className="w-3.5 h-3.5 text-primary" />
                  {circle.currentMembersCount} / {circle.maxMembers || "∞"} members
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-primary">
                  View Circle
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
export default KittyPartyCircleList;
