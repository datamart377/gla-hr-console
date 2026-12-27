/* Report details print in UPPER CASE (names, banks, branches, statuses…).
   Emails and web links are left as typed. Numbers and blank cells pass through;
   a PDF cell given as { content, styles } keeps its styles. */
const KEEP = /@|https?:\/\/|www\./i;
export function upperCell(v) {
  if (typeof v === "string") return KEEP.test(v) ? v : v.toUpperCase();
  if (v && typeof v === "object" && typeof v.content === "string") return { ...v, content: upperCell(v.content) };
  return v;
}
export const upperRows = (rows) => (Array.isArray(rows) ? rows.map((r) => (Array.isArray(r) ? r.map(upperCell) : r)) : rows);
