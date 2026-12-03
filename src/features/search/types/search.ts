export type SearchResultItem = {
  id: string
  title: string
  subtitle: string
  status?: string
  urlPath: string
}

export type GlobalSearchResult = {
  assets: SearchResultItem[]
  people: SearchResultItem[]
  users: SearchResultItem[]
}
