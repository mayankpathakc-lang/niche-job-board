"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/utils";
import { toast } from "sonner";
import { Sparkles, ArrowRight, Loader2, Globe, CheckCircle2, AlertCircle } from "lucide-react";

export default function OnboardingPage() {
  const router = useRouter();
  const supabase = createClient();

  const [boardName, setBoardName] = useState("");
  const [slug, setSlug] = useState("");
  const [tagline, setTagline] = useState("");
  const [isCheckingSlug, setIsCheckingSlug] = useState(false);
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    async function checkAuth() {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.push("/login?redirect=/onboarding");
        return;
      }
      setUser(user);

      // Check if user already owns a board
      const { data: existingBoard } = await supabase
        .from("boards")
        .select("id")
        .eq("owner_id", user.id)
        .limit(1)
        .single();

      if (existingBoard) {
        router.push("/dashboard");
      }
    }
    checkAuth();
  }, [router, supabase]);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setBoardName(val);
    const autoSlug = slugify(val);
    setSlug(autoSlug);
  };

  const handleSlugChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSlug(slugify(e.target.value));
  };

  // Debounced check for slug uniqueness
  useEffect(() => {
    if (!slug) {
      setSlugAvailable(null);
      return;
    }

    setIsCheckingSlug(true);
    const timer = setTimeout(async () => {
      try {
        const { data, error } = await supabase
          .from("boards")
          .select("id")
          .eq("slug", slug)
          .maybeSingle();

        if (error) {
          console.error("Error checking slug", error);
          setSlugAvailable(null);
        } else {
          setSlugAvailable(data === null);
        }
      } catch {
        setSlugAvailable(null);
      } finally {
        setIsCheckingSlug(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [slug, supabase]);

  const handleCreateBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!boardName.trim()) {
      toast.error("Please enter a name for your job board.");
      return;
    }
    if (!slug) {
      toast.error("Please provide a valid URL slug.");
      return;
    }
    if (slugAvailable === false) {
      toast.error("This board URL is already taken. Please choose another.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (!user) {
        toast.error("You must be logged in to create a board.");
        return;
      }

      // Ensure profile exists
      await supabase
        .from("profiles")
        .upsert({
          id: user.id,
          email: user.email!,
          full_name: user.user_metadata?.full_name || null,
        });

      // Insert new board
      const { data: newBoard, error } = await supabase
        .from("boards")
        .insert({
          owner_id: user.id,
          name: boardName.trim(),
          slug,
          tagline: tagline.trim() || null,
          theme: "minimal",
          primary_color: "#2563eb",
          status: "draft",
          culture_perks: [
            { id: "1", text: "Curated high-signal niche opportunities" },
            { id: "2", text: "Direct access to hiring founders & teams" },
          ],
          social_links: {
            twitter: "",
            linkedin: "",
            website: "",
            email: user.email || "",
          },
        })
        .select()
        .single();

      if (error) {
        toast.error(error.message);
        return;
      }

      toast.success("Board created successfully!");
      router.push("/dashboard");
    } catch (err: unknown) {
      const errorMessage = err instanceof Error ? err.message : "Failed to create board";
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-xl p-8">
        <div className="text-center mb-8">
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Step 1 of 1</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Name your job board</h1>
          <p className="text-sm text-slate-500 mt-1">
            Pick a name and custom URL for your niche community.
          </p>
        </div>

        <form onSubmit={handleCreateBoard} className="space-y-5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Board Name
            </label>
            <input
              type="text"
              required
              value={boardName}
              onChange={handleNameChange}
              placeholder="e.g. AI Engineering Jobs"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Public URL Slug
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 text-slate-400 text-sm font-medium flex items-center space-x-1">
                <Globe className="w-4 h-4 mr-1 text-slate-400" />
                <span>/b/</span>
              </div>
              <input
                type="text"
                required
                value={slug}
                onChange={handleSlugChange}
                placeholder="ai-engineering-jobs"
                className="w-full pl-16 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition font-mono text-slate-800"
              />
              <div className="absolute right-3.5 flex items-center">
                {isCheckingSlug && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
                {!isCheckingSlug && slugAvailable === true && (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                )}
                {!isCheckingSlug && slugAvailable === false && (
                  <AlertCircle className="w-4 h-4 text-rose-500" />
                )}
              </div>
            </div>
            {slugAvailable === false && (
              <p className="text-xs text-rose-500 mt-1">This slug is already taken. Please try another.</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wider mb-1.5">
              Tagline (Optional)
            </label>
            <input
              type="text"
              value={tagline}
              onChange={(e) => setTagline(e.target.value)}
              placeholder="e.g. The #1 destination for ML and LLM engineering roles"
              className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white transition"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !boardName || !slug || slugAvailable === false}
            className="w-full mt-4 flex items-center justify-center space-x-2 py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition shadow-md shadow-blue-500/20 disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <>
                <span>Launch My Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
