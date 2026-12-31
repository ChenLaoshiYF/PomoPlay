// Pairs share a last but have independent uppers, soles and fastenings.
export const shoeNames = [
  '奶油小脚',
  '海盐帆布鞋',
  '小红运动鞋',
  '薄荷雨靴',
  '咖啡乐福鞋',
  '蓝莓轮滑鞋',
  '新春虎头鞋',
  '樱花芭蕾鞋',
  '中秋兔兔拖',
  '圣诞雪地靴',
]
export function shoePair(index) {
  if (!index) return '<path d="M-24 55q-23 0 -17 9h22m45 -9q19 -1 20 9H20" fill="#fff7e5" stroke-width="4"/>'
  const [fill, detail, sole] =
    [
      [],
      ['#6caecc', '#e4f7fe', '#ffedcf'],
      ['#e85640', '#ffeaae', '#fff5dc'],
      ['#4aab8b', '#fff493', '#34745c'],
      ['#875237', '#edc56e', '#542f26'],
      ['#9172c4', '#fbb5d4', '#503868'],
      ['#ec6738', '#fdcf57', '#a84525'],
      ['#f49ab2', '#fff5fa', '#cb6889'],
      ['#fff9e7', '#ef9ea1', '#d99392'],
      ['#d64634', '#f8e8c2', '#7c3626'],
    ][index] || []
  if (!fill) return shoePair(0)
  const shoe = `<path d="M-7 12Q-9 3 -8 ${[3, 9].includes(index) ? -8 : 1}L6 ${[3, 9].includes(index) ? -8 : 1}L7 4Q22 4 22 13L-7 14Z" fill="${fill}"/>
 <path d="M-8 11H22Q24 15 20 16H-6Z" fill="${sole}"/>
 ${index === 1 ? '<path d="M11 10Q11 4 17 5Q23 6 22 11" fill="#fff4df"/><path d="M2 4l-1 3m5 -3l-1 4" fill="none" stroke="#fff"/>' : ''}
 ${index === 2 ? '<path d="M-5 7Q1 10 13 5L0 6" fill="#fd9" stroke="#fff1cf"/><path d="M2 3l4 2m0 -1l3 2" stroke="#6e392f"/>' : ''}
 ${[3, 9].includes(index) ? `<rect x="-10" y="-9" width="18" height="7" rx="3" fill="${detail}"/>` : ''}
 ${index === 3 ? '<circle cx="-2" cy="4" r="2.6" fill="#ffdb5c"/>' : ''}
 ${index === 4 ? '<rect x="1" y="2" width="10" height="5" rx="1" fill="#edbc69"/>' : ''}
 ${index === 5 ? '<circle cx="-3" cy="18" r="4" fill="#cf96eb"/><circle cx="16" cy="18" r="4" fill="#cf96eb"/><path d="M-3 8L6 3L2 8L11 6" stroke="#ffd965" fill="none"/>' : ''}
 ${index === 6 ? '<circle cx="7" cy="0" r="4" fill="#ffb534"/><circle cx="19" cy="0" r="4" fill="#ffb534"/><rect x="3" y="-2" width="20" height="14" rx="6" fill="#ffb534"/><path d="M10 0h6m-3 0v3m-3 0h6M7 5v1m11 -1v1m-7 2h3" stroke="#58311d" fill="none"/>' : ''}
 ${index === 7 ? '<path d="M-4 -6L5 4M4 -6L-3 4" stroke="#de6d90" stroke-width="2"/><path d="M6 2q-8 -7 -9 -2q-1 5 9 2q6 -8 9 -3q1 4 -9 3" fill="#ffe3ed"/>' : ''}
 ${index === 8 ? '<path d="M6 7Q4 3 9 2Q3 -9 7 -9Q10 -10 12 1Q16 -12 19 -8Q21 -7 16 2Q24 5 20 10H7Z" fill="#fffff7"/><path d="M11 6v1m6 -1v1" stroke="#372820"/><circle cx="14" cy="8" r="1.2" fill="#eb8e99" stroke="none"/>' : ''}
 ${index === 9 ? '<path d="M-5 2L2 8M2 2L-5 8M-2 0V10" stroke="#ffefd6" stroke-width="1.4"/>' : ''}`
  return `<g stroke-width="1.7"><g transform="translate(23 49)">${shoe}</g><g transform="translate(-23 49) scale(-1 1)">${shoe}</g></g>`
}
