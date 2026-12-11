import { Heart, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react";
import type { MentorResponse } from "@/lib/types";

export function MentorCard({ response }: { response: MentorResponse }) {
  return (
    <div className="sketch-alt marker-card space-y-5 p-4 sm:p-5">
      <div>
        <h3 className="mb-1.5 flex items-center gap-1.5 font-hand text-2xl font-bold leading-none text-cobalt">
          <Heart size={18} className="fill-pink text-pink" /> A note from your mentor
        </h3>
        <p className="whitespace-pre-line text-[17px] leading-relaxed text-ink">
          {response.encouragement}
        </p>
      </div>

      {response.change && (
        <div className="sketch-sm -rotate-[0.6deg] border-[2.5px] border-cobalt bg-orange-soft px-4 py-3 shadow-[3px_3px_0_var(--color-orange)]">
          <h3 className="mb-1 flex items-center gap-1.5 font-hand text-2xl font-bold leading-none text-cobalt">
            <Sparkles size={18} className="text-orange" /> Change this tomorrow
          </h3>
          <p className="text-[17px] leading-relaxed text-ink">{response.change}</p>
        </div>
      )}

      <div>
        <h3 className="mb-2 flex items-center gap-1.5 font-hand text-2xl font-bold leading-none text-cobalt">
          <ThumbsUp size={17} className="text-orange" /> Your plan for tomorrow
        </h3>
        <ol className="space-y-2">
          {response.do.map((item, i) => (
            <li key={i} className="flex gap-2.5 text-[17px] leading-relaxed text-ink">
              <span className="sketch-blob mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center border-2 border-cobalt bg-canvas font-hand text-lg font-bold text-cobalt">
                {i + 1}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ol>
      </div>

      {response.dont.length > 0 && (
        <div>
          <h3 className="mb-1.5 flex items-center gap-1.5 font-hand text-2xl font-bold leading-none text-cobalt">
            <ThumbsDown size={17} className="text-pink" /> Try to avoid
          </h3>
          <ul className="space-y-1.5">
            {response.dont.map((item, i) => (
              <li key={i} className="flex gap-2 text-[17px] leading-relaxed text-ink">
                <span className="font-bold text-pink">✗</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
