import { PostgresSaver } from '@langchain/langgraph-checkpoint-postgres'

const url = process.env.AGENT_POSTGRES_URL
if (!url) throw new Error('缺少 AGENT_POSTGRES_URL')

export const agentCheckpointer = PostgresSaver.fromConnString(url)
