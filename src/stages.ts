// The six challenge stages in journey order: label, URL and main heading.
// The 404 page is not a stage.
export const stages = [
  ['Home', '/', 'The future of the web is lighter.'],
  ['Explore', '/explore', 'Find the weight.'],
  ['Lab', '/lab', 'Choose what to cut.'],
  ['Challenge', '/challenge', 'Which one is lighter?'],
  ['Impact', '/impact', 'Less transfer. More access.'],
  ['Resources', '/resources', 'Text first. Always useful.'],
] as const

// Historical baseline: the original React pages, measured at commit e11048a.
// Lab and Challenge did not exist yet.
export const ORIGINAL_HOME_BYTES = 77_139
export const ORIGINAL_BYTES: Record<string, number> = {
  '/': ORIGINAL_HOME_BYTES,
  '/explore': 76_898,
  '/impact': 77_164,
  '/resources': 77_069,
}
