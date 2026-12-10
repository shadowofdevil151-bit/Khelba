// src/constants/curriculum.constants.js

export const CURRICULUM_DATA = Object.freeze({
    "HSC": {
        "SCIENCE": [
            { "name": "উচ্চতর গণিত", "short_code": "HMT", "codes": ["HSC-265", "HSC-266"], "streams": ["SCIENCE"], "total_chapters": 19 },
            { "name": "কৃষিশিক্ষা", "short_code": "AGR", "codes": ["HSC-239", "HSC-240"], "streams": ["SCIENCE", "ARTS"], "total_chapters": 11 },
            { "name": "জীববিজ্ঞান", "short_code": "BIO", "codes": ["HSC-178", "HSC-179"], "streams": ["SCIENCE"], "total_chapters": 24 },
            { "name": "তথ্য ও যোগাযোগ প্রযুক্তি", "short_code": "ICT", "codes": ["HSC-275"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 6 },
            { "name": "পদার্থবিজ্ঞান", "short_code": "PHY", "codes": ["HSC-174", "HSC-175"], "streams": ["SCIENCE"], "total_chapters": 21 },
            { "name": "পরিসংখ্যান", "short_code": "STAT", "codes": ["HSC-129", "HSC-130"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 17 },
            { "name": "বাংলা", "short_code": "BNG", "codes": ["HSC-101", "HSC-102"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 44 },
            { "name": "রসায়ন", "short_code": "CHM", "codes": ["HSC-176", "HSC-177"], "streams": ["SCIENCE"], "total_chapters": 10 },
            { "name": "হিন্দুধর্ম শিক্ষা (কাস্টম)", "short_code": "HIN", "codes": ["HSC-HIN-CUSTOM-1", "HSC-HIN-CUSTOM-2"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 0 }
        ],
        "COMMERCE": [
            { "name": "অর্থনীতি", "short_code": "ECO", "codes": ["HSC-109", "HSC-110"], "streams": ["COMMERCE", "ARTS"], "total_chapters": 20 },
            { "name": "উৎপাদন ব্যবস্থাপনা ও বিপণন", "short_code": "PMM", "codes": ["HSC-286", "HSC-287"], "streams": ["COMMERCE"], "total_chapters": 20 },
            { "name": "তথ্য ও যোগাযোগ প্রযুক্তি", "short_code": "ICT", "codes": ["HSC-275"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 6 },
            { "name": "পরিসংখ্যান", "short_code": "STAT", "codes": ["HSC-129", "HSC-130"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 17 },
            { "name": "ফিন্যান্স, ব্যাংকিং ও বিমা", "short_code": "FBI", "codes": ["HSC-292", "HSC-293"], "streams": ["COMMERCE"], "total_chapters": 23 },
            { "name": "বাংলা", "short_code": "BNG", "codes": ["HSC-101", "HSC-102"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 44 },
            { "name": "ব্যবসায় সংগঠন ও ব্যবস্থাপনা", "short_code": "BOM", "codes": ["HSC-277", "HSC-278"], "streams": ["COMMERCE"], "total_chapters": 22 },
            { "name": "হিন্দুধর্ম শিক্ষা (কাস্টম)", "short_code": "HIN", "codes": ["HSC-HIN-CUSTOM-1", "HSC-HIN-CUSTOM-2"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 0 },
            { "name": "হিসাববিজ্ঞান", "short_code": "ACC", "codes": ["HSC-253", "HSC-254"], "streams": ["COMMERCE"], "total_chapters": 20 }
        ],
        "ARTS": [
            { "name": "অর্থনীতি", "short_code": "ECO", "codes": ["HSC-109", "HSC-110"], "streams": ["COMMERCE", "ARTS"], "total_chapters": 20 },
            { "name": "ইতিহাস", "short_code": "HIS", "codes": ["HSC-304", "HSC-305"], "streams": ["ARTS"], "total_chapters": 18 },
            { "name": "ইসলাম শিক্ষা", "short_code": "ISL", "codes": ["HSC-249", "HSC-250"], "streams": ["ARTS"], "total_chapters": 14 },
            { "name": "ইসলামের ইতিহাস ও সংস্কৃতি", "short_code": "IHC", "codes": ["HSC-267", "HSC-268"], "streams": ["ARTS"], "total_chapters": 13 },
            { "name": "কৃষিশিক্ষা", "short_code": "AGR", "codes": ["HSC-239", "HSC-240"], "streams": ["SCIENCE", "ARTS"], "total_chapters": 11 },
            { "name": "তথ্য ও যোগাযোগ প্রযুক্তি", "short_code": "ICT", "codes": ["HSC-275"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 6 },
            { "name": "পরিসংখ্যান", "short_code": "STAT", "codes": ["HSC-129", "HSC-130"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 17 },
            { "name": "পালি", "short_code": "PAL", "codes": ["HSC-139", "HSC-140"], "streams": ["ARTS"], "total_chapters": 0 },
            { "name": "পৌরনীতি ও সুশাসন", "short_code": "CCG", "codes": ["HSC-269", "HSC-270"], "streams": ["ARTS"], "total_chapters": 20 },
            { "name": "বাংলা", "short_code": "BNG", "codes": ["HSC-101", "HSC-102"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 44 },
            { "name": "ভূগোল", "short_code": "GEO", "codes": ["HSC-125", "HSC-126"], "streams": ["ARTS"], "total_chapters": 16 },
            { "name": "মনোবিজ্ঞান", "short_code": "PSY", "codes": ["HSC-123", "HSC-124"], "streams": ["ARTS"], "total_chapters": 16 },
            { "name": "যুক্তিবিদ্যা", "short_code": "LOG", "codes": ["HSC-121", "HSC-122"], "streams": ["ARTS"], "total_chapters": 13 },
            { "name": "সংস্কৃত", "short_code": "SAN", "codes": ["HSC-137", "HSC-138"], "streams": ["ARTS"], "total_chapters": 0 },
            { "name": "সমাজকর্ম", "short_code": "SWK", "codes": ["HSC-271", "HSC-272"], "streams": ["ARTS"], "total_chapters": 17 },
            { "name": "সমাজবিজ্ঞান", "short_code": "SOC", "codes": ["HSC-117", "HSC-118"], "streams": ["ARTS"], "total_chapters": 20 },
            { "name": "হিন্দুধর্ম শিক্ষা (কাস্টম)", "short_code": "HIN", "codes": ["HSC-HIN-CUSTOM-1", "HSC-HIN-CUSTOM-2"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 0 }
        ]
    },
    "SSC": {
        "SCIENCE": [
            { "name": "ইসলাম ও নৈতিক শিক্ষা", "short_code": "ISL", "codes": ["SSC-111"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 5 },
            { "name": "উচ্চতর গণিত", "short_code": "HMT", "codes": ["SSC-126"], "streams": ["SCIENCE"], "total_chapters": 16 },
            { "name": "কৃষিশিক্ষা", "short_code": "AGR", "codes": ["SSC-134"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 7 },
            { "name": "গণিত", "short_code": "MAT", "codes": ["SSC-109"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 18 },
            { "name": "গার্হস্থ্য বিজ্ঞান", "short_code": "HMS", "codes": ["SSC-151"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 18 },
            { "name": "জীববিজ্ঞান", "short_code": "BIO", "codes": ["SSC-138"], "streams": ["SCIENCE"], "total_chapters": 14 },
            { "name": "তথ্য ও যোগাযোগ প্রযুক্তি", "short_code": "ICT", "codes": ["SSC-154"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 6 },
            { "name": "পদার্থবিজ্ঞান", "short_code": "PHY", "codes": ["SSC-136"], "streams": ["SCIENCE"], "total_chapters": 13 },
            { "name": "বাংলা", "short_code": "BNG", "codes": ["SSC-101", "SSC-102"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 44 },
            { "name": "বাংলাদেশ ও বিশ্বপরিচয়", "short_code": "BGS", "codes": ["SSC-150"], "streams": ["SCIENCE", "ARTS"], "total_chapters": 15 },
            { "name": "রসায়ন", "short_code": "CHM", "codes": ["SSC-137"], "streams": ["SCIENCE"], "total_chapters": 12 },
            { "name": "হিন্দুধর্ম ও নৈতিক শিক্ষা", "short_code": "HIN", "codes": ["SSC-112"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 10 }
        ],
        "COMMERCE": [
            { "name": "ইসলাম ও নৈতিক শিক্ষা", "short_code": "ISL", "codes": ["SSC-111"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 5 },
            { "name": "কৃষিশিক্ষা", "short_code": "AGR", "codes": ["SSC-134"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 7 },
            { "name": "গণিত", "short_code": "MAT", "codes": ["SSC-109"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 18 },
            { "name": "গার্হস্থ্য বিজ্ঞান", "short_code": "HMS", "codes": ["SSC-151"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 18 },
            { "name": "তথ্য ও যোগাযোগ প্রযুক্তি", "short_code": "ICT", "codes": ["SSC-154"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 6 },
            { "name": "ফিন্যান্স ও ব্যাংকিং", "short_code": "FIN", "codes": ["SSC-152"], "streams": ["COMMERCE"], "total_chapters": 13 },
            { "name": "বাংলা", "short_code": "BNG", "codes": ["SSC-101", "SSC-102"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 44 },
            { "name": "ব্যবসায় উদ্যোগ", "short_code": "BUS", "codes": ["SSC-143"], "streams": ["COMMERCE"], "total_chapters": 12 },
            { "name": "সাধারণ বিজ্ঞান", "short_code": "SCI", "codes": ["SSC-127"], "streams": ["COMMERCE", "ARTS"], "total_chapters": 11 },
            { "name": "হিন্দুধর্ম ও নৈতিক শিক্ষা", "short_code": "HIN", "codes": ["SSC-112"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 10 },
            { "name": "হিসাববিজ্ঞান", "short_code": "ACC", "codes": ["SSC-146"], "streams": ["COMMERCE"], "total_chapters": 12 }
        ],
        "ARTS": [
            { "name": "অর্থনীতি", "short_code": "ECO", "codes": ["SSC-141"], "streams": ["ARTS"], "total_chapters": 10 },
            { "name": "ইসলাম ও নৈতিক শিক্ষা", "short_code": "ISL", "codes": ["SSC-111"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 5 },
            { "name": "কৃষিশিক্ষা", "short_code": "AGR", "codes": ["SSC-134"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 7 },
            { "name": "গণিত", "short_code": "MAT", "codes": ["SSC-109"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 18 },
            { "name": "গার্হস্থ্য বিজ্ঞান", "short_code": "HMS", "codes": ["SSC-151"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 18 },
            { "name": "তথ্য ও যোগাযোগ প্রযুক্তি", "short_code": "ICT", "codes": ["SSC-154"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 6 },
            { "name": "পৌরনীতি ও নাগরিকতা", "short_code": "CIV", "codes": ["SSC-140"], "streams": ["ARTS"], "total_chapters": 11 },
            { "name": "বাংলা", "short_code": "BNG", "codes": ["SSC-101", "SSC-102"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 44 },
            { "name": "বাংলাদেশ ও বিশ্বপরিচয়", "short_code": "BGS", "codes": ["SSC-150"], "streams": ["SCIENCE", "ARTS"], "total_chapters": 15 },
            { "name": "বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা", "short_code": "HIS", "codes": ["SSC-153"], "streams": ["ARTS"], "total_chapters": 15 },
            { "name": "ভূগোল ও পরিবেশ", "short_code": "GEO", "codes": ["SSC-110"], "streams": ["ARTS"], "total_chapters": 15 },
            { "name": "সাধারণ বিজ্ঞান", "short_code": "SCI", "codes": ["SSC-127"], "streams": ["COMMERCE", "ARTS"], "total_chapters": 11 },
            { "name": "হিন্দুধর্ম ও নৈতিক শিক্ষা", "short_code": "HIN", "codes": ["SSC-112"], "streams": ["COMMERCE", "SCIENCE", "ARTS"], "total_chapters": 10 }
        ]
    }
});

// Pre-calculated totals for O(1) lookup (No DB/Redis needed)
export const CURRICULUM_TOTALS = Object.freeze({
    "HSC:SCIENCE": 152,
    "HSC:COMMERCE": 172,
    "HSC:ARTS": 225,
    "SSC:SCIENCE": 168,
    "SSC:COMMERCE": 136,
    "SSC:ARTS": 170
});

export const getCurriculumTotalChapters = (educationLevel, educationStream) => {
    if (!educationLevel || !educationStream) return 150; // Safe fallback
    const key = `${educationLevel}:${educationStream}`;
    return CURRICULUM_TOTALS[key] || 150;
};