// src/modules/battle/battle.bots.config.js

export const BATTLE_BOTS_CONFIG = [
    // ==========================================
    // TOP 5 LEADERBOARD BOTS (Controlled Analytics)
    // ==========================================
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0e1",
        username: "rafiqul_islam",
        email: "rafiqul.islam@khelba.local",
        gender: "boy",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993301/images_6.jpg",
        profile: { education_level: "HSC", education_stream: "SCIENCE", education_year: 2 },
        targetStats: { points: 1537, academicLevel: "DRAGON", badge: "KING" }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0e2",
        username: "nusrat_jahan",
        email: "nusrat.jahan@khelba.local",
        gender: "girl",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993743/images_7.jpg",
        profile: { education_level: "HSC", education_stream: "COMMERCE", education_year: 2 },
        targetStats: { points: 1300, academicLevel: "WOLF", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0e3",
        username: "tasnim_ara",
        email: "tasnim.ara@khelba.local",
        gender: "girl",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993742/images_8.jpg",
        profile: { education_level: "SSC", education_stream: "ARTS", education_year: 2 },
        targetStats: { points: 1250, academicLevel: "WOLF", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0e4",
        username: "viper_tanvir", // The "Viper" who is also Wolf
        email: "viper.tanvir@khelba.local",
        gender: "boy",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993233/young-indian-man-showing-expression-nature-background_75648-3236.avif",
        profile: { education_level: "HSC", education_stream: "SCIENCE", education_year: 1 },
        targetStats: { points: 1150, academicLevel: "WOLF", badge: "BUTCHER" } // Killer/Butcher badge
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0e5",
        username: "mehedi_hasan", // 5th person is Viper
        email: "mehedi.hasan@khelba.local",
        gender: "boy",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993232/eac5cb1a5be30cfc25e2aa8eeaf74c06b8f0b0649e7a784a3f0d0e5a3c531b16-w640-clean.webp",
        profile: { education_level: "SSC", education_stream: "COMMERCE", education_year: 1 },
        targetStats: { points: 1050, academicLevel: "VIPER", badge: null }
    },

    // ==========================================
    // REMAINING 15 BOTS (Realistic, 20 - 800 points)
    // ==========================================
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0e6",
        username: "sadia_akter",
        email: "sadia.akter@khelba.local",
        gender: "girl",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993741/images_9.jpg",
        profile: { education_level: "HSC", education_stream: "ARTS", education_year: 1 },
        targetStats: { points: 800, academicLevel: "VIPER", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0e7",
        username: "shuvo_khan",
        email: "shuvo.khan@khelba.local",
        gender: "boy",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993231/images_4.jpg",
        profile: { education_level: "SSC", education_stream: "SCIENCE", education_year: 2 },
        targetStats: { points: 750, academicLevel: "VIPER", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0e8",
        username: "jannatul_ferdous",
        email: "jannatul.ferdous@khelba.local",
        gender: "girl",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993740/pexels-shutterbug-aminul-634834930-30390469.jpg",
        profile: { education_level: "HSC", education_stream: "COMMERCE", education_year: 1 },
        targetStats: { points: 600, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0e9",
        username: "arif_hossain",
        email: "arif.hossain@khelba.local",
        gender: "boy",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993230/pexels-photo-27862424.avif",
        profile: { education_level: "SSC", education_stream: "ARTS", education_year: 2 },
        targetStats: { points: 550, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0ea",
        username: "sumaiya_aktar",
        email: "sumaiya.aktar@khelba.local",
        gender: "girl",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993738/images_10.jpg",
        profile: { education_level: "HSC", education_stream: "SCIENCE", education_year: 2 },
        targetStats: { points: 500, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0eb",
        username: "rakib_hasan",
        email: "rakib.hasan@khelba.local",
        gender: "boy",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993230/9d8aee88e70443c5d24dc673a889fbf8.jpg",
        profile: { education_level: "SSC", education_stream: "COMMERCE", education_year: 1 },
        targetStats: { points: 450, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0ec",
        username: "nabila_islam",
        email: "nabila.islam@khelba.local",
        gender: "girl",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993737/images_11.jpg",
        profile: { education_level: "HSC", education_stream: "ARTS", education_year: 2 },
        targetStats: { points: 400, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0ed",
        username: "sakib_ahmed",
        email: "sakib.ahmed@khelba.local",
        gender: "boy",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993229/cf21b1e0ec74b007ef16a1114b660d01.jpg",
        profile: { education_level: "SSC", education_stream: "SCIENCE", education_year: 1 },
        targetStats: { points: 350, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0ee",
        username: "rumana_khatun",
        email: "rumana.khatun@khelba.local",
        gender: "girl",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993735/4de7c36e18d1fe17dac6c2d4334f81a1.jpg",
        profile: { education_level: "HSC", education_stream: "COMMERCE", education_year: 1 },
        targetStats: { points: 300, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0ef",
        username: "imran_hossain",
        email: "imran.hossain@khelba.local",
        gender: "boy",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993228/images_5.jpg",
        profile: { education_level: "SSC", education_stream: "ARTS", education_year: 2 },
        targetStats: { points: 250, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0f0",
        username: "farhana_akter",
        email: "farhana.akter@khelba.local",
        gender: "girl",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993735/6B941AF7-E64D-4115-A4C7-EA1FB49C2E4C.webp",
        profile: { education_level: "HSC", education_stream: "SCIENCE", education_year: 2 },
        targetStats: { points: 200, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0f1",
        username: "riad_karim",
        email: "riad.karim@khelba.local",
        gender: "boy",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993025/images.jpg",
        profile: { education_level: "SSC", education_stream: "COMMERCE", education_year: 1 },
        targetStats: { points: 150, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0f2",
        username: "ayesha_siddika",
        email: "ayesha.siddika@khelba.local",
        gender: "girl",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993734/images_12.jpg",
        profile: { education_level: "HSC", education_stream: "ARTS", education_year: 1 },
        targetStats: { points: 100, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0f3",
        username: "kamal_uddin",
        email: "kamal.uddin@khelba.local",
        gender: "boy",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796992973/boy-7072850_1280.jpg",
        profile: { education_level: "SSC", education_stream: "SCIENCE", education_year: 2 },
        targetStats: { points: 50, academicLevel: "ROOKIE", badge: null }
    },
    {
        _id: "65a1b2c3d4e5f6a7b8c9d0f4",
        username: "tania_akter",
        email: "tania.akter@khelba.local",
        gender: "girl",
        avatar: "https://res.cloudinary.com/pfsxzwdp/image/upload/f_auto,q_auto,w_400/v1796993734/6c2201e0c39b25c07fc8c04a4e33cb85.jpg",
        profile: { education_level: "HSC", education_stream: "COMMERCE", education_year: 2 },
        targetStats: { points: 20, academicLevel: "ROOKIE", badge: null }
    }
];

// Helper export to easily grab just the IDs for Redis syncing
export const BOT_IDS = BATTLE_BOTS_CONFIG.map(bot => bot._id);