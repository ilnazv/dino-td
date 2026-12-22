/** Finds an element from index.html, failing loudly if it is missing or the wrong kind. */
export function getElement<T extends HTMLElement>(id: string, type: new () => T): T {
  const element = document.getElementById(id);
  if (!(element instanceof type))
    throw new Error(`index.html needs a ${type.name} with id "${id}"`);
  return element;
}
