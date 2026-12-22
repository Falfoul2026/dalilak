/** Admin and shop-owner pages: no visitor extras (Bruno, feedback). `rest` is the path without the language. */
export const isHiddenPath = (rest: string) => /^\/(admin|owner)/.test(rest)

/** Pages with a form to fill in. */
export const isFormPath = (rest: string) => /^\/(add|advertise|report|review|contact|feedback|market\/sell)/.test(rest)
