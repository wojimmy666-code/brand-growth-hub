import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash('admin123456', 12);

  await prisma.user.upsert({
    where: { username: 'admin' },
    update: {
      passwordHash,
      displayName: '管理员',
      roleCode: 'admin',
      status: 'active'
    },
    create: {
      username: 'admin',
      passwordHash,
      displayName: '管理员',
      roleCode: 'admin',
      status: 'active'
    }
  });

  const prompts = [
    ['content_plan_v1', '内容策划 Prompt', 'content_plan'],
    ['xiaohongshu_copy_v1', '小红书文案 Prompt', 'xiaohongshu_copy'],
    ['douyin_script_v1', '抖音脚本 Prompt', 'douyin_script'],
    ['video_storyboard_v1', '短视频分镜 Prompt', 'video_storyboard'],
    ['image_prompt_v1', '图片提示词 Prompt', 'image_prompt'],
    ['video_prompt_v1', '视频提示词 Prompt', 'video_prompt'],
    ['content_review_v1', '内容复盘 Prompt', 'content_review']
  ] as const;

  for (const [code, name, taskType] of prompts) {
    await prisma.promptTemplate.upsert({
      where: { code },
      update: {
        name,
        taskType,
        status: 'active'
      },
      create: {
        code,
        name,
        taskType,
        version: 'v1',
        systemPrompt: '你是一个专业的 AI 品牌增长和内容运营助手。',
        userPromptTemplate: '请基于以下上下文完成任务：{{context}}\n\n用户要求：{{userPrompt}}',
        outputSchema: {
          type: 'object',
          additionalProperties: true
        },
        variables: ['context', 'userPrompt'],
        status: 'active'
      }
    });
  }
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
