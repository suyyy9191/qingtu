/* ============================================================
   青途 · demo seed data (fictional persona, real-world texture)
   ============================================================ */
window.KB = window.KB || {};
(function (KB) {
  'use strict';
  const U = KB.util;

  KB.seed = {
    build: function () {
      const tags = [];
      function addTag(name, parentId, color) {
        const id = 'tag-' + name;
        tags.push({ id: id, name: name, parentId: parentId || null, color: color || null });
        return id;
      }
      const T = function (name) { return 'tag-' + name; };
      const p1 = addTag('专业能力');
      ['机械设计', '结构优化', '机器人', '嵌入式', '3D打印', '软件工具'].forEach(function (n) { addTag(n, p1); });
      const p2 = addTag('通用能力');
      ['项目管理', '团队协作', '答辩展示', '英语能力', '领导力'].forEach(function (n) { addTag(n, p2); });
      const p3 = addTag('成长记录');
      ['科研训练', '论文写作', '志愿服务', '竞赛经历', '数据分析'].forEach(function (n) { addTag(n, p3); });

      let n = 0;
      function ev(cat, title, date, fields, extra) {
        n += 1;
        const e = {
          id: 'ev-' + String(n).padStart(2, '0'),
          categoryId: cat,
          title: title,
          date: date,
          fields: fields || {},
          summary: '',
          tags: [],
          links: [],
          attachments: [],
          abilities: [],
          favorite: false
        };
        if (extra) {
          if (extra.tags) e.tags = extra.tags.map(T);
          if (extra.summary) e.summary = extra.summary;
          if (extra.abilities) e.abilities = extra.abilities;
          if (extra.favorite) e.favorite = true;
        }
        events.push(e);
        return e;
      }

      const events = [];

      /* ---------------- 学业课程 ---------------- */
      ev('academic', '机械原理 · 92 分', '2024-01-10', {
        courseName: '机械原理', score: '92 / 4.2', credit: '4',
        knowledge: '掌握机构自由度计算、连杆机构运动分析与齿轮传动设计，能用图解法做速度与加速度分析。',
        relatedProject: '机械创新设计大赛（六足机器人腿部机构）'
      }, {
        tags: ['机械设计', '专业能力'], abilities: ['tech'], favorite: true,
        summary: '这门课第一次让我意识到，图纸上的每一条线都对应真实的运动约束。期末项目用四杆机构复现了雨刷运动轨迹，也成了后来竞赛机构设计的起点。'
      });
      ev('academic', '理论力学 · 89 分', '2024-06-20', {
        courseName: '理论力学', score: '89 / 4.0', credit: '4',
        knowledge: '静力学、运动学与动力学三大体系；能建立刚体平面运动微分方程并求解。',
        relatedProject: '周培源力学竞赛'
      }, { tags: ['机械设计', '专业能力'], abilities: ['tech'], summary: '为力学竞赛打下了底子。最大的收获不是公式，而是学会先画受力图、再谈计算。' });
      ev('academic', '材料力学 · 88 分', '2025-01-12', {
        courseName: '材料力学', score: '88 / 3.9', credit: '3.5',
        knowledge: '拉压、扭转、弯曲的内力与应力分析；强度、刚度、稳定性校核。',
        relatedProject: '六足机器人结构轻量化'
      }, { tags: ['结构优化', '专业能力'], abilities: ['tech', 'research'], summary: '第一次用 ANSYS 做简单的梁单元仿真，发现理论解和仿真结果的差异来自边界条件假设。' });
      ev('academic', '机械设计 · 94 分', '2025-06-18', {
        courseName: '机械设计', score: '94 / 4.5', credit: '4',
        knowledge: '齿轮、带链传动、轴系与轴承设计；能完成减速器完整课程设计。',
        relatedProject: '二级展开式减速器课程设计'
      }, { tags: ['机械设计', '结构优化'], abilities: ['tech'], favorite: true, summary: '课程设计做了两级展开式减速器，从选型、强度校核到装配图出图共 21 天。最终答辩被老师评价为“公差标得最完整的一份”。' });
      ev('academic', '控制工程基础 · 88 分', '2025-06-22', {
        courseName: '控制工程基础', score: '88 / 3.8', credit: '3',
        knowledge: '控制系统建模、时域与频域分析、PID 参数整定。',
        relatedProject: '仿生六足机器人运动控制'
      }, { tags: ['机器人', '嵌入式'], abilities: ['tech', 'research'], summary: '用 MATLAB 完成直流电机位置控制仿真，并在实验室真机上把超调从 18% 调到 6%。' });
      ev('academic', '数控技术 · 91 分', '2026-01-08', {
        courseName: '数控技术', score: '91 / 4.1', credit: '2.5',
        knowledge: '数控编程、插补原理与加工工艺；能独立编写零件加工程序。',
        relatedProject: '非标设备零件加工'
      }, { tags: ['机械设计', '3D打印'], abilities: ['tech'], summary: '把课上的 G 代码真正跑在机床上的那一刻，才对“设计可制造性”有了体感。' });

      /* ---------------- 学科竞赛 ---------------- */
      ev('competition', '新生机械创新设计竞赛 · 校级一等奖', '2023-11-15', {
        level: '校级一等奖', role: '组长 / 结构设计', organizer: '机械工程学院',
        teammates: '王雨（建模）、陈昊（工艺）',
        output: '“可伸缩书架”作品，从 42 组作品中进入前 6，获校级一等奖。'
      }, { tags: ['机械设计', '竞赛经历', '团队协作'], abilities: ['tech', 'organize'], summary: '大学第一场比赛。用 3 周时间从草图做到实物，第一次体会“能装配”比“好看”难得多。' });
      ev('competition', '先进成图技术与产品信息建模创新大赛 · 国家级二等奖', '2024-08-05', {
        level: '国家级二等奖', role: '建模手', organizer: '中国图学学会',
        teammates: '王雨、李明', output: '复杂装配体建模与工程图绘制，全国总决赛二等奖。'
      }, { tags: ['软件工具', '竞赛经历', '机械设计'], abilities: ['tech'], summary: '连续 40 天每天 3 小时刷建模题，SolidWorks 的快捷键肌肉记忆就是那段时间练出来的。' });
      ev('competition', '全国大学生数学建模竞赛 · 省级三等奖', '2024-09-22', {
        level: '省级三等奖', role: '建模与编程', organizer: '中国工业与应用数学学会',
        teammates: '周琳（论文）、刘洋（编程）',
        output: '72 小时完成《城市共享单车调度优化》，获省三等奖。'
      }, { tags: ['数据分析', '竞赛经历', '团队协作'], abilities: ['research', 'communicate'], summary: '第一次通宵建模。前一天还在纠结目标函数，最后靠简化模型 + 灵敏度分析把论文写完。' });
      ev('competition', '中国大学生工程实践与创新能力大赛 · 省级二等奖', '2024-11-24', {
        level: '省级二等奖', role: '结构设计', organizer: '教育部工程训练教学指导委员会',
        teammates: '李明（电控）、陈昊（工艺）',
        output: '智能物流搬运小车，完成 8 字循迹与物料抓取，省赛二等奖。'
      }, { tags: ['机械设计', '机器人', '竞赛经历'], abilities: ['tech', 'practice'], summary: '抓取机构改了 7 版。最后一次把夹爪从平行夹改成自适应三指，成功率从 62% 提到 95%。' });
      ev('competition', '全国周培源大学生力学竞赛 · 省级二等奖', '2025-05-18', {
        level: '省级二等奖', role: '个人赛', organizer: '中国力学学会',
        teammates: '—', output: '个人赛省级二等奖，校内排名第 3。'
      }, { tags: ['专业能力', '竞赛经历'], abilities: ['tech', 'research'], summary: '备赛两个月刷完两本习题集。比起奖项，更珍贵的是把理论力学真正用熟了。' });
      ev('competition', '全国大学生机械创新设计大赛 · 国家级二等奖', '2025-08-20', {
        level: '国家级二等奖', role: '队长 / 结构负责人', organizer: '教育部高等教育司',
        teammates: '李明（电控）、王雨（建模）、陈昊（工艺）',
        output: '仿生六足救援机器人“行者”，完成复杂地形通过、越障与物资投送；省赛一等奖、国赛二等奖，申请实用新型专利 1 项。'
      }, {
        tags: ['机械设计', '机器人', '团队协作', '竞赛经历'], abilities: ['tech', 'organize', 'communicate'], favorite: true,
        summary: '备赛 11 个月，改了 4 版腿部机构。最难忘的是国赛前夜舵机烧毁，我们在酒店用备用件重焊到凌晨 3 点。\n\n- 负责整机结构、腿部连杆与轻量化\n- 统筹 4 人分工与 3 次校内评审\n- 国赛答辩主讲，最终获国家级二等奖'
      });
      ev('competition', '“挑战杯”课外学术科技作品竞赛 · 校级特等奖', '2025-12-06', {
        level: '校级特等奖', role: '第一作者 / 答辩手', organizer: '校团委',
        teammates: '王雨、周琳', output: '基于大创成果的六足机器人系统，校级特等奖并推省赛。'
      }, { tags: ['机器人', '答辩展示', '竞赛经历'], abilities: ['research', 'communicate'], summary: '把一年半的科研工作压缩成 8 分钟答辩。学会了用一张图讲清楚“为什么是六足”。' });
      ev('competition', '“互联网+”大学生创新创业大赛 · 校级金奖', '2024-04-20', {
        level: '校级金奖', role: '技术负责人 / 商业计划书', organizer: '校创新创业学院',
        teammates: '周琳（CEO）、刘洋（运营）', output: '“智履”辅助行走器械项目，校级金奖。'
      }, { tags: ['项目管理', '竞赛经历'], abilities: ['organize', 'communicate'], summary: '第一次从用户需求而不是技术出发做方案，被评委问倒三次后重新做了 27 份用户访谈。' });
      ev('competition', '中国大学生工程实践与创新能力大赛 · 省级一等奖', '2026-10-18', {
        level: '省级一等奖', role: '队长', organizer: '教育部工程训练教学指导委员会',
        teammates: '李明（电控）、陈昊（工艺）', output: '智能物流机器人升级版，省赛一等奖，晋级国赛。'
      }, { tags: ['机器人', '竞赛经历', '项目管理'], abilities: ['tech', 'organize'], favorite: true, summary: '大四上带着两个学弟参赛。这一次我更多在做“教练”：定方案、把关节点、兜底调试。' });
      ev('competition', '“挑战杯”创业计划竞赛 · 校级金奖', '2026-11-08', {
        level: '校级金奖', role: '项目负责人', organizer: '校团委',
        teammates: '王雨、周琳、刘洋', output: '面向高校实验室的模块化机器人平台，校级金奖。'
      }, { tags: ['项目管理', '领导力', '竞赛经历'], abilities: ['organize', 'communicate'], summary: '把实验室里的技术积累整理成一份可以被听懂、被相信的商业计划。' });

      /* ---------------- 科研项目 ---------------- */
      ev('research', '省级大创：面向狭窄空间的仿生六足机器人设计', '2023-10-15', {
        level: '省级', role: '项目负责人', advisor: '赵志远 教授',
        period: '2023.10 – 2025.05', stage: '已结题',
        outcome: '结题评定优秀；发表中文核心论文 1 篇（录用）、授权实用新型专利 1 项；衍生 2 项竞赛作品。'
      }, {
        tags: ['科研训练', '机器人', '机械设计'], abilities: ['research', 'tech', 'organize'], favorite: true,
        summary: '从大一的“想试试”开始，持续 19 个月。第一次完整经历选题、申报、中期、结题的全流程，也第一次知道科研大部分时间是在解决“不成功”。'
      });
      ev('research', '实验室助研：仿生机器人运动控制', '2024-09-10', {
        level: '实验室课题', role: '核心成员', advisor: '赵志远 教授',
        period: '2024.09 – 至今', stage: '进行中',
        outcome: '负责步态规划与仿真平台搭建；完成 CPG 控制器参数整定，样机直行偏移降低 41%。'
      }, { tags: ['机器人', '科研训练', '嵌入式'], abilities: ['research', 'tech'], summary: '每周组会、每周复现一篇论文。最大的成长是学会把“现象”翻译成“可验证的问题”。' });
      ev('research', '论文《基于 CPG 的六足机器人步态规划与仿真》', '2026-03-20', {
        level: '其他', role: '第一作者', advisor: '赵志远 教授',
        period: '2025.09 – 2026.03', stage: '已发表',
        outcome: '《机械设计与制造》录用，2026 年第 8 期。'
      }, { tags: ['论文写作', '科研训练', '机器人'], abilities: ['research', 'communicate'], summary: '改了 6 稿，被拒 1 次。审稿意见最狠的一句是“贡献不清晰”，逼着我重新写了引言。' });
      ev('research', '实用新型专利：一种可折叠的六足机器人腿部机构', '2025-10-12', {
        level: '其他', role: '第一发明人', advisor: '赵志远 教授',
        period: '2024.11 – 2025.10', stage: '已授权',
        outcome: '专利号 ZL 2025 2 0XXXXXX.X，已授权。'
      }, { tags: ['机械设计', '科研训练', '结构优化'], abilities: ['tech', 'research'], summary: '把竞赛中“折叠收纳”的机构单独抽出来申请专利，第一次理解专利撰写里“权利要求”的分量。' });

      /* ---------------- 实习实践 ---------------- */
      ev('internship', '三一重工 · 结构设计实习生', '2025-07-01', {
        org: '三一重工股份有限公司', position: '结构设计实习生（泵送事业部）',
        period: '2025.07 – 2025.08', mentor: '张建国 工程师',
        duty: '参与泵车臂架支撑结构改型，完成 3 套支架方案建模与工程图；跟进样件试制与装配问题闭环。',
        result: '单套支架减重 8.6%，累计出图 46 张；提出 5 条装配可制造性改进建议，其中 3 条被采纳。'
      }, { tags: ['机械设计', '结构优化', '软件工具'], abilities: ['tech', 'practice'], favorite: true, summary: '第一次进真实产线。图纸上 0.5mm 的倒角，在装配现场可能就是装不进去。实习让我把“设计”从电脑里搬到了车间。' });
      ev('internship', '智能装备公司 · 机械设计实习生', '2026-07-06', {
        org: '苏州智行装备有限公司', position: '机械设计实习生',
        period: '2026.07 – 2026.09', mentor: '李工',
        duty: '独立负责 2 台非标自动化设备的机构设计、标准件选型与 BOM 整理；参与客户现场调试。',
        result: '完成 120 张工程图与 2 份 BOM；设备节拍由 12s/件优化至 9.5s/件。'
      }, { tags: ['机械设计', '项目管理', '软件工具'], abilities: ['tech', 'practice'], summary: '从接需求、选型、出图到现场调试，第一次独立走完一台设备的完整链路。也第一次被客户当面质疑，然后连夜改方案。' });
      ev('internship', '金工实习 · 优秀', '2024-07-08', {
        org: '校工程训练中心', position: '实习生', period: '2024.07（2 周）',
        duty: '车、铣、钳、焊、铸、3D 打印六个工种轮训，独立完成小锤与法兰件加工。',
        result: '综合评定优秀；车工件尺寸误差控制在 0.05mm 内。'
      }, { tags: ['3D打印', '机械设计'], abilities: ['practice'], summary: '手上磨出水泡的那两周，让我对“加工”有了敬畏。后来画图会下意识想：刀能不能进得去。' });
      ev('internship', '云南曲靖 · 乡村科学夏令营志愿者', '2024-08-12', {
        org: '校团委 · 乡村振兴实践团', position: '科学课主讲 / 后勤',
        period: '2024.08.12 – 2024.08.20', mentor: '带队教师 陈老师',
        duty: '为 120 名乡村小学生设计并讲授 6 节科学实验课；负责教具采购与安全预案。',
        result: '课程满意度 98%；团队获校级社会实践优秀团队。'
      }, { tags: ['志愿服务', '答辩展示'], abilities: ['communicate', 'practice'], summary: '有个孩子下课后追着问“齿轮为什么能改变方向”。那一刻觉得，把自己会的东西讲明白，也是一种能力。' });

      /* ---------------- 学生工作 ---------------- */
      ev('studentwork', '机械 2302 班 · 班长', '2023-09-15', {
        org: '机械工程学院 机械 2302 班', position: '班长',
        period: '2023.09 – 2025.06',
        duty: '统筹班级日常事务、学风建设与活动组织；建立班级资料共享库与学业帮扶小组。',
        impact: '班级获校“先进班集体”；四级一次通过率 92%；帮扶 4 名学业预警同学全部通过。'
      }, { tags: ['领导力', '团队协作', '项目管理'], abilities: ['organize', 'communicate'], summary: '当班长最大的收获不是“管人”，而是学会把一件麻烦事拆成每个人都能做的一小步。' });
      ev('studentwork', '院学生会科技部 · 干事 → 部长', '2024-09-20', {
        org: '机械工程学院学生会科技部', position: '部长（2025.06 起）',
        period: '2024.09 – 2025.09',
        duty: '负责学院科创活动策划与执行；搭建竞赛组队信息墙；统筹 6 场科创沙龙。',
        impact: '累计覆盖 500+ 人次；组队墙促成 23 支队伍；活动满意度 4.7/5。'
      }, { tags: ['领导力', '项目管理', '团队协作'], abilities: ['organize', 'communicate'], favorite: true, summary: '从写策划到搬桌子，什么都干。最骄傲的是把“竞赛组队”从熟人圈变成了一个公开匹配机制。' });
      ev('studentwork', '机器人协会 · 副会长', '2025-03-10', {
        org: '校机器人协会', position: '副会长（技术）',
        period: '2025.03 – 2026.06',
        duty: '负责技术培训体系与竞赛梯队建设；主讲 SolidWorks 与机构设计 4 期课程。',
        impact: '协会成员由 41 人增至 86 人；带队获省级以上奖项 6 项。'
      }, { tags: ['机器人', '领导力', '软件工具'], abilities: ['organize', 'communicate', 'tech'], summary: '把自己踩过的坑做成培训课件，比单纯拿奖更有成就感。' });
      ev('studentwork', '2025 级新生 · 朋辈导师', '2025-09-01', {
        org: '机械工程学院', position: '朋辈导师',
        period: '2025.09 – 2026.06',
        duty: '带教 12 名新生，提供学业规划、竞赛入门与心理支持。',
        impact: '12 名新生中 7 人进入实验室或竞赛团队。'
      }, { tags: ['领导力', '团队协作'], abilities: ['communicate', 'organize'], summary: '从被带的人变成带人的人。开始理解“经验”只有被传递出去才有价值。' });
      ev('studentwork', '校园开放日 · 实验室讲解志愿者', '2024-11-02', {
        org: '机械工程学院实验中心', position: '讲解志愿者',
        period: '2024.11.02', duty: '面向高中生与家长讲解机器人实验室，设计 15 分钟参观动线。',
        impact: '完成 4 场讲解，累计接待 160 余人。'
      }, { tags: ['志愿服务', '答辩展示'], abilities: ['communicate'], summary: '把复杂的机器人讲给完全不懂的人听，是对“是否真的理解”的最好检验。' });

      /* ---------------- 荣誉奖项 ---------------- */
      ev('honor', '国家励志奖学金', '2024-11-20', {
        level: '国家级', issuer: '教育部 / 学生工作部', scope: '专业前 5%，全院 12 人',
        proof: '证书编号 2024GJXXXX'
      }, { tags: ['专业能力'], abilities: ['tech'], favorite: true, summary: '第一次因为“成绩 + 综合表现”拿到国家级荣誉，也第一次真切感受到经济压力被缓解。' });
      ev('honor', '校一等奖学金', '2024-11-18', {
        level: '校级', issuer: '校学生工作部', scope: '专业前 3%', proof: '2023–2024 学年'
      }, { tags: ['专业能力'], abilities: ['tech'], summary: '大一学年绩点 3.82，专业排名 4/126。' });
      ev('honor', '校一等奖学金', '2025-11-18', {
        level: '校级', issuer: '校学生工作部', scope: '专业前 3%', proof: '2024–2025 学年'
      }, { tags: ['专业能力'], abilities: ['tech'], summary: '大二学年绩点 3.91，专业排名 2/126。' });
      ev('honor', '校三好学生', '2025-10-12', {
        level: '校级', issuer: '校学生工作部', scope: '综合评定', proof: '2024–2025 学年'
      }, { tags: ['专业能力', '领导力'], abilities: ['organize'], summary: '综合测评专业第 2，体育与志愿服务均达标。' });
      ev('honor', '校优秀学生干部', '2026-10-15', {
        level: '校级', issuer: '校团委', scope: '全校 30 人', proof: '2025–2026 学年'
      }, { tags: ['领导力'], abilities: ['organize', 'communicate'], summary: '因为科技部与协会的工作获评，算是给三年的学生工作一个句号。' });
      ev('honor', '优秀共青团员', '2024-05-04', {
        level: '院级', issuer: '机械工程学院团委', scope: '全院 20 人', proof: '2023–2024 学年'
      }, { tags: ['志愿服务'], abilities: ['communicate'], summary: '大一入学后第一批提交入党申请书，参与团日活动 12 次。' });
      ev('honor', '社会实践先进个人', '2025-12-20', {
        level: '校级', issuer: '校团委', scope: '全校 40 人', proof: '2025 年暑期社会实践'
      }, { tags: ['志愿服务'], abilities: ['practice'], summary: '云南支教与后续长期线上陪伴项目的延续认可。' });

      /* ---------------- 技能证书 ---------------- */
      ev('skill', 'CET-4 · 603 分', '2023-12-15', {
        issuer: '教育部教育考试院', level: '603 分', validUntil: '长期有效', proof: '纸质成绩单'
      }, { tags: ['英语能力'], abilities: ['communicate'], summary: '大一上一次性通过，听力 218、阅读 221。' });
      ev('skill', 'CET-6 · 542 分', '2024-06-14', {
        issuer: '教育部教育考试院', level: '542 分', validUntil: '长期有效', proof: '纸质成绩单'
      }, { tags: ['英语能力'], abilities: ['communicate'], summary: '大一下通过，够用了，但离“能读英文文献”还有距离，后面靠读论文补。' });
      ev('skill', 'SolidWorks CSWP 认证', '2024-09-25', {
        issuer: 'Dassault Systèmes', level: 'CSWP', validUntil: '长期有效', proof: '认证 ID：XXXXXX'
      }, { tags: ['软件工具', '机械设计'], abilities: ['tech'], favorite: true, summary: '系统刷完零件、装配、工程图三部分，建模速度提升明显，也为竞赛出图打了底。' });
      ev('skill', 'AutoCAD 中级绘图员', '2025-01-10', {
        issuer: '中国图学学会', level: '中级', validUntil: '长期有效', proof: '证书编号 CADXXXX'
      }, { tags: ['软件工具'], abilities: ['tech'], summary: '主要练二维工程图的规范与图层管理。' });
      ev('skill', '普通话水平测试 · 二级甲等', '2025-04-20', {
        issuer: '国家语言文字工作委员会', level: '二级甲等（89.6）', validUntil: '长期有效', proof: '证书编号 PSCXXXX'
      }, { tags: ['答辩展示'], abilities: ['communicate'], summary: '为教师资格证与答辩做准备。' });
      ev('skill', '全国计算机等级考试二级 · C 语言', '2025-09-28', {
        issuer: '教育部教育考试院', level: '二级', validUntil: '长期有效', proof: '证书编号 NCREXXXX'
      }, { tags: ['软件工具', '数据分析'], abilities: ['tech'], summary: '为了做数据处理和嵌入式入门补的编程基础。' });

      /* ---------------- 生活成长 ---------------- */
      ev('life', '第一次半程马拉松 · 1:56:32', '2025-04-12', {
        kind: '运动', place: '太湖马拉松（半程）',
        gains: '从 3 公里都喘到完成 21.0975 公里，用了 14 周。跑步教会我的事：进步来自那些没人看见的早晨。'
      }, { tags: ['领导力'], abilities: ['practice'], favorite: true, summary: '冲过终点时没有想象中激动，只有一种很安静的确定感：原来我真的可以。' });
      ev('life', '一年读完 18 本书', '2026-01-20', {
        kind: '阅读', place: '宿舍 / 图书馆',
        gains: '从工具书转向人物传记与工程史。《精益创业》《创新者的窘境》《钱学森传》影响最大，开始用系统视角看问题。'
      }, { tags: ['论文写作'], abilities: ['communicate'], summary: '把读书笔记搬进了这套知识库，才发现“读过”和“留下”是两件事。' });
      ev('life', '青海湖骑行 360 公里', '2025-08-15', {
        kind: '旅行', place: '青海湖环湖',
        gains: '4 天 360 公里，最高海拔 3300 米。第一次在暴雨里骑完最后 40 公里，也第一次看见银河。'
      }, { tags: ['志愿服务'], abilities: ['practice'], summary: '身体在地狱，眼睛在天堂。回来之后，实验室的通宵好像也没那么难熬了。' });
      ev('life', '校园摄影集《齿轮与光》', '2026-05-20', {
        kind: '兴趣', place: '校园 / 工程训练中心',
        gains: '用一年时间拍了 2000 多张照片，选出 36 张做了一本小册子。开始有意识地观察光、结构与人的关系。'
      }, { tags: ['答辩展示'], abilities: ['communicate'], summary: '摄影让我重新看了一遍自己的专业：齿轮、机床、焊缝，其实都很美。' });

      /* ---------------- links ---------------- */
      const byId = {};
      events.forEach(function (e) { byId[e.id] = e; });
      const idOf = function (index) { return 'ev-' + String(index).padStart(2, '0'); };
      // indexes follow creation order above
      const LINK_PAIRS = [
        [1, 12, '课程支撑'], [1, 17, '项目起点'],
        [2, 11, '备赛基础'],
        [3, 12, '结构校核'], [3, 17, '轻量化依据'],
        [4, 12, '设计方法'], [4, 21, '设计实践'],
        [5, 18, '控制基础'],
        [6, 22, '加工实践'],
        [7, 8, '同一团队'],
        [8, 39, '技能应用'],
        [9, 42, '编程基础'],
        [10, 12, '同一团队'], [10, 39, '技能应用'],
        [11, 3, '力学基础'],
        [12, 39, '技能应用'], [12, 17, '项目同源'], [12, 18, '项目同源'], [12, 19, '成果转化'],
        [13, 17, '成果转化'], [13, 20, '专利支撑'],
        [14, 17, '项目关联'],
        [15, 10, '同一赛事'], [15, 27, '竞赛梯队'], [15, 39, '技能应用'],
        [16, 17, '技术来源'], [16, 27, '团队协同'],
        [17, 18, '项目延续'], [17, 19, '成果产出'], [17, 20, '专利成果'],
        [18, 19, '数据支撑'],
        [19, 44, '阅读积累'],
        [21, 39, '工具应用'],
        [22, 21, '实习延续'],
        [24, 36, '实践成果'], [24, 29, '志愿协同'],
        [25, 28, '带教关系'], [25, 35, '组织表现'],
        [26, 27, '组织协同'], [26, 33, '综合表现'], [26, 34, '工作成果'],
        [27, 34, '工作成果'],
        [30, 17, '综合表现'],
        [31, 12, '综合评定'],
        [37, 38, '英语进阶'],
        [43, 45, '自我突破']
      ];
      LINK_PAIRS.forEach(function (pair) {
        const a = byId[idOf(pair[0])], b = byId[idOf(pair[1])];
        if (!a || !b) return;
        if (!a.links.some(function (l) { return l.targetId === b.id; })) a.links.push({ targetId: b.id, relation: pair[2] });
        if (!b.links.some(function (l) { return l.targetId === a.id; })) b.links.push({ targetId: a.id, relation: pair[2] });
      });

      events.sort(U.byDateDesc);

      const goals = [
        { id: 'goal-1', title: '完成毕业设计开题', term: 7, categoryId: '', tagId: '', keyword: '', levelMin: '', target: 1, manualValue: 1, mode: 'manual', note: '10 月底完成开题报告与答辩', createdAt: '2026-09-05T09:00:00.000Z' },
        { id: 'goal-2', title: '秋招拿到 1 个研发岗 offer', term: 7, categoryId: '', tagId: '', keyword: '', levelMin: '', target: 1, manualValue: 0, mode: 'manual', note: '目标：机械结构设计 / 机器人方向', createdAt: '2026-09-05T09:00:00.000Z' },
        { id: 'goal-3', title: '本学期参加 2 项学科竞赛', term: 7, categoryId: 'competition', tagId: '', keyword: '', levelMin: '', target: 2, manualValue: 0, mode: 'auto', note: '以赛代练，保持手感', createdAt: '2026-09-06T09:00:00.000Z' },
        { id: 'goal-4', title: '发表论文或专利 2 项', term: 0, categoryId: '', tagId: '', keyword: '', levelMin: '', target: 2, manualValue: 2, mode: 'manual', note: '论文 1 篇 + 专利 1 项', createdAt: '2025-09-01T09:00:00.000Z' },
        { id: 'goal-5', title: '通过英语六级（≥500）', term: 0, categoryId: 'skill', tagId: '', keyword: 'CET-6', levelMin: '', target: 1, manualValue: 0, mode: 'auto', note: '大二下完成', createdAt: '2024-02-20T09:00:00.000Z' }
      ];

      return {
        version: 1,
        profile: {
          name: '林知远',
          school: '江南理工大学',
          major: '机械设计制造及其自动化',
          degree: '本科',
          enrollYear: 2023,
          gradYear: 2027,
          bio: '把每一次经历，变成看得见的成长。',
          email: ''
        },
        categories: JSON.parse(JSON.stringify(KB.store.CATEGORY_SEED)),
        events: events,
        tags: tags,
        goals: goals,
        settings: {
          theme: 'auto',
          ai: { enabled: false, baseURL: 'https://api.deepseek.com/v1', model: 'deepseek-chat', key: '', temperature: .5 },
          ocr: { enabled: false, lang: 'chi_sim' },
          view: { events: 'list', viz: 'fishbone' }
        },
        meta: { demo: true, seededAt: U.nowISO() }
      };
    }
  };
})(window.KB);
