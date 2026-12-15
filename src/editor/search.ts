import { type Editor, Extension } from "@tiptap/core";
import type { EditorState } from "@tiptap/pm/state";
import {
  findNext,
  findPrev,
  replaceAll,
  replaceNext,
  SearchQuery,
  search as searchPlugin,
  setSearchState,
} from "prosemirror-search";

export interface SearchOptions {
  query: string;
  replacement?: string;
  caseSensitive?: boolean;
  wholeWord?: boolean;
}

export const SearchAndReplace = Extension.create({
  name: "searchAndReplace",

  addProseMirrorPlugins() {
    return [searchPlugin({ initialQuery: new SearchQuery({ search: "" }) })];
  },
});

export function createSearchQuery(options: SearchOptions): SearchQuery {
  return new SearchQuery({
    search: options.query,
    replace: options.replacement ?? "",
    caseSensitive: options.caseSensitive ?? false,
    wholeWord: options.wholeWord ?? false,
    literal: true,
  });
}

/** Update the search plugin state (and therefore the highlighted matches). */
export function applySearch(editor: Editor, options: SearchOptions): SearchQuery {
  const query = createSearchQuery(options);
  editor.view.dispatch(setSearchState(editor.state.tr, query));
  return query;
}

export function clearSearch(editor: Editor): void {
  editor.view.dispatch(setSearchState(editor.state.tr, createSearchQuery({ query: "" })));
}

export interface SearchMatch {
  from: number;
  to: number;
}

export function collectSearchMatches(state: EditorState, query: SearchQuery): SearchMatch[] {
  if (!query.valid) return [];
  const matches: SearchMatch[] = [];
  const size = state.doc.content.size;
  let from = 0;
  // A literal, non-empty query always advances, but guard defensively anyway.
  for (let guard = 0; guard < 10_000; guard += 1) {
    const result = query.findNext(state, from, size);
    if (!result) break;
    matches.push({ from: result.from, to: result.to });
    const next = Math.max(result.to, result.from + 1);
    if (next > size) break;
    from = next;
  }
  return matches;
}

export function findNextMatch(editor: Editor): boolean {
  return findNext(editor.state, editor.view.dispatch, editor.view);
}

export function findPreviousMatch(editor: Editor): boolean {
  return findPrev(editor.state, editor.view.dispatch, editor.view);
}

export function replaceNextMatch(editor: Editor): boolean {
  return replaceNext(editor.state, editor.view.dispatch, editor.view);
}

export function replaceAllMatches(editor: Editor): boolean {
  return replaceAll(editor.state, editor.view.dispatch, editor.view);
}
