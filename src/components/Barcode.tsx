function fnv1a(input: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < input.length; index += 1) {
    hash ^= input.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

function widths(value: string, count: number): number[] {
  let state = fnv1a(value) || 1;
  const bars: number[] = [];
  for (let index = 0; index < count; index += 1) {
    state = Math.imul(state ^ (state >>> 13), 0x01000193) >>> 0;
    bars.push((state % 3) + 1);
  }
  return bars;
}

export function Barcode({ value, className = "" }: { value: string; className?: string }) {
  const bars = widths(value, 52);

  return (
    <div className={className}>
      <div className="flex h-8 items-stretch gap-[2px]" aria-hidden="true">
        {bars.map((width, index) => (
          <span
            key={index}
            className="bg-ink"
            style={{
              width: `${width}px`,
              height: index % 4 === 0 ? "100%" : index % 3 === 0 ? "78%" : "94%",
            }}
          />
        ))}
      </div>
      <p className="mono mt-1.5 text-[11px] tracking-[0.18em] text-carbon">{value}</p>
    </div>
  );
}
