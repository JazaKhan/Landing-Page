import { useState } from "react";
import { motion } from "framer-motion";

// Splits a block of text into paragraphs on line breaks
const toParagraphs = (text = "") =>
  text
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

const ReflectionPost = ({ reflection }) => {
  const paragraphs = toParagraphs(reflection.content);
  const accomplishments = reflection.accomplishments ?? [];
  const [expanded, setExpanded] = useState(false);
  // Only offer "See more" if there's something beyond the first paragraph
  const hasMore = paragraphs.length > 1 || accomplishments.length > 0;
  const visibleParagraphs = expanded ? paragraphs : paragraphs.slice(0, 1);

  return (
    <div className="mb-16 flex flex-wrap lg:justify-center">
      <motion.div
        whileInView={{ opacity: 1, x: 0 }}
        initial={{ opacity: 0, x: -100 }}
        transition={{ duration: 1 }}
        className="w-full lg:w-1/4"
      >
        {reflection.date && (
          <p className="mb-2 text-sm text-neutral-200">{reflection.date}</p>
        )}
      </motion.div>
      <motion.div
        whileInView={{ opacity: 1, x: 0 }}
        initial={{ opacity: 0, x: 100 }}
        transition={{ duration: 1 }}
        className="w-full max-w-xl lg:w-3/4"
      >
        <h6 className="mb-2 font-semibold text-slate-50">{reflection.title}</h6>
        {reflection.category && (
          <span className="mb-4 inline-block rounded bg-neutral-900 px-2 py-1 text-sm font-medium text-purple-600">
            {reflection.category}
          </span>
        )}
        {visibleParagraphs.map((paragraph, index) => (
          <p key={index} className="mb-4 text-neutral-200">
            {paragraph}
          </p>
        ))}
        {expanded && accomplishments.length > 0 && (
          <>
            <h6 className="mb-2 mt-6 font-semibold text-slate-50">
              Accomplishments
            </h6>
            <ul className="mb-4 list-disc space-y-1 pl-5 text-neutral-200 marker:text-purple-600">
              {accomplishments.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </>
        )}
        {hasMore && (
          <button
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="px-3 py-2 hover:text-purple-500 transition-colors duration-300 cursor-pointer border-2 border-purple-700 rounded-lg text-sm text-neutral-300"
          >
            {expanded ? "See less" : "See more"}
          </button>
        )}
      </motion.div>
    </div>
  );
};

const Reflections = ({ reflections = [] }) => {
  return (
    <div className="border-b border-neutral-900 pb-4">
      <motion.h2
        whileInView={{ opacity: 1, y: 0 }}
        initial={{ opacity: 0, y: -100 }}
        transition={{ duration: 0.5 }}
        className="my-20 text-center text-4xl text-slate-50"
      >
        Reflections
      </motion.h2>
      {reflections.length === 0 ? (
        <p className="mb-20 text-center text-neutral-400">
          No reflections yet. Check back soon.
        </p>
      ) : (
        <div>
          {reflections.map((reflection, index) => (
            <ReflectionPost key={index} reflection={reflection} />
          ))}
        </div>
      )}
    </div>
  );
};

export default Reflections;
