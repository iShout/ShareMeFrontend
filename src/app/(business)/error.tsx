"use client";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="panel">
      <h1>页面加载失败</h1>
      <p>请稍后重试。</p>
      <button onClick={reset}>重新加载</button>
    </section>
  );
}
