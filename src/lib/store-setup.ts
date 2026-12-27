/** What still stops customers from ordering at a store, in the order the owner meets it on the page. */
export type StoreNeed = 'category' | 'pin' | 'gcash' | 'products' | 'save'

/** `saved` is what the server has, `form` is what is on screen. Something filled in but not saved becomes 'save'. */
export function storeNeeds(
  saved: { category: boolean; pin: boolean; gcash: boolean; products: boolean },
  form: { category: boolean; pin: boolean },
): StoreNeed[] {
  const needs: StoreNeed[] = []
  if (!form.category) needs.push('category')
  if (!form.pin) needs.push('pin')
  if (!saved.gcash) needs.push('gcash')
  if (!saved.products) needs.push('products')
  if ((form.category && !saved.category) || (form.pin && !saved.pin)) needs.push('save')
  return needs
}
