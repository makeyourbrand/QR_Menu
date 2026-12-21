import { Fragment, type ReactNode } from "react";

/** Renders **bold** inline without using innerHTML. */
function inline(text: string): ReactNode[] {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((p, i) =>
    p.startsWith("**") && p.endsWith("**") && p.length > 4 ? (
      <strong key={i} className="font-semibold text-foreground">
        {p.slice(2, -2)}
      </strong>
    ) : (
      <Fragment key={i}>{p}</Fragment>
    ),
  );
}

/**
 * Tiny, safe renderer for the simple markdown the assistant is asked to use:
 * headings (#, ##, or a line that is only **bold**), "-"/"*" bullets,
 * "1." numbered lines and paragraphs.
 */
export function AiText({ text }: { text: string }) {
  const lines = text.replace(/\r\n/g, "\n").split("\n");
  const blocks: ReactNode[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flush = () => {
    if (!list) return;
    const Tag = list.ordered ? "ol" : "ul";
    blocks.push(
      <Tag
        key={`l${blocks.length}`}
        className={`${list.ordered ? "list-decimal" : "list-disc"} pl-5 space-y-1`}
      >
        {list.items.map((it, i) => (
          <li key={i}>{inline(it)}</li>
        ))}
      </Tag>,
    );
    list = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const bullet = line.match(/^[-*•]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      const ordered = !!numbered;
      if (list && list.ordered !== ordered) flush();
      if (!list) list = { ordered, items: [] };
      list.items.push((bullet ?? numbered)![1]);
      continue;
    }
    flush();
    const heading = line.match(/^#{1,4}\s+(.*)$/);
    const boldOnly = line.match(/^\*\*([^*]+)\*\*:?$/);
    if (heading || boldOnly) {
      blocks.push(
        <p key={`h${blocks.length}`} className="font-semibold text-foreground pt-1">
          {(heading ?? boldOnly)![1].replace(/\*\*/g, "")}
        </p>,
      );
    } else {
      blocks.push(<p key={`p${blocks.length}`}>{inline(line)}</p>);
    }
  }
  flush();

  return <div className="space-y-2 text-sm leading-relaxed text-foreground/90">{blocks}</div>;
}
