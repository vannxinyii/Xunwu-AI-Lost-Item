import { useEffect, useRef, useState, type ReactNode } from "react"
import { castByCurrentTime } from "./lib/divination/cast"
import { generateReadingInterpretation } from "./lib/divination/interpret-reading"
import { detectScene } from "./lib/divination/scene-detection"
import type { InterpretationResult, LostItemRequest } from "./lib/divination/interpretation"
import { EditorialLandscape, LuoShu, Trigram } from "./components/EditorialArt"
import CaseStudy from "./components/CaseStudy"
import {
  HexagramAtlas,
  TimeDial,
  InkSeal,
  WaterLines,
  PrincipleArt,
} from "./components/ArtAssets"
import {
  CATEGORIES,
  CURRENT_KEY,
  DEMO,
  DRAFT_KEY,
  STORAGE_KEY,
  formatDate,
  isReading,
  loadReadings,
  persistReadingInterpretation,
  readStored,
  writeStored,
  type Category,
  type Reading,
} from "./lib/wenxiang"

type Page = "home" | "mode" | "question" | "result" | "history" | "personal" | "case-study"

function splitLabeledText(text: string, labels: string[]): Map<string, string> | null {
  const starts = labels.map((label) => ({ label, index: text.indexOf(`${label}：`) }))
  if (starts.some(({ index }) => index < 0)) return null
  starts.sort((a, b) => a.index - b.index)
  const sections = new Map<string, string>()
  starts.forEach(({ label, index }, position) => {
    const valueStart = index + label.length + 1
    const valueEnd = starts[position + 1]?.index ?? text.length
    sections.set(label, text.slice(valueStart, valueEnd).trim())
  })
  return sections
}
const pages: Page[] = [
  "home",
  "mode",
  "question",
  "result",
  "history",
  "personal",
  "case-study",
]
function currentPage(): Page {
  if (location.pathname.replace(/\/$/, "") === "/case-study") return "case-study"
  const value = location.hash.slice(1).split("/")[0] as Page
  return pages.includes(value) ? value : "home"
}
function Arrow({ back = false }: { back?: boolean }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      style={back ? { transform: "rotate(180deg)" } : undefined}
    >
      <path d="M4 12h15M13 6l6 6-6 6" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  )
}
function BookIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M5 4h14v16H5zM8 4v16M11 8h5M11 12h5"
        stroke="currentColor"
        strokeWidth="1.3"
      />
    </svg>
  )
}
function Seal({ small = false }: { small?: boolean }) {
  return (
    <span className={`seal ${small ? "small" : ""}`} aria-hidden="true">
      问<br />象
    </span>
  )
}
function Hexagram({
  lines,
  moving,
  labels = false,
  small = false,
}: {
  lines: readonly boolean[]
  moving?: number
  labels?: boolean
  small?: boolean
}) {
  if (!Array.isArray(lines) || lines.length !== 6 || !lines.every((line) => typeof line === "boolean")) return null
  const names = ["初爻", "二爻", "三爻", "四爻", "五爻", "上爻"]
  return (
    <div
      className={`hexagram ${small ? "mini" : ""}`}
      role="img"
      aria-label={`六爻从下至上：${lines.map((solid, i) => `${names[i]}${solid ? "阳" : "阴"}${moving === i + 1 ? "，动爻" : ""}`).join("；")}`}
    >
      {[...lines].map((_, displayIndex) => {
        const i = 5 - displayIndex
        return (
          <div
            className={`yao-row ${moving === i + 1 ? "moving" : ""}`}
            key={i}
            aria-hidden="true"
          >
            {labels && <span className="yao-label">{names[i]}</span>}
            <div className={`yao ${lines[i] ? "yang" : "yin"}`}>
              <i />
              {!lines[i] && <i />}
            </div>
            {labels && (
              <span className="yao-mark">
                {moving === i + 1 ? "○ 动" : String(i + 1).padStart(2, "0")}
              </span>
            )}
          </div>
        )
      })}
    </div>
  )
}
function PageHeading({
  number,
  english,
  title,
  subtitle,
}: {
  number: string
  english: string
  title: string
  subtitle: string
}) {
  return (
    <header className="page-heading">
      <span className="chapter-code" aria-hidden="true">
        {number}
      </span>
      <div className="eyebrow">
        <span>{number}</span>
        <i />
        {english}
      </div>
      <h1 tabIndex={-1}>{title}</h1>
      <p>{subtitle}</p>
    </header>
  )
}
function SectionTitle({
  number,
  children,
}: {
  number: string
  children: ReactNode
}) {
  return (
    <h2 className="section-title">
      <span>{number}</span>
      {children}
    </h2>
  )
}
function Dialog({
  title,
  children,
  onClose,
}: {
  title: string
  children: ReactNode
  onClose: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const element = ref.current
    element?.showModal()
    return () => element?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="dialog"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
      aria-labelledby="dialog-title"
    >
      <button className="dialog-close" onClick={onClose} aria-label="关闭">
        ×
      </button>
      <span className="eyebrow">WENXIANG · NOTE</span>
      <h2 id="dialog-title">{title}</h2>
      {children}
    </dialog>
  )
}

