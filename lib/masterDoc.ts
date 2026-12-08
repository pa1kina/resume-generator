export type ParsedDoc = {
  lines: string[]; // lines[id - 1] is the text of line [id]
  blocks: number[][]; // line IDs grouped by blank-line separated blocks
};

export function parseMasterDoc(masterDoc: string): ParsedDoc {
  const lines: string[] = [];
  const blocks: number[][] = [];
  let current: number[] = [];

  for (const raw of masterDoc.split(/\r?\n/)) {
    const line = raw.trim().replace(/^[-•*·]\s+/, "");
    if (!line) {
      if (current.length) {
        blocks.push(current);
        current = [];
      }
      continue;
    }
    lines.push(line);
    current.push(lines.length); // IDs are 1-based
  }
  if (current.length) blocks.push(current);
  return { lines, blocks };
}

// The version of the doc sent to the model: "[12] some line"
export function numberedText({ lines, blocks }: ParsedDoc): string {
  return blocks
    .map((block) => block.map((id) => `[${id}] ${lines[id - 1]}`).join("\n"))
    .join("\n\n");
}