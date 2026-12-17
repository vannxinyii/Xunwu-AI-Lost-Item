import { EditorialLandscape } from "./EditorialArt"
import { HexagramAtlas, InkSeal } from "./ArtAssets"

type Navigate = (page: "home" | "question" | "history") => void

export default function CaseStudy({ navigate }: { navigate: Navigate }) {
  return <article className="case-study">
    <header className="case-hero">
      <div className="case-kicker">PRODUCT CASE · 2026 / XUNWU</div>
      <div className="case-hero-grid">
        <div><p className="case-overline">寻物问象 · LOST & FOUND</p><h1>把「找不到」<br/><em>变成一条可走的路径。</em></h1><p className="case-lede">一款以本地规则识别、时间起卦和现实寻查建议组成的失物寻回辅助产品。它不定位物品，而是帮助用户整理线索、回到行动。</p><div className="case-actions"><button className="button primary" onClick={() => navigate("question")}>体验寻物流程 →</button><button className="case-text-link" onClick={() => navigate("home")}>返回产品首页</button></div></div>
        <figure className="case-visual"><div className="case-visual-head"><span>东方编辑视觉 · 原项目资产</span><span className="mono">PLATE / 01</span></div><EditorialLandscape/><div className="case-visual-foot"><span>循时 · 察位 · 寻迹</span><InkSeal text="XUNWU"/></div><figcaption>嵌入项目现有山水插画与印章素材；此处为视觉素材展示，不是产品运行截图。</figcaption></figure>
      </div>
      <div className="case-meta"><div><span>项目类型</span><b>个人产品原型 / 作品集案例</b></div><div><span>目标岗位</span><b>AI 产品经理 · AI 产品运营</b></div><div><span>技术栈</span><b>React · TypeScript · Vite</b></div><div><span>AI 能力边界</span><b>规则识别 + Mock Provider</b></div></div>
    </header>

    <section className="case-section case-overview"><div className="case-section-index">01 / OVERVIEW</div><div><h2>不是替用户找答案，<br/>而是让下一步更清楚。</h2><div className="case-columns"><p>钥匙、耳机、证件突然不见时，用户往往记得零散片段：最后一次使用、经过的地点、可能放置的位置。产品把这些片段组织成一次明确的寻物任务，并给出可回看的报告。</p><p>目标用户是正在寻找日常实体物品的人。项目聚焦低风险、可自助的寻找场景，同时明确传统象数仅提供文化视角，不能替代现实排查或承诺找回。</p></div><p className="case-contribution"><b>个人承担</b>：负责产品定位与流程设计、识别确认和不确定性表达、报告与档案信息架构、React/TypeScript 页面实现及本地验证；开发过程使用 Codex 辅助迭代。</p></div></section>

    <section className="case-section"><div className="case-section-index">02 / USER NEED</div><div><h2>高焦虑时刻，<br/>先把信息收拢。</h2><div className="case-quote"><span>用户任务</span><p>「我记得它最后出现过，但不知道该从哪里重新找起。」</p></div><div className="case-columns"><p><b>真实需求</b><br/>快速描述，不被复杂表单打断；确认系统理解的是哪件物品；得到有结构的线索与可执行的现实检查动作。</p><p><b>产品机会</b><br/>把自然语言描述、物品确认、起卦结果和历史档案串成闭环。这里的“自然语言”由项目内规则识别处理，不代表大模型理解。</p></div></div></section>

    <section className="case-section case-flow"><div className="case-section-index">03 / PRODUCT FLOW</div><div><h2>五步形成一份<br/>可以回看的寻物报告。</h2><ol>{[["01","描述遗失","输入物品、最后出现的时间与经过。"],["02","规则识别与确认","调用 detectScene()；识别结果不确定或不适用时提示补充，确认物品后才继续。"],["03","时间起卦","确认后调用现有 castByCurrentTime()，保存本卦、互卦、变卦、动爻及时间信息。"],["04","查看报告","现有规则引擎与 Mock Provider 组合解释内容，分开展示依据、线索、建议和不确定性。"],["05","存入档案","用户主动保存到 localStorage，之后可打开原 Reading、回看或删除。"]].map(([n,title,body])=><li key={n}><span className="mono">{n}</span><div><h3>{title}</h3><p>{body}</p></div><span className="case-flow-line"/></li>)}</ol></div></section>

    <section className="case-section case-decisions"><div className="case-section-index">04 / PRODUCT DECISIONS</div><div><h2>让能力边界<br/>成为体验的一部分。</h2><div className="decision-list"><article><span>决策 A</span><h3>先识别，再确认</h3><p>识别成功不直接等于起卦。用户先看到名称和类别并主动确认；other、uncertain 不会进入起卦流程。</p></article><article><span>决策 B</span><h3>把不确定性说清楚</h3><p>报告区分古典依据、规则推演和现代查找建议。没有保存的数据就显示缺失状态，不用演示卦象补位。</p></article><article><span>决策 C</span><h3>记录留在本地</h3><p>复用现有 localStorage Reading 格式；旧记录按字段降级展示，保留无法分类的记录，不静默迁移或删除。</p></article></div></div></section>

    <section className="case-artifact"><div><span className="case-section-index">05 / PRODUCT MATERIAL</span><h2>卦象是报告内容，<br/>不是装饰性结论。</h2><p>报告使用保存的卦象结构渲染阴阳爻，动爻从真实数据读取。缺少完整 casting 时隐藏卦象与依赖卦象的解释。</p><span className="case-artifact-note">以下是项目既有卦象图谱视觉素材，并非用户数据或真实寻物结果。</span></div><div className="case-atlas-frame"><HexagramAtlas/><div className="case-atlas-caption"><span>卦象图谱 · 项目现有组件</span><span className="mono">VISUAL ASSET</span></div></div></section>

    <section className="case-section"><div className="case-section-index">06 / IMPLEMENTATION</div><div><h2>轻量技术栈，<br/>复用既有业务逻辑。</h2><div className="case-columns"><p><b>前端</b><br/>React 19、TypeScript、Vite、Tailwind CSS v4；页面路由由现有 hash/path 判断处理。</p><p><b>产品逻辑</b><br/>scene-detection 规则识别；cast 模块执行时间起卦；解释模块使用现有规则与 Mock Provider；Reading 通过 localStorage 保存和读取。</p></div><div className="case-tool-note"><b>AI 辅助开发</b><p>本案例的开发过程使用 Codex 辅助代码迭代与文档整理。运行时没有接入真实大语言模型 API，也没有付费 API。</p></div></div></section>

    <section className="case-section case-retro"><div className="case-section-index">07 / RETROSPECTIVE</div><div><h2>从通用问象，<br/>收束到单一任务。</h2><div className="case-columns"><div><h3>已完成</h3><p>寻物输入识别与确认、起卦、报告、档案；报告缺失数据提示；历史阅读和删除；响应式页面样式及生产构建。</p></div><div><h3>解决的关键问题</h3><p>移除通用分类依赖；将识别确认设为起卦前置；用同步 ref 防重复提交；历史记录只读原始 Reading；修复不完整档案卦象的演示数据回退。</p></div></div><p className="case-limit"><b>当前限制：</b>识别是关键词与规则匹配，不是 AI 模型；解释通过 Mock Provider，不是真实 LLM；产品没有定位能力。尚无用户研究、线上数据或找回率验证。</p></div></section>

    <section className="case-roadmap"><div className="case-section-index">08 / NEXT</div><div><h2>下一步，验证产品是否真的帮得上忙。</h2><div className="case-roadmap-grid"><p><b>识别优化</b><br/>补充规则测试集，评估常见表述、边界输入和误识别。</p><p><b>报告体验</b><br/>优化线索可读性与现实建议的可执行性，继续保留来源标注。</p><p><b>用户验证</b><br/>开展可用性访谈与任务测试；在获得真实反馈前不宣称效果数据。</p></div></div></section>

    <footer className="case-footer"><span>寻物问象 XUNWU · PRODUCT CASE</span><p>传统术数内容仅供文化参考，不代表现实定位结果，也不保证物品能够找回。</p><button className="button outline" onClick={() => navigate("home")}>回到产品体验 →</button></footer>
  </article>
}
