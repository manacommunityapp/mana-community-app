export function Notice({ text }: { text: string }) {
  return text ? <div role="status" className="rounded-lg bg-blue-50 px-3 py-2 text-xs text-blue-900">{text}</div> : null;
}
