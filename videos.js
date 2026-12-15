// Посилання на папку Google Диска (для кнопки в шапці)
const GDRIVE_FOLDER_URL = "https://drive.google.com/drive/folders/1Da6t8TTMxsWzhFgZgeiMIGZxFM6P6Q0k?usp=drive_link";

// Сховище для звичайних файлів (як було раніше)
const MEDIA_BASE_URL = "https://media.viktorlopatin.me/";
const PREVIEW_FOLDER = "https://portfolio.viktorlopatin.me/preview/";

// Підпис біля лічильника сторінок (можна залишити "")
const FOLDER_LABEL = "";

// Можна додавати як через Google Drive (driveUrl), так і по-старому (file + preview).
// Також можна комбінувати: driveUrl для модалки + легкий preview для миттєвого hover.
const projectsData = [

    {
        title: "Hadron Collider Particle Collision",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/15tiP9ETjvCV_SYW57Uu7ccsUYWUPZZuU/view?usp=drive_link",
    },

    {
        title: "Subatomic Particle Collision in Hadron Collider Detector",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1xqASbwt9rFl-unrmM8q6ugL7tcQ-VnSD/view?usp=drive_link",
    },

    {
        title: "Virtual particle-antiparticle pairs",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/11pcrFB-i25bVbiwyHsn_menhZW9ZNmHa/view?usp=drive_link",
    },

    {
        title: "Gluon Exchange in a Proton",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1CXsAd48TnvHKrnxsVSs-Vj09oTnB58pQ/view?usp=drive_link",
    },

    {
        title: "DNA",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1NZ8f1IhBiRyNX4gyVwmYMG7tDSp7zP9n/view?usp=drive_link",
    },

    {
        title: "Carbon Nanotube 3D",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1hPnKNbiXq8lhEgjnadM9S6X3uEN0aUl5/view?usp=drive_link",
    },

    {
        title: "Electromagnetic wave propagation",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1rRPA6no4Xm0ft3AsJtfjPIr1GAtZUdCH/view?usp=drive_link",
    },

    {
        title: "Realistic Simulation of Light Dispersion",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1rnf7vOmyXxUpMgfe_9yK_r9E4--e95Po/view?usp=drive_link",
    },

    
    { title: "Atomic orbital transition and photon emission", category: "Video • 2026", file: "atom.mp4", preview: "13wq12.mp4" },

    {
        title: "Gravitational lensing and accretion disk around a black hole",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1aDRECJ9X3jn7CCMbvUIF28T-RCngSQNp/view?usp=drive_link",
    },

    {
        title: "Cherenkov radiation",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1EMjDkUBZveIAS7ecexKlT2X3qCARQTmA/view?usp=drive_link",
    },

    {
        title: "Ionizing Radiation",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1zrme5LHWrnYUCsNf64Nalv4qk6fi7IdG/view?usp=drive_link",
    },
    
    {
        title: "Realistic Black Hole",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1130qBF8jdhhiLCOZs1u3_sU8gCKftPVY/view?usp=drive_link",
    },
    {
        title: "Galaxy",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1-T20oLZx0BC1wS6pKGewFtpsR9Ao_6oH/view?usp=drive_link",
    },

    {
        title: "Ferrofluid",
        category: "Video • 2026",
        driveUrl: "https://drive.google.com/file/d/1YiM3aN2e7TBNMDJ78GZL344c-GpXSUsP/view?usp=drive_link",
    },
    
    { title: "Black Hole", category: "Video • 2026", file: "black_hole.mp4", preview: "black_hole.mp4" },
    //{ title: "Project 01", category: "Video • 2026", file: "1.mp4", preview: "1.mp4" },
    //{ title: "Project 02", category: "Video • 2026", file: "2.mp4", preview: "2.mp4" },
    //{ title: "Project 03", category: "Video • 2026", file: "3.mp4", preview: "3.mp4" },
    //{ title: "Project 04", category: "Video • 2026", file: "4.mp4", preview: "4.mp4" },
    //{ title: "Project 05", category: "Video • 2026", file: "5.mp4", preview: "5.mp4" },
    //{ title: "Project 14", category: "Video • 2026", file: "video14.mp4", preview: "video14.mp4" },
    //{ title: "Project 10", category: "Video • 2026", file: "10.mp4", preview: "10.mp4" },
    //{ title: "Project 11", category: "Video • 2026", file: "11.mp4", preview: "11.mp4" },
    //{ title: "Project 12", category: "Video • 2026", file: "12.mp4", preview: "12.mp4" },
    //{ title: "Project 13", category: "Video • 2026", file: "13.mp4", preview: "13.mp4" }
];
