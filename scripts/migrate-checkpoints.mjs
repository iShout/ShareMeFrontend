import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres'

const url = process.env.AGENT_POSTGRES_URL
if (!url) throw new Error('缺少 AGENT_POSTGRES_URL')

const saver = PostgresSaver.fromConnString(url)
try {
  await saver.setup()
  console.log('checkpoint 表迁移完成')
} finally {
  await saver.end()
}