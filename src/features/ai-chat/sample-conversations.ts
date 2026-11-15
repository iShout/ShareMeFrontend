import type { QueryPost } from './components/Query'

type SampleTurn = {
  query: string
  posts?: QueryPost[]
  reply: string
}

export const sampleConversations = [
  { id: '1', title: '如何挑选人少景美的小众旅行地' },
  { id: '2', title: '多轮对话测试场景标题' },
]

const illustrationPost: QueryPost = {
  postId: 1,
  image: '/preview-placeholder2.jpg',
  title: '林间角色插画记录',
  userId: 1,
  username: 'sketchbook',
  nickname: '山间画室',
  avatar: '',
}

const catPost: QueryPost = {
  postId: 2,
  image: '/preview-placeholder.jpg',
  title: '被窝里的猫',
  userId: 2,
  username: 'catnotes',
  nickname: '毛球日记',
  avatar: '',
}

export const sampleTurns: Partial<Record<string, SampleTurn[]>> = {
  '1': [
    {
      query: '想找人少景美的地方，怎么挑目的地？',
      reply: `先挑一个交通方便的城市，再把主要行程安排到周边的县城或村镇。

### 从地图上找候选地

- 沿着湖泊、河谷或山脉看周边村镇，找出车程和住宿都合适的地方。
- 搜索近期游记，看看周末的客流、交通和步道开放情况。
- 尽量安排在工作日出发，给天气变化留出半天余量。`,
    },
    {
      query: '如果只有一个周末，怎么取舍？',
      reply: '优先考虑 **单程两三小时内** 的目的地。周六安排一条主线，周日上午留给附近的市集或短步道，下午返程。',
    },
  ],
  '2': [
    {
      query: '这篇笔记主要讲了什么？',
      posts: [illustrationPost],
      reply: '这篇笔记展示了一张林间角色插画。画面以偏冷的树林为背景，用暖橙色的服装细节突出角色。',
    },
    {
      query: '这两篇的画面重点有什么区别？',
      posts: [illustrationPost, catPost],
      reply: `两篇都把注意力放在角色脸部，但手法不同。

| 笔记 | 画面重点 |
| --- | --- |
| 林间角色插画记录 | 用冷暖色对比突出角色和服装 |
| 被窝里的猫 | 用浅景深和暖光把视线集中到猫的眼睛 |`,
    },
  ],
}
