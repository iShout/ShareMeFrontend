import PostCreateForm from './post-create-form'

// 登录守卫会在身份未确认时跳过此页面，显式退出该页的即时导航校验。
export const instant = false

export default function PostCreatePage() {
  return <PostCreateForm />
}
