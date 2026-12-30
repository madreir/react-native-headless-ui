import { readFileSync } from 'node:fs'

export const registry = JSON.parse(readFileSync(new URL('../../packages/mcp/registry.json', import.meta.url), 'utf8'))
export const base = '/react-native-headless-ui'
export const repository = 'https://github.com/madreir/react-native-headless-ui'
export const guides = [
  ['', 'Getting started', 'Начало работы', 'Erste Schritte'],
  ['components', 'Component index', 'Все компоненты', 'Alle Komponenten'],
  ['parts', 'Styling and slots', 'Стили и замена частей', 'Stile und eigene Ansichten'],
  ['motion', 'Reanimated', 'Reanimated', 'Reanimated'],
  ['accessibility', 'Accessibility', 'Доступность', 'Barrierefreiheit'],
  ['mcp', 'MCP and agents', 'MCP и агенты', 'MCP und Agenten'],
  ['migration', 'Upgrade from v1', 'Переход с v1', 'Upgrade von v1'],
]
export const groups = [
  ['Inputs', 'Inputs and forms', 'Ввод и формы', 'Eingaben und Formulare'],
  ['Choices', 'Selection', 'Выбор', 'Auswahl'],
  ['Dates', 'Dates and time', 'Дата и время', 'Datum und Uhrzeit'],
  ['Overlays', 'Overlays', 'Панели и окна', 'Dialoge und Ebenen'],
  ['Navigation', 'Navigation', 'Навигация', 'Navigation'],
  ['Data', 'Data and feedback', 'Данные и статусы', 'Daten und Status'],
  ['Gestures', 'Gestures', 'Жесты', 'Gesten'],
  ['Motion', 'Motion and integrations', 'Анимация и интеграции', 'Animation und Integration'],
]
export const slug = (id) => 'components/' + id.replaceAll('/', '-')
