import { loaders } from '../src/data/catalog.generated'

/** Every full definition, by id. The generated loaders are the one list of what the site has. */
export const defs = (await Promise.all(Object.values(loaders).map((load) => load()))).sort((a, b) =>
  a.id.localeCompare(b.id),
)
