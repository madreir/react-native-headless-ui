import { readFileSync } from 'node:fs'
import { motionExamples } from './motion.mjs'

const ratingPart = readFileSync(new URL('../src/rating-part.tsx', import.meta.url), 'utf8')

export function buildGuide(id, ctx) {
  const { t, code, fence, link, url, guideLink, component, ref, sourceAt, release, base, registry } = ctx
  const heading = (...text) => '## ' + t(...text)
  const version = registry.version
  const pkg = 'react-native-headless-ui'
  const installFromGitHub = (suffix = '') => fence('sh',
    'npm install ' + release.replace('/releases/tag/', '/releases/download/') + '/' + pkg + suffix + '-' + version + '.tgz')
  const demo = link(t('Run the mobile app', 'Запустить мобильное демо', 'Mobile App starten'), sourceAt + 'example/README.md')
  const example = (key) => fence('tsx', ref(key).example)
  const learn = (...ids) => ids.map(guideLink).join(' · ')
  const page = (description, ...content) => ({ description, content: [description, ...content] })
  if (id === '') {
    const card = (slug, title, description) => '<LinkCard title="' + title + '" description="' + description + '" href="' + url(slug) + '" />'
    const description = t(
      'Build iOS and Android screens with 64 unstyled React Native component families. Your app supplies the visuals. The library manages interaction, state and accessibility.',
      'Соберите экран для iOS и Android из 64 семейств компонентов React Native. Библиотека отвечает за состояние, события и доступность. Внешний вид задаёте вы.',
      'Erstelle Oberflächen für iOS und Android mit 64 ungestylten React-Native-Komponentenfamilien. Deine App bestimmt das Aussehen. Die Bibliothek verwaltet Interaktion, Zustand und Barrierefreiheit.')
    return { description, content: [
      "import { CardGrid, LinkCard } from '@astrojs/starlight/components'",
      description,
      heading('Install the release candidate', 'Установка релиз-кандидата', 'Release Candidate installieren'),
      t('Use **React 19 and React Native 0.79+**. Run this command in your app directory to install the core package from ',
        'Нужны **React 19 и React Native 0.79+**. Выполните команду в каталоге приложения, чтобы установить ядро из ',
        'Verwende **React 19 und React Native ab 0.79**. Installiere das Hauptpaket im App-Verzeichnis direkt von ') + link('GitHub Releases', release) + '.',
      installFromGitHub(),
      t('After this version appears in the npm registry, you can install it by exact version. An unversioned install may resolve to v1.', 'После появления кандидата в npm его можно установить по точной версии. Без указания версии npm может установить v1.', 'Sobald diese Version im npm-Register vorliegt, kannst du sie mit der genauen Versionsnummer installieren. Ohne Versionsangabe kann npm v1 installieren.'),
      fence('sh', 'npm install ' + pkg + '@' + version),
      heading('Add a switch', 'Первый переключатель', 'Erster Schalter'),
      t('Import one subpath per feature. The app owns the value and accepts each change with ', 'Импортируйте каждый модуль по отдельному пути. Приложение хранит значение и принимает изменение через ', 'Importiere jede Funktion über ihren eigenen Pfad. Die App verwaltet den Wert und bestätigt Änderungen über ') + code('onCheckedChange') + '.',
      example('switch'),
      '**' + component('switch', t('Explore Switch and useSwitch →', 'Перейти к Switch и useSwitch →', 'Switch und useSwitch ansehen →')) + '**',
      heading('Choose a starting point', 'С чего продолжить', 'Nächste Schritte'),
      '<CardGrid>\n' + [
        card('components', t('All components', 'Все компоненты', 'Alle Komponenten'), t('Find imports, props and tested TSX examples.', 'Импорты, типы и проверенные примеры TSX.', 'Importe, Typen und geprüfte TSX-Beispiele.')),
        card('parts', t('Own the layout', 'Своя разметка', 'Eigene Ansichten'), t('Style a part or replace a native control.', 'Задайте стили частей или замените нативный элемент.', 'Gestalte Teile oder ersetze native Elemente.')),
        card('motion', 'Reanimated', t('Connect gestures and shared values.', 'Свяжите жесты с анимацией на UI-потоке.', 'Verbinde Gesten mit Shared Values.')),
        card('mcp', t('Local MCP server', 'Локальный сервер MCP', 'Lokaler MCP-Server'), t('Look up a recipe in your editor.', 'Получайте код прямо в редакторе.', 'Rufe Beispiele im Editor ab.')),
      ].join('\n') + '\n</CardGrid>',
      heading('Try the demos', 'Посмотреть в работе', 'Beispiele ausprobieren'),
      [link(t('Web playground', 'Демо в браузере', 'Web-Demo'), base + '/playground/#examples'), demo, guideLink('migration'), link('llms.txt', base + '/llms.txt')].join(' · '),
    ] }
  }
  if (id === 'parts') return page(
    t('Start with a style prop for a single instance. Use Parts to style the same named elements across a screen, or a hook to draw the entire control yourself.',
      'Для одного экземпляра достаточно свойства style. Parts задаёт оформление одноимённых элементов на экране. Если нужна своя разметка целиком, используйте хук.',
      'Eine einzelne Instanz gestaltest du mit style. Mit Parts erreichst du alle gleichnamigen Elemente eines Bereichs. Über einen Hook bestimmst du die gesamte Ansicht.'),
    heading('Style a part', 'Стили отдельных частей', 'Einzelne Teile gestalten'),
    example('parts'),
    t('Keys are checked by TypeScript. The nearest scope wins for each key. The part style is appended to the component style, so it can also override sizing. Keep measurement and touch targets intact.',
      'TypeScript проверяет имена. Для каждого ключа действует ближайший Parts. Стиль части применяется последним и может менять размеры. Сохраняйте измеряемые области и размеры зон нажатия.',
      'TypeScript prüft die Namen. Pro Schlüssel gilt der nächste Bereich. Der Stil des Teils wird zuletzt angewendet und kann auch Größen überschreiben. Erhalte Messflächen und Druckbereiche.'),
    heading('Replace a view', 'Замена нативного элемента', 'Eine Ansicht ersetzen'),
    t('Define the replacement outside the render function so its identity stays stable. Forward all props, including ref, children, accessibility and event handlers.',
      'Объявите замену вне функции рендера, чтобы React сохранял экземпляр. Передайте все свойства, включая ref, children, параметры доступности и обработчики событий.',
      'Definiere den Ersatz außerhalb der Renderfunktion, damit die Instanz stabil bleibt. Reiche alle Eigenschaften weiter, auch ref, children, Barrierefreiheit und Ereignisse.'),
    fence('tsx', ratingPart),
    t('A custom component takes precedence over the animated host. To accept an animated style, render a matching Reanimated view and forward the style unchanged.',
      'При замене части ваш компонент получает приоритет. Для анимированного стиля верните соответствующий элемент Reanimated и передайте стиль без преобразования.',
      'Eine eigene Ansicht hat Vorrang. Verwende für animierte Stile die passende Reanimated-Ansicht und gib den Stil unverändert weiter.'),
    heading('Use a hook', 'Своя разметка через хук', 'Einen Hook verwenden'),
    t('Spread the returned props onto your focusable control. Keep the label on that same element.', 'Передайте свойства из хука фокусируемому элементу. Там же укажите доступное имя.', 'Gib die zurückgegebenen Eigenschaften und die Beschriftung an dasselbe fokussierbare Element weiter.'),
    fence('tsx', ref('switch').hookExample),
    [component('parts'), component('rating'), guideLink('motion')].join(' · '))
  if (id === 'motion') return page(
    t('Use AnimatedParts to animate named parts. For components that expose animation, bind one shared state per instance. The app chooses the transitions.',
      'AnimatedParts позволяет анимировать именованные части. Для компонентов со свойством animation привяжите отдельное состояние к каждому экземпляру. Переходы задаёт приложение.',
      'Mit AnimatedParts animierst du benannte Teile. Nutze bei Komponenten mit der Eigenschaft animation einen eigenen Zustand pro Instanz. Die App legt die Übergänge fest.'),
    heading('Native setup', 'Настройка приложения', 'Native Einrichtung'),
    t('Use the New Architecture. Choose Reanimated 4 and Worklets versions compatible with your React Native release. Gesture Handler is only required by the gesture paths listed in their references.',
      'Используйте новую архитектуру React Native. Подберите совместимые с вашей версией Reanimated 4 и Worklets. Gesture Handler нужен только для модулей, где он указан в зависимостях.',
      'Verwende die neue Architektur. Wähle zu deiner React-Native-Version passende Ausgaben von Reanimated 4 und Worklets. Die betroffenen Module führen Gesture Handler als Abhängigkeit auf.'),
    fence('sh', 'npx expo install react-native-reanimated react-native-worklets react-native-gesture-handler'),
    t('In a React Native CLI app place ', 'В приложении React Native CLI поставьте ', 'Setze in einer React-Native-CLI-App ') + code('react-native-worklets/plugin') +
      t(' last in Babel plugins. Wrap the app and gesture content inside separate native modals in GestureHandlerRootView. Rebuild the native app after adding dependencies.',
        ' последним в списке плагинов Babel. Оберните приложение и содержимое отдельных нативных окон с жестами в GestureHandlerRootView. После установки пересоберите приложение.',
        ' an die letzte Stelle der Babel-Plugins. Umschließe die App und Gesten in separaten nativen Dialogen mit GestureHandlerRootView. Erstelle die native App danach neu.'),
    heading('Animate a press', 'Анимация нажатия', 'Druck animieren'),
    example('reanimated'),
    t('Read the snapshot inside the worklet. Keep React callbacks for accepted state changes. Avoid flattening an animated style or reading a shared value during render.',
      'Читайте снимок состояния внутри worklet. Передавайте в React подтверждённые изменения через обработчики. Сохраняйте объект анимированного стиля целиком и читайте shared value за пределами рендера.',
      'Lies den Zustand im Worklet. Nutze React-Callbacks für bestätigte Änderungen. Behalte das animierte Stilobjekt bei und lies Shared Values außerhalb des Renderns.'),
    heading('Entry and exit', 'Появление и исчезновение', 'Ein- und Ausblenden'),
    example('reanimated/motion'),
    t('Keep the component mounted while visible changes. For custom motion respect the system’s reduced motion setting. Use the Reanimated variants for these effects.',
      'Сохраняйте компонент в дереве при смене visible. В своей анимации учитывайте системное сокращение движения. Для готовых эффектов доступны варианты на Reanimated.',
      'Lass die Komponente bei einer Änderung von visible montiert. Berücksichtige bei eigenen Animationen die Systemeinstellung für reduzierte Bewegung. Für diese Effekte gibt es Reanimated-Varianten.'),
    component('reanimated/motion', 'react-native-headless-ui/reanimated/motion'),
    ...motionExamples(ctx),
    heading('Gesture progress', 'Прогресс жеста', 'Fortschritt einer Geste'),
    example('reanimated/drawer'),
    t('The shared progress follows the drag. In controlled mode the drawer returns to its previous position if the app declines the dismissal. Keep an explicit close action.',
      'Прогресс обновляется во время жеста. Если приложение отклоняет закрытие управляемой панели, она возвращается в исходное положение. Оставьте явную кнопку закрытия.',
      'Der Fortschritt folgt der Geste. Lehnt die App das Schließen ab, kehrt die gesteuerte Seitenleiste zurück. Biete auch eine Schaltfläche zum Schließen an.'),
    [component('slider'), component('range-slider'), component('bottom-sheet'), component('reanimated/drawer')].join(' · '))
  if (id === 'accessibility') return page(
    t('Check the control with VoiceOver and TalkBack after replacing a view or changing its layout.',
      'Проверьте элемент с VoiceOver и TalkBack после замены нативного компонента или изменения разметки.',
      'Prüfe das Element nach einem Austausch oder einer Layoutänderung mit VoiceOver und TalkBack.'),
    heading('Names and state', 'Имя и состояние', 'Name und Zustand'),
    example('checkbox'),
    t('Give the group a meaningful name. In this example a press on a mixed checkbox selects every file. For a controlled checkbox, keep checked unchanged until the owner accepts the request.',
      'Дайте группе понятное имя. В этом примере нажатие при частичном выборе выделяет все файлы. У управляемого флажка checked меняется после подтверждения владельцем состояния.',
      'Gib der Gruppe einen sinnvollen Namen. Hier wählt ein Druck bei Teilauswahl alle Dateien aus. Bei gesteuerten Kontrollkästchen ändert sich checked erst mit der Bestätigung der App.'),
    heading('Alternatives to gestures', 'Альтернативы жестам', 'Alternativen zu Gesten'),
    [
      '- ' + component('range-slider') + ' — ' + t('Name each thumb in thumbLabels. Test increment and decrement at both limits.', 'Назовите обе ручки через thumbLabels. Проверьте увеличение и уменьшение на границах диапазона.', 'Benenne beide Regler in thumbLabels. Prüfe Erhöhen und Verringern an beiden Grenzen.'),
      '- ' + component('reorderable-list') + ' — ' + t('Supply itemLabel and verify the move up and down actions.', 'Передайте itemLabel. Проверьте перемещение вверх и вниз.', 'Setze itemLabel und prüfe das Verschieben nach oben und unten.'),
      '- ' + component('hold-to-confirm') + ' — ' + t('Keep the confirm action available without a long press.', 'Сохраните действие подтверждения без удержания.', 'Erhalte die Bestätigung ohne langes Drücken.'),
      '- ' + component('swipeable') + ' — ' + t('Offer a menu that performs the same actions without swiping.', 'Добавьте меню с теми же действиями без свайпа.', 'Biete dieselben Aktionen in einem Menü ohne Wischen an.'),
    ].join('\n'),
    heading('Test on a device', 'Проверка на устройстве', 'Auf dem Gerät testen'),
    t('Increase the font size, turn on reduced motion and test focus after closing an overlay. Confirm that a hidden panel cannot receive touches. Test empty, disabled, busy and error states.',
      'Увеличьте размер шрифта, включите сокращение движения и проверьте фокус после закрытия окна. Убедитесь, что скрытая панель не принимает касания. Проверьте пустые данные, блокировку, загрузку и ошибку.',
      'Erhöhe die Schriftgröße, reduziere Bewegung und prüfe den Fokus nach dem Schließen eines Dialogs. Verborgene Bereiche dürfen keine Berührungen empfangen. Prüfe leere, gesperrte, ladende und fehlerhafte Zustände.'),
    demo)
  if (id === 'mcp') return page(
    t('The MCP server reads a bundled catalog over stdio. It needs Node.js 22.13+ and no access to the app directory.',
      'Сервер MCP работает по stdio со встроенным каталогом. Нужен Node.js 22.13+. Доступ к каталогу приложения не требуется.',
      'Der MCP-Server nutzt einen eingebetteten Katalog über stdio. Er benötigt Node.js ab 22.13 und keinen Zugriff auf das App-Verzeichnis.'),
    heading('Connect an editor', 'Подключение редактора', 'Editor verbinden'),
    t('Install the server in a separate directory. Match the library version.',
      'Установите сервер в отдельном каталоге. Версия должна совпадать с версией библиотеки.',
      'Installiere den Server in einem eigenen Verzeichnis. Verwende dieselbe Version wie die Bibliothek.'),
    installFromGitHub('-mcp'),
    t('Set the editor’s server command to the absolute path of ', 'В команде запуска сервера укажите абсолютный путь к ', 'Setze den Serverbefehl im Editor auf den absoluten Pfad zu ') +
      code('node_modules/.bin/headless-ui-mcp') + '.',
    t('Once the package is on npm, clients that support JSON can also use this configuration.',
      'Когда пакет появится в npm, для клиентов с поддержкой JSON подойдёт и такая конфигурация.',
      'Sobald das Paket auf npm verfügbar ist, können Clients mit JSON-Unterstützung auch diese Konfiguration verwenden.'),
    fence('json', JSON.stringify({mcpServers:{'headless-ui':{command:'npx',args:['-y',pkg + '-mcp@' + version]}}}, null, 2)),
    heading('Find a recipe', 'Поиск примера', 'Beispiel suchen'),
    t('Run the following commands in the repository checkout. The client prints a complete TSX file for a native switch.',
      'Выполните команды в клоне репозитория. Клиент выведет готовый TSX для переключателя с собственной разметкой.',
      'Führe die Befehle im geklonten Repository aus. Der Client gibt eine vollständige TSX-Datei für einen eigenen Schalter aus.'),
    fence('sh', 'npm ci\nnpm run build\nnode examples/recipe.mjs useSwitch'),
    heading('Check imports', 'Проверка импортов', 'Importe prüfen'),
    t('Pass the following object to validate_imports. It checks named symbols and types against the registry. Use get_component for declarations and get_setup for dependencies.',
      'Передайте объект в validate_imports. Инструмент сверит имена экспортов и типы с реестром. get_component вернёт объявления, а get_setup подскажет зависимости.',
      'Übergib das Objekt an validate_imports. Das Werkzeug prüft Namen und Typen anhand des Katalogs. get_component liefert Deklarationen und get_setup die Abhängigkeiten.'),
    fence('json', JSON.stringify({imports:[{path:ref('switch').path,symbols:['Switch','useSwitch'],types:['SwitchProps']}]}, null, 2)),
    [link('MCP README', sourceAt + 'packages/mcp/README.md'),link('llms.txt', base + '/llms.txt'),link('Markdown', base + '/components.md')].join(' · '))
  if (id === 'migration') return page(
    t('Version 2 changes the public import contract. Migrate one screen at a time and pin the release candidate while testing.',
      'В версии 2 изменились публичные импорты. Переносите экраны по одному и зафиксируйте версию кандидата на время проверки.',
      'Version 2 ändert die öffentlichen Importe. Stelle jeweils eine Ansicht um und fixiere beim Testen die Version des Release Candidate.'),
    heading('Check existing imports', 'Проверка импортов', 'Bisherige Importe prüfen'),
    fence('sh', 'npm ls react-native react react-native-headless-ui'),
    t('Find imports that refer to the package root. Locate each component in the index and use its exact named export. Check its props in the declaration before reusing v1 code.',
      'Найдите импорты из корня пакета. Для каждого элемента выберите путь и именованный экспорт в справочнике. Перед переносом кода v1 сверьте свойства с объявлением TypeScript.',
      'Suche Importe vom Paketstamm. Wähle im Verzeichnis für jede Komponente Pfad und benannten Export. Vergleiche die Eigenschaften vor dem Übernehmen von v1-Code mit der Typdeklaration.'),
    fence('ts', "import { Switch } from 'react-native-headless-ui/switch'\nimport { Parts } from 'react-native-headless-ui/parts'"),
    learn('', 'components'),
    heading('Verify state and layout', 'Состояние и разметка', 'Zustand und Layout prüfen'),
    t('Pair each controlled value with its change handler. For local state use its default prop. Move colors, type and icons to your app. Verify that disabled and rejected changes leave the previous value visible.',
      'Передавайте управляемое значение вместе с обработчиком. Для локального состояния используйте начальное значение. Перенесите цвета, шрифты и иконки в приложение. Проверьте, что при блокировке и отклонении изменений сохраняется прежнее значение.',
      'Kombiniere gesteuerte Werte mit dem passenden Handler. Nutze für lokalen Zustand den Startwert. Lege Farben, Schriften und Symbole in der App fest. Prüfe, dass bei gesperrten oder abgelehnten Änderungen der bisherige Wert sichtbar bleibt.'),
    heading('Optional packages', 'Дополнительные пакеты', 'Optionale Pakete'),
    t('Install the gesture dependencies only for the paths that use them. Liquid Glass is a separate Fabric package for React Native 0.82+. UIKit owns the iOS transition. A shared animatedIndex exposes the selected tab.',
      'Подключайте зависимости жестов для тех путей, где они нужны. Liquid Glass поставляется отдельным пакетом Fabric для React Native 0.82+. Переход на iOS рисует UIKit. Индекс выбранной вкладки доступен через animatedIndex.',
      'Installiere Gestenpakete nur für die betroffenen Pfade. Liquid Glass ist ein separates Fabric-Paket für React Native ab 0.82. UIKit steuert den iOS-Übergang. animatedIndex liefert den ausgewählten Reiter.'),
    installFromGitHub('-liquid-glass'),
    t('Rebuild the native app after adding Liquid Glass.', 'После установки Liquid Glass пересоберите нативное приложение.', 'Erstelle die native App nach der Installation von Liquid Glass neu.'),
    [link('Liquid Glass', sourceAt + 'packages/liquid-glass/README.md'), learn('motion','accessibility','mcp')].join(' · '))
  throw new Error('Unknown guide ' + id)
}
