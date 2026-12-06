import { useCallback, useEffect, useState } from "react";
import { useAuth } from "../../../contexts/AuthContext";
import { VIEW_ADMIN } from "../../../constants/permissions";
import { surveyService, type QuestionType, type SurveyInput, type SurveyResults, type SurveyView } from "../../../services/community/modulesService";

const card = "bg-white rounded-2xl border border-slate-200 p-5 space-y-3 text-slate-800";
const field = "rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-sm text-slate-800";
const button = "rounded-lg bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-50";
const quiet = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 disabled:opacity-50";

function reason(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

interface DraftQuestion {
  prompt: string;
  type: QuestionType;
  options: string;
  required: boolean;
}

const blankQuestion = (): DraftQuestion => ({ prompt: "", type: "SINGLE", options: "", required: true });

export default function SurveysPage() {
  const { hasPermission } = useAuth();
  const office = hasPermission(VIEW_ADMIN);
  const [surveys, setSurveys] = useState<SurveyView[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [answers, setAnswers] = useState<Record<number, Record<number, string[]>>>({});
  const [results, setResults] = useState<SurveyResults>();
  const [draft, setDraft] = useState<{ title: string; description: string; anonymous: boolean; tower: string; closesOn: string }>({
    title: "", description: "", anonymous: false, tower: "", closesOn: "",
  });
  const [questions, setQuestions] = useState<DraftQuestion[]>([blankQuestion()]);

  const load = useCallback(
    () => surveyService.list().then(setSurveys).catch((e) => setMessage(reason(e, "Could not load surveys."))),
    [],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const run = async (work: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try {
      await work();
      setMessage(done);
      await load();
      return true;
    } catch (e) {
      setMessage(reason(e, "That could not be done."));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const setAnswer = (surveyId: number, questionId: number, values: string[]) =>
    setAnswers({ ...answers, [surveyId]: { ...(answers[surveyId] ?? {}), [questionId]: values } });

  const create = async () => {
    const input: SurveyInput = {
      title: draft.title.trim(), description: draft.description.trim() || undefined, anonymous: draft.anonymous,
      tower: draft.tower.trim() || undefined, closesOn: draft.closesOn || undefined,
      questions: questions.map((q) => ({
        prompt: q.prompt.trim(), type: q.type, required: q.required,
        options: q.type === "SINGLE" || q.type === "MULTI" ? q.options.split("\n").map((o) => o.trim()).filter(Boolean) : undefined,
      })),
    };
    const ok = await run(() => surveyService.create(input), "Survey published.");
    if (ok) {
      setDraft({ title: "", description: "", anonymous: false, tower: "", closesOn: "" });
      setQuestions([blankQuestion()]);
    }
  };

  const draftReady = draft.title.trim() && questions.every((q) => q.prompt.trim() && (!(q.type === "SINGLE" || q.type === "MULTI") || q.options.split("\n").filter((o) => o.trim()).length >= 2));

  return (
    <div className="space-y-4 p-4 sm:p-6 max-w-3xl mx-auto">
      <h1 className="text-xl font-bold text-slate-900">Surveys</h1>
      {message && <p role="status" className="text-sm text-slate-700">{message}</p>}

      {surveys.length === 0 && <p className="text-sm text-slate-500">There are no surveys right now.</p>}
      {surveys.map((s) => {
        const mine = answers[s.survey.id] ?? {};
        const open = s.survey.status === "OPEN";
        return (
          <section key={s.survey.id} className={card}>
            <h2 className="text-base font-bold">{s.survey.title}</h2>
            <p className="text-xs text-slate-500">
              {open ? "Open" : "Closed"}{s.survey.closesOn ? ` until ${s.survey.closesOn}` : ""}{s.survey.tower ? ` · Tower ${s.survey.tower}` : ""}
              {s.survey.anonymous ? " · answers are anonymous" : ""}{s.responses != null ? ` · ${s.responses} answered` : ""}
            </p>
            {s.survey.description && <p className="text-sm text-slate-600">{s.survey.description}</p>}

            {open && !s.answered && (
              <>
                {s.questions.map((q) => (
                  <fieldset key={q.id} className="space-y-1">
                    <legend className="text-sm font-semibold">{q.position}. {q.prompt}{q.required ? " *" : ""}</legend>
                    {q.type === "SINGLE" && q.options.map((o) => (
                      <label key={o} className="flex items-center gap-2 text-sm">
                        <input type="radio" name={`q-${q.id}`} checked={(mine[q.id] ?? [])[0] === o} onChange={() => setAnswer(s.survey.id, q.id, [o])} /> {o}
                      </label>
                    ))}
                    {q.type === "MULTI" && q.options.map((o) => (
                      <label key={o} className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={(mine[q.id] ?? []).includes(o)}
                          onChange={(e) => setAnswer(s.survey.id, q.id, e.target.checked ? [...(mine[q.id] ?? []), o] : (mine[q.id] ?? []).filter((x) => x !== o))} /> {o}
                      </label>
                    ))}
                    {q.type === "RATING" && (
                      <select aria-label={q.prompt} className={field} value={(mine[q.id] ?? [""])[0]} onChange={(e) => setAnswer(s.survey.id, q.id, e.target.value ? [e.target.value] : [])}>
                        <option value="">Choose 1 to 5</option>
                        {[1, 2, 3, 4, 5].map((n) => <option key={n} value={String(n)}>{n}</option>)}
                      </select>
                    )}
                    {q.type === "TEXT" && (
                      <textarea aria-label={q.prompt} rows={2} maxLength={2000} className={`${field} w-full`} value={(mine[q.id] ?? [""])[0]}
                        onChange={(e) => setAnswer(s.survey.id, q.id, [e.target.value])} />
                    )}
                  </fieldset>
                ))}
                <button type="button" className={button} disabled={busy} onClick={() => run(() => surveyService.respond(s.survey.id, mine), "Thank you. Your answers were sent.")}>
                  Send answers
                </button>
              </>
            )}
            {s.answered && <p className="text-sm text-emerald-700">You have answered this survey.</p>}

            {office && (
              <div className="flex gap-2 pt-1">
                <button type="button" className={quiet} onClick={() => surveyService.results(s.survey.id).then(setResults).catch((e) => setMessage(reason(e, "Could not load results.")))}>
                  See results
                </button>
                {open && <button type="button" className={quiet} disabled={busy} onClick={() => run(() => surveyService.close(s.survey.id), "Survey closed.")}>Close survey</button>}
              </div>
            )}
          </section>
        );
      })}

      {results && (
        <section className={card} aria-label="Survey results">
          <h2 className="text-base font-bold">Results: {results.survey.title} ({results.responses} answered)</h2>
          {results.questions.map((q) => (
            <div key={q.questionId} className="space-y-1">
              <p className="text-sm font-semibold">{q.prompt}</p>
              {q.type === "TEXT" ? (
                q.texts.length === 0 ? <p className="text-sm text-slate-500">No written answers.</p> : q.texts.map((t, i) => <p key={i} className="text-sm border-l-2 border-slate-200 pl-2">{t}</p>)
              ) : (
                <>
                  {q.average != null && <p className="text-sm">Average {q.average} out of 5</p>}
                  {Object.entries(q.counts).map(([option, count]) => (
                    <div key={option} className="flex items-center gap-2 text-sm">
                      <span className="w-40 truncate">{option}</span>
                      <span className="h-2 bg-indigo-500 rounded" style={{ width: `${results.responses ? Math.round((count / results.responses) * 160) : 0}px` }} />
                      <span>{count}</span>
                    </div>
                  ))}
                </>
              )}
            </div>
          ))}
          <button type="button" className={quiet} onClick={() => setResults(undefined)}>Hide results</button>
        </section>
      )}

      {office && (
        <section className={card}>
          <h2 className="text-base font-bold">Write a survey</h2>
          <div className="flex flex-wrap gap-2">
            <input aria-label="Survey title" className={`${field} flex-1 min-w-56`} placeholder="Title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            <input aria-label="Only this tower" className={field} placeholder="Only tower (optional)" value={draft.tower} onChange={(e) => setDraft({ ...draft, tower: e.target.value })} />
            <input aria-label="Closes on" type="date" className={field} value={draft.closesOn} onChange={(e) => setDraft({ ...draft, closesOn: e.target.value })} />
          </div>
          <textarea aria-label="Survey description" rows={2} className={`${field} w-full`} placeholder="What is this survey for?" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={draft.anonymous} onChange={(e) => setDraft({ ...draft, anonymous: e.target.checked })} />
            Anonymous: answers are kept without the person's name
          </label>
          {questions.map((q, i) => (
            <div key={i} className="rounded-lg border border-slate-200 p-3 space-y-2">
              <div className="flex flex-wrap gap-2">
                <input aria-label={`Question ${i + 1}`} className={`${field} flex-1 min-w-56`} placeholder={`Question ${i + 1}`} value={q.prompt}
                  onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, prompt: e.target.value } : x)))} />
                <select aria-label={`Kind of question ${i + 1}`} className={field} value={q.type}
                  onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, type: e.target.value as QuestionType } : x)))}>
                  <option value="SINGLE">Pick one</option>
                  <option value="MULTI">Pick several</option>
                  <option value="RATING">Rating 1 to 5</option>
                  <option value="TEXT">Written answer</option>
                </select>
                <label className="flex items-center gap-1 text-sm">
                  <input type="checkbox" checked={q.required} onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, required: e.target.checked } : x)))} /> Required
                </label>
              </div>
              {(q.type === "SINGLE" || q.type === "MULTI") && (
                <textarea aria-label={`Options for question ${i + 1}`} rows={3} className={`${field} w-full`} placeholder="One option per line (at least two)" value={q.options}
                  onChange={(e) => setQuestions(questions.map((x, j) => (j === i ? { ...x, options: e.target.value } : x)))} />
              )}
              {questions.length > 1 && <button type="button" className="text-xs text-red-600 underline" onClick={() => setQuestions(questions.filter((_, j) => j !== i))}>Remove question</button>}
            </div>
          ))}
          <div className="flex gap-2">
            <button type="button" className={quiet} disabled={questions.length >= 30} onClick={() => setQuestions([...questions, blankQuestion()])}>Add a question</button>
            <button type="button" className={button} disabled={busy || !draftReady} onClick={create}>Publish survey</button>
          </div>
        </section>
      )}
    </div>
  );
}
