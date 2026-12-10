import { useState, useEffect } from "react";
import {
  ThumbsUp, MessageCircle, Share2, Bookmark,
  BookmarkCheck, Image as ImageIcon, Video, Link as LinkIcon,
  MoreHorizontal, Send, Sparkles, Hash, TrendingUp,
  Briefcase, UserPlus, Award
} from "lucide-react";
import { toast } from "sonner";
import {
  cpnService,
  type CpnMemberProfile,
  type CpnJobReferral,
  type CpnAiCoachInsight,
} from "../../../services/cpnService";

interface Author {
  name: string;
  role: string;
  avatar: string;
  flat: string;
  verified: boolean;
}

interface Post {
  id: number;
  author: Author;
  time: string;
  type: string;
  content: string;
  hashtags: string[];
  reactions: { like: number; celebrate: number; insightful: number };
  comments: number;
  saved: boolean;
  isAnnouncement?: boolean;
  isJob?: boolean;
  jobTag?: string;
}

function getInitials(name?: string | null): string {
  if (!name) return "ME";
  const parts = name.trim().split(/\s+/);
  return (parts[0]?.[0] || "") + (parts[1]?.[0] || "");
}

function mapJobToPost(job: CpnJobReferral): Post {
  return {
    id: job.id,
    author: {
      name: job.postedByName || "Verified Resident",
      role: job.company,
      avatar: getInitials(job.postedByName).toUpperCase() || "VR",
      flat: `Community #${job.communityId}`,
      verified: true,
    },
    time: job.createdAt ? new Date(job.createdAt).toLocaleDateString("en-IN") : "Recently",
    type: "jobs",
    content: job.description || `${job.title} opening at ${job.company}${job.location ? ` (${job.location})` : ""}`,
    hashtags: [job.domain, job.jobType].filter(Boolean) as string[],
    reactions: { like: job.referralCount || 0, celebrate: 0, insightful: 0 },
    comments: 0,
    saved: false,
    isJob: true,
    jobTag: `${job.title} · ${job.company}`,
  };
}

function Avatar({ initials, size = "md", color = "indigo" }: { initials: string; size?: "sm" | "md" | "lg"; color?: "indigo" | "violet" | "emerald" | "amber" }) {
  const sizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-12 h-12 text-base" };
  const colors = {
    indigo: "bg-indigo-100 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-400",
    violet: "bg-violet-100 text-violet-700 dark:bg-violet-950/40 dark:text-violet-400",
    emerald: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
    amber: "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
  };
  return (
    <div className={`${sizes[size]} ${colors[color]} rounded-full flex items-center justify-center font-black flex-shrink-0`}>
      {initials}
    </div>
  );
}

