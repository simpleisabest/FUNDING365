import Link from "next/link";

/**
 * 회색 해시태그 칩.
 * 글 하단에 5~8개를 둔다. 링크는 홈의 검색으로 보내, 칩을 눌렀을 때 관련 공고가 뜨게 한다.
 */
export function HashtagChips({ tags }: { tags: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2" aria-label="글 해시태그">
      {tags.map((tag) => (
        <li key={tag}>
          <Link
            href={`/?q=${encodeURIComponent(tag)}#programs`}
            className="inline-flex h-8 items-center rounded-full bg-surface-2 px-3 text-[12.5px] font-semibold text-muted transition-colors hover:bg-surface-3 hover:text-fg"
          >
            #{tag}
          </Link>
        </li>
      ))}
    </ul>
  );
}
