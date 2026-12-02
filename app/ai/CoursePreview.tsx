// Small editorial illustrations, not screenshots of the projects.
export const COURSE_PREVIEWS: Record<string, { summary: string; label: string }> = {
  "agentic-ai-rag": { label: "Knowledge & retrieval", summary: "A business-model guessing game grounded in structured knowledge and a local language model." },
  "vibe-coding": { label: "Idea to product", summary: "From an idea to the ASL Translator App: designing, building, and deploying with AI tools." },
  "autonomous-ai-agents": { label: "Daily news monitoring", summary: "SimplyGo Transport News Watch: a daily agent briefing connected to a searchable dashboard." },
  "human-ai-collaboration": { label: "Build, challenge, improve", summary: "Human–AI experiments, a job-scouter agent, and a university website auditor." },
  "accounting-with-ai": { label: "Watch & assess", summary: "Two agents in development to extract earnings commentary and check it against SEC evidence." },
  "github-collaboration-guide": { label: "Branch, review, merge", summary: "A visual guide to GitHub collaboration for teammates, using plain-English prompts." },
};

export function CoursePreview({ id }: { id: string }) {
  return (
    <span className={`ai-preview ai-preview--${id}`} aria-hidden="true">
      <svg viewBox="0 0 180 128" fill="none" xmlns="http://www.w3.org/2000/svg" focusable="false">
        <rect x="9" y="12" width="162" height="104" rx="8" fill="var(--preview-paper)" stroke="var(--preview-line)" />
        <path d="M10 30H170" stroke="var(--preview-line)" />
        <circle cx="20" cy="21" r="2" fill="var(--preview-ink)" /><circle cx="28" cy="21" r="2" fill="var(--preview-line)" /><circle cx="36" cy="21" r="2" fill="var(--preview-line)" />
        {id === "agentic-ai-rag" ? <>
          {[43, 61, 79].map((y) => <g key={y}><rect x="23" y={y} width="43" height="13" rx="3" stroke="var(--preview-ink)" /><path d={`M30 ${y+6}H55`} stroke="var(--preview-line)" /></g>)}
          <path d="M69 50H83V86H69M83 68H110" stroke="var(--preview-ink)" strokeWidth="2" />
          <rect x="111" y="51" width="43" height="35" rx="6" fill="var(--preview-tint)" stroke="var(--preview-ink)" /><path d="M120 63H145M120 72H137" stroke="var(--preview-ink)" />
          <text x="24" y="105">SOURCE TO ANSWER</text>
        </> : id === "vibe-coding" ? <>
          <rect x="26" y="42" width="52" height="61" rx="5" fill="var(--preview-tint)" stroke="var(--preview-ink)" /><path d="M34 51H68M34 58H58M34 91H68" stroke="var(--preview-ink)" /><rect x="34" y="66" width="36" height="17" rx="3" fill="var(--preview-paper)" />
          <path d="M87 70H104M98 64L104 70L98 76" stroke="var(--preview-ink)" strokeWidth="2" />
          <rect x="115" y="42" width="36" height="62" rx="6" stroke="var(--preview-ink)" strokeWidth="2" /><path d="M122 50H144M125 96H141" stroke="var(--preview-line)" /><text x="122" y="75">ASL</text>
        </> : id === "autonomous-ai-agents" ? <>
          <rect x="22" y="42" width="136" height="19" rx="3" fill="var(--preview-tint)" /><circle cx="32" cy="51" r="3" fill="var(--preview-ink)" /><path d="M43 48H128M43 55H101" stroke="var(--preview-ink)" />
          {[70, 88].map((y) => <g key={y}><rect x="23" y={y} width="19" height="12" rx="2" fill="var(--preview-line)" /><path d={`M50 ${y+3}H149M50 ${y+10}H116`} stroke="var(--preview-ink)" /></g>)}
        </> : id === "human-ai-collaboration" ? <>
          <circle cx="46" cy="61" r="12" stroke="var(--preview-ink)" strokeWidth="2" /><path d="M28 92C28 72 64 72 64 92" stroke="var(--preview-ink)" strokeWidth="2" />
          <path d="M75 60H104L99 55M104 79H75L80 84" stroke="var(--preview-ink)" strokeWidth="2" />
          <rect x="116" y="48" width="36" height="36" rx="8" fill="var(--preview-tint)" stroke="var(--preview-ink)" /><circle cx="127" cy="61" r="3" fill="var(--preview-ink)" /><circle cx="141" cy="61" r="3" fill="var(--preview-ink)" /><path d="M126 73H142M134 40V48" stroke="var(--preview-ink)" />
          <text x="38" y="105">HUMAN + AI</text>
        </> : id === "accounting-with-ai" ? <>
          <rect x="24" y="42" width="57" height="60" rx="4" stroke="var(--preview-ink)" /><text x="34" y="57">SEC</text><path d="M34 66H71M34 73H63M34 80H69M34 87H58" stroke="var(--preview-line)" />
          <path d="M88 71H106" stroke="var(--preview-ink)" strokeWidth="2" /><circle cx="131" cy="71" r="23" fill="var(--preview-tint)" stroke="var(--preview-ink)" /><path d="M120 71L128 79L143 62" stroke="var(--preview-ink)" strokeWidth="3" />
        </> : <>
          <path d="M38 48V96M38 59C38 70 89 58 89 76C89 94 142 87 142 96M89 76V48" stroke="var(--preview-ink)" strokeWidth="3" />
          {[ [38,48], [38,96], [89,48], [89,76], [142,96] ].map(([x,y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="6" fill="var(--preview-paper)" stroke="var(--preview-ink)" strokeWidth="2" />)}
          <text x="107" y="55">MERGE</text>
        </>}
      </svg>
    </span>
  );
}
