/** 연력 칸처럼 좁은 곳에 쓰는 약칭. 목록에 없으면 앞 3글자. */
export function makeShortName(name: string): string {
  if (name.startsWith('대체공휴일')) return '대체';
  if (name.endsWith('연휴')) return '연휴';
  const map: Record<string, string> = {
    부처님오신날: '부처님',
    어린이날: '어린이',
    전국동시지방선거일: '선거',
    밸런타인데이: '밸런',
    정월대보름: '대보름',
  };
  if (map[name]) return map[name];
  if (name.includes('선거')) return '선거';
  return name.length > 3 ? name.slice(0, 3) : name;
}