function ReactionBar({ post, onReact, onSave }: { post: Post; onReact: (id: number, type: string) => void; onSave: (id: number) => void }) {
  const [showReactions, setShowReactions] = useState(false);

  return (
    <div className="flex items-center gap-1 pt-2 border-t border-slate-100 dark:border-slate-800">
      <div className="relative">
        <button
          onMouseEnter={() => setShowReactions(true)}
          onMouseLeave={() => setShowReactions(false)}
          onClick={() => onReact(post.id, "like")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-[#262644] hover:text-indigo-600 transition-colors font-bold"
        >
          <ThumbsUp className="w-4 h-4" />
          <span>{post.reactions.like + post.reactions.celebrate + post.reactions.insightful}</span>
        </button>
        {showReactions && (
          <div
            className="absolute bottom-full left-0 mb-1 flex gap-1 bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-xl shadow-lg px-2 py-1.5 z-10"
            onMouseEnter={() => setShowReactions(true)}
            onMouseLeave={() => setShowReactions(false)}
          >
            {["👍", "🎉", "💡", "❤️", "🤔"].map((emoji) => (
              <button key={emoji} className="text-lg hover:scale-125 transition-transform px-1">{emoji}</button>
            ))}
          </div>
        )}
      </div>
      <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-[#262644] hover:text-indigo-600 transition-colors font-bold">
        <MessageCircle className="w-4 h-4" />
        <span>{post.comments}</span>
      </button>
      <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs text-slate-500 hover:bg-slate-100 dark:hover:bg-[#262644] transition-colors font-bold">
        <Share2 className="w-4 h-4" />
        Share
      </button>
      <button
        onClick={() => onSave(post.id)}
        className={`ml-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs transition-colors font-bold ${
          post.saved ? "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40" : "text-slate-500 hover:bg-slate-100 dark:hover:bg-[#262644]"
        }`}
      >
        {post.saved ? <BookmarkCheck className="w-4 h-4" /> : <Bookmark className="w-4 h-4" />}
      </button>
    </div>
  );
}

function PostCard({ post, onReact, onSave }: { post: Post; onReact: (id: number, type: string) => void; onSave: (id: number) => void }) {
  const [expanded, setExpanded] = useState(false);
  const isLong = post.content.length > 280;
  const displayContent = isLong && !expanded ? post.content.slice(0, 280) + "…" : post.content;

  return (
    <div className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 hover:shadow-md transition-all">
      {/* Header */}
      <div className="flex items-start gap-3 mb-3">
        <Avatar initials={post.author.avatar} color="indigo" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-slate-900 dark:text-white text-xs">{post.author.name}</span>
            {post.author.verified && (
              <span className="w-4 h-4 bg-indigo-600 rounded-full flex items-center justify-center flex-shrink-0">
                <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              </span>
            )}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">{post.author.role} · {post.author.flat}</div>
          <div className="text-[10px] text-slate-400 mt-0.5">{post.time}</div>
        </div>

        {post.isAnnouncement && (
          <span className="px-2 py-0.5 bg-amber-100 dark:bg-amber-950/40 text-amber-700 dark:text-amber-400 text-[10px] font-bold rounded-full flex items-center gap-1">
            <Award className="w-3 h-3" /> Achievement
          </span>
        )}
        {post.isJob && (
          <span className="px-2 py-0.5 bg-indigo-100 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 text-[10px] font-bold rounded-full flex items-center gap-1">
            <Briefcase className="w-3 h-3" /> Job
          </span>
        )}
        <button className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-350 p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-[#262644]">
          <MoreHorizontal className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line mb-2">
        {displayContent}
        {isLong && (
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-indigo-600 dark:text-indigo-400 font-bold ml-1 hover:underline cursor-pointer"
          >
            {expanded ? "Show less" : "Read more"}
          </button>
        )}
      </div>

      {/* Job Tag */}
      {post.jobTag && (
        <div className="mb-3 p-3 bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-850 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Briefcase className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            <span className="text-xs font-bold text-indigo-700 dark:text-indigo-300">{post.jobTag}</span>
          </div>
          <button className="text-[10px] font-black text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-1.5 rounded-lg transition-colors cursor-pointer">
            Apply Now
          </button>
        </div>
      )}

      {/* Hashtags */}
      <div className="flex flex-wrap gap-1.5 mb-3">
        {post.hashtags.map((tag) => (
          <button key={tag} className="text-[10px] text-indigo-600 dark:text-indigo-450 hover:text-indigo-800 font-bold hover:underline cursor-pointer">
            #{tag}
          </button>
        ))}
      </div>

      {/* Reaction counts */}
      {(post.reactions.like + post.reactions.celebrate + post.reactions.insightful) > 0 && (
        <div className="text-[10px] text-slate-400 mb-2">
          {["👍", "🎉", "💡"].join(" ")} {post.reactions.like + post.reactions.celebrate + post.reactions.insightful} reactions · {post.comments} comments
        </div>
      )}

      <ReactionBar post={post} onReact={onReact} onSave={onSave} />
    </div>
  );
}

function PostComposer({ onJobPosted }: { onJobPosted: (job: CpnJobReferral) => void }) {
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handlePublish = async () => {
    if (!text.trim()) return;
    setSubmitting(true);
    try {
      const created = await cpnService.createJob({
        title: title.trim() || text.trim().slice(0, 60),
        company: company.trim() || "Community Network",
        description: text.trim(),
      });
      onJobPosted(created);
      setTitle("");
      setCompany("");
      setText("");
      setFocused(false);
      toast.success("Job referral posted to your community & federated network");
    } catch {
      toast.error("Could not publish opportunity");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 mb-4">
      <div className="flex gap-3">
        <Avatar initials="ME" color="indigo" />
        <div className="flex-1 space-y-2">
          {focused && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Role title (e.g. Senior React Engineer)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 dark:bg-[#262644] border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
              <input
                type="text"
                placeholder="Company name"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="px-3 py-1.5 bg-slate-50 dark:bg-[#262644] border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
              />
            </div>
          )}
          <textarea
            placeholder="Share a job referral or career opportunity across your community & alumni network..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onFocus={() => setFocused(true)}
            rows={focused || text ? 3 : 1}
            className="w-full resize-none text-xs text-slate-700 dark:text-slate-300 placeholder-slate-400 border-0 focus:outline-none bg-transparent transition-all"
          />
          {(focused || text) && (
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div className="flex gap-1">
                {[
                  { icon: ImageIcon, label: "Photo" },
                  { icon: Video, label: "Video" },
                  { icon: Briefcase, label: "Job" },
                  { icon: LinkIcon, label: "Link" },
                ].map(({ icon: Icon, label }) => (
                  <button key={label} type="button" className="flex items-center gap-1 px-2.5 py-1.5 text-[10px] text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-lg transition-colors font-bold cursor-pointer">
                    <Icon className="w-3.5 h-3.5" />
                    {label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handlePublish}
                disabled={!text.trim() || submitting}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                {submitting ? "Posting..." : "Post"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function CPNFeed() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [people, setPeople] = useState<CpnMemberProfile[]>([]);
  const [myProfile, setMyProfile] = useState<CpnMemberProfile | null>(null);
  const [aiInsight, setAiInsight] = useState<CpnAiCoachInsight | null>(null);
  const [activeFilter, setActiveFilter] = useState("all");

  useEffect(() => {
    let active = true;
    Promise.all([
      cpnService.getJobs().catch(() => [] as CpnJobReferral[]),
      cpnService.getDirectory().catch(() => [] as CpnMemberProfile[]),
      cpnService.getMyProfile().catch(() => null),
      cpnService.getAiCoachInsights().catch(() => null),
    ]).then(([jobs, directory, profile, coach]) => {
      if (!active) return;
      setPosts(jobs.map(mapJobToPost));
      setPeople(directory.slice(0, 5));
      setMyProfile(profile);
      setAiInsight(coach);
    });
    return () => {
      active = false;
    };
  }, []);

  const filters = ["all", "jobs"];

  const handleReact = async (postId: number) => {
    try {
      const updated = await cpnService.referJob(postId);
      setPosts((prev) => prev.map((p) => (p.id === postId ? mapJobToPost(updated) : p)));
      toast.success("Referral interest recorded");
    } catch {
      toast.error("Failed to record referral");
    }
  };

  const handleSave = (postId: number) => {
    setPosts(prev => prev.map(p => p.id === postId ? { ...p, saved: !p.saved } : p));
  };

  const trendingDomains = Array.from(
    posts.reduce((acc, p) => {
      p.hashtags.forEach((h) => acc.set(h, (acc.get(h) || 0) + 1));
      return acc;
    }, new Map<string, number>()),
  ).map(([tag, count]) => ({ tag, count: `${count} active` }));

  const filteredPosts = activeFilter === "all" ? posts : posts.filter((p) => p.type === activeFilter);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left: Feed */}
      <div className="lg:col-span-2 space-y-4">
        {/* Filter Chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 hide-scrollbar">
          {filters.map((f) => (
            <button
              key={f}
              onClick={() => setActiveFilter(f)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors flex-shrink-0 cursor-pointer ${
                activeFilter === f
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-350 hover:border-indigo-300 hover:text-indigo-600"
              }`}
            >
              {f.charAt(0).toUpperCase() + f.slice(1)}
            </button>
          ))}
        </div>

        {/* AI Insight Banner */}
        <div className="bg-gradient-to-r from-violet-50 to-indigo-50 dark:from-violet-950/20 dark:to-indigo-950/20 border border-indigo-200 dark:border-indigo-850 rounded-2xl p-4 flex items-start gap-3">
          <div className="p-2 bg-indigo-100 dark:bg-indigo-950/40 rounded-xl">
            <Sparkles className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="flex-1">
            <p className="text-xs font-bold text-indigo-950 dark:text-indigo-350">Network & Alumni Insight</p>
            <p className="text-[10px] text-indigo-700 dark:text-indigo-400 mt-0.5 leading-relaxed font-semibold">
              {aiInsight?.summary || "Loading federated career, alumni & mentorship matches for your community..."}
            </p>
          </div>
        </div>

        <PostComposer onJobPosted={(job) => setPosts((prev) => [mapJobToPost(job), ...prev])} />

        {filteredPosts.length === 0 ? (
          <div className="py-16 text-center bg-white dark:bg-[#1E1E36] rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 p-8 shadow-xs">
            <Briefcase className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-800 dark:text-white mb-1">No Professional Posts Yet</h3>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Share a career milestone, job opportunity, or tech discussion with your gated community & alumni network.
            </p>
          </div>
        ) : (
          filteredPosts.map((post) => (
            <PostCard key={post.id} post={post} onReact={handleReact} onSave={handleSave} />
          ))
        )}
      </div>

      {/* Right: Sidebar */}
      <div className="space-y-4">
        {/* Profile Snapshot */}
        <div className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <div className="flex flex-col items-center text-center pb-4 border-b border-slate-100 dark:border-slate-800">
            <div className="w-14 h-14 bg-gradient-to-br from-indigo-500 to-violet-600 rounded-full flex items-center justify-center text-white font-black text-lg mb-2">
              {getInitials(myProfile?.fullName).toUpperCase() || "ME"}
            </div>
            <p className="font-bold text-slate-900 dark:text-white text-xs">{myProfile?.fullName || "Verified Resident"}</p>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              {myProfile?.roleTitle || myProfile?.headline || "Community Member"}
              {myProfile?.flatLabel ? ` · ${myProfile.flatLabel}` : ""}
            </p>
            <div className="flex items-center gap-1 mt-1.5">
              <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full" />
              <span className="text-[10px] text-indigo-600 dark:text-indigo-400 font-bold">
                Trust Score {myProfile?.reputationScore ?? aiInsight?.reputationScore ?? "—"}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-3">
            {[
              [String(people.length), "Network"],
              [String(aiInsight?.openReferralsInNetwork ?? posts.length), "Referrals"],
              [String(aiInsight?.matchingMentorsInNetwork ?? 0), "Mentors"],
            ].map(([val, lbl]) => (
              <div key={lbl} className="text-center">
                <div className="font-black text-slate-900 dark:text-white text-xs">{val}</div>
                <div className="text-[9px] text-slate-400">{lbl}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Trending */}
        <div className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <h3 className="font-bold text-slate-900 dark:text-white text-xs flex items-center gap-2 mb-3">
            <TrendingUp className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
            Active Network Domains
          </h3>
          {trendingDomains.length === 0 ? (
            <p className="text-[11px] text-slate-400">Domains appear as members post job referrals.</p>
          ) : (
            <div className="space-y-2">
              {trendingDomains.map((t, i) => (
                <button key={t.tag} className="w-full flex items-center justify-between py-1.5 text-slate-700 dark:text-slate-350 hover:text-indigo-600 transition-colors group cursor-pointer">
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-400 w-4">{i + 1}</span>
                    <div className="flex items-center gap-1">
                      <Hash className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-500" />
                      <span className="text-xs font-bold group-hover:text-indigo-600">{t.tag}</span>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400">{t.count}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Federated & Alumni Directory Preview */}
        <div className="bg-white dark:bg-[#1E1E36] border border-slate-200 dark:border-slate-800 rounded-2xl p-4">
          <h3 className="font-bold text-slate-900 dark:text-white text-xs mb-3">Residents & Alumni Network</h3>
          {people.length === 0 ? (
            <p className="text-[11px] text-slate-400">No published profiles yet in your federated communities.</p>
          ) : (
            <div className="space-y-3">
              {people.map((p) => (
                <div key={p.id} className="flex items-start gap-3 justify-between">
                  <Avatar initials={getInitials(p.fullName).toUpperCase() || "MN"} size="sm" color="violet" />
                  <div className="flex-1 min-w-0 ml-1.5">
                    <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{p.fullName}</p>
                    <p className="text-[9px] text-slate-500 dark:text-slate-400 truncate">
                      {p.roleTitle || p.headline || p.domain || "Community Member"}{p.company ? ` @ ${p.company}` : ""}
                    </p>
                    <p className="text-[9px] text-slate-400">
                      {p.isAlumni ? "Alumni · " : ""}{p.flatLabel || `Community #${p.communityId}`}
                    </p>
                  </div>
                  <span className="text-[10px] px-2 py-1 border border-indigo-200 text-indigo-600 font-bold rounded-lg flex items-center gap-1 whitespace-nowrap">
                    <UserPlus className="w-3 h-3" />
                    {p.reputationScore}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
