const PAGE_SIZE = 50 // the most the backend returns at once
// shortcut: stops at 1,000 rows, page the lists on screen if an account ever holds more.
const MAX_PAGES = 20

/** Every page as one. The Mine lists group, filter and open rows by id, so they need the whole set. */
export async function allPages<T extends { id: number }, P extends { content: T[] }>(load: (page: number, size: number) => Promise<P & { content: T[] }>): Promise<P> {
  const first = await load(0, PAGE_SIZE)
  const rows = new Map(first.content.map((row) => [row.id, row]))
  let last = first
  for (let page = 1; page < MAX_PAGES && last.content.length === PAGE_SIZE; page++) {
    last = await load(page, PAGE_SIZE)
    // A row created while loading pushes one we already have onto this page.
    for (const row of last.content) if (!rows.has(row.id)) rows.set(row.id, row)
  }
  return { ...first, content: [...rows.values()] }
}
