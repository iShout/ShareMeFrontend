const PALETTES = [
  'bg-[#c9f2ef] text-[#263e43]',
  'bg-[#f8e7b7] text-[#513e24]',
  'bg-[#e8e1fa] text-[#44365e]',
  'bg-[#f8ded8] text-[#623d38]',
  'bg-[#dceccf] text-[#354a2f]',
]

export default function TextPreview({ title }: { title: string }) {
  const text = title.trim()
  // 按标题分配配色，让同一标题在列表和详情中保持一致。
  let hash = 0
  for (let index = 0; index < text.length; index += 1) {
    hash = (Math.imul(hash, 31) + text.charCodeAt(index)) >>> 0
  }
  const palette = PALETTES[hash % PALETTES.length]

  return (
    <div
      className={`relative grid size-full place-items-center overflow-hidden px-[10%] text-center [container-type:size] ${palette}`}
    >
      <span
        aria-hidden="true"
        className="absolute top-[8%] left-[10%] font-serif text-[clamp(2rem,15cqw,7rem)] leading-none opacity-25"
      >
        “
      </span>
      <p className="m-0 line-clamp-5 min-w-0 text-[clamp(1rem,min(11cqw,7cqh),3.5rem)] leading-tight font-bold text-balance [overflow-wrap:anywhere]">
        {text}
      </p>
    </div>
  )
}
