import Link from "next/link";

export default function NotFound() {
  return (
    <main className="standalone">
      <section className="panel">
        <p>404</p>
        <h1>页面不存在</h1>
        <p>你访问的页面不存在或已被移除。</p>
        <Link className="button" href="/post">
          返回首页
        </Link>
      </section>
    </main>
  );
}
