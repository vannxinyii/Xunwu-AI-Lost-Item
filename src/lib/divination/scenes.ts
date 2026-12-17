import type { SceneConfig } from "./interpretation.ts"

export const SCENES: Record<string, SceneConfig> = {
  lost_item: {
    id: "lost_item", label: "失物寻踪",
    focusDimensions: ["方位", "场所类型", "远近", "物品状态", "寻找顺序"],
    outputRequirements: ["提供有层次的寻找线索"],
    boundaries: ["卦象推演不代表真实定位", "不能保证一定找回"],
  },
  career: {
    id: "career", label: "求职发展",
    focusDimensions: ["机会倾向", "竞争因素", "准备重点", "行动建议"],
    outputRequirements: ["明确当前更建议采取的行动"],
    boundaries: ["不能保证录用", "不能预测具体结果"],
  },
  study: {
    id: "study", label: "学业研究",
    focusDimensions: ["研究瓶颈", "推进条件", "论证问题", "下一步计划"],
    outputRequirements: ["提供具体的研究推进建议"],
    boundaries: ["不能代替学术论证和事实核查"],
  },
  relationship: {
    id: "relationship", label: "感情关系",
    focusDimensions: ["关系状态", "主要矛盾", "沟通方式", "相处建议"],
    outputRequirements: ["避免空泛安慰，提供具体沟通建议"],
    boundaries: ["不能断言他人的真实想法或未来行为"],
  },
  general: {
    id: "general", label: "通用问题",
    focusDimensions: ["当前处境", "关键矛盾", "利弊", "行动方向"],
    outputRequirements: ["提供明确判断和可执行建议"],
    boundaries: ["信息不足时明确说明，不编造背景"],
  },
}

export const LOST_ITEM_OBJECT_CATEGORIES: Record<string, readonly string[]> = {
  digitalAndOffice: ["鼠标", "键盘", "耳机", "充电器", "U盘", "手机", "平板", "电脑"],
  personal: ["眼镜", "钥匙", "钱包", "证件", "雨伞", "卡包"],
  study: ["书", "本子", "笔", "文件", "资料"],
  clothing: ["外套", "帽子", "围巾", "手套"],
  household: ["眼罩", "水杯", "杯子", "遥控器", "收纳盒"],
}

/** Independent keyword groups reduce accidental matches from a single incidental word. */
export const SCENE_KEYWORDS: Record<string, readonly (readonly string[])[]> = {
  lost_item: [["丢", "遗失", "找不到", "不见了", "掉在哪里", "掉哪儿", "掉哪", "掉了", "去哪里", "去哪儿", "落在哪里", "落哪儿", "忘记在哪里", "忘了放哪", "不知道放哪儿", "不知道放哪里", "找不着"], [...Object.values(LOST_ITEM_OBJECT_CATEGORIES).flat(), "物品", "东西"], ["哪里", "哪儿", "找回", "寻找", "找一下"]],
  career: [["求职", "找工作"], ["面试", "简历", "应聘", "录用"], ["职位", "offer", "工作机会"], ["跳槽", "转职", "职业发展", "晋升", "事业发展"]],
  study: [["论文", "课题", "研究", "实验", "开题", "投稿"], ["瓶颈", "推进", "计划", "进展"], ["考试", "考研", "升学", "学业", "课程", "毕业", "答辩"], ["复习", "备考", "论证"]],
  relationship: [["感情", "恋爱", "关系", "伴侣", "对象", "分手"], ["复合", "表白", "相处", "沟通", "结婚"], ["男朋友", "女朋友", "喜欢的人", "另一半"]],
}
