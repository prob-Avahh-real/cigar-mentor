/* 茄塾 · 内容层
 * 唯一内容源：知识卡 / 盲品题 / 技能树 / 成就 / 任务模板 / 香气词表 / 带教课程与问答库。
 * 纯数据，无副作用；浏览器挂到 window.CM.Data，Node 以 CommonJS 导出。
 */
(function (root, factory) {
  var mod = factory();
  if (typeof module === 'object' && module.exports) module.exports = mod;
  else {
    root.CM = root.CM || {};
    root.CM.Data = mod;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const CONFIG = {
    appName: '萌新雪茄赏析 · 带教版',
    shortName: '茄塾',
    englishName: 'CIGAR MENTOR',
    version: 1,
    storageKey: 'cigar-mentor.v1',
    levelCurve: { base: 70, exponent: 1.55, maxLevel: 99 },
    attrCurve: { base: 40, exponent: 1.5 },
    questSlots: 3,
    session: { reviewLimit: 8, newLimit: 3, quizLimit: 4 },
    xp: {
      review: 4,
      reviewAgain: 2,
      quizCorrect: 8,
      quizWrong: 3,
      note: 20,
      quest: 15,
      skill: 10,
      perfectQuiz: 5,
      lesson: 12,
      guided: 30
    },
    attributes: [
      { id: 'origin', name: '产地', glyph: '土', desc: '古巴、多米尼加、尼加拉瓜等烟叶与风土' },
      { id: 'craft', name: '工艺', glyph: '工', desc: '烟叶、茄衣、卷制与尺寸' },
      { id: 'tasting', name: '品鉴', glyph: '品', desc: '香气、强度、结构与余味' },
      { id: 'care', name: '养护', glyph: '养', desc: '温湿度、陈化、虫害与霉变' },
      { id: 'ritual', name: '礼法', glyph: '礼', desc: '剪切、点燃、抽吸、弹灰与收尾' },
      { id: 'pairing', name: '配饮', glyph: '配', desc: '饮品搭配与场景节奏' }
    ],
    ranks: [
      { minLevel: 1, name: '闻香萌新', short: '萌新', motto: '先学会闻，再学会点。' },
      { minLevel: 3, name: '持剪学徒', short: '学徒', motto: '一把好剪，胜过十句形容。' },
      { minLevel: 6, name: '灰烬行者', short: '行者', motto: '灰的颜色，是燃烧的笔记。' },
      { minLevel: 10, name: '风味讲师', short: '讲师', motto: '能把一支茄讲成一条线索。' },
      { minLevel: 15, name: '带教先生', short: '先生', motto: '让萌新第一次抽明白。' },
      { minLevel: 20, name: '茄塾宗师', short: '宗师', motto: '一支茄，一段课。' }
    ]
  };

  const CARD_CATEGORIES = [
    { id: 'origin', name: '产地', glyph: '土' },
    { id: 'craft', name: '工艺', glyph: '工' },
    { id: 'tasting', name: '品鉴', glyph: '品' },
    { id: 'care', name: '养护', glyph: '养' },
    { id: 'ritual', name: '礼法', glyph: '礼' },
    { id: 'pairing', name: '配饮', glyph: '配' }
  ];

  const CARDS = [
    // ---------- 产地 ----------
    {
      id: 'o-cuba', cat: 'origin', front: '古巴 Cuba',
      back: '核心产区 Vuelta Abajo（比那尔德里奥）以红土与湿润气候出名。典型风味是雪松、泥土、可可、干果，强度中等到浓郁。Cohiba、Montecristo、Partagás、Romeo y Julieta 都是哈瓦那体系的名牌。',
      tip: '古巴茄不等于最浓；浓郁度还要看配方与尺寸。'
    },
    {
      id: 'o-dominican', cat: 'origin', front: '多米尼加 Dominican Republic',
      back: '以温和到中等强度见长，常见奶油、坚果、雪松、香料。Piloto Cubano 是主力烟叶之一；Davidoff、Arturo Fuente 让这里成为“优雅派”的代表产区。',
      tip: '想从淡茄入门，多米尼加通常比尼加拉瓜友好。'
    },
    {
      id: 'o-nicaragua', cat: 'origin', front: '尼加拉瓜 Nicaragua',
      back: 'Estelí 浓郁、黑胡椒与可可；Jalapa 更柔顺、带甜；Condega 居中。Padrón、Oliva、Drew Estate 是代表。整体风格比多米尼加更奔放，泥土与辛香明显。',
      tip: '闻到黑胡椒、可可和湿泥土，先想尼加拉瓜。'
    },
    {
      id: 'o-honduras', cat: 'origin', front: '洪都拉斯 Honduras',
      back: 'Jamastran 谷是核心，烟叶厚、强度高，常见皮革、泥土、黑胡椒与木质。Camacho 是代表品牌。与尼加拉瓜相比，洪都拉斯更偏“土与 leather”的直线型浓郁。',
      tip: '洪都拉斯的“土味”不是脏，是产区的底色。'
    },
    {
      id: 'o-ecuador', cat: 'origin', front: '厄瓜多尔 Ecuador',
      back: '全球重要的茄衣产地。云雾带种植的 Connecticut shade 颜色淡金、质地薄、味道柔和；Habano 与 Sumatra 茄衣则更辛香、更有存在感。厄瓜多尔常出茄衣，不出整支配方。',
      tip: '看到 Connecticut shade，先别急着说“寡淡”，它在给芯叶让路。'
    },
    {
      id: 'o-mexico', cat: 'origin', front: '墨西哥 Mexico',
      back: 'San Andrés 谷的 Negro 烟叶是 maduro 茄衣名料，颜色深、油分足，带甜泥土、可可、黑果与轻微辛香。常作为茄衣出现，给配方加甜与厚度。',
      tip: '墨西哥 maduro 的甜，是烟叶本身的甜，不是加了糖。'
    },
    {
      id: 'o-brazil', cat: 'origin', front: '巴西 Brazil',
      back: 'Bahia 州的 Mata Fina 烟叶颜色深、甜感强，常做茄套或茄芯，给配方增加甜烟草、干果与木质。巴西茄衣也常见于 maduro 风格。',
      tip: '巴西烟叶常是“幕后甜味”，不一定站在最前面。'
    },
    {
      id: 'o-usa', cat: 'origin', front: '美国 USA',
      back: 'Connecticut 河谷的 shade 茄衣淡而柔；Connecticut Broadleaf 则厚、深、甜，是 maduro 的经典。宾夕法尼亚也产雪茄烟叶。美国主要是茄衣产地。',
      tip: 'Connecticut 有两种：shade 淡，Broadleaf 浓，别混。'
    },
    {
      id: 'o-cameroon', cat: 'origin', front: '喀麦隆 Cameroon',
      back: '非洲茄衣代表，叶面有细密“齿纹”，燃烧后带甜香料、肉桂、烤面包与轻微花香。Arturo Fuente Hemingway 系列让它出名。茄衣薄，养护波动时容易裂。',
      tip: '齿纹 + 甜香料，是喀麦隆茄衣的签名。'
    },

    // ---------- 工艺 ----------
    {
      id: 'c-parts', cat: 'craft', front: '一支雪茄的三层结构',
      back: '茄衣 wrapper 决定外观、燃烧与一部分香气；茄套 binder 固定结构；茄芯 filler 决定主体风味与强度。三层各有分工，茄衣不是“包装纸”。',
      tip: '茄衣能贡献三到五成香气，但主体仍由茄芯决定。'
    },
    {
      id: 'c-longfiller', cat: 'craft', front: '长芯与短芯',
      back: '长芯 long filler 用整片烟叶纵向卷制，燃烧更稳、陈化潜力更好；短芯 short filler 用碎叶，成本低、燃烧快，容易掉灰与发热。手工长芯是主流中高端。',
      tip: '短芯不是“假雪茄”，但别期待它像长芯一样慢慢展开。'
    },
    {
      id: 'c-wrapper-color', cat: 'craft', front: '茄衣颜色谱',
      back: 'Candela 青绿、Claro 淡黄、Colorado 红棕、Colorado Maduro 深棕、Maduro 近黑、Oscuro 极深。颜色受品种、日照与发酵影响，深色不等于更强，浅色也不等于更淡。',
      tip: '颜色是线索，不是强度表。'
    },
    {
      id: 'c-sizes', cat: 'craft', front: '常见尺寸与中文叫法',
      back: 'Robusto 约 124–127mm × 50；Toro 约 152mm × 50；Churchill 约 178mm × 47；Corona 约 140mm × 42；Petit Corona 约 102mm × 42；Lancero 约 190mm × 38；Double Corona 约 194mm × 49。尺寸影响燃烧时间与风味走向。',
      tip: '同样的配方，环径越大，通常越凉、越厚、越慢。'
    },
    {
      id: 'c-ring', cat: 'craft', front: '环径 Ring Gauge',
      back: '环径以 1/64 英寸为单位。50 环径约 19.8mm。环径越大，烟气量通常越大、燃烧温度越低；细环径更集中、更易过热。选尺寸也是选节奏。',
      tip: '新手从 42–50 环径开始，比一上来 Double Corona 稳。'
    },
    {
      id: 'c-strength-body', cat: 'craft', front: '强度 ≠ 酒体',
      back: '强度 strength 指尼古丁带来的生理冲击；酒体 body 指风味的重量与厚度。可以有一支“味道很厚但尼古丁不高”的茄，也可以反过来。买茄时两个维度要分开问。',
      tip: '“浓”这个字，先问是味道浓还是劲道大。'
    },
    {
      id: 'c-fermentation', cat: 'craft', front: '发酵：去氨与生香',
      back: '烟叶采收后要经过晾晒、发酵与陈化。发酵分解蛋白质与氨，降低青涩与刺激，生成可可、干果、皮革等香气。发酵不足会有氨味，过度则香气扁平。',
      tip: '新茄的氨味，多半是“还没醒”，不是“坏了”。'
    },
    {
      id: 'c-aging', cat: 'craft', front: '陈化与“病期”',
      back: '雪茄在稳定温湿度下陈化 1–5 年，通常更圆润、氨味减少、香气融合。新到手的茄常有 2–4 周“病期”，先静置再抽。并非所有茄都越陈越好，清淡茄陈太久会掉香。',
      tip: '陈化是减法：先去掉毛刺，再谈复杂度。'
    },
    {
      id: 'c-limited', cat: 'craft', front: '限量版与年度版',
      back: 'Edición Limitada、Gran Reserva、年度版、地区版都是营销与工艺标签，通常意味着更老的烟叶或特殊配方，但不保证合你口味。价格高不等于适合新手。',
      tip: '先建立自己的口味坐标，再追限量。'
    },

    // ---------- 品鉴 ----------
    {
      id: 't-thirds', cat: 'tasting', front: '三段：前、中、后',
      back: '第一段常最清亮，雪松、干草、奶油；中段风味打开，可可、咖啡、皮革、香料出现；后段强度与焦油上升，泥土、黑胡椒、苦味更明显。分段记录比一句“好抽”有用。',
      tip: '同一支茄的三段，可能像三支不同的茄。'
    },
    {
      id: 't-colddraw', cat: 'tasting', front: '冷抽 Cold Draw',
      back: '剪开后先不点火，轻吸一口：应有轻微阻力，像用吸管喝浓奶昔。能尝到干草、雪松、干果、胡椒。太松说明卷得松或剪太多；太紧说明堵塞，点火后会又热又苦。',
      tip: '冷抽是免费试听，别跳过。'
    },
    {
      id: 't-structure', cat: 'tasting', front: '品鉴的五个词',
      back: '强度（劲道）、酒体（风味重量）、余味（finish）、平衡（balance）、复杂度（complexity）。先描述这五项，再谈具体香气，结论会稳得多。',
      tip: '形容词是皮肤，结构才是骨架。'
    },
    {
      id: 't-aromas', cat: 'tasting', front: '常见香气词表',
      back: '木质：雪松、檀木；香料：黑胡椒、肉桂、肉豆蔻；烘焙：可可、咖啡、烤面包；皮革与泥土：皮革、湿土、蘑菇；坚果：杏仁、榛子；花果：蜂蜜、干果、花香、柑橘；其他：烟熏、矿物、干草。',
      tip: '先用大类定位，再找具体词，不要一上来背 50 个形容词。'
    },
    {
      id: 't-retrohale', cat: 'tasting', front: '回吸 Retrohale',
      back: '把少量烟气从鼻腔缓缓呼出，能捕捉到口腔里闻不到的香气，尤其是香料、花香与木质。新手先试 10%–20% 的烟气，慢慢加；刺激太强就停，不必勉强。',
      tip: '回吸是放大镜，不是勇气测试。'
    },
    {
      id: 't-burn', cat: 'tasting', front: '燃烧线与补火',
      back: '理想燃烧线平整、灰白。单边燃烧（canoeing）常见于点火不匀、风、湿度不均或茄衣厚薄差；轻微可用补火修正，频繁则影响风味。补火前先弹灰、轻吹一口。',
      tip: '燃烧线是茄的仪表盘，不是评分表。'
    },
    {
      id: 't-ash', cat: 'tasting', front: '烟灰告诉什么',
      back: '烟灰颜色受土壤矿物质影响，灰白、灰黑都正常；结构紧实、分层明显通常说明烟叶油分与卷制不错。但“灰白=好茄”是过度简化。烟灰长不等于必须留长，1–1.5 英寸轻弹即可。',
      tip: '看灰，但别迷信灰。'
    },
    {
      id: 't-rhythm', cat: 'tasting', front: '抽吸节奏',
      back: '大约 30–60 秒一口，让燃烧层保持温和。抽太快会过热、发苦、焦油堆积；抽太慢会频繁熄火，反复补火也会苦。节奏比“技巧”更影响一支茄的表现。',
      tip: '抽得慢一点，味道会多一点。'
    },
    {
      id: 't-faults', cat: 'tasting', front: '常见缺陷与原因',
      back: '氨味：发酵/陈化不足；苦与烫：抽太快、焦油堆积；酸味：湿度过高或烟叶问题；堵塞：卷制过紧、湿度高；霉味：真霉变，别抽。缺陷先归因，再决定救不救。',
      tip: '一支茄不好抽，先问“是不是我抽太快”。'
    },

    // ---------- 养护 ----------
    {
      id: 'k-rh', cat: 'care', front: '65–70% 与 18–21°C',
      back: '大多数雪茄适合 65%–70% 相对湿度、18–21°C。偏干（62%–65%）燃烧更顺、香气更清晰；偏湿（70%–72%）口感更柔但易堵、易霉。选一个区间并保持稳定，比追求“完美数字”重要。',
      tip: '稳定比完美重要，波动比数字伤茄。'
    },
    {
      id: 'k-hygrometer', cat: 'care', front: '湿度计要校准',
      back: '常见指针湿度计误差可达 ±10%。用盐校准法：密封盒内饱和盐水环境约 75% RH，放置 8–24 小时，把读数调到 75%。数字湿度计也应定期复核。',
      tip: '不校准的湿度计，只是一个装饰。'
    },
    {
      id: 'k-seasoning', cat: 'care', front: '新保湿盒要“养盒”',
      back: '木质保湿盒先用蒸馏水轻擦内壁（不要积水），放入校准湿度计与保湿包，空盒稳定 1–2 周后再放茄。西班牙雪松木会吸湿，未养盒直接放茄会把茄吸干。',
      tip: '盒先喝饱水，茄才不会替你口渴。'
    },
    {
      id: 'k-beetle', cat: 'care', front: '烟草甲虫与冷冻',
      back: '烟草甲虫会在茄上打 1–2mm 圆孔并留下粉末。发现后立即隔离。可疑新茄可双层密封冷冻（约 -18°C）24–48 小时，再经冰箱冷藏过渡回室温；冷冻可能影响风味，只对可疑批次做。',
      tip: '虫洞是圆的，裂口是长的，别搞混。'
    },
    {
      id: 'k-mold', cat: 'care', front: '霉与“霜”',
      back: '霉是绒毛状、可呈绿/蓝/黑/白，常伴霉味，会扩散；所谓“plume/霜”是白色粉末状结晶，但业界争议大。安全做法：任何可疑霉变都隔离，擦拭后观察，严重者丢弃；不要把霉当陈化标志。',
      tip: '拿不准就当霉处理，肺比一支茄贵。'
    },
    {
      id: 'k-stability', cat: 'care', front: '温湿度波动',
      back: '频繁大幅波动会让茄衣胀缩、开裂，燃烧也会不稳。避免靠近暖气、窗边、厨房；夏天用空调或酒柜式恒温。短期旅行用密封袋 + 保湿包即可。',
      tip: '雪茄怕的不是“干”，是“忽干忽湿”。'
    },
    {
      id: 'k-travel', cat: 'care', front: '旅行保湿',
      back: '短途用密封袋 + 65%/69% Boveda 保湿包，挤出多余空气；长途用旅行保湿盒。坐飞机随身携带，别托运；目的地干燥时提前 24 小时放保湿包。',
      tip: '保湿包不是越多越好，按盒内容积配。'
    },
    {
      id: 'k-rest', cat: 'care', front: '到手先静置',
      back: '网购或旅行带回的茄经历了温湿度波动，先在同环境静置 2–4 周再抽，风味会稳定很多。所谓“晕茄/sick period”常见氨味，静置与通风能缓解。',
      tip: '刚到家就抽，常常抽到的是运输。'
    },
    {
      id: 'k-tupperdor', cat: 'care', front: '乐扣盒方案',
      back: '食品级密封盒 + 65%/69% Boveda 是低成本稳定方案。盒内不要塞太满，留一点空气循环；避免阳光直射。定期开盒换气 1–2 分钟，但别频繁开合。',
      tip: '密封盒的关键不是密封，是稳定。'
    },

    // ---------- 礼法 ----------
    {
      id: 'r-cut', cat: 'ritual', front: '剪切：只切帽，2–3mm',
      back: '直切最通用：剪掉茄帽顶端 2–3mm，露出茄芯即可，绝不能剪过“肩部”（茄帽与茄身交界）。剪太少会堵，剪太多会散。打孔器适合小环径，V 剪看个人偏好。',
      tip: '宁可少剪一点，堵了还能再补一刀。'
    },
    {
      id: 'r-light', cat: 'ritual', front: '点燃：先烤脚，再入口',
      back: '把茄脚以 45° 靠近火源，不接触火焰，边转边烤至均匀发红；再轻吸两口确认点燃。避免喷枪直烧茄衣，也别用蜡烛/汽油味火源。点匀比点快重要。',
      tip: '点火是预热，不是烧焦。'
    },
    {
      id: 'r-draw', cat: 'ritual', front: '抽吸：轻、慢、不入肺',
      back: '雪茄是口腔与鼻腔的品鉴，不吸入肺。每口轻吸 1–2 秒，含在口腔里感受，再缓缓吐出；需要时做少量回吸。抽吸过猛会让燃烧过热、风味变苦。',
      tip: '雪茄不过肺，这是礼法也是健康底线。'
    },
    {
      id: 'r-ash', cat: 'ritual', front: '弹灰：轻滚，不要敲',
      back: '烟灰长到 1–1.5 英寸时，轻轻在烟灰缸边缘滚动，让它自然脱落。不要像香烟那样弹或敲，容易把燃烧层震歪、把灰弹进杯子。',
      tip: '灰是自然掉的，不是你打掉的。'
    },
    {
      id: 'r-relight', cat: 'ritual', front: '补火：先弹灰、轻吹、再点',
      back: '熄火后先弹掉松散灰，轻吹一口去掉焦油，再把茄脚靠近火源转动补火，确认燃烧均匀。避免反复猛烧，焦油味会越来越重。',
      tip: '补火前那一口轻吹，能救回半支茄。'
    },
    {
      id: 'r-finish', cat: 'ritual', front: '什么时候放下',
      back: '最后三分之一变苦、变烫、焦油味明显时就可以放下。不要摁灭（会留臭味），放在烟灰缸上让它自然熄灭。一支茄抽到 2/3 并不丢人。',
      tip: '知道何时停，比抽到最后更懂茄。'
    },
    {
      id: 'r-etiquette', cat: 'ritual', front: '茄桌礼仪',
      back: '不把烟气喷向别人；不在禁烟区抽；不把雪茄当香烟递来递去；灰别弹进餐盘；剪下来的茄帽别乱丢。室内抽茄先确认通风与他人同意。',
      tip: '懂礼，比懂品牌更能让人愿意和你一起抽。'
    },
    {
      id: 'r-nicotine', cat: 'ritual', front: '尼古丁不适怎么办',
      back: '空腹、脱水、抽太快或强度过高都可能引起头晕、出汗、恶心。立即停下，坐下，喝水或含糖饮料，呼吸新鲜空气；通常 15–30 分钟缓解。若胸痛、呼吸困难、晕厥，立即就医。',
      tip: '头晕不是“上头”，是身体在叫停。'
    },
    {
      id: 'r-first', cat: 'ritual', front: '新手第一支怎么选',
      back: '选温和到中等强度、Robusto/Corona 尺寸、清淡茄衣（Connecticut/Claro）或柔和多米尼加配方；预留 30–45 分钟，不空腹，配水。别从 Double Corona 或“最强”开始。',
      tip: '第一支的目标不是震撼，是留下好印象。'
    },

    // ---------- 配饮 ----------
    {
      id: 'p-water', cat: 'pairing', front: '水：最被低估的搭配',
      back: '常温气泡水或矿泉水能清口、补水、缓解尼古丁，不抢雪茄香气。新手第一支最稳妥的搭配就是水。冰水会麻痹味觉，常温更好。',
      tip: '先用水建立基准，再加酒精。'
    },
    {
      id: 'p-coffee', cat: 'pairing', front: '咖啡：放大烘焙香',
      back: '中深烘焙、加少量奶的黑咖啡能与可可、咖啡、坚果调性共振；浅烘的高酸会与烟气的苦冲突。冰美式可以，但温度太低会压香气。',
      tip: '咖啡的苦要和茄的苦同向，不要互相打架。'
    },
    {
      id: 'p-whisky', cat: 'pairing', front: '威士忌：甜与辛香',
      back: '波本、雪莉桶或中低泥煤威士忌的甜、香草、干果能衬雪茄；高酒精度会麻痹味觉、放大灼热感，可加一滴水。重泥煤会盖住清淡茄。',
      tip: '酒精度越高，越要小口。'
    },
    {
      id: 'p-rum', cat: 'pairing', front: '朗姆：经典组合',
      back: '陈年朗姆的焦糖、香草、干果与雪茄的甜香料很合，尤其配古巴与尼加拉瓜。白朗姆清爽但存在感弱；高糖调酒会腻。',
      tip: '朗姆的甜，是雪茄的缓冲垫。'
    },
    {
      id: 'p-cognac', cat: 'pairing', front: '干邑/白兰地：干果与皮革',
      back: '干邑的葡萄干、无花果、皮革、香料与中后段的雪茄很合；VS 更轻，XO 更厚。甜型白兰地要小心过腻。',
      tip: '干邑配后段，常常比配前段更好。'
    },
    {
      id: 'p-tea', cat: 'pairing', front: '茶：被低估的配角',
      back: '熟普、红茶、焙火乌龙有木质、干果、焙火香，能与雪茄的雪松、可可、皮革呼应；绿茶太轻、太涩，容易被盖住。茶还能补水，降低尼古丁冲击。',
      tip: '不想喝酒的晚上，熟普是雪茄的好同桌。'
    },
    {
      id: 'p-beer', cat: 'pairing', front: '啤酒：选深不选浅',
      back: '世涛、波特、烈性艾尔的烘焙麦芽、可可、咖啡味能配中浓雪茄；清淡拉格会被烟气完全盖住，只剩水感。高苦度 IPA 与烟气的苦可能叠加。',
      tip: '配雪茄的啤酒，颜色通常偏深。'
    },
    {
      id: 'p-wine', cat: 'pairing', front: '红酒：可以，但要挑',
      back: '高单宁、饱满的红酒（赤霞珠、西拉）能扛住中浓雪茄，但单宁与尼古丁都可能显干；清淡红酒会被盖住。甜酒/波特酒配后段更稳。新手不必从红酒开始。',
      tip: '红酒配茄不是错，错在拿清淡酒配浓茄。'
    },
    {
      id: 'p-order', cat: 'pairing', front: '强度匹配与顺序',
      back: '饮品强度应与雪茄大致同档：清淡茄配清淡饮品，浓郁茄配浓郁饮品；也可以用一个“甜/酸”的对比来切开油腻与尼古丁。先淡后浓，别先浓后淡。',
      tip: '配饮的第一原则是“别盖住”，第二是“别打架”。'
    }
  ];

  const QUIZZES = [
    {
      id: 'q-nicaragua', cigar: '尼加拉瓜风格', cat: 'origin', difficulty: 2,
      prompt: '以下线索最可能指向哪个产地？',
      options: ['尼加拉瓜', '多米尼加', '美国康涅狄格', '喀麦隆'], answer: '尼加拉瓜',
      clues: ['香气：黑胡椒、可可、湿泥土', '口感：中高浓郁、酒体饱满', '收尾：辛香与木质延长'],
      explanation: 'Estelí 等产区的尼加拉瓜烟叶以黑胡椒、可可、泥土和饱满酒体著称；多米尼加通常更奶油、更温和。'
    },
    {
      id: 'q-dominican', cigar: '多米尼加风格', cat: 'origin', difficulty: 1,
      prompt: '以下线索最可能指向哪个产地？',
      options: ['多米尼加', '洪都拉斯', '墨西哥', '巴西'], answer: '多米尼加',
      clues: ['香气：奶油、雪松、坚果、轻微香料', '口感：温和到中等、质地柔顺', '收尾：干净、偏干果'],
      explanation: '多米尼加 Piloto Cubano 等烟叶常呈奶油、坚果、雪松调性，整体比尼加拉瓜/洪都拉斯温和。'
    },
    {
      id: 'q-mexico', cigar: '墨西哥 San Andrés', cat: 'origin', difficulty: 2,
      prompt: '深色、油亮、带甜泥土与可可的茄衣，最可能来自？',
      options: ['墨西哥 San Andrés', '美国 Connecticut shade', '厄瓜多尔 Connecticut', '喀麦隆'], answer: '墨西哥 San Andrés',
      clues: ['茄衣：近黑、油分足', '香气：甜泥土、可可、黑果', '用途：常做 maduro 茄衣'],
      explanation: 'San Andrés Negro 是著名的 maduro 茄衣原料，甜泥土与可可是其标志；Connecticut shade 则是淡金色、清淡。'
    },
    {
      id: 'q-cuba', cigar: '古巴风格', cat: 'origin', difficulty: 2,
      prompt: '雪松、泥土、干果、中等到浓郁，带一点“古巴味”的矿物感，最可能来自？',
      options: ['古巴', '巴西', '美国', '厄瓜多尔'], answer: '古巴',
      clues: ['核心产区：Vuelta Abajo', '香气：雪松、泥土、可可、干果', '结构：中等偏浓、烟气圆润'],
      explanation: 'Vuelta Abajo 的红土与气候给古巴烟叶雪松、泥土、干果与矿物感；但“古巴味”不是绝对标签，配方与年份影响很大。'
    },
    {
      id: 'q-cameroon', cigar: '喀麦隆茄衣', cat: 'craft', difficulty: 2,
      prompt: '叶面有细密齿纹、燃烧后带甜香料与烤面包味的茄衣，最可能是？',
      options: ['喀麦隆', '墨西哥 San Andrés', '厄瓜多尔 Habano', '美国 Broadleaf'], answer: '喀麦隆',
      clues: ['外观：薄、齿纹明显', '香气：甜香料、肉桂、烤面包', '代表：Fuente Hemingway'],
      explanation: '喀麦隆茄衣以齿纹、薄叶和甜香料著称；San Andrés 更油亮深色，Broadleaf 更厚更甜。'
    },
    {
      id: 'q-connecticut', cigar: 'Connecticut shade', cat: 'craft', difficulty: 1,
      prompt: '淡金色、叶薄、味道柔和，常用作清淡雪茄茄衣的是？',
      options: ['Connecticut shade', 'Connecticut Broadleaf', '墨西哥 San Andrés', '巴西 Mata Fina'], answer: 'Connecticut shade',
      clues: ['颜色：淡黄到浅金', '质地：薄、叶脉细', '风味：奶油、干草、轻微坚果'],
      explanation: 'Connecticut shade 在遮阴棚下种植，叶薄色淡、单宁低；Broadleaf 则厚、深、甜，是 maduro 方向。'
    },
    {
      id: 'q-robusto', cigar: 'Robusto', cat: 'craft', difficulty: 1,
      prompt: '约 124–127mm 长、50 环径的尺寸是？',
      options: ['Robusto', 'Churchill', 'Lancero', 'Petit Corona'], answer: 'Robusto',
      clues: ['长度：约 5 英寸', '环径：50', '定位：现代最常见的短粗尺寸'],
      explanation: 'Robusto 约 124–127mm × 50，燃烧 45–60 分钟；Churchill 约 178mm × 47，Lancero 约 190mm × 38。'
    },
    {
      id: 'q-churchill', cigar: 'Churchill', cat: 'craft', difficulty: 2,
      prompt: '约 178mm 长、47 环径的尺寸是？',
      options: ['Churchill', 'Toro', 'Robusto', 'Double Corona'], answer: 'Churchill',
      clues: ['长度：约 7 英寸', '环径：47', '燃烧：通常 90 分钟以上'],
      explanation: 'Churchill 约 178mm × 47；Toro 通常 152mm × 50；Double Corona 约 194mm × 49。'
    },
    {
      id: 'q-lancero', cigar: 'Lancero', cat: 'craft', difficulty: 3,
      prompt: '约 190mm 长、38 环径的细长尺寸是？',
      options: ['Lancero', 'Robusto', 'Belicoso', 'Petit Corona'], answer: 'Lancero',
      clues: ['长度：约 7.5 英寸', '环径：38', '特点：烟气集中、易过热'],
      explanation: 'Lancero 细长，燃烧温度更敏感，适合慢抽；Belicoso 是尖头，Petit Corona 更短（约 102mm × 42）。'
    },
    {
      id: 'q-strength-body', cigar: '强度与酒体', cat: 'tasting', difficulty: 2,
      prompt: '“味道很厚，但尼古丁冲击不高”，这句话描述的是？',
      options: ['酒体高、强度低', '强度高、酒体低', '两者都高', '两者都低'], answer: '酒体高、强度低',
      clues: ['强度 strength：尼古丁的生理冲击', '酒体 body：风味的重量与厚度', '两者可以不同步'],
      explanation: '强度与酒体是两个维度。风味厚不等于劲道大；买茄时要把“味道浓”和“劲大”分开问。'
    },
    {
      id: 'q-retrohale', cigar: '回吸', cat: 'tasting', difficulty: 1,
      prompt: '把少量烟气从鼻腔缓缓呼出、以捕捉更多香气的动作叫？',
      options: ['回吸 retrohale', '冷抽 cold draw', '补火 relight', '弹灰 ashing'], answer: '回吸 retrohale',
      clues: ['位置：鼻腔', '比例：新手先 10%–20% 烟气', '作用：放大香料、花香、木质'],
      explanation: '回吸能捕捉口腔闻不到的香气，但刺激较强；冷抽是点火前的试吸，两者不同。'
    },
    {
      id: 'q-thirds', cigar: '三段变化', cat: 'tasting', difficulty: 1,
      prompt: '雪茄通常在哪一段强度上升、焦油与泥土味更明显？',
      options: ['后段最后三分之一', '前段第一口', '冷抽阶段', '点燃前'], answer: '后段最后三分之一',
      clues: ['前段：清亮、雪松、干草', '中段：可可、咖啡、皮革', '后段：强度与焦油上升'],
      explanation: '随着燃烧靠近茄头，焦油与水分累积，后段通常更浓、更苦；变苦变烫时就可以放下。'
    },
    {
      id: 'q-rh', cigar: '养护湿度', cat: 'care', difficulty: 1,
      prompt: '大多数雪茄的适宜相对湿度区间是？',
      options: ['65%–70%', '45%–50%', '80%–85%', '30%–35%'], answer: '65%–70%',
      clues: ['温度：18–21°C', '偏干：62%–65% 燃烧更顺', '偏湿：易堵、易霉'],
      explanation: '65%–70% RH 是常用区间；稳定比追求单一“完美数字”更重要。'
    },
    {
      id: 'q-mold', cigar: '霉变识别', cat: 'care', difficulty: 2,
      prompt: '雪茄表面出现绒毛状绿/蓝斑、伴霉味，正确做法是？',
      options: ['隔离并视为霉变处理', '当作“霜”继续陈化', '喷水擦掉继续抽', '放冰箱冷藏后直接抽'], answer: '隔离并视为霉变处理',
      clues: ['霉：绒毛状、会扩散、有霉味', '霜：白色粉末状（仍有争议）', '安全优先：隔离、观察、严重丢弃'],
      explanation: '绒毛状、绿/蓝/黑斑与霉味高度提示霉变；所谓 plume 争议很大，拿不准就按霉处理，别拿肺冒险。'
    },
    {
      id: 'q-cut', cigar: '剪切', cat: 'ritual', difficulty: 1,
      prompt: '直切雪茄时，正确做法是？',
      options: ['剪掉茄帽顶端 2–3mm，不剪过肩部', '剪掉整支茄的三分之一', '把茄衣全部剥掉', '用牙咬开'], answer: '剪掉茄帽顶端 2–3mm，不剪过肩部',
      clues: ['茄帽：覆盖茄头的独立烟叶', '肩部：茄帽与茄身交界', '原则：宁少勿多'],
      explanation: '只切茄帽顶端 2–3mm，露出茄芯即可；剪过肩部会散叶、漏气。剪少了可以再补，剪多了救不回来。'
    },
    {
      id: 'q-pairing', cigar: '新手配饮', cat: 'pairing', difficulty: 1,
      prompt: '第一次抽雪茄，最稳妥的配饮是？',
      options: ['常温的水', '高度数威士忌', '冰镇拉格', '浓缩咖啡'], answer: '常温的水',
      clues: ['作用：清口、补水、缓解尼古丁', '不抢香气', '新手目标：建立基准'],
      explanation: '水不抢味、能补水并缓解尼古丁，是新手最稳的选择；酒精与咖啡可以之后再试。'
    },
    {
      id: 'q-aging', cigar: '陈化', cat: 'care', difficulty: 2,
      prompt: '新到手的雪茄常带氨味，最合理的处理是？',
      options: ['在稳定温湿度下静置 2–4 周', '立刻抽掉以免变坏', '喷水后密封', '放冰箱冷冻一周'], answer: '在稳定温湿度下静置 2–4 周',
      clues: ['原因：运输波动与“病期”', '处理：稳定环境静置、偶尔换气', '冷冻：只用于可疑虫害'],
      explanation: '运输后的雪茄需要静置稳定，氨味常随时间散去；冷冻是虫害处理，不是常规养护。'
    },
    {
      id: 'q-burn', cigar: '偏烧', cat: 'tasting', difficulty: 2,
      prompt: '雪茄只有一边燃烧（canoeing），最不可能的原因是？',
      options: ['茄衣颜色太深', '点火不均匀', '风向影响', '局部湿度过高'], answer: '茄衣颜色太深',
      clues: ['偏烧：单边燃烧', '常见原因：点火、风、湿度不均、卷制', '处理：轻补火、调整角度'],
      explanation: '茄衣颜色本身不会导致偏烧；点火不匀、风、湿度不均与卷制才是常见原因。'
    }
  ];

  const SKILL_BRANCHES = [
    {
      id: 'origin', name: '产地', glyph: '土', desc: '把地图、烟叶与风味连起来。',
      nodes: [
        { id: 'origin-1', name: '产区地图', cost: 1, levelReq: 1, requires: [], desc: '产地区知识卡经验 +10%。', effects: [{ type: 'xp_kind', kind: 'review', pct: 10 }] },
        { id: 'origin-2', name: '风土线索', cost: 2, levelReq: 5, requires: ['origin-1'], desc: '产地属性经验 +25%。', effects: [{ type: 'xp_attr', attr: 'origin', pct: 25 }] },
        { id: 'origin-3', name: '盲品产地', cost: 2, levelReq: 9, requires: ['origin-2'], desc: '盲品产地题经验 +15%。', effects: [{ type: 'xp_blind_cat', cat: 'origin', pct: 15 }] }
      ]
    },
    {
      id: 'craft', name: '工艺', glyph: '工', desc: '尺寸、茄衣与卷制决定一半体验。',
      nodes: [
        { id: 'craft-1', name: '尺寸手感', cost: 1, levelReq: 1, requires: [], desc: '工艺类知识卡经验 +20%。', effects: [{ type: 'xp_card_cat', cat: 'craft', pct: 20 }] },
        { id: 'craft-2', name: '茄衣识别', cost: 2, levelReq: 4, requires: ['craft-1'], desc: '工艺属性经验 +25%。', effects: [{ type: 'xp_attr', attr: 'craft', pct: 25 }] },
        { id: 'craft-3', name: '配方思维', cost: 2, levelReq: 8, requires: ['craft-2'], desc: '盲品经验 +10%。', effects: [{ type: 'xp_kind', kind: 'blind', pct: 10 }] }
      ]
    },
    {
      id: 'tasting', name: '品鉴', glyph: '品', desc: '先结构，后形容词。',
      nodes: [
        { id: 'tasting-1', name: '三段笔记', cost: 1, levelReq: 1, requires: [], desc: '品鉴笔记经验 +15%。', effects: [{ type: 'xp_kind', kind: 'note', pct: 15 }] },
        { id: 'tasting-2', name: '香气辞典', cost: 2, levelReq: 4, requires: ['tasting-1'], desc: '品鉴属性经验 +20%。', effects: [{ type: 'xp_attr', attr: 'tasting', pct: 20 }] },
        { id: 'tasting-3', name: '结论表达', cost: 2, levelReq: 8, requires: ['tasting-2'], desc: '每篇笔记额外 +10 经验；每日任务 +1 格。', effects: [{ type: 'note_flat', xp: 10 }, { type: 'extra_quest', n: 1 }] }
      ]
    },
    {
      id: 'care', name: '养护', glyph: '养', desc: '稳定压倒一切。',
      nodes: [
        { id: 'care-1', name: '温湿度感', cost: 1, levelReq: 1, requires: [], desc: '养护类知识卡经验 +20%。', effects: [{ type: 'xp_card_cat', cat: 'care', pct: 20 }] },
        { id: 'care-2', name: '虫霉诊断', cost: 2, levelReq: 4, requires: ['care-1'], desc: '养护属性经验 +25%。', effects: [{ type: 'xp_attr', attr: 'care', pct: 25 }] },
        { id: 'care-3', name: '长期陈化', cost: 2, levelReq: 8, requires: ['care-2'], desc: '解锁训练页「养护速查」。', effects: [{ type: 'unlock', what: 'care_guide' }] }
      ]
    },
    {
      id: 'ritual', name: '礼法', glyph: '礼', desc: '剪、点、抽、停，都是分寸。',
      nodes: [
        { id: 'ritual-1', name: '一刀准', cost: 1, levelReq: 1, requires: [], desc: '礼法类知识卡经验 +20%。', effects: [{ type: 'xp_card_cat', cat: 'ritual', pct: 20 }] },
        { id: 'ritual-2', name: '火候', cost: 2, levelReq: 4, requires: ['ritual-1'], desc: '礼法属性经验 +25%。', effects: [{ type: 'xp_attr', attr: 'ritual', pct: 25 }] },
        { id: 'ritual-3', name: '带教示范', cost: 2, levelReq: 8, requires: ['ritual-2'], desc: '带教课经验 +15%。', effects: [{ type: 'xp_kind', kind: 'lesson', pct: 15 }] }
      ]
    },
    {
      id: 'pairing', name: '配饮', glyph: '配', desc: '别盖住，别打架。',
      nodes: [
        { id: 'pairing-1', name: '清口基准', cost: 1, levelReq: 1, requires: [], desc: '配饮类知识卡经验 +20%。', effects: [{ type: 'xp_card_cat', cat: 'pairing', pct: 20 }] },
        { id: 'pairing-2', name: '强度匹配', cost: 2, levelReq: 4, requires: ['pairing-1'], desc: '配饮属性经验 +25%。', effects: [{ type: 'xp_attr', attr: 'pairing', pct: 25 }] },
        { id: 'pairing-3', name: '风味桥接', cost: 2, levelReq: 8, requires: ['pairing-2'], desc: '带教实战经验 +20%。', effects: [{ type: 'xp_kind', kind: 'guided', pct: 20 }] }
      ]
    }
  ];

  const SKILL_NODES = [];
  SKILL_BRANCHES.forEach(function (branch) {
    branch.nodes.forEach(function (node) {
      SKILL_NODES.push(Object.assign({}, node, { branch: branch.id, branchName: branch.name, glyph: branch.glyph }));
    });
  });
  const SKILL_BY_ID = {};
  SKILL_NODES.forEach(function (n) { SKILL_BY_ID[n.id] = n; });

  const ACHIEVEMENTS = [
    { id: 'a-first-note', name: '第一支', glyph: '支', desc: '写下第一篇雪茄品鉴笔记。', rewardXp: 10, rewardSp: 0, cond: { type: 'stat', key: 'notes', gte: 1 } },
    { id: 'a-first-quiz', name: '第一眼', glyph: '眼', desc: '完成第一道盲品题。', rewardXp: 5, rewardSp: 0, cond: { type: 'stat', key: 'quizAnswered', gte: 1 } },
    { id: 'a-streak-7', name: '七日之约', glyph: '七', desc: '连续 7 天打开茄塾。', rewardXp: 30, rewardSp: 1, cond: { type: 'bestStreak', gte: 7 } },
    { id: 'a-streak-30', name: '一月一茄', glyph: '月', desc: '连续 30 天打开茄塾。', rewardXp: 120, rewardSp: 1, cond: { type: 'bestStreak', gte: 30 } },
    { id: 'a-level-5', name: '登堂', glyph: '阶', desc: '达到 5 级。', rewardXp: 20, rewardSp: 0, cond: { type: 'level', gte: 5 } },
    { id: 'a-level-10', name: '入室', glyph: '堂', desc: '达到 10 级。', rewardXp: 50, rewardSp: 1, cond: { type: 'level', gte: 10 } },
    { id: 'a-cards-50', name: '五十张卡', glyph: '卡', desc: '累计复习 50 张知识卡。', rewardXp: 20, rewardSp: 0, cond: { type: 'stat', key: 'cardsReviewed', gte: 50 } },
    { id: 'a-notes-10', name: '十支记', glyph: '记', desc: '累计写下 10 篇品鉴笔记。', rewardXp: 30, rewardSp: 0, cond: { type: 'stat', key: 'notes', gte: 10 } },
    { id: 'a-quiz-20', name: '盲品二十', glyph: '中', desc: '累计盲品答对 20 题。', rewardXp: 30, rewardSp: 0, cond: { type: 'stat', key: 'quizCorrect', gte: 20 } },
    { id: 'a-quiz-streak-5', name: '连中五元', glyph: '连', desc: '盲品连续答对 5 题。', rewardXp: 25, rewardSp: 0, cond: { type: 'stat', key: 'bestQuizStreak', gte: 5 } },
    { id: 'a-aromas-15', name: '香气猎人', glyph: '香', desc: '记录 15 种不同香气。', rewardXp: 20, rewardSp: 0, cond: { type: 'distinctAromas', gte: 15 } },
    { id: 'a-skills-6', name: '六艺', glyph: '艺', desc: '解锁 6 个技能节点。', rewardXp: 30, rewardSp: 1, cond: { type: 'skills', gte: 6 } },
    { id: 'a-perfect-quiz', name: '满分一轮', glyph: '满', desc: '一轮盲品全部答对。', rewardXp: 25, rewardSp: 0, cond: { type: 'stat', key: 'perfectDrills', gte: 1 } },
    { id: 'a-all-attrs-3', name: '六边形', glyph: '六', desc: '六项属性都达到 3 级。', rewardXp: 40, rewardSp: 0, cond: { type: 'allAttrs', gte: 3 } },
    { id: 'a-lessons-4', name: '四课', glyph: '课', desc: '完成 4 节带教课。', rewardXp: 30, rewardSp: 0, cond: { type: 'stat', key: 'lessonsDone', gte: 4 } },
    { id: 'a-lessons-12', name: '结业', glyph: '业', desc: '完成带教计划全部 12 课。', rewardXp: 80, rewardSp: 1, cond: { type: 'stat', key: 'lessonsDone', gte: 12 } },
    { id: 'a-guided-1', name: '第一次带教', glyph: '带', desc: '完成一次带教实战。', rewardXp: 20, rewardSp: 0, cond: { type: 'stat', key: 'guidedSessions', gte: 1 } },
    { id: 'a-guided-5', name: '五次实战', glyph: '战', desc: '完成五次带教实战。', rewardXp: 50, rewardSp: 1, cond: { type: 'stat', key: 'guidedSessions', gte: 5 } }
  ];

  const QUEST_TEMPLATES = [
    { id: 'review', counter: 'reviewed', title: '复习 {n} 张知识卡', unit: '张', attr: 'craft', base: 8, per: 2, every: 5, xp: 15 },
    { id: 'quiz', counter: 'quizAnswered', title: '完成 {n} 道盲品题', unit: '题', attr: 'tasting', base: 3, per: 1, every: 8, xp: 15 },
    { id: 'note', counter: 'notes', title: '记录 {n} 篇品鉴笔记', unit: '篇', attr: 'tasting', base: 1, per: 0, every: 1, xp: 20 },
    { id: 'new', counter: 'newCards', title: '学习 {n} 张新卡片', unit: '张', attr: 'craft', base: 3, per: 0, every: 1, xp: 15 },
    { id: 'correct', counter: 'quizCorrect', title: '盲品答对 {n} 题', unit: '题', attr: 'tasting', base: 2, per: 1, every: 8, xp: 18 },
    { id: 'lesson', counter: 'lessons', title: '完成 {n} 节带教课', unit: '节', attr: 'ritual', base: 1, per: 0, every: 1, xp: 18 },
    { id: 'guided', counter: 'guided', title: '完成 {n} 次带教实战', unit: '次', attr: 'pairing', base: 1, per: 0, every: 1, xp: 25 }
  ];

  const AROMA_GROUPS = [
    { name: '木质', tags: ['雪松', '檀木', '橡木', '铅笔芯'] },
    { name: '香料', tags: ['黑胡椒', '白胡椒', '肉桂', '肉豆蔻', '丁香', '姜', '甘草', '香料'] },
    { name: '烘焙', tags: ['可可', '黑巧克力', '咖啡', '烤面包', '焦糖', '香草', '奶油'] },
    { name: '皮革与泥土', tags: ['皮革', '湿土', '甜泥土', '泥土', '蘑菇', '谷仓', '干草'] },
    { name: '坚果与干果', tags: ['杏仁', '榛子', '核桃', '葡萄干', '无花果', '干果', '坚果'] },
    { name: '花果', tags: ['蜂蜜', '花香', '柑橘', '青草', '果酱', '黑果'] },
    { name: '其他', tags: ['烟熏', '矿物', '咸味', '氨味', '苦味'] }
  ];

  const AROMA_SET = {};
  AROMA_GROUPS.forEach(function (g) {
    g.tags.forEach(function (t) { AROMA_SET[t] = true; });
  });

  const TIPS = [
    '先闻，再剪；先冷抽，再点火。',
    '雪茄不过肺，这是品鉴的底线。',
    '抽慢一点，味道会多一点。',
    '第一支的目标不是震撼，是留下好印象。',
    '稳定比完美数字重要，波动比数字伤茄。',
    '深色茄衣不等于更浓，浅色也不等于更淡。',
    '强度和酒体是两件事，别用一个“浓”字打包。',
    '燃烧线是仪表盘，不是评分表。',
    '灰白不等于好茄，烟灰只是线索。',
    '变苦变烫就放下，懂得停也是技术。',
    '配饮第一原则：别盖住；第二：别打架。',
    '拿不准是不是霉，就按霉处理。',
    '先建立自己的口味坐标，再追限量。',
    '带教不是讲知识，是让对方自己尝出来。'
  ];

  const FOCUS_OPTIONS = [
    { id: 'tasting', name: '品鉴', desc: '学会描述香气与结构' },
    { id: 'origin', name: '产地', desc: '把国家与风味连起来' },
    { id: 'craft', name: '工艺', desc: '看懂尺寸、茄衣与卷制' },
    { id: 'care', name: '养护', desc: '把温湿度与虫霉管住' },
    { id: 'ritual', name: '礼法', desc: '剪、点、抽、停的分寸' },
    { id: 'pairing', name: '配饮', desc: '找到不抢味的搭配' }
  ];

  const MENTOR_QUESTIONS = [
    {
      id: 'experience', title: '你抽过几支雪茄？', sub: '决定带教从哪一课开始',
      options: [
        { value: 'first', label: '还没抽过', desc: '从零开始，先建立好印象' },
        { value: 'some', label: '抽过几支', desc: '跳过最基础，直接练手感' },
        { value: 'regular', label: '常抽，但说不清', desc: '补结构，把感觉变成语言' }
      ]
    },
    {
      id: 'goal', title: '这四周最想学会什么？', sub: '决定带教重点',
      options: [
        { value: 'taste', label: '学会品鉴', desc: '能分出前中后段与香气' },
        { value: 'care', label: '养护与选茄', desc: '少踩霉、虫、堵的坑' },
        { value: 'pair', label: '配饮与场景', desc: '找到合适的饮品与节奏' },
        { value: 'teach', label: '带朋友入门', desc: '能讲清楚、做示范' }
      ]
    },
    {
      id: 'time', title: '一次能留多久？', sub: '决定每课与实战的节奏',
      options: [
        { value: '20', label: '20 分钟', desc: '短课，碎片时间' },
        { value: '40', label: '40 分钟', desc: '一支 Robusto 的时间' },
        { value: '60', label: '60 分钟以上', desc: '完整带教实战' }
      ]
    },
    {
      id: 'strength', title: '你想从多重的开始？', sub: '决定推荐与实战提醒',
      options: [
        { value: 'mild', label: '越淡越好', desc: 'Connecticut / 多米尼加' },
        { value: 'medium', label: '中等', desc: 'Robusto、尼加拉瓜柔和款' },
        { value: 'full', label: '想试浓的', desc: 'Estelí / 洪都拉斯，但会提醒节奏' }
      ]
    }
  ];

  const CURRICULUM = [
    {
      id: 'w1l1', week: 1, idx: 1, title: '先认识一支茄', minutes: 15, attr: 'craft', xp: 12,
      goal: '分清茄衣、茄套、茄芯，知道它们各自负责什么。',
      steps: [
        '拿一支茄（不点也可以），找到茄衣：最外层那片完整的烟叶。',
        '看茄帽：覆盖在茄头的那一小片独立烟叶，剪的就是它。',
        '看茄脚：露出横截面的部分，能数出茄芯的层次。',
        '用手轻捏：太硬可能堵，太软可能卷得松。'
      ],
      practice: '用一句话说出这支茄的三层结构，并猜它的环径。',
      checkpoint: '能指出茄衣、茄套、茄芯，并说出至少一个作用。'
    },
    {
      id: 'w1l2', week: 1, idx: 2, title: '尺寸与时间', minutes: 15, attr: 'craft', xp: 12,
      goal: '把常见尺寸和燃烧时间对上号。',
      steps: [
        '记住四个基准：Robusto 127×50、Toro 152×50、Churchill 178×47、Lancero 190×38。',
        '环径以 1/64 英寸计，50 环径约 19.8mm。',
        '同一配方，环径越大通常越凉、越厚、越慢；细长尺寸更集中也更容易过热。',
        '给自己选一支 30–45 分钟能抽完的尺寸。'
      ],
      practice: '从你的茄里挑一支，报出尺寸名、长度、环径与预计时间。',
      checkpoint: '能说出 Robusto 与 Churchill 的差别，并解释环径如何影响燃烧。'
    },
    {
      id: 'w1l3', week: 1, idx: 3, title: '一刀剪对', minutes: 10, attr: 'ritual', xp: 12,
      goal: '剪出合适的开口，不堵也不散。',
      steps: [
        '找到茄帽与茄身的交界（肩部），剪刀只落在茄帽顶端。',
        '剪掉 2–3mm，大约一枚硬币的厚度。',
        '剪完先冷抽：有轻微阻力就对了；太松说明剪多了，太紧可以再补一点。',
        '打孔器只适合小环径或临时替代；V 剪看个人偏好。'
      ],
      practice: '剪一支茄，冷抽后记录“太松 / 刚好 / 太紧”。',
      checkpoint: '能解释“为什么宁少勿多”，并说出剪过肩部的后果。'
    },
    {
      id: 'w2l1', week: 2, idx: 4, title: '冷抽：点火前的试听', minutes: 10, attr: 'tasting', xp: 12,
      goal: '在点火前判断通畅度与基础风味。',
      steps: [
        '不点火，轻吸一口，感受阻力与味道。',
        '理想阻力像用吸管喝浓奶昔，不是吸空气。',
        '记录第一印象：干草、雪松、干果、胡椒、甜？',
        '太紧先别硬点，可能是湿度高或卷制紧；太松则抽吸要更轻。'
      ],
      practice: '写下三个冷抽词，并给阻力打 1–5 分。',
      checkpoint: '能根据冷抽判断“该不该点”，并说出至少两个冷抽风味。'
    },
    {
      id: 'w2l2', week: 2, idx: 5, title: '点燃：先烤脚，再入口', minutes: 15, attr: 'ritual', xp: 12,
      goal: '点得均匀，不烧焦茄衣。',
      steps: [
        '茄脚以 45° 靠近火源，不接触火焰，边转边烤。',
        '看到边缘均匀发红、冒轻微烟，再开始轻吸。',
        '第一口只确认点燃，不急着评价风味。',
        '若偏烧，轻吹一口、补火修正；别用喷枪直烧茄衣。'
      ],
      practice: '完整点一支茄，观察燃烧线是否平整。',
      checkpoint: '能说出“烤”和“烧”的区别，并处理一次轻微偏烧。'
    },
    {
      id: 'w2l3', week: 2, idx: 6, title: '节奏与弹灰', minutes: 20, attr: 'ritual', xp: 12,
      goal: '用节奏控制温度，用轻弹代替敲打。',
      steps: [
        '大约 30–60 秒一口，别连续猛抽。',
        '灰到 1–1.5 英寸时，在烟灰缸边缘轻滚，让它自然脱落。',
        '偏烧时先轻吹、再补火；不要反复猛烧。',
        '变苦、变烫时先降速，不一定要补火。'
      ],
      practice: '抽 15 分钟，记录你有没有“抽太快”的时刻。',
      checkpoint: '能说出抽太快会带来哪两种味道问题。'
    },
    {
      id: 'w3l1', week: 3, idx: 7, title: '三段变化', minutes: 30, attr: 'tasting', xp: 12,
      goal: '把一支茄分成前、中、后段记录。',
      steps: [
        '第一段：记录最清亮的 2–3 个词（雪松、干草、奶油）。',
        '中段：找新出现的味道（可可、咖啡、皮革、香料）。',
        '后段：记录强度、苦味、焦油感与余味。',
        '每段只写 3 个词，别堆形容词。'
      ],
      practice: '完成一张三段式笔记。',
      checkpoint: '能说出一支茄在三段中的至少一个变化。'
    },
    {
      id: 'w3l2', week: 3, idx: 8, title: '香气词表', minutes: 20, attr: 'tasting', xp: 12,
      goal: '用大类定位，再找具体词。',
      steps: [
        '先分七大类：木质、香料、烘焙、皮革泥土、坚果干果、花果、其他。',
        '每次只从一个大类里挑 1–2 个词。',
        '不确定时用“像……但不是……”描述，比如“像可可，但更干”。',
        '把新词加进自己的香气表，不追求背完。'
      ],
      practice: '为最近一支茄补三个香气词，并标注大类。',
      checkpoint: '能用大类 + 具体词描述，而不是只说“香”或“呛”。'
    },
    {
      id: 'w3l3', week: 3, idx: 9, title: '回吸与余味', minutes: 20, attr: 'tasting', xp: 12,
      goal: '安全地放大香气，判断余味长短。',
      steps: [
        '先正常抽一口，含在口腔里 1–2 秒。',
        '取 10%–20% 的烟气，从鼻腔缓缓呼出；刺激太强就停。',
        '感受余味：干净还是发苦？停留 5 秒还是 30 秒？',
        '回吸后喝一口水，清口再继续。'
      ],
      practice: '做两次回吸，记录“香料 / 花香 / 木质”中的哪一个更明显。',
      checkpoint: '能说出回吸的作用与风险，并判断一次余味长短。'
    },
    {
      id: 'w4l1', week: 4, idx: 10, title: '温湿度与虫霉', minutes: 20, attr: 'care', xp: 12,
      goal: '把 65–70%、18–21°C 变成日常检查。',
      steps: [
        '确认你的保湿环境：保湿盒/乐扣盒 + 校准湿度计 + Boveda。',
        '记住区间：65%–70% RH，18–21°C；稳定优先。',
        '区分霉（绒毛、绿蓝黑、霉味）与可疑白霜；拿不准按霉处理。',
        '发现虫洞（1–2mm 圆孔 + 粉末）立即隔离。'
      ],
      practice: '记录一次你的盒内温湿度，并写下异常处理步骤。',
      checkpoint: '能说出一个湿度区间、一个霉变特征、一个虫害特征。'
    },
    {
      id: 'w4l2', week: 4, idx: 11, title: '配饮：别盖住，别打架', minutes: 20, attr: 'pairing', xp: 12,
      goal: '用强度匹配与风味桥接选一杯。',
      steps: [
        '先用水建立基准，再试有味道的饮品。',
        '强度大致同档：淡茄配淡饮，浓茄配浓饮。',
        '用甜或酸切开油腻与尼古丁，但别用高糖盖住香气。',
        '一次只换一个变量：先换饮品，再换茄。'
      ],
      practice: '为手边一支茄选一杯饮品，写下“桥接点”和“冲突点”。',
      checkpoint: '能说出配饮的两条原则，并给出一个具体搭配理由。'
    },
    {
      id: 'w4l3', week: 4, idx: 12, title: '盲品与复盘', minutes: 30, attr: 'tasting', xp: 12,
      goal: '用线索推理，而不是靠猜。',
      steps: [
        '先看茄衣与尺寸，形成初步假设。',
        '冷抽与第一段找 2 个关键线索（胡椒？奶油？泥土？）。',
        '用排除法：先排掉最不像的产地/强度，再选最像的。',
        '结束后对照解释，记录“我错在哪一步”。'
      ],
      practice: '完成一轮盲品，并写一句复盘。',
      checkpoint: '能说出自己错在“线索”还是“推理”，而不是只说“运气不好”。'
    }
  ];

  const GUIDED_STAGES = [
    {
      id: 'prep', title: '准备', minutes: 2, glyph: '备',
      script: '先别急着点。把剪、火、饮品、烟灰缸放在伸手可及的地方，给自己 30–45 分钟不被打断的时间。',
      task: '确认环境：通风、坐姿、饮品；把手机调成静音。',
      hint: '空腹先吃点东西；第一支别选太浓。'
    },
    {
      id: 'cut', title: '剪切与冷抽', minutes: 3, glyph: '剪',
      script: '只剪茄帽顶端 2–3mm，别过肩部。剪完先冷抽一口，感受阻力与基础风味。',
      task: '剪一刀，冷抽，判断“太松 / 刚好 / 太紧”。',
      hint: '宁少勿多；太紧可以再补一点，剪多了救不回来。'
    },
    {
      id: 'light', title: '烤脚与点燃', minutes: 4, glyph: '火',
      script: '茄脚 45° 靠近火源，不接触火焰，边转边烤到均匀发红，再轻吸两口确认点燃。',
      task: '完成点燃，观察燃烧线是否平整。',
      hint: '别用喷枪直烧茄衣；点匀比点快重要。'
    },
    {
      id: 'first', title: '第一段', minutes: 8, glyph: '一',
      script: '前段通常最清亮。先找 2–3 个词：雪松、干草、奶油、坚果、柑橘？记下来，不急着下结论。',
      task: '抽 5–8 分钟，选出前段最主要的两个香气。',
      hint: '抽慢一点，30–60 秒一口。'
    },
    {
      id: 'mid', title: '中段', minutes: 10, glyph: '中',
      script: '中段风味打开，留意新出现的可可、咖啡、皮革、香料。强度也可能开始上升。',
      task: '记录中段的新味道，并给强度打 1–5 分。',
      hint: '如果开始发苦，先降速，不一定要补火。'
    },
    {
      id: 'final', title: '后段', minutes: 8, glyph: '后',
      script: '后段焦油与强度上升，泥土、黑胡椒、苦味更明显。变苦变烫时就可以放下，不必抽到最后。',
      task: '判断是否继续；记录后段的强度与余味。',
      hint: '懂得停，比抽完更懂茄。'
    },
    {
      id: 'finish', title: '收尾', minutes: 2, glyph: '收',
      script: '让它自然熄灭，不摁灭。喝口水，清口，准备复盘。',
      task: '放下雪茄，清口，回忆整支的变化。',
      hint: '不要摁灭，会留臭味；灰别弹进杯子。'
    },
    {
      id: 'review', title: '复盘与笔记', minutes: 5, glyph: '记',
      script: '师傅来收作业：给强度、酒体、燃烧、抽吸各打一分，选 1–3 个香气，写一句“下次怎么更好”。',
      task: '完成下方表单，保存为品鉴笔记。',
      hint: '写“下次怎么更好”，比写“好抽”更有用。'
    }
  ];

  const MENTOR_KB = [
    {
      id: 'kb-first', topic: '第一支怎么选',
      keywords: ['第一支', '新手', '入门', '刚开始', '第一次', '推荐'],
      q: '第一次抽，选什么？',
      a: '选温和到中等强度、Robusto 或 Corona 尺寸、清淡茄衣（Connecticut / Claro）或柔和的多米尼加配方。预留 30–45 分钟，不空腹，配常温的水。别从 Double Corona 或“最强”开始。',
      cite: '礼法 · 新手第一支怎么选 / 配饮 · 水',
      next: ['kb-strength', 'kb-pairing']
    },
    {
      id: 'kb-strength', topic: '强度与酒体',
      keywords: ['强度', '酒体', '浓', '劲', '尼古丁', '上头', '晕'],
      q: '“浓”到底指什么？',
      a: '强度 strength 是尼古丁的生理冲击，酒体 body 是风味的重量。两者可以不同步：味道厚不代表劲大。新手先选“中等强度、中等酒体”，抽慢一点；头晕、出汗、恶心就立刻停下，喝水或含糖饮料，坐下休息。',
      cite: '工艺 · 强度 ≠ 酒体 / 礼法 · 尼古丁不适怎么办',
      next: ['kb-sick', 'kb-pairing']
    },
    {
      id: 'kb-sick', topic: '抽到头晕恶心',
      keywords: ['头晕', '恶心', '出汗', '难受', '心慌', '不舒服', '醉茄'],
      q: '抽雪茄头晕怎么办？',
      a: '立即停止抽吸，坐下，喝水或含糖饮料，呼吸新鲜空气，通常 15–30 分钟缓解。空腹、脱水、抽太快、强度过高都是常见原因。若出现胸痛、呼吸困难、晕厥或持续心悸，请立即就医，不要硬扛。',
      cite: '礼法 · 尼古丁不适怎么办',
      next: ['kb-strength', 'kb-first']
    },
    {
      id: 'kb-health', topic: '健康风险',
      keywords: ['致癌', '健康', '危害', '肺', '烟', '安全', '孕妇'],
      q: '抽雪茄健康吗？',
      a: '不健康。任何烟草制品都有健康风险，雪茄烟气同样含致癌物；即使不吸入肺，口腔、咽喉与心血管风险仍然存在。本应用只做文化与品鉴教学，不鼓励开始使用；未成年人不要使用，孕妇与有基础疾病的人应避免。',
      cite: '应用免责声明',
      next: ['kb-sick']
    },
    {
      id: 'kb-mold', topic: '霉与霜',
      keywords: ['霉', '白霜', 'plume', '白点', '绿点', '发霉', '绒毛'],
      q: '白色的是霜还是霉？',
      a: '霉通常呈绒毛状，可带绿、蓝、黑或白色，伴霉味，会扩散；所谓 plume/霜是白色粉末状结晶，但争议很大。安全做法：任何可疑霉变都先隔离，轻擦后观察 1–2 周，严重或有霉味就丢弃。别把霉当陈化标志。',
      cite: '养护 · 霉与霜',
      next: ['kb-humidity', 'kb-beetle']
    },
    {
      id: 'kb-humidity', topic: '温湿度',
      keywords: ['湿度', '温度', '65', '70', '保湿', '干', '湿', 'Boveda', '乐扣'],
      q: '湿度多少合适？',
      a: '大多数雪茄适合 65%–70% RH、18–21°C。偏干（62%–65%）燃烧更顺、香气更清晰；偏湿（70%–72%）更柔但易堵、易霉。稳定比追求单一“完美数字”重要；用校准过的湿度计，乐扣盒 + 65%/69% Boveda 是低成本方案。',
      cite: '养护 · 65–70% 与 18–21°C',
      next: ['kb-calibrate', 'kb-mold']
    },
    {
      id: 'kb-calibrate', topic: '湿度计校准',
      keywords: ['校准', '湿度计', '盐', '不准', '读数'],
      q: '湿度计准吗？',
      a: '常见指针湿度计误差可达 ±10%。用饱和盐水密封环境（约 75% RH）放 8–24 小时，把读数调到 75%；数字湿度计也应定期复核。没有校准的湿度计只能当装饰。',
      cite: '养护 · 湿度计要校准',
      next: ['kb-humidity']
    },
    {
      id: 'kb-beetle', topic: '虫害',
      keywords: ['虫', '甲虫', '洞', '粉末', '蛀', '冷冻'],
      q: '茄上有小圆孔怎么办？',
      a: '1–2mm 圆孔 + 粉末高度提示烟草甲虫。立即隔离可疑茄，检查整盒。可疑批次可双层密封冷冻（约 -18°C）24–48 小时，再经冰箱冷藏过渡回室温；冷冻可能影响风味，只对可疑批次做。',
      cite: '养护 · 烟草甲虫与冷冻',
      next: ['kb-mold', 'kb-humidity']
    },
    {
      id: 'kb-cut', topic: '剪切',
      keywords: ['剪', '切', '剪多少', '打孔', 'V剪', '茄帽', '堵'],
      q: '剪多少才对？',
      a: '直切最通用：剪掉茄帽顶端 2–3mm，露出茄芯即可，绝不能剪过肩部。剪太少会堵，剪太多会散。剪完先冷抽；太紧可以再补一点，太松说明剪多了。打孔器适合小环径，V 剪看偏好。',
      cite: '礼法 · 剪切：只切帽，2–3mm',
      next: ['kb-light', 'kb-draw']
    },
    {
      id: 'kb-light', topic: '点燃',
      keywords: ['点', '火', '点燃', '喷枪', '打火机', '偏烧', '烤'],
      q: '怎么点才不烧焦？',
      a: '茄脚以 45° 靠近火源，不接触火焰，边转边烤到均匀发红，再轻吸两口确认。别用喷枪直烧茄衣，也别用蜡烛或汽油味火源。偏烧时先轻吹、补火修正；点匀比点快重要。',
      cite: '礼法 · 点燃：先烤脚，再入口',
      next: ['kb-burn', 'kb-cut']
    },
    {
      id: 'kb-draw', topic: '抽吸太紧',
      keywords: ['堵', '吸不动', '太紧', '抽不动', '通针', 'draw'],
      q: '吸不动怎么办？',
      a: '先确认是不是剪得太少，可以再补剪 1mm；也可能是湿度偏高或卷制紧。用通针（draw poker）从茄头轻轻疏通，别用力捅穿。若仍然很堵，别硬抽——又热又苦，换一支更省心。',
      cite: '品鉴 · 冷抽 / 工艺 · 长芯与短芯',
      next: ['kb-humidity', 'kb-cut']
    },
    {
      id: 'kb-burn', topic: '偏烧',
      keywords: ['偏烧', 'canoe', '一边', '燃烧线', '斜', '补火'],
      q: '只有一边在烧？',
      a: '偏烧常见于点火不匀、风、局部湿度不均或茄衣厚薄差。轻微时轻吹一口、在慢的一侧补火，或把快的一侧朝下；频繁偏烧会影响风味。别用喷枪猛烧，先把灰轻弹掉再修正。',
      cite: '品鉴 · 燃烧线与补火',
      next: ['kb-light', 'kb-relight']
    },
    {
      id: 'kb-bitter', topic: '发苦发烫',
      keywords: ['苦', '烫', '辣', '焦油', '难抽', '刺'],
      q: '为什么越抽越苦？',
      a: '最常见原因是抽太快、燃烧过热、焦油堆积。先降速到 30–60 秒一口，弹灰，轻吹一口；后段变苦变烫就放下，不必抽完。若从第一口就苦，可能是点火烧到茄衣或湿度过高。',
      cite: '品鉴 · 抽吸节奏 / 礼法 · 什么时候放下',
      next: ['kb-rhythm', 'kb-relight']
    },
    {
      id: 'kb-rhythm', topic: '抽吸节奏',
      keywords: ['节奏', '多久一口', '抽太快', '熄火', '慢'],
      q: '多久抽一口？',
      a: '大约 30–60 秒一口，让燃烧层保持温和。抽太快会过热、发苦、焦油堆积；抽太慢会频繁熄火，反复补火也苦。节奏比“技巧”更影响一支茄的表现。',
      cite: '品鉴 · 抽吸节奏',
      next: ['kb-bitter', 'kb-relight']
    },
    {
      id: 'kb-relight', topic: '补火',
      keywords: ['补火', '熄了', '重新点', '灭了'],
      q: '熄火了怎么补？',
      a: '先弹掉松散灰，轻吹一口去掉焦油，再把茄脚靠近火源转动补火，确认燃烧均匀。避免反复猛烧，焦油味会越来越重。补火前那一口轻吹，能救回半支茄。',
      cite: '礼法 · 补火：先弹灰、轻吹、再点',
      next: ['kb-burn', 'kb-rhythm']
    },
    {
      id: 'kb-ash', topic: '烟灰',
      keywords: ['灰', '弹灰', '烟灰', '灰白', '灰黑'],
      q: '灰白就代表好茄吗？',
      a: '不。烟灰颜色受土壤矿物质影响，灰白、灰黑都正常；结构紧实、分层明显通常说明油分与卷制不错，但“灰白=好茄”是过度简化。灰到 1–1.5 英寸时在缸边轻滚，别像香烟那样敲。',
      cite: '品鉴 · 烟灰告诉什么 / 礼法 · 弹灰',
      next: ['kb-burn']
    },
    {
      id: 'kb-rest', topic: '到手静置',
      keywords: ['氨味', '新茄', '静置', '醒茄', '运输', 'sick'],
      q: '新到的茄能马上抽吗？',
      a: '建议在同环境静置 2–4 周再抽。运输温湿度波动会让风味不稳，新茄也常有氨味（“病期”）。稳定环境 + 偶尔换气能缓解；清淡茄不必陈太久，浓郁茄可以放 1–5 年慢慢试。',
      cite: '工艺 · 陈化与“病期” / 养护 · 到手先静置',
      next: ['kb-humidity', 'kb-aging']
    },
    {
      id: 'kb-aging', topic: '陈化',
      keywords: ['陈化', '放多久', '年份', '老了', '越陈'],
      q: '雪茄越陈越好吗？',
      a: '不一定。稳定温湿度下陈化 1–5 年通常更圆润、氨味减少、香气融合；但清淡茄陈太久会掉香，过度干燥或波动会毁掉一支茄。先保证稳定，再谈年份。',
      cite: '工艺 · 陈化与“病期”',
      next: ['kb-rest', 'kb-humidity']
    },
    {
      id: 'kb-pairing', topic: '配饮',
      keywords: ['配', '喝什么', '咖啡', '威士忌', '朗姆', '茶', '酒', '水'],
      q: '配什么喝？',
      a: '新手先用水建立基准。之后按强度匹配：淡茄配淡饮，浓茄配浓饮；甜或酸可以切开油腻与尼古丁，但别盖住香气。咖啡、陈年朗姆、干邑、熟普、世涛都可以试；一次只换一个变量。',
      cite: '配饮 · 强度匹配与顺序',
      next: ['kb-water', 'kb-whisky']
    },
    {
      id: 'kb-water', topic: '水',
      keywords: ['水', '气泡水', '矿泉水'],
      q: '为什么推荐水？',
      a: '常温气泡水或矿泉水能清口、补水、缓解尼古丁，不抢雪茄香气。冰水会麻痹味觉，常温更好。第一支最稳妥的搭配就是水。',
      cite: '配饮 · 水',
      next: ['kb-pairing']
    },
    {
      id: 'kb-whisky', topic: '威士忌',
      keywords: ['威士忌', 'whisky', '波本', '泥煤', '酒精度'],
      q: '威士忌怎么配？',
      a: '波本、雪莉桶或中低泥煤威士忌的甜、香草、干果能衬雪茄；高酒精度会麻痹味觉、放大灼热感，可加一滴水。重泥煤会盖住清淡茄，先从小口开始。',
      cite: '配饮 · 威士忌',
      next: ['kb-pairing', 'kb-strength']
    },
    {
      id: 'kb-cuban', topic: '古巴与非古巴',
      keywords: ['古巴', '非古', '古巴味', '哈瓦那', '区别'],
      q: '古巴一定更好吗？',
      a: '不一定。古巴 Vuelta Abajo 有独特的雪松、泥土、干果与矿物感，但非古巴（多米尼加、尼加拉瓜、洪都拉斯）在卷制、稳定性与风格多样性上很强。口味是个人坐标，不是产地排名。',
      cite: '产地 · 古巴 Cuba / 产地 · 尼加拉瓜',
      next: ['kb-first', 'kb-strength']
    },
    {
      id: 'kb-maduro', topic: 'Maduro 茄衣',
      keywords: ['maduro', '深色', '黑', '茄衣', '甜'],
      q: '深色茄衣就更浓吗？',
      a: '不一定。茄衣颜色受品种、日照与发酵影响；Maduro 常带甜、可可、黑果，但强度取决于茄芯配方。Connecticut shade 颜色淡也可以很有味道。颜色是线索，不是强度表。',
      cite: '工艺 · 茄衣颜色谱',
      next: ['kb-wrapper', 'kb-strength']
    },
    {
      id: 'kb-wrapper', topic: '茄衣',
      keywords: ['茄衣', 'wrapper', 'connecticut', 'habano', 'cameroon', 'san andres'],
      q: '茄衣能决定多少味道？',
      a: '茄衣能贡献三到五成香气，也决定外观与燃烧；但主体仍由茄芯决定。Connecticut shade 清淡，Habano 更辛香，Cameroon 有齿纹与甜香料，San Andrés 深色甜泥土。',
      cite: '工艺 · 一支雪茄的三层结构 / 产地 · 厄瓜多尔',
      next: ['kb-maduro', 'kb-cuban']
    },
    {
      id: 'kb-shortfiller', topic: '短芯',
      keywords: ['短芯', 'long filler', '机制', '便宜', '碎叶'],
      q: '短芯雪茄很差吗？',
      a: '不一定“差”，但定位不同。长芯用整片烟叶，燃烧更稳、陈化潜力更好；短芯用碎叶，成本低、燃烧快、易发热掉灰。日常短抽可以，别期待它像长芯一样慢慢展开。',
      cite: '工艺 · 长芯与短芯',
      next: ['kb-first', 'kb-craft']
    },
    {
      id: 'kb-craft', topic: '尺寸与环径',
      keywords: ['尺寸', '环径', 'robusto', 'toro', 'churchill', 'lancero', '多长'],
      q: '尺寸怎么选？',
      a: 'Robusto 约 127×50（45–60 分钟），Toro 约 152×50，Churchill 约 178×47（90 分钟+），Lancero 约 190×38（细长、易过热）。同样的配方，环径越大通常越凉、越厚、越慢；新手从 42–50 环径开始。',
      cite: '工艺 · 常见尺寸与中文叫法 / 环径',
      next: ['kb-shortfiller', 'kb-first']
    },
    {
      id: 'kb-etiquette', topic: '礼仪',
      keywords: ['礼仪', '礼貌', '别人', '室内', '递', '灰'],
      q: '抽茄有什么礼仪？',
      a: '不把烟气喷向别人；不在禁烟区抽；不把雪茄当香烟递来递去；灰别弹进餐盘；剪下的茄帽别乱丢。室内先确认通风与他人同意。懂礼比懂品牌更能让人愿意和你一起抽。',
      cite: '礼法 · 茄桌礼仪',
      next: ['kb-finish']
    },
    {
      id: 'kb-finish', topic: '何时结束',
      keywords: ['结束', '放下', '抽完', '摁灭', '最后'],
      q: '一定要抽完吗？',
      a: '不用。最后三分之一变苦、变烫、焦油味明显时就可以放下。不要摁灭（会留臭味），放在烟灰缸上让它自然熄灭。抽到 2/3 并不丢人。',
      cite: '礼法 · 什么时候放下',
      next: ['kb-bitter', 'kb-etiquette']
    },
    {
      id: 'kb-budget', topic: '预算',
      keywords: ['预算', '便宜', '贵', '性价比', '多少钱', '入门茄'],
      q: '入门要花多少钱？',
      a: '先别追高价限量。用 3–5 支不同产地/强度的中低价长芯建立坐标，再决定往哪走。你需要的是“可重复的体验”，不是一次性的贵茄。养护先用一个密封盒 + Boveda，成本很低。',
      cite: '工艺 · 限量版与年度版 / 养护 · 乐扣盒方案',
      next: ['kb-first', 'kb-cuban']
    },
    {
      id: 'kb-travel', topic: '旅行携带',
      keywords: ['旅行', '飞机', '托运', '携带', '出门', '保湿包'],
      q: '出门怎么带？',
      a: '短途用密封袋 + 65%/69% Boveda，挤出多余空气；长途用旅行保湿盒。坐飞机随身携带，别托运；目的地干燥时提前 24 小时放保湿包。保湿包不是越多越好，按盒内容积配。',
      cite: '养护 · 旅行保湿',
      next: ['kb-humidity']
    },
    {
      id: 'kb-retrohale', topic: '回吸',
      keywords: ['回吸', 'retrohale', '鼻子', '鼻呼', '过鼻'],
      q: '回吸怎么练？',
      a: '先正常抽一口，含在口腔 1–2 秒；取 10%–20% 的烟气从鼻腔缓缓呼出，刺激太强就停。回吸能放大香料、花香与木质，但不是必须，也不是勇气测试。',
      cite: '品鉴 · 回吸 Retrohale',
      next: ['kb-tasting', 'kb-rhythm']
    },
    {
      id: 'kb-tasting', topic: '怎么描述味道',
      keywords: ['描述', '香气', '味道', '词', '品鉴', '怎么说'],
      q: '说不出味道怎么办？',
      a: '先用五个结构词：强度、酒体、余味、平衡、复杂度；再用七大类香气定位（木质、香料、烘焙、皮革泥土、坚果干果、花果、其他），每类只挑 1–2 个词。用“像……但更……”描述，比背形容词有用。',
      cite: '品鉴 · 品鉴的五个词 / 常见香气词表',
      next: ['kb-retrohale', 'kb-tasting2']
    },
    {
      id: 'kb-tasting2', topic: '三段',
      keywords: ['三段', '前段', '中段', '后段', '变化'],
      q: '为什么要分三段？',
      a: '前段通常最清亮（雪松、干草、奶油），中段打开（可可、咖啡、皮革、香料），后段强度与焦油上升（泥土、黑胡椒、苦）。分段记录能看出变化，也能判断什么时候该停。',
      cite: '品鉴 · 三段：前、中、后',
      next: ['kb-tasting', 'kb-finish']
    }
  ];

  const REFERENCE_CIGARS = [
    { id: 'ref-connecticut', name: '康涅狄格 shade 入门', origin: '多米尼加 / 厄瓜多尔', strength: 1, body: 2, flavors: ['奶油', '雪松', '坚果', '干草'], wrapper: 'Connecticut shade', vitola: 'Robusto', note: '清淡、柔顺，适合第一支；配水或淡咖啡。' },
    { id: 'ref-dominican', name: '多米尼加柔和', origin: '多米尼加', strength: 2, body: 2, flavors: ['雪松', '坚果', '蜂蜜', '香料'], wrapper: 'Claro / Colorado Claro', vitola: 'Corona', note: '奶油与坚果调，强度中等，日常友好。' },
    { id: 'ref-nicaragua', name: '尼加拉瓜 Estelí', origin: '尼加拉瓜', strength: 4, body: 4, flavors: ['黑胡椒', '可可', '湿土', '咖啡'], wrapper: 'Habano', vitola: 'Robusto', note: '辛香与可可，饱满；配陈年朗姆或黑咖啡。' },
    { id: 'ref-honduras', name: '洪都拉斯 Jamastran', origin: '洪都拉斯', strength: 4, body: 4, flavors: ['皮革', '泥土', '黑胡椒', '雪松'], wrapper: 'Habano', vitola: 'Toro', note: '直线型浓郁，土与皮革明显；配波本。' },
    { id: 'ref-cuba', name: '古巴 Vuelta Abajo', origin: '古巴', strength: 3, body: 3, flavors: ['雪松', '泥土', '干果', '可可'], wrapper: 'Colorado', vitola: 'Robusto', note: '圆润的雪松与矿物感；配干邑或水。' },
    { id: 'ref-maduro', name: '墨西哥 San Andrés Maduro', origin: '墨西哥 / 尼加拉瓜', strength: 3, body: 4, flavors: ['可可', '甜泥土', '黑果', '咖啡'], wrapper: 'San Andrés Maduro', vitola: 'Toro', note: '甜与厚度；配波特酒或世涛。' },
    { id: 'ref-cameroon', name: '喀麦隆茄衣', origin: '多米尼加 / 喀麦隆', strength: 2, body: 3, flavors: ['肉桂', '烤面包', '蜂蜜', '雪松'], wrapper: 'Cameroon', vitola: 'Churchill', note: '甜香料与烘焙；配红茶或干邑。' },
    { id: 'ref-lancero', name: '细长 Lancero', origin: '古巴 / 尼加拉瓜', strength: 3, body: 3, flavors: ['雪松', '花香', '矿物', '干草'], wrapper: 'Colorado', vitola: 'Lancero', note: '烟气集中，需慢抽；配气泡水。' }
  ];

  return {
    CONFIG: CONFIG,
    CARD_CATEGORIES: CARD_CATEGORIES,
    CARDS: CARDS,
    QUIZZES: QUIZZES,
    SKILL_BRANCHES: SKILL_BRANCHES,
    SKILL_NODES: SKILL_NODES,
    SKILL_BY_ID: SKILL_BY_ID,
    ACHIEVEMENTS: ACHIEVEMENTS,
    QUEST_TEMPLATES: QUEST_TEMPLATES,
    AROMA_GROUPS: AROMA_GROUPS,
    AROMA_SET: AROMA_SET,
    TIPS: TIPS,
    FOCUS_OPTIONS: FOCUS_OPTIONS,
    MENTOR_QUESTIONS: MENTOR_QUESTIONS,
    CURRICULUM: CURRICULUM,
    GUIDED_STAGES: GUIDED_STAGES,
    MENTOR_KB: MENTOR_KB,
    REFERENCE_CIGARS: REFERENCE_CIGARS
  };
});