function Home({ navigate }: { navigate: (page: Page) => void }) {
  return (
    <>
      <section className="home-hero art-cover home-poster">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="red-dot" />
            XUNWU / LOST & FOUND
          </div>
          <div className="hero-name">
            <h1 tabIndex={-1}>
              <span className="word-wen">寻物</span>
              <span className="word-xiang">问象</span>
            </h1>
            <span className="vertical-note">借古意，照今心</span>
          </div>
          <h2 className="hero-manifesto">
            物有所失，
            <br />
            <b>循象而寻。</b>
          </h2>
          <p className="hero-description">
            借易学的古老语言，探索遗失之物可能留下的方位与情境线索。
            <br className="desktop-break" />
          </p>
          <div className="home-start-block"><span className="eyebrow">从一件遗失之物开始</span><p>描述物品最后出现的时间、地点与经过。</p><button className="button primary hero-button" onClick={() => navigate("question")}>
            <span className="button-bookmark" aria-hidden="true">
              启
            </span>
            <span>开始寻物</span> <Arrow />
          </button><button className="home-history-link" onClick={() => navigate("history")}>我的寻物档案 <Arrow /></button></div>
          <p className="hero-footnote">
            <span /> 提供象征线索，不代表真实定位或找回保证。
          </p>
        </div>
        <figure
          className="cover-landscape poster-image"
          aria-label="原创山水拼贴：黛青远山、苍绿松枝、朱砂日轮与一叶舟"
        >
          <HexagramAtlas className="cover-atlas" />
          <EditorialLandscape />
          <span className="poster-oracle" aria-hidden="true">☴<br />☶</span>
          <div className="cover-editorial-type" aria-hidden="true">
            BETWEEN
            <br />
            <em>THE CHANGES.</em>
          </div>
          <div className="landscape-inscription">
            <span className="book-label">循时 · 察位 · 寻迹</span>
            <p>
              山静似太古
              <br />
              心明见万象
            </p>
            <InkSeal text="静观自得" />
          </div>
          <figcaption>
            <span className="mono">PLATE 01 / THE INNER LANDSCAPE</span>
            <span>一念起，万象生。</span>
          </figcaption>
          <span className="landscape-edition mono">
            FIG. 01<br />循 · 察 · 寻
          </span>
        </figure>
        <div className="poster-colophon" aria-hidden="true">
          <span>循时<br />察位寻迹</span>
          <i />
          <span>以传统象数<br />辅助现实寻查</span>
        </div>
      </section>
      <section className="philosophy home-manifesto" aria-label="寻物问象">
        <div className="section-kicker">
          <span>从描述开始</span>
          <span className="mono">DESCRIBE · REVIEW · SEARCH</span>
        </div>
        <div className="principles home-process">
          {[
            ["01", "描述遗失", "记录物品、时间和最后出现的情形。", "DESCRIBE"],
            ["02", "起卦观象", "结合现有时间起卦逻辑，生成传统文化视角的线索。", "READ"],
            ["03", "现实寻查", "结合报告线索与现实情况逐步排查。", "SEARCH"],
          ].map(([character, title, detail, english], i) => (
            <article className="principle" key={character}>
              <div className="principle-top">
                <span className="principle-character">{character}</span>
                <span className="mono">
                  0{i + 1} / {english}
                </span>
              </div>
              <h3>{title}</h3>
              <p>{detail}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  )
}

interface ModeProps {
  navigate: (page: Page) => void
  now: Date
}
function Mode({ navigate, now }: ModeProps) {
  const [selectedMode, setSelectedMode] = useState<"instant" | "personal" | null>(null)
  return (
    <div className="inner-page mode-page">
      <PageHeading
        number="01"
        english="CHOOSE YOUR PATH"
        title="选择你的问象方式"
        subtitle="两种路径，通往同一个清明。"
      />
      <div className="mode-grid" role="radiogroup" aria-label="选择问象方式">
        <section className={`instant-mode mode-choice ${selectedMode === "instant" ? "is-selected" : ""}`}>
          <div className="mode-top">
            <span className="eyebrow">路径一 / INSTANT</span>
            <div className="mode-choice-actions">
              <span className="tag">当下之问</span>
              <button
                type="button"
                className="mode-select"
                role="radio"
                aria-checked={selectedMode === "instant"}
                onClick={() => setSelectedMode("instant")}
              >
                <span className="mode-select-mark" aria-hidden="true">{selectedMode === "instant" ? "✓" : ""}</span>
                {selectedMode === "instant" ? "已选择" : "选择此路径"}
              </button>
            </div>
          </div>
          <div className="mode-visual instant-visual">
            <TimeDial hour={now.getHours() + now.getMinutes() / 60} />
            <span className="visual-handnote">取此刻，观当下</span>
            <span className="visual-number mono">一</span>
          </div>
          <h2>快速问象</h2>
          <p className="mode-intro">从此时此刻，照见心中一事。</p>
          <p className="muted">
            无需出生信息，根据起卦时刻与既定规则生成卦象。适合对某个具体问题进行即时思考。
          </p>
          <div className="mode-clock">
            <span className="red-dot" />
            <span className="mono">{formatDate(now, true)}</span>
            <span>此刻</span>
          </div>
          <div className="mode-facts">
            <span>无需出生信息</span>
            <span>根据当前时间起卦</span>
          </div>
          <button
            className="button primary"
            onClick={() => navigate("question")}
          >
            立即起卦 <Arrow />
          </button>
          <p className="micro">当前为交互演示，暂未接入真实时间起卦算法。</p>
        </section>
        <section className={`personal-mode mode-choice ${selectedMode === "personal" ? "is-selected" : ""}`}>
          <div className="mode-top">
            <span className="eyebrow">路径二 / PERSONAL</span>
            <div className="mode-choice-actions">
              <span className="tag subdued">探索中</span>
              <button
                type="button"
                className="mode-select"
                role="radio"
                aria-checked={selectedMode === "personal"}
                onClick={() => setSelectedMode("personal")}
              >
                <span className="mode-select-mark" aria-hidden="true">{selectedMode === "personal" ? "✓" : ""}</span>
                {selectedMode === "personal" ? "已选择" : "选择此路径"}
              </button>
            </div>
          </div>
          <div className="mode-visual personal-visual">
            <div className="birth-note">
              <span className="birth-note-title">生辰笺</span>
              <span>
                年<br />月<br />日<br />时
              </span>
              <InkSeal text="知己观心" outline />
            </div>
            <LuoShu />
            <span className="visual-handnote">观己身，知进退</span>
          </div>
          <h2>深度问象</h2>
          <p className="mode-intro">以个人之境，探索长远之势。</p>
          <p className="muted">
            结合个人出生信息，探索长期倾向与个人处境。推演体系尚在研究，本模块仅供预览。
          </p>
          <div className="personal-fields">
            {["出生年月日", "出生时辰", "出生地"].map((item, i) => (
              <div key={item}>
                <span className="mono">0{i + 1}</span>
                <span>{item}</span>
                <span className="field-dash">— —</span>
              </div>
            ))}
          </div>
          <button
            className="button outline"
            onClick={() => navigate("personal")}
          >
            进入深度问象 <Arrow />
          </button>
          <p className="micro">设计预览 · 暂不收集或保存出生信息</p>
        </section>
      </div>
      {unclassifiedReadings.length > 0 && <details className="unclassified-archive"><summary>未分类旧记录（{unclassifiedReadings.length}）</summary><p>以下记录无法确认为失物寻回记录，普通问卦记录也标记为非寻物记录。记录仍保留在本地档案中。</p><div className="history-list">{unclassifiedReadings.map((item) => <article className="history-entry" key={item.id}><div className="history-open"><span className="tag subdued">非寻物记录 / 未分类</span><p className="archive-description">{item.question || "描述缺失"}</p><span className="micro">{formatDate(item.createdAt)}</span></div><button className="entry-arrow" onClick={() => onOpen(item)} aria-label="查看原记录"><Arrow /></button><button className="delete-button" onClick={() => onDelete(item)} aria-label={`删除：${item.question}`}>删除</button></article>)}</div></details>}
      <div className="page-note">
        <span>问象小笺</span>
        <p>不必急于寻找答案。先给自己一点时间，听清心里的问题。</p>
      </div>
    </div>
  )
}

function Question({
  now,
  question,
  request,
  description,
  onDescription,
  onRecognize,
  onEdit,
  onSubmit,
  loading,
}: {
  now: Date
  question: string
  request: LostItemRequest | null
  description: string
  onDescription: (value: string) => void
  onRecognize: () => void
  onEdit: () => void
  onSubmit: () => void
  loading: boolean
}) {
  return (
    <div className="question-page inner-page">
      <PageHeading
        number="02"
        english={request ? "LOST ITEM CONFIRMATION" : "DESCRIBE THE LOSS"}
        title={request ? "确认寻物信息" : "描述遗失物品"}
        subtitle={request ? "核对识别结果后，再开始本次寻物推演。" : "写下最后出现的时间、地点与经过。"}
      />
      <div className="question-layout"><form onSubmit={(e) => { e.preventDefault(); if (request?.intent === "lost_item" && request.itemName && request.itemCategory && !loading) onSubmit(); else onRecognize() }}>
          {!request && <div className="question-sheet"><div className="sheet-top"><label htmlFor="lost-description">从一件遗失之物开始</label><span className="mono">DESCRIBE THE LOSS</span></div><p>描述物品最后出现的时间、地点与经过。</p><textarea id="lost-description" value={description} onChange={(event) => onDescription(event.target.value)} maxLength={300} placeholder="例如：我的钥匙昨天晚上找不到了" /><div className="home-examples">我的耳机可能落在办公室了 · 我找不到上周使用的那支钢笔</div><button className="button primary" type="submit">识别失物 <Arrow /></button></div>}
          {request && request.intent !== "lost_item" && <div className="demo-notice"><span>暂无法识别</span><p>{request.intent === "other" ? "目前只支持失物寻回，请重新描述实体物品的遗失情况。" : "请补充物品名称、遗失时间或最后出现的地点。"}</p><button type="button" className="button outline" onClick={onEdit}>返回修改描述</button></div>}
          {request?.intent === "lost_item" && <>
          <div className="question-sheet">
            <div className="sheet-top">
              <label>本次遗失描述</label><span className="mono">LOST ITEM NOTE</span>
            </div>
            <p>{request?.originalInput ?? question ?? "尚未识别失物，请返回首页重新描述。"}</p>
          </div>
          <div className="question-sheet"><p>识别物品：{request?.itemName ?? "未识别"}</p><p>物品类别：{request?.itemCategory ?? "未识别"}</p></div>
          <div className="question-time">
            <span>
              起卦时间 <small>本地时间</small>
            </span>
            <time className="mono" dateTime={now.toISOString()}>
              {formatDate(now, true)}
            </time>
          </div>
          <div className="submit-row">
            <p>
              仅在核对信息后开始寻物。
              <br />
              <span>象数线索仅供辅助参考。</span>
            </p>
            <button
              type="submit"
              className="button primary"
              disabled={request?.intent !== "lost_item" || !request.itemName || !request.itemCategory || loading}
            >
              {loading ? (
                <>
                  <span className="loading-spinner" /> 起卦中…
                </>
              ) : (
                <>
                  确认并开始寻物 <Arrow />
                </>
              )}
            </button>
          </div>
          <p className="form-status" role="status">{loading ? "正在起卦…" : !request
                ? "写下你的问题，再选择分类，即可开启。"
                : request.intent === "lost_item" && request.itemName && request.itemCategory ? "请核对物品信息。" : "识别信息不完整，请返回修改描述。"}</p>
          <button type="button" className="button outline" onClick={onEdit}>返回修改描述</button></>}
        </form>
      </div>
    </div>
  )
}

function Result({
  reading,
  interpretationState,
  saved,
  onSave,
  navigate,
}: {
  reading: Reading
  interpretationState: {
    readingId: string
    status: "loading" | "success" | "error" | "empty"
    result?: InterpretationResult
    message?: string
  } | null
  saved: boolean
  onSave: () => void
  navigate: (page: Page) => void
}) {
  const casting = reading.casting
  const hexagram = casting?.result.originalHexagram
  const changedHexagram = casting?.result.changedHexagram
  const movingLine = casting?.result.movingLine
  const originalLines = hexagram?.lines
  const changedLines = changedHexagram?.lines
  const validLines = (value: unknown): value is readonly boolean[] => Array.isArray(value) && value.length === 6 && value.every((line) => typeof line === "boolean")
  const validHex = (value: any) => !!value && typeof value.name === "string" && validLines(value.lines) && !!value.upper && typeof value.upper.name === "string" && typeof value.upper.number === "number" && !!value.lower && typeof value.lower.name === "string" && typeof value.lower.number === "number"
  const validMovingLine = Number.isInteger(movingLine) && Number(movingLine) >= 1 && Number(movingLine) <= 6
  const hasCompleteCasting = validHex(hexagram) && validHex(changedHexagram) && validMovingLine && typeof casting?.time?.capturedAt === "string" && Number.isFinite(Date.parse(casting.time.capturedAt))
  const mutualHexagram = casting?.result.mutualHexagram
  const mutualLines = mutualHexagram?.lines
  const currentInterpretation = interpretationState?.readingId === reading.id
    ? interpretationState
    : null
  const interpretationStatus = currentInterpretation?.status ?? (reading.interpretation ? "success" : "empty")
  const interpretationResult = currentInterpretation?.result ?? reading.interpretation
  const safeOriginalLines = validHex(hexagram) ? originalLines : undefined
  const safeChangedLines = validHex(changedHexagram) ? changedLines : undefined
  const safeMutualHexagram = validHex(mutualHexagram) ? mutualHexagram : undefined
  const safeMutualLines = safeMutualHexagram?.lines
  return (
    <div className="result-page inner-page">
      <div className="result-heading">
        <PageHeading
          number="03"
          english="OBSERVE & REFLECT"
          title="观象，见己"
          subtitle="以卦为镜，照见此刻的另一种可能。"
        />
        <span className="tag">{hasCompleteCasting ? "起卦记录" : "信息不完整"}</span>
      </div>
      {!hasCompleteCasting && <div className="demo-notice"><span>卦象信息缺失</span><p>该记录没有保存完整的起卦信息，暂时无法展示卦象或依据卦象推演的解释。</p></div>}
      <section className="reading-question">
        <span className="eyebrow">本次所问</span>
        <h2>{reading.question}</h2>
        <div className="reading-meta">
          <span>{reading.category}</span>
          <time>{formatDate(reading.createdAt)}</time>
          <span className="mono">NO. {reading.id}</span>
        </div>
      </section>
      <section className="lost-report-overview"><span className="eyebrow">寻物报告 · {typeof reading.createdAt === "string" ? formatDate(reading.createdAt) : "时间未记录"}</span><h2>{detectScene(reading.question).lostItemRequest.itemName ?? "遗失物品未识别"}<small>{detectScene(reading.question).lostItemRequest.itemCategory ?? "类别未识别"}</small></h2><p>{typeof reading.question === "string" ? reading.question : "描述未保存"}</p><span className="micro">起卦时间：{typeof casting?.time?.capturedAt === "string" && Number.isFinite(Date.parse(casting.time.capturedAt)) ? formatDate(casting.time.capturedAt, true) : "未保存"}</span></section>
      <div className="result-columns">
        <div className="classical-column">
          <section className="hexagram-plate">
            <div className="plate-border" aria-hidden="true" />
            <div className="plate-chapter" aria-hidden="true">
              <span>周 易</span>
              <span className="mono">HEXAGRAM / LIII</span>
              <InkSeal text="观象察势" />
            </div>
            <SectionTitle number="一">卦象</SectionTitle>
            {hasCompleteCasting ? <><div className="hex-heading">
              <div>
                <span className="eyebrow">本卦</span>
                <h3>{hexagram.name}</h3>
                <p>{hexagram ? `${hexagram.upper.name}上 · ${hexagram.lower.name}下` : "巽上 · 艮下"}</p>
              </div>
              <span className="hex-number mono">{`${hexagram.upper.number}/${hexagram.lower.number}`}</span>
            </div>
            {<div className="trigram-pair">
              <span><span>{hexagram.upper.name}</span><span>{hexagram.upper.name}<small>上卦 / UPPER</small></span></span>
              <i />
              <span><span>{hexagram.lower.name}</span><span>{hexagram.lower.name}<small>下卦 / LOWER</small></span></span>
            </div>}
            <div className="reading-hex">
              <HexagramAtlas className="result-atlas" />
              {safeOriginalLines && <Hexagram lines={safeOriginalLines} moving={movingLine} labels />}
            </div>
            <div className="hex-legend">
              <span>
                <i /> 阴 / 阳爻
              </span>
              <span className="red">
                <i /> {`第${movingLine}爻动`}
              </span>
              <span>自下而上读爻 ↑</span>
            </div>
            <div className="changed-hex">
              {safeChangedLines && <Hexagram lines={safeChangedLines} small />}
              <div>
                <span className="eyebrow">变卦</span>
                <h4>{changedHexagram.name}</h4>
                <p>{`${changedHexagram.upper.name}上 · ${changedHexagram.lower.name}下`}</p>
              </div>
              <span className="mono">{`${changedHexagram.upper.number}/${changedHexagram.lower.number}`}</span>
            </div>
            {safeMutualHexagram && safeMutualLines && <div className="changed-hex mutual-hex"><Hexagram lines={safeMutualLines} small /><div><span className="eyebrow">互卦</span><h4>{safeMutualHexagram.name}</h4><p>{safeMutualHexagram.upper.name}上 · {safeMutualHexagram.lower.name}下</p></div><span className="mono">中间四爻</span></div>}
            <div className="plate-landscape">
              <EditorialLandscape />
              <span className="brush-note">山上有木，渐。</span>
            </div></> : null}
          </section>
        </div>
        <div className="interpretation-column">
          <SectionTitle number="二">观象解读 <span className="small-tag">当前版本模拟解读</span></SectionTitle>
          {!hasCompleteCasting ? <div className="demo-notice"><span>无法展示推演解释</span><p>缺少完整有效的起卦数据，已保存解释不会作为经过验证的卦象推演结论展示。</p></div> : interpretationStatus === "loading" ? (
            <div className="demo-notice" role="status"><span>正在生成</span><p>正在结合本次卦象与问题整理模拟解读，请稍候。</p></div>
          ) : interpretationStatus === "error" ? (
            <div className="demo-notice" role="alert"><span>生成失败</span><p>{currentInterpretation?.message ?? "模拟解读生成失败，未显示解读内容。"}</p></div>
          ) : interpretationStatus === "success" && interpretationResult ? (
            (() => {
              const isLostItem = detectScene(reading.question).scene.id === "lost_item"
              const judgmentParts = isLostItem ? splitLabeledText(interpretationResult.coreJudgment, ["寻物判断", "体用关系", "方向线索", "环境提示", "说明"]) : null
              const analysisLabels = ["卦象变化", "体用关系", "寻物判断", "位置象意", "互卦仅用于展示卦象变化，不作为定位依据"]
              const analysisParts = isLostItem ? splitLabeledText(interpretationResult.situationAnalysis, analysisLabels) : null
              const positionContent = analysisParts?.get("位置象意") ?? ""
              const traditionalMarker = "传统术数类推（非经典原文）："
              const positionSplit = positionContent.indexOf(traditionalMarker)
              const locationText = positionSplit >= 0 ? positionContent.slice(0, positionSplit).trim() : positionContent
              const traditionalText = positionSplit >= 0 ? positionContent.slice(positionSplit).trim() : "暂无适用的传统术数类推结果。"
              const modernText = "当前解读未提供独立的现代场景类比。"
              const analysisItems = analysisParts ? [analysisParts.get("卦象变化"), analysisParts.get("体用关系"), locationText, traditionalText, modernText, analysisParts.get("互卦仅用于展示卦象变化，不作为定位依据")] : null
              const analysisTitles = ["卦象结构", "体用关系", "位置象意", "传统术数类推", "现代场景类比", "互卦说明"]
              return <div className={`generated-interpretation${isLostItem ? " generated-interpretation-lost-item" : ""}`}>
              <section className="generated-core">
                <span className="eyebrow">核心判断</span>
                {judgmentParts ? <div className="lost-judgment"><div className="lost-judgment-main"><span>寻物判断</span><strong>{judgmentParts.get("寻物判断")}</strong></div><div className="lost-judgment-meta"><div><span>体用关系</span><strong>{judgmentParts.get("体用关系")}</strong></div><div><span>方向线索</span><strong>{judgmentParts.get("方向线索")}</strong></div></div><div className="lost-judgment-environment"><span>环境提示</span><p>{judgmentParts.get("环境提示")}</p></div><small>{judgmentParts.get("说明")}</small></div> : <p className="interpretation-lead">{interpretationResult.coreJudgment}</p>}
              </section>
              <section className="generated-section">
                <h3>经典依据</h3>
                {Array.isArray(interpretationResult.classicalEvidence) && interpretationResult.classicalEvidence.length ? (
                  interpretationResult.classicalEvidence.filter((evidence) => evidence && typeof evidence.sourceId === "string").map((evidence, index) => (
                    <p key={`${evidence.sourceId}-${index}`}>{evidence.sourceId}{evidence.hexagramName ? ` · ${evidence.hexagramName}` : ""}{evidence.line ? ` · 第${evidence.line}爻` : ""}</p>
                  ))
                ) : <p>当前暂无可核验的经典文献依据。</p>}
              </section>
              <section className="generated-section">
                <h3>局势分析</h3>
                {analysisItems ? <div className="lost-analysis-grid">{analysisItems.map((content, index) => <section key={analysisTitles[index]}><h4>{analysisTitles[index]}</h4><p>{content || "暂无适用内容。"}</p></section>)}</div> : <p>{typeof interpretationResult.situationAnalysis === "string" ? interpretationResult.situationAnalysis : "暂无局势分析。"}</p>}
              </section>
              <section className="generated-section">
                <h3>现实查找建议 <small>基于本次解释输出</small></h3>
                <ol>{Array.isArray(interpretationResult.actions) ? interpretationResult.actions.filter((action): action is string => typeof action === "string").map((action, index) => <li key={`${index}-${action}`}>{action}</li>) : <li>暂无行动建议。</li>}</ol>
                <p className="general-search-advice"><b>通用建议：</b>回想最近一次确认使用它的时间与地点，依次检查衣物口袋、常用包袋夹层及常停留的位置。</p>
              </section>
              <section className="generated-section">
                <h3>风险提醒</h3>
                <ul>{Array.isArray(interpretationResult.riskReminders) ? interpretationResult.riskReminders.filter((risk): risk is string => typeof risk === "string").map((risk, index) => <li key={`${index}-${risk}`}>{risk}</li>) : <li>暂无风险提醒。</li>}</ul>
              </section>
              <section className="generated-section">
                <h3>不确定性说明</h3>
                <p>{typeof interpretationResult.uncertainty === "string" ? interpretationResult.uncertainty : "当前未保存不确定性说明。"}</p>
              </section>
              </div>
            })()
          ) : <div className="demo-notice"><span>暂无解读</span><p>该记录未保存完整的解读内容，不会为历史记录重新生成。</p></div>}
        </div>
      </div>
      <div className="result-actions">
        <button
          className={`button ${saved ? "outline" : "primary"}`}
          onClick={onSave}
          disabled={saved}
        >
          <BookIcon />
          {saved ? "已保存至问象录" : "保存本次问象"}
        </button>
        <button className="button outline" onClick={() => navigate("home")}>
          开始新的寻物 <Arrow />
        </button>
        <button className="text-button" onClick={() => navigate("home")}>
          返回首页
        </button>
      </div>
      <p className="result-disclaimer">
        传统术数推演仅供参考，不代表现实定位结果，也不保证物品能够找回。模拟解读由现有规则与 Mock Provider 生成，不代表真实大模型服务。
      </p>
    </div>
  )
}

function History({
  readings,
  navigate,
  onOpen,
  onDelete,
}: {
  readings: Reading[]
  navigate: (page: Page) => void
  onOpen: (reading: Reading) => void
  onDelete: (reading: Reading) => void
}) {
  const [search, setSearch] = useState("")
  const [category, setCategory] = useState("全部")
  const classified = readings.map((reading) => ({ reading, intent: detectScene(reading.question).lostItemRequest.intent }))
  const lostReadings = classified.filter((entry) => entry.intent === "lost_item").map((entry) => entry.reading)
  const unclassifiedReadings = classified.filter((entry) => entry.intent !== "lost_item").map((entry) => entry.reading)
  const filtered = lostReadings.filter(
    (r) =>
      (category === "全部" || category === r.category) &&
      r.question.includes(search.trim()),
  )
  return (
    <div className="inner-page history-page">
      <div className="archive-heading">
        <PageHeading
          number="录"
          english="A JOURNAL OF REFLECTIONS"
          title="寻物档案"
          subtitle="记录每一次寻物问象，方便回看查找线索。"
        />
        <div className="archive-art" aria-hidden="true">
          <div className="archive-volume volume-back">
            <span>观象</span>
          </div>
          <div className="archive-volume volume-front">
            <span>寻物档案</span>
            <InkSeal text="所思有存" outline />
          </div>
          <span className="brush-note">
            把每次寻找的线索
            <br />
            留给日后的自己
          </span>
        </div>
      </div>
      <div className="history-toolbar">
        <div className="history-total">
          共{" "}
          <span className="mono">
            {String(readings.length).padStart(2, "0")}
          </span>{" "}
          则问象
        </div>
        <div className="history-filters">
          <label className="search-field">
            <svg
              aria-hidden="true"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle cx="10" cy="10" r="6" stroke="currentColor" />
              <path d="m15 15 5 5" stroke="currentColor" />
            </svg>
            <input
              aria-label="检索问题"
              placeholder="检索所问…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <select
            aria-label="按分类筛选"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
          >
            <option>全部</option>
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>
      {lostReadings.length === 0 ? (
        <div className="empty-state">
          <div className="empty-book">
            <HexagramAtlas />
            <InkSeal text="待君落笔" outline />
          </div>
          <h2>每一次寻找，都值得留下一点线索。</h2>
          <p>
            尚无寻物档案。开始记录第一件遗失物品，之后可随时回看报告。
          </p>
          <button className="button primary" onClick={() => navigate("home")}>
            开始寻物 <Arrow />
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="empty-state">
          <h2>未找到对应的问象</h2>
          <p>试试其他关键词，或清除筛选。</p>
          <button
            className="button outline"
            onClick={() => {
              setSearch("")
              setCategory("全部")
            }}
          >
            清除筛选
          </button>
        </div>
      ) : (
        <div className="history-list">
          {lostReadings.filter((r) => (category === "全部" || category === r.category) && r.question.includes(search.trim())).map((reading, index) => (
            (() => {
              const real = reading.casting?.result
              const primaryName = typeof real?.originalHexagram?.name === "string" ? real.originalHexagram.name : undefined
              const changedName = typeof real?.changedHexagram?.name === "string" ? real.changedHexagram.name : undefined
              const candidateLines = real?.originalHexagram?.lines
              const lines = Array.isArray(candidateLines) && candidateLines.length === 6 && candidateLines.every((line) => typeof line === "boolean") ? candidateLines : undefined
              return (
            <article key={reading.id} className="history-entry">
            {(() => { const lost = detectScene(reading.question).lostItemRequest; const summary = reading.interpretation?.coreJudgment; return <><span className="history-index mono">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="history-hex">
                {lines && <Hexagram lines={lines} small />}
                <span>{primaryName ?? "卦象数据缺失"}</span>
              </div>
              <button className="history-open" onClick={() => onOpen(reading)}>
                <div className="entry-meta">
                  <time className="mono">{formatDate(reading.createdAt)}</time>
                  <span>{lost.itemCategory ?? "旧记录"}</span>
                </div>
                <h2>{lost.itemName ?? (reading.demo ? "示例寻物记录" : "物品信息未记录")}</h2>
                <p className="archive-description">{reading.question}</p>
                <p className="archive-judgment">{summary || "该记录未保存核心判断，可打开报告查看当时保存的内容。"}</p>
                <div className="entry-bottom">
                  <span>{reading.casting ? formatDate(reading.casting.time.capturedAt, true) : formatDate(reading.createdAt, true)}</span>
                  <span className="micro">{primaryName && changedName ? `${primaryName}之${changedName}` : "卦象数据缺失"}</span>
                </div>
              </button>
              <button
                className="entry-arrow"
                onClick={() => onOpen(reading)}
                aria-label={`查看：${reading.question}`}
              >
                <Arrow />
              </button>
              <button
                className="delete-button"
                onClick={() => onDelete(reading)}
                aria-label={`删除：${reading.question}`}
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 10v7M14 10v7"
                    stroke="currentColor"
                    strokeWidth="1.3"
                  />
                </svg>
              </button>
            </> })()}
            </article>
              )
            })()
          ))}
        </div>
      )}
      {unclassifiedReadings.length > 0 && <details className="unclassified-archive"><summary>未分类旧记录（{unclassifiedReadings.length}）</summary><p>以下记录不是已确认的寻物记录，普通问卦记录会明确标注。</p>{unclassifiedReadings.map((item) => { const intent = detectScene(item.question).lostItemRequest.intent; return <article className="history-entry" key={item.id}><div className="history-open"><span className="tag subdued">{intent === "other" ? "非寻物记录" : "未分类"}</span><p className="archive-description">{item.question || "描述缺失"}</p><span className="micro">{formatDate(item.createdAt)}</span></div><button className="entry-arrow" onClick={() => onOpen(item)} aria-label="查看原记录"><Arrow /></button><button className="delete-button" onClick={() => onDelete(item)} aria-label={`删除：${item.question}`}>删除</button></article> })}</details>}
      <div className="page-note">
        <span>本地存档</span>
        <p>
          记录仅保存在当前浏览器，不会上传或跨设备同步。清除浏览器数据可能导致记录丢失。
        </p>
      </div>
    </div>
  )
}
function Personal({ navigate }: { navigate: (page: Page) => void }) {
  return (
    <div className="inner-page personal-page">
      <PageHeading
        number="研"
        english="A PATH IN EXPLORATION"
        title="深度问象"
        subtitle="以个人之境，探索长远之势。"
      />
      <div className="exploring-panel">
        <span className="tag">探索中 · 设计预览</span>
        <h2>有些理解，值得慢慢建立。</h2>
        <p>
          个人推演体系尚在研究，暂未提供出生信息分析。下方仅展示未来所需的信息结构，不会收集或保存个人资料。
        </p>
        <fieldset disabled>
          <legend>个人信息 · 尚未开放</legend>
          <label>
            出生年月日
            <input type="date" />
          </label>
          <label>
            出生时辰
            <select defaultValue="">
              <option value="">选择出生时辰</option>
            </select>
          </label>
          <label>
            出生地
            <input placeholder="省 / 市 / 地区" />
          </label>
        </fieldset>
        <button className="button primary" onClick={() => navigate("question")}>
          先体验快速问象 <Arrow />
        </button>
      </div>
    </div>
  )
}

export default function App() {
  const [page, setPage] = useState<Page>(currentPage)
  const [now, setNow] = useState(new Date())
  const [readings, setReadings] = useState<Reading[]>(loadReadings)
  const [reading, setReading] = useState<Reading | null>(() => {
    const item = readStored<unknown>(CURRENT_KEY, null)
    return isReading(item) ? item : null
  })
  const [interpretationState, setInterpretationState] = useState<{
    readingId: string
    status: "loading" | "success" | "error" | "empty"
    result?: InterpretationResult
    message?: string
  } | null>(null)
  const [resultOrigin, setResultOrigin] = useState<"question" | "history">(
    () =>
      readStored<unknown>("wenxiang.result-origin.v1", "question") === "history"
        ? "history"
        : "question",
  )
  const [draft] = useState(() =>
    readStored<{
      question?: string
      category?: string
    } | null>(DRAFT_KEY, null),
  )
  const [question, setQuestion] = useState(
    typeof draft?.question === "string" ? draft.question.slice(0, 300) : "",
  )
  const [category, setCategory] = useState<Category | "">(
    CATEGORIES.includes(draft?.category as Category)
      ? draft!.category as Category
      : "",
  )
  const [lostDescription, setLostDescription] = useState("")
  const [lostItemRequest, setLostItemRequest] = useState<LostItemRequest | null>(null)
  const [recognitionMessage, setRecognitionMessage] = useState("")
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState("")
  const [deleting, setDeleting] = useState<Reading | null>(null)
  const [about, setAbout] = useState(false)
  const isSubmittingRef = useRef(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const main = useRef<HTMLElement>(null)
  const firstRender = useRef(true)
  const navigate = (target: Page) => {
    if (target === page) return
    if (location.pathname.replace(/\/$/, "") === "/case-study") {
      location.href = target === "case-study" ? "/case-study" : `/#${target}`
      return
    }
    location.hash = target
  }
  useEffect(() => {
    const route = () => {
      setPage(currentPage())
      setLoading(false)
      clearTimeout(timer.current)
    }
    window.addEventListener("hashchange", route)
    const clock = setInterval(() => setNow(new Date()), 1000)
    return () => {
      window.removeEventListener("hashchange", route)
      clearInterval(clock)
      clearTimeout(timer.current)
    }
  }, [])
  useEffect(() => {
    window.scrollTo(0, 0)
    if (!firstRender.current)
      main.current
        ?.querySelector<HTMLElement>("h1")
        ?.focus({ preventScroll: true })
    firstRender.current = false
    document.title = `${{ home: "寻物问象", mode: "选择问象方式", question: "描述遗失物品", result: "寻物报告", history: "寻物档案", personal: "深度问象", "case-study": "产品案例" }[page]} — XUNWU`
  }, [page])
  useEffect(() => {
    writeStored(DRAFT_KEY, { question, category })
  }, [question, category])
  useEffect(() => {
    if (!toast) return
    const id = setTimeout(() => setToast(""), 4500)
    return () => clearTimeout(id)
  }, [toast])
  const startInterpretation = (item: Reading) => {
    if (item.demo || !item.casting) {
      setInterpretationState(null)
      return
    }
    setInterpretationState({ readingId: item.id, status: "loading" })
    window.setTimeout(() => { void generateReadingInterpretation(item).then(({ result }) => {
      const persisted = persistReadingInterpretation(item, result)
      if (!persisted) {
        const message = "模拟解读已生成，但无法保存到历史记录；请检查浏览器存储后重试。"
        setInterpretationState((current) => current?.readingId === item.id
          ? { readingId: item.id, status: "error", message }
          : current)
        setToast(message)
        return
      }
      setReading((current) => current?.id === item.id ? persisted : current)
      setReadings(loadReadings())
      setInterpretationState((current) => current?.readingId === item.id
        ? { readingId: item.id, status: "success", result: persisted.interpretation }
        : current)
    }).catch(() => {
      const message = "模拟解读生成失败；未显示虚构内容，请重试。"
      setInterpretationState((current) => current?.readingId === item.id
        ? { readingId: item.id, status: "error", message }
        : current)
      setToast(message)
    }) }, 0)
  }
  const recognizeLostItem = () => {
    const description = lostDescription.trim()
    if (!description) { setRecognitionMessage("请先描述遗失的物品和情况。"); return }
    const detected = detectScene(description).lostItemRequest
    setLostItemRequest(detected)
    if (detected.intent === "lost_item") {
      setQuestion(description)
      setCategory("其他")
      setRecognitionMessage(detected.itemName && detected.itemCategory ? "请核对识别信息后确认。" : "识别到失物描述，但物品信息不完整；请补充物品名称和类别后重新识别。")
    } else if (detected.intent === "other") setRecognitionMessage("目前只支持实体物品寻回，请描述遗失物品及遗失情况。")
    else setRecognitionMessage("暂未确认这是失物描述，请补充物品名称、遗失时间或地点。")
  }
  const submit = async () => {
    if (isSubmittingRef.current) return
    if (lostItemRequest?.intent !== "lost_item" || !lostItemRequest.itemName || !lostItemRequest.itemCategory) return
    isSubmittingRef.current = true
    setLoading(true)
    try {
      const casting = castByCurrentTime()
      const createdAt = casting.time.capturedAt
      const next: Reading = {
        id: `${Date.parse(createdAt).toString(36).toUpperCase()}`,
        question: question.trim(),
        category,
        createdAt,
        demo: false,
        casting,
      }
      let storageFailed = false
      setReading(next)
      setResultOrigin("question")
      writeStored("wenxiang.result-origin.v1", "question")
      if (!writeStored(CURRENT_KEY, next))
        storageFailed = true
      startInterpretation(next)
      if (storageFailed) {
        setToast("浏览器存储不可用，刷新后可能无法恢复本次问象。")
      }
      setLoading(false)
      navigate("result")
    } catch {
      setToast("起卦暂时无法完成，请检查日期范围后重试。")
    } finally {
      isSubmittingRef.current = false
      setLoading(false)
    }
  }
  const save = () => {
    if (!reading || readings.some((r) => r.id === reading.id)) return
    const next = [reading, ...readings]
    if (!writeStored(STORAGE_KEY, next)) {
      setToast("保存失败：浏览器存储不可用或空间不足，请检查设置后重试。")
      return
    }
    setReadings(next)
    setToast("已保存至问象录，可随时回看。")
  }
  const remove = () => {
    if (!deleting) return
    const next = readings.filter((r) => r.id !== deleting.id)
    if (!writeStored(STORAGE_KEY, next)) {
      setToast("删除失败，记录未被移除，请重试。")
      return
    }
    setReadings(next)
    setDeleting(null)
    setToast("本则问象已删除。")
  }
  const backTarget: Page =
    page === "question" || page === "personal"
      ? "mode"
      : page === "result"
        ? resultOrigin
        : "home"
  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#main"
        onClick={(event) => {
          event.preventDefault()
          main.current?.focus()
        }}
      >
        跳至正文
      </a>
      <header className="site-header">
        <button
          className="brand"
          onClick={() => navigate("home")}
          aria-label="问象首页"
        >
          <Seal />
          <span className="brand-text">
            寻物问象<span className="mono">XUNWU</span>
          </span>
        </button>
        <nav aria-label="主导航">
          <button
            className={page === "home" ? "active" : ""}
            onClick={() => navigate("home")}
          >
            首页
          </button>
          <button
            className={
              ["mode", "question", "result", "personal"].includes(page)
                ? "active"
                : ""
            }
            onClick={() => navigate("question")}
          >
            开始寻物
          </button>
          <button
            className={page === "history" ? "active" : ""}
            onClick={() => navigate("history")}
          >
            寻物档案
            {readings.length > 0 && (
              <span className="nav-count mono">{readings.length}</span>
            )}
          </button>
          <a className="case-nav-link" href="/case-study">产品案例</a>
        </nav>
        <span className="header-note">失物线索辅助</span>
      </header>
      <main
        id="main"
        tabIndex={-1}
        ref={main}
        className={page === "home" ? "main-home" : "main-inner"}
      >
        {page === "case-study" && <CaseStudy navigate={navigate} />}
        {page !== "home" && page !== "case-study" && (
          <div className="breadcrumb">
            <button onClick={() => navigate(backTarget)}>
              <Arrow back />
              {backTarget === "home"
                ? "返回首页"
                : backTarget === "mode"
                  ? "返回方式选择"
                  : backTarget === "history"
                    ? "返回问象录"
                    : "返回问笺"}
            </button>
            <span className="mono">WENXIANG / {page.toUpperCase()}</span>
          </div>
        )}
        {page === "home" && <Home navigate={navigate} />}
        {page === "mode" && <Mode navigate={navigate} now={now} />}
        {page === "question" && (
          <Question
            now={now}
            question={question}
            request={lostItemRequest}
            description={lostDescription}
            onDescription={setLostDescription}
            onRecognize={recognizeLostItem}
            onEdit={() => { setLostItemRequest(null); setRecognitionMessage("") }}
            onSubmit={submit}
            loading={loading}
          />
        )}
        {page === "result" &&
          (reading ? (
            <Result
              reading={reading}
              interpretationState={interpretationState}
              saved={readings.some((r) => r.id === reading.id)}
              onSave={save}
              navigate={(target) => {
                if (target === "question") {
                  setQuestion("")
                  setCategory("")
                }
                navigate(target)
              }}
            />
          ) : (
            <div className="empty-state">
              <h1 tabIndex={-1}>尚未开启此问</h1>
              <p>先写下问题，再来观象。</p>
              <button
                className="button primary"
                onClick={() => navigate("mode")}
              >
                开始问象 <Arrow />
              </button>
            </div>
          ))}
        {page === "history" && (
          <History
            readings={readings}
            navigate={navigate}
            onOpen={(item) => {
              setReading(item)
              setInterpretationState(item.interpretation
                ? { readingId: item.id, status: "success", result: item.interpretation }
                : item.demo
                  ? null
                  : { readingId: item.id, status: "empty" })
              setResultOrigin("history")
              writeStored("wenxiang.result-origin.v1", "history")
              writeStored(CURRENT_KEY, item)
              navigate("result")
            }}
            onDelete={setDeleting}
          />
        )}
        {page === "personal" && <Personal navigate={navigate} />}
      </main>
      <footer className="site-footer">
        <div>
          <span className="footer-logo">问象</span>
          <span>东方易学思考工具</span>
        </div>
        <p>以经典为据，以思辨为途。不替你决定，只陪你看清。</p>
        <button onClick={() => setAbout(true)}>
          关于问象 <span>↗</span>
        </button>
        <span className="footer-edition mono">WENXIANG · VOL. 01</span>
      </footer>
      {toast && (
        <div className="toast" role="status">
          <span className="toast-mark">✓</span>
          {toast}
          {toast.startsWith("已保存") && (
            <button
              onClick={() => {
                navigate("history")
                setToast("")
              }}
            >
              查看记录 <span>→</span>
            </button>
          )}
          <button onClick={() => setToast("")} aria-label="关闭提示">
            ×
          </button>
        </div>
      )}
      {deleting && (
        <Dialog title="删除这则问象？" onClose={() => setDeleting(null)}>
          <p className="dialog-question">{deleting.question}</p>
          <p>删除后将无法恢复。此操作仅移除当前浏览器中的存档。</p>
          <div className="dialog-actions">
            <button
              className="button outline"
              onClick={() => setDeleting(null)}
            >
              保留记录
            </button>
            <button className="button primary" onClick={remove}>
              确认删除
            </button>
          </div>
        </Dialog>
      )}
      {about && (
        <Dialog title="观象 · 思辨 · 明心" onClose={() => setAbout(false)}>
          <p>
            问象是一款东方易学思考工具。我们以传统经典为文化依据，围绕现实问题，借助卦象与文本启发自我反思，而非预言未来或代替个人决策。
          </p>
          <p>
            当前为可交互产品原型：快速问象使用固定示例，未接入真实算法或
            AI；深度问象尚在探索。记录仅保存在本地浏览器。
          </p>
          <button className="button primary" onClick={() => setAbout(false)}>
            明白了 <Arrow />
          </button>
        </Dialog>
      )}
    </div>
  )
}
