# Компоненты React Native Headless UI

**64 компонента для iOS и Android.** Вы задаёте внешний вид в своём приложении. Библиотека отвечает за состояние, события и доступность. Нажмите на имя компонента, чтобы открыть его импорт и пример на TypeScript. В третьем столбце есть ссылки на 20 примеров с собственной разметкой.

```sh
npm install @madreir/react-native-headless-ui
```

[Мобильное демо](https://github.com/madreir/react-native-headless-ui/blob/v2.0.0/example/README.md) · [Настройка MCP](mcp.md) · [Зависимости и API](api.md#setup)

## Поля и формы · 12

| Компонент | Что делает | Своя разметка |
| --- | --- | --- |
| [`Field`](components.md#field) | Объединяет подпись, поле, пояснение и сообщение об ошибке. | [`useField`](components.md#usefield) |
| [`Form`](components.md#form) | Хранит значения, проверяет поля и отправляет форму с поддержкой отмены. | [`useForm`](components.md#useform) |
| [`TextArea`](components.md#textarea) | Увеличивает высоту по мере ввода и включает прокрутку у заданного предела. | — |
| [`MaskedInput`](components.md#maskedinput) | Применяет маску при вводе и вставке, возвращает значение без разделителей. | — |
| [`SearchField`](components.md#searchfield) | Запускает поиск при каждом изменении или после паузы. | — |
| [`PasswordField`](components.md#passwordfield) | Показывает и скрывает пароль в одном поле. | — |
| [`OtpInput`](components.md#otpinput) | Распределяет одноразовый код по ячейкам, поддерживает вставку целиком. | — |
| [`PinPad`](components.md#pinpad) | Принимает PIN заданной длины без системной клавиатуры. | — |
| [`NumberField`](components.md#numberfield) | Позволяет ввести число или изменить его с заданным шагом. | — |
| [`TagsInput`](components.md#tagsinput) | Преобразует ввод и вставленные списки в теги, которые можно удалить. | — |
| [`EditableText`](components.md#editabletext) | Редактирует текст на месте с проверкой, сохранением и отменой. | — |
| [`Combobox`](components.md#combobox) | Фильтрует подсказки при вводе и запоминает один вариант. | [`useCombobox`](components.md#usecombobox) |

## Выбор значений · 11

| Компонент | Что делает | Своя разметка |
| --- | --- | --- |
| [`Checkbox`](components.md#checkbox) | Поддерживает три состояния, включая частичный выбор группы. | [`useCheckbox`](components.md#usecheckbox) |
| [`Switch`](components.md#switch) | Включает и выключает настройку. Фон и бегунок оформляются отдельно. | [`useSwitch`](components.md#useswitch) |
| [`RadioGroup`](components.md#radiogroup) | Позволяет выбрать ровно один доступный пункт группы. | [`useRadioGroup`](components.md#useradiogroup) |
| [`ToggleGroup`](components.md#togglegroup) | Управляет одной или несколькими активными кнопками с ограничением количества. | [`useToggleGroup`](components.md#usetogglegroup) |
| [`Select`](components.md#select) | Открывает прокручиваемый список для выбора одного варианта. | [`useSelect`](components.md#useselect) |
| [`MultiSelect`](components.md#multiselect) | Объединяет поиск и множественный выбор. | [`useMultiSelect`](components.md#usemultiselect) |
| [`Rating`](components.md#rating) | Позволяет выставить оценку касанием или командами доступности. | [`useRating`](components.md#userating) |
| [`ColorPicker`](components.md#colorpicker) | Выбирает цвет из палитры и меняет отдельные каналы, включая прозрачность. | [`useColorPicker`](components.md#usecolorpicker) |
| [`Slider`](components.md#slider) | Выбирает одно значение на шкале нажатием или перетаскиванием. | — |
| [`RangeSlider`](components.md#rangeslider) | Задаёт диапазон двумя бегунками и сохраняет минимальный зазор. | — |
| [`WheelPicker`](components.md#wheelpicker) | Прокручивает варианты и останавливается на ближайшем доступном пункте. | — |

## Даты и время · 4

| Компонент | Что делает | Своя разметка |
| --- | --- | --- |
| [`Calendar`](components.md#calendar) | Показывает дни месяца, листает месяцы и выбирает дату. | [`useCalendar`](components.md#usecalendar) |
| [`DatePicker`](components.md#datepicker) | Открывает календарь в окне с подтверждением и отменой. | — |
| [`DateRangePicker`](components.md#daterangepicker) | Выбирает период по двум датам и учитывает недоступные дни. | — |
| [`TimePicker`](components.md#timepicker) | Выбирает часы и минуты с помощью связанных колёс. | — |

## Окна и панели · 11

| Компонент | Что делает | Своя разметка |
| --- | --- | --- |
| [`Dialog`](components.md#dialog) | Открывает модальное окно с произвольным содержимым. | [`useDialog`](components.md#usedialog) |
| [`AlertDialog`](components.md#alertdialog) | Запрашивает подтверждение и ждёт результата действия. | — |
| [`Menu`](components.md#menu) | Показывает контекстные действия, в том числе пункты с отметками. | — |
| [`Popover`](components.md#popover) | Размещает всплывающее содержимое относительно кнопки. | — |
| [`Tooltip`](components.md#tooltip) | Показывает временную подсказку по нажатию или удержанию. | — |
| [`Drawer`](components.md#drawer) | Выдвигает боковую панель и позволяет закрыть её свайпом. | — |
| [`Toast`](components.md#toast) | Управляет очередью уведомлений, временем показа и закрытием. | — |
| [`BottomSheet`](components.md#bottomsheet) | Перемещает нижнюю панель между заданными высотами, поддерживает прокрутку. | — |
| [`ActionSheet`](components.md#actionsheet) | Предлагает действия в нижней панели и обрабатывает ошибки. | — |
| [`Command`](components.md#command) | Находит и запускает команды, разделённые на группы. | — |
| [`ImageViewer`](components.md#imageviewer) | Открывает галерею с перелистыванием и увеличением изображений. | — |

## Навигация · 7

| Компонент | Что делает | Своя разметка |
| --- | --- | --- |
| [`Tabs`](components.md#tabs) | Переключает вкладки и при необходимости сохраняет их содержимое. | [`useTabs`](components.md#usetabs) |
| [`Accordion`](components.md#accordion) | Раскрывает одну или несколько секций. | [`useAccordion`](components.md#useaccordion) |
| [`Breadcrumb`](components.md#breadcrumb) | Показывает путь по разделам и сворачивает длинные цепочки. | — |
| [`Pagination`](components.md#pagination) | Переключает страницы, ограничивая количество видимых номеров. | [`usePagination`](components.md#usepagination) |
| [`Stepper`](components.md#stepper) | Ведёт по шагам и позволяет проверить данные перед переходом. | [`useStepper`](components.md#usestepper) |
| [`Carousel`](components.md#carousel) | Перелистывает карточки с фиксацией позиции и возможностью прокрутки по кругу. | — |
| [`CollapsibleHeader`](components.md#collapsibleheader) | Сворачивает шапку при прокрутке, оставляя закреплённую часть. | — |

## Данные и загрузка · 8

| Компонент | Что делает | Своя разметка |
| --- | --- | --- |
| [`DataTable`](components.md#datatable) | Сортирует строки и сохраняет выбор по идентификаторам. | [`useDataTable`](components.md#usedatatable) |
| [`InfiniteList`](components.md#infinitelist) | Подгружает страницы, обновляет список и повторяет запрос после ошибки. | [`useInfiniteList`](components.md#useinfinitelist) |
| [`Tree`](components.md#tree) | Раскрывает узлы дерева и выбирает конечный элемент. | [`useTree`](components.md#usetree) |
| [`Avatar`](components.md#avatar) | Показывает инициалы во время загрузки или при ошибке изображения. | — |
| [`Highlight`](components.md#highlight) | Выделяет совпадения с запросом в исходном тексте. | — |
| [`Progress`](components.md#progress) | Показывает прогресс, в том числе когда объём работы неизвестен. | — |
| [`Skeleton`](components.md#skeleton) | Сохраняет место для содержимого, пока идёт загрузка. | — |
| [`Countdown`](components.md#countdown) | Отсчитывает время до заданного момента с паузой и перезапуском. | — |

## Нажатия и жесты · 6

| Компонент | Что делает |
| --- | --- |
| [`Pressable`](components.md#pressable) | Передаёт приложению состояние нажатия, фокуса, наведения и блокировки. |
| [`AsyncButton`](components.md#asyncbutton) | Защищает от повторного запуска действия, сообщает об ожидании, успехе и ошибке. |
| [`HoldToConfirm`](components.md#holdtoconfirm) | Подтверждает действие после удержания кнопки. |
| [`ReorderableList`](components.md#reorderablelist) | Меняет порядок строк одинаковой высоты перетаскиванием. |
| [`SplitView`](components.md#splitview) | Изменяет размеры двух панелей и сохраняет их минимальную ширину или высоту. |
| [`ZoomView`](components.md#zoomview) | Масштабирует и перемещает содержимое в заданных границах. |

## Анимация · 5

| Компонент | Что делает |
| --- | --- |
| [`AnimatedNumber`](components.md#animatednumber) | Анимирует смену чисел с учётом формата выбранной локали. |
| [`PressFeedback`](components.md#pressfeedback) | Меняет масштаб элемента при нажатии и отпускании. |
| [`Presence`](components.md#presence) | Анимирует появление и удаление элемента, отключая невидимую область нажатия. |
| [`Collapse`](components.md#collapse) | Плавно раскрывает блок до высоты содержимого и сворачивает его. |
| [`Parallax`](components.md#parallax) | Смещает слой относительно прокручиваемого содержимого. |

## Дополнительные модули

В 72 публичных пути основного пакета входят также два адаптера, два хука, модуль стилизации и три интеграции с Reanimated.

| Импорт | Назначение |
| --- | --- |
| [`SegmentedControl`](components.md#segmentedcontrol) | Переключает режимы с помощью взаимоисключающих сегментов. |
| [`Swipeable`](components.md#swipeable) | Открывает действия над строкой при горизонтальном свайпе. |
| [`useDragToSnap`](components.md#usedragtosnap) | Фиксирует перетаскиваемый элемент на одной из заданных позиций. |
| [`useScrollProgress`](components.md#usescrollprogress) | Вычисляет прогресс прокрутки без вызова JavaScript на каждом кадре. |
| [`Parts`](components.md#parts) | Задаёт стили и компоненты отдельных частей внутри поддерева. |
| [`ReanimatedDrawer`](components.md#reanimateddrawer) | Синхронизирует положение боковой панели с жестом и анимацией Reanimated. |
| [`useAnimatedState`](components.md#useanimatedstate) | Передаёт состояние компонента в анимации Reanimated. |
| [`ReanimatedPresence`](components.md#reanimatedpresence) | Управляет переходами появления и исчезновения через Reanimated. |

Отдельный пакет [`LiquidGlassTabBar`](https://github.com/madreir/react-native-headless-ui/blob/v2.0.0/packages/liquid-glass/README.md) добавляет системную панель вкладок на iOS.
