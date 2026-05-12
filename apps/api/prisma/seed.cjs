const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('admin123456', 12);

  await prisma.user.deleteMany({
    where: { username: 'admin' }
  });

  await prisma.user.create({
    data: {
      username: 'admin',
      passwordHash,
      displayName: 'Administrator',
      roleCode: 'admin',
      status: 'active'
    }
  });

  const prompts = [
    ['content_plan_v1', '内容策划提示词', 'content_plan'],
    ['xiaohongshu_copy_v1', '小红书文案提示词', 'xiaohongshu_copy'],
    ['douyin_script_v1', '抖音脚本提示词', 'douyin_script'],
    ['video_storyboard_v1', '短视频分镜提示词', 'video_storyboard'],
    ['image_prompt_v1', '图片提示词', 'image_prompt'],
    ['video_prompt_v1', '视频提示词', 'video_prompt'],
    ['content_review_v1', '内容复盘提示词', 'content_review'],
    ['account_intelligence_analysis_v1', '账号智能分析提示词', 'content_plan'],
    ['account_intelligence_plan_v1', '账号运营方案提示词', 'content_plan']
  ];

  for (const [code, name, taskType] of prompts) {
    await prisma.promptTemplate.deleteMany({
      where: { code }
    });

    await prisma.promptTemplate.create({
      data: {
        code,
        name,
        taskType,
        version: 'v1',
        systemPrompt: '你是一名中文品牌增长与账号智能分析助手。除非涉及平台专有名词或无法翻译的词汇，否则请尽量使用中文输出。',
        userPromptTemplate: '上下文：\n{{context}}\n\n用户需求：\n{{userPrompt}}',
        outputSchema: {
          type: 'object',
          additionalProperties: true
        },
        variables: ['context', 'userPrompt'],
        status: 'active'
      }
    });
  }

  await prisma.socialAccount.deleteMany({
    where: {
      project: {
        name: 'Demo Brand Project'
      }
    }
  });

  await prisma.brandProfile.deleteMany({
    where: {
      project: {
        name: 'Demo Brand Project'
      }
    }
  });

  await prisma.project.deleteMany({
    where: { name: 'Demo Brand Project' }
  });

  await prisma.project.create({
    data: {
      name: '演示品牌项目',
      industry: '美妆',
      description: '用于验证 Project、品牌画像、账号智能分析和账号链路的演示项目。',
      targetCustomer: '18-30 岁女性用户',
      mainProducts: '护肤套装、精华、面膜',
      brandKeywords: '专业、高端、轻奢',
      status: 'active',
      brandProfile: {
        create: {
          brandName: '演示美妆',
          brandStory: '聚焦年轻女性的日常护肤场景，强调成分、效果和高品质体验。',
          coreSellingPoints: '成分安心、上脸清爽、见效可感知',
          targetAudience: '追求效率与品质的年轻女性',
          priceRange: '中高端',
          conversionPath: '内容种草 -> 私信咨询 -> 门店成交',
          commonQuestions: '是否适合敏感肌？多久能看到效果？',
          competitorInfo: '同类品牌多强调低价促销，演示美妆更强调专业度和长期价值。',
          contentConstraints: '避免夸大功效，强调真实体验',
          toneStyle: '专业、克制、可信赖',
          visualStyle: '干净、明亮、轻奢感',
          extra: {
            note: '演示种子数据'
          }
        }
      },
      accounts: {
        create: [
          {
            platform: 'xiaohongshu',
            accountName: '演示美妆官方号',
            homepageUrl: 'https://www.xiaohongshu.com/',
            positioning: '品牌主账号',
            targetAudience: '18-30 岁女性用户',
            contentStyle: '图文种草',
            conversionGoal: '引导私信和店铺访问',
            followerCount: 12800,
            status: 'active'
          }
        ]
      }
    }
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
