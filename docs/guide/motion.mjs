import { readFileSync } from 'node:fs'

const recipes = [
  ['press', 'ReanimatedPressFeedback · ReanimatedSkeleton',
    'The button keeps its touch target as its contents scale. While loading, the placeholder covers the content without unmounting it.',
    'При уменьшении кнопки сохраняется область нажатия. Во время загрузки заглушка закрывает содержимое, сохраняя его состояние.',
    'Beim Skalieren bleibt die Druckfläche erhalten. Während des Ladens bleibt der Inhalt hinter dem Platzhalter montiert.'],
  ['hold', 'useReanimatedHold',
    'Pass motion to HoldToConfirm and read progress on the UI thread. Releasing early resets the bar. The confirm action is also available to screen readers.',
    'Передайте motion в HoldToConfirm и читайте progress на UI-потоке. Раннее отпускание сбрасывает индикатор. Подтверждение также доступно через экранный диктор.',
    'Übergib motion an HoldToConfirm und lies progress im UI-Thread. Frühes Loslassen setzt den Balken zurück. Die Aktion ist auch für Screenreader verfügbar.'],
  ['tabs', 'ReanimatedTabIndicator',
    'Place the indicator inside TabList. It measures the selected tab, so the underline follows both the position and width of the label.',
    'Поместите индикатор внутрь TabList. Линия под активной вкладкой следует за её положением и шириной.',
    'Platziere den Indikator in TabList. Die Linie folgt der Position und Breite des ausgewählten Reiters.'],
  ['scroll', 'useReanimatedScrollProgress · ReanimatedParallax',
    'Apply all scrollProps to the same animated scroll view. The hook calculates a fraction between zero and one from the content size and viewport.',
    'Передайте все scrollProps одному Animated.ScrollView. Хук вычисляет долю прокрутки от нуля до единицы по размерам содержимого и окна.',
    'Gib alle scrollProps an dieselbe animierte Scroll-Ansicht weiter. Anhand der Inhaltsgröße und des sichtbaren Bereichs ermittelt der Hook den Fortschritt von null bis eins.'],
  ['header', 'ReanimatedCollapsibleHeader',
    'The persistent area is part of the full header height. Align controls to the bottom to keep them in view.',
    'Постоянная часть входит в общую высоту заголовка. Прикрепляйте кнопки к нижнему краю, чтобы они оставались на экране.',
    'Der feste Bereich gehört zur Gesamthöhe der Kopfzeile. Am unteren Rand bleiben die Bedienelemente beim Scrollen sichtbar.'],
  ['carousel', 'useReanimatedCarousel',
    'Connect both animation and scrollRef. The shared progress is a fractional slide index. During the first transition it runs from 0 to 1, during the second from 1 to 2.',
    'Подключите animation и scrollRef. Прогресс — дробный индекс слайда. При первом переходе он растёт от 0 до 1, при втором — от 1 до 2.',
    'Verbinde animation und scrollRef. Der Fortschritt ist ein gleitender Seitenindex. Beim ersten Übergang wächst er von 0 auf 1, beim zweiten von 1 auf 2.'],
]

export function motionExamples({ t, fence }) {
  return recipes.flatMap(([file, title, ...descriptions]) => [
    '## ' + title, t(...descriptions),
    fence('tsx', readFileSync(new URL('../src/motion/' + file + '.tsx', import.meta.url), 'utf8')),
  ])
}
