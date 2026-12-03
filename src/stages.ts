// The six challenge stages in journey order: label, URL and main heading.
// The 404 page is not a stage.
export const stages = [
  ['Home', '/', 'The future of the web is lighter.'],
  ['Explore', '/explore', 'Cut the unnecessary.'],
  ['Lab', '/lab', 'Choose what to cut.'],
  ['Challenge', '/challenge', 'Which one is lighter?'],
  ['Impact', '/impact', 'Less transfer. More access.'],
  ['Resources', '/resources', 'Text first. Always useful.'],
] as const

// Historical baseline: the original React Home, measured at commit e11048a.
export const ORIGINAL_HOME_BYTES = 77_139
