# Благодарности и лицензии

В 2.3.0 `public/meadow.webp` получен из собственных рендеров моделей [Quaternius](https://quaternius.com/packs/stylizednaturemegakit.html) и [Mint](https://mint.gg/free-3d-models) из набора города (CC0). Для Мрака используется анимированный Russian Blue Cat (Mint, CC0) с изменёнными текстурами, пропорциями, дополнительными костями и собственной логикой движения. Официальные кадры других игр не входят в сборку.

| Что | Для чего | Лицензия |
| --- | --- | --- |
| [three.js](https://threejs.org/) | Трёхмерная графика | MIT |
| [Nunito](https://github.com/googlefonts/nunito) через [Fontsource](https://fontsource.org/fonts/nunito) | Шрифт интерфейса | SIL Open Font License 1.1 |
| [Vite](https://vite.dev/) | Сборка | MIT |
| [TypeScript](https://www.typescriptlang.org/) | Язык | Apache-2.0 |
| [Vitest](https://vitest.dev/) | Модульные тесты | MIT |
| [Playwright](https://playwright.dev/) | Проверки в браузере | Apache-2.0 |
| [KTX-Software](https://github.com/KhronosGroup/KTX-Software) | Подготовка сжатых текстур ASTC при сборке ресурсов, в игру не входит | Apache-2.0 |
| [fake-indexeddb](https://github.com/dumbmatter/fakeIndexedDB) | Проверка сохранений в тестах | Apache-2.0 |
| Модели [Kenney](https://kenney.nl/) (взяты из [mintdotgg/free-low-poly-models](https://github.com/mintdotgg/free-low-poly-models)) | Уличные предметы, киоски | CC0 1.0 |
| Модели [Quaternius](https://quaternius.com/) (взяты из [trebeljahr/quaternius-showcase](https://github.com/trebeljahr/quaternius-showcase)) | Растения, знаки, мебель | CC0 1.0 |
| Модели [Mint](https://mint.gg/free-3d-models) | Мира (`anime-girl-in-casual-clothes`), Мрак и другие коты (анимированная модель кота), машины, дома-вставки, уличная мебель, кусты и цветы в горшках — полный список в `assets/kit.json` | CC0 1.0 |
| [Quaternius Stylized Nature MegaKit](https://quaternius.com/packs/stylizednaturemegakit.html) (взят из [series-ai/jam-ready-assets](https://github.com/series-ai/jam-ready-assets)) | Деревья, кусты, трава, цветы, папоротники, камни | CC0 1.0 |
| [KayKit City Builder Bits](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) | Скамейки, гидранты, баки | CC0 1.0 |

Для версии 2.4.0 добавлены 11 исходных моделей [Mint](https://mint.gg/free-3d-models) по лицензии [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Названия файлов, привязка костей и параметры экспорта приведены в `tools/assets/rig/residents.py`. Исходный путь: `https://mint.gg/free-3d-models/download/{slug}.glb`. Мама: `woman-with-open-arms` (с 2.10.0; раньше `anime-woman-character`), папа: `man-in-shorts` (с 2.10.0; раньше `man-in-denim-jacket`), волосы обоих перекрашены скриптом `tools/assets/rig/hair.py`, пожилые жители: `elderly-woman-character`, `elderly-man-character`, пекарь: `baker-character`, моряк: `man-in-raincoat`, мальчик: `anime-boy-with-black-hair`, прохожие: `low-poly-young-man`, `low-poly-young-woman`, `man-in-cardigan`, `woman-in-sweater`. Сетка упрощена, текстуры пересобраны, модели привязаны к скелету с общими движениями. Кодовые фигуры людей остаются запасным вариантом на случай ошибки загрузки.

Сюжетные дома, земля, значки и звуки созданы кодом этого проекта. Мира, коты, машины, дома-вставки, деревья и уличная мебель — готовые свободные модели с текстурами: они перечислены в `assets/kit.json` и попадают в игру файлом `public/kit.glb` (сборка: `tools/assets/kit_build.py`, затем `tools/assets/kit_pack.py`), герои лежат в `public/chars/` (сборка: `tools/assets/rig/`). Простые модели без текстур перечислены в `assets/models.json` и попадают в игру файлом `public/models.bin` (`tools/pack_models.py`). Музыки и звуковых записей в игре нет.

Пиктограммы на карточках и в подсказках — системные эмодзи устройства (на iPhone и iPad это Apple Color Emoji), в сборку они не входят.

Игра вдохновлена жанром уютных приключений в открытом мире (например, Little Kitty, Big City), но не использует их материалы, персонажей и названия.

Для версии 2.8.0 добавлены 26 моделей мелких уличных предметов из [mintdotgg/free-low-poly-models](https://github.com/mintdotgg/free-low-poly-models), все по лицензии [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). Исходные файлы лежат в `assets/src/`.

| Автор | Модели | Лицензия |
|---|---|---|
| [Kenney](https://kenney.nl/) | миска, ведро, картонные коробки и посылка, глиняный горшок, ящик с бутылками, поддон, рыбьи кости, самокат, пакет молока, бумажный пакет, скейтборд, цветок в горшке, поленница, стопка досок, консервная банка, бревно, деревянный ящик, смятая банка | CC0 1.0 |
| [KayKit](https://kaylousberg.itch.io/) | мешок, ведро с водой, мусорный мешок, тачка, ящик с картошкой | CC0 1.0 |
| [Quaternius](https://quaternius.com/) | мешок с зерном | CC0 1.0 |
