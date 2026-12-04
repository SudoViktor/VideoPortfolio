// Основне сховище (повна якість для спливаючого вікна)
const MEDIA_BASE_URL = "https://media.viktorlopatin.me/";

// Папка для прев'ю з точно такими самими назвами файлів (наприклад, preview/1.mp4)
const PREVIEW_FOLDER = "preview";

// Підпис «папки» справа зверху (можна залишити порожнім "", щоб показувало лише 1 / 2)
const FOLDER_LABEL = "Projects";

// Поле 'file' — повне відео (максимальна якість у модальній картці)
// Прев'ю береться автоматично з PREVIEW_FOLDER + file (або можна перевизначити полем 'preview')
const projectsData = [
    { title: "Project 01", category: "Video • 2026", file: "1.mp4" },
    { title: "Project 02", category: "Video • 2026", file: "2.mp4" },
    { title: "Project 03", category: "Video • 2026", file: "3.mp4" },
    { title: "Project 04", category: "Video • 2026", file: "4.mp4" },
    { title: "Project 05", category: "Video • 2026", file: "5.mp4" },
    { title: "Project 14", category: "Video • 2026", file: "video14.mp4" },
    { title: "Project 08", category: "Video • 2026", file: "8.mp4" },
    { title: "Project 09", category: "Video • 2026", file: "9.mp4" },
    { title: "Project 10", category: "Video • 2026", file: "10.mp4" },
    { title: "Project 11", category: "Video • 2026", file: "11.mp4" },
    { title: "Project 12", category: "Video • 2026", file: "12.mp4" },
    { title: "Project 13", category: "Video • 2026", file: "13.mp4" }
];