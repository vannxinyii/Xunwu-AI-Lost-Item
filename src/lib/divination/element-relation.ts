import type { FiveElement } from "./interpretation.ts"

export type FiveElementRelation = NonNullable<
  import("./interpretation.ts").DivinationAnalysis["fiveElementRelation"]
>["relation"]

const GENERATES: Record<FiveElement, FiveElement> = {
  木: "火",
  火: "土",
  土: "金",
  金: "水",
  水: "木",
}

const OVERCOMES: Record<FiveElement, FiveElement> = {
  木: "土",
  土: "水",
  水: "火",
  火: "金",
  金: "木",
}

/** Return the five-element relation with body/use direction preserved. */
export function determineFiveElementRelation(
  bodyElement: FiveElement,
  useElement: FiveElement,
): FiveElementRelation {
  if (bodyElement === useElement) return "比和"
  if (GENERATES[useElement] === bodyElement) return "用生体"
  if (GENERATES[bodyElement] === useElement) return "体生用"
  if (OVERCOMES[useElement] === bodyElement) return "用克体"
  return "体克用"
}
