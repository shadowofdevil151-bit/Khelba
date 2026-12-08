# 📚 উচ্চতর গণিত ১ম পত্র - অধ্যায় ৭: সংযুক্ত কোণের ত্রিকোণমিতিক অনুপাত ও ত্রিভুজের ধর্ম

> 🎯 **বোর্ড পরীক্ষার মূল প্রস্তুতি:** ত্রিকোণমিতির এই অধ্যায়টি এইচএসসি পরীক্ষার ক, খ এবং গ বিভাগের গাণিতিক সমস্যার জন্য সবচেয়ে গুরুত্বপূর্ণ। এখানে সংযুক্ত কোণের রূপান্তর, গুণিতক ও উপগুণিতক কোণ এবং ত্রিভুজের জ্যামিতিক ধর্মের সমস্ত পুঙ্খানুপুঙ্খ সূত্র ও তাদের প্রয়োগ নিয়ে আলোচনা করা হয়েছে।

## 📐 ১. মৌলিক সংযুক্ত কোণের সূত্র (Formulas of Compound Angles)

সংযুক্ত কোণ হলো দুই বা ততোধিক কোণের বীজাগাণিতিক সমষ্টি বা অন্তর। $A$ এবং $B$ যেকোনো দুটি কোণ হলে এদের মূল সূত্রগুলো নিচে দেওয়া হলো:

### 🔹 সাইন ও কোসাইনের সূত্র
*   $\sin(A + B) = \sin A \cos B + \cos A \sin B$
*   $\sin(A - B) = \sin A \cos B - \cos A \sin B$
*   $\cos(A + B) = \cos A \cos B - \sin A \sin B$
*   $\cos(A - B) = \cos A \cos B + \sin A \sin B$

### 🔹 ট্যানজেন্ট ও কোট্যানজেন্টের সূত্র
*   $\tan(A + B) = \frac{\tan A + \tan B}{1 - \tan A \tan B}$
*   $\tan(A - B) = \frac{\tan A - \tan B}{1 + \tan A \tan B}$
*   $\cot(A + B) = \frac{\cot A \cot B - 1}{\cot B + \cot A}$
*   $\cot(A - B) = \frac{\cot A \cot B + 1}{\cot B - \cot A}$

### 🔹 তিনটি কোণের ক্ষেত্রে সম্প্রসারিত সূত্র
*   $\sin(A + B + C) = \sin A \cos B \cos C + \cos A \sin B \cos C + \cos A \cos B \sin C - \sin A \sin B \sin C$
*   $\cos(A + B + C) = \cos A \cos B \cos C - \cos A \sin B \sin C - \sin A \cos B \sin C - \sin A \sin B \cos C$
*   $\tan(A + B + C) = \frac{S_1 - S_3}{1 - S_2}$ 
    *(যেখানে $S_1 = \sum \tan A$, $S_2 = \sum \tan A \tan B$, $S_3 = \tan A \tan B \tan C$)*

> 💡 **মনে রাখো:** $\sin$ এর সম্প্রসারণে পদগুলোতে প্রথমে $\sin$ এবং পরে $\cos$ এর গুণফল থাকে এবং মাঝের চিহ্ন অপরিবর্তিত থাকে। $\cos$ এর ক্ষেত্রে প্রথমে সম্পূর্ণ $\cos$ এবং পরে সম্পূর্ণ $\sin$ এর গুণফল থাকে এবং মাঝের চিহ্ন বিপরীত ($\pm \rightarrow \mp$) হয়।

## 🔄 ২. গুণফল ও যোগফলের রূপান্তর (Transformation Formulas)

### 🔹 গুণফল ➡️ যোগফল/বিয়োগফল
*   $2 \sin A \cos B = \sin(A + B) + \sin(A - B)$
*   $2 \cos A \sin B = \sin(A + B) - \sin(A - B)$
*   $2 \cos A \cos B = \cos(A + B) + \cos(A - B)$
*   $2 \sin A \sin B = \cos(A - B) - \cos(A + B)$ ⚠️ *(সতর্কতা: এখানে প্রথমে $A-B$ হয়)*

### 🔹 যোগফল/বিয়োগফল ➡️ গুণফল
ধরি, $A + B = C$ এবং $A - B = D$:
*   $\sin C + \sin D = 2 \sin\frac{C+D}{2} \cos\frac{C-D}{2}$
*   $\sin C - \sin D = 2 \cos\frac{C+D}{2} \sin\frac{C-D}{2}$
*   $\cos C + \cos D = 2 \cos\frac{C+D}{2} \cos\frac{C-D}{2}$
*   $\cos C - \cos D = 2 \sin\frac{C+D}{2} \sin\frac{D-C}{2}$ 📌 *(বিশেষ দ্রষ্টব্য: শেষেরটিতে কোণের বিয়োগফল $D-C$ হয়)*

## 🧬 ৩. গুণিতক ও উপ-গুণিতক কোণ

### 🔹 দ্বিগুণ কোণ ($2A$)
*   $\sin 2A = 2 \sin A \cos A = \frac{2 \tan A}{1 + \tan^2 A}$
*   $\cos 2A = \cos^2 A - \sin^2 A = 1 - 2\sin^2 A = 2\cos^2 A - 1 = \frac{1 - \tan^2 A}{1 + \tan^2 A}$
*   $\tan 2A = \frac{2 \tan A}{1 - \tan^2 A}$

### 🔹 ত্রিগুণ কোণ ($3A$)
*   $\sin 3A = 3 \sin A - 4 \sin^3 A$
*   $\cos 3A = 4 \cos^3 A - 3 \cos A$
*   $\tan 3A = \frac{3 \tan A - \tan^3 A}{1 - 3 \tan^2 A}$

> 💡 **Exam Tip:** সমাকলন (Integration) এবং ত্রিকোণমিতিক সমীকরণে $\tan(A/2)$ এর রূপান্তর:
> $$\tan\frac{A}{2} = \frac{\sin A}{1 + \cos A} = \frac{1 - \cos A}{\sin A} = \pm\sqrt{\frac{1 - \cos A}{1 + \cos A}}$$

## 🔺 ৪. ত্রিভুজের ধর্ম (Properties of Triangles)

### 🔹 সাইন ও কোসাইন সূত্র
*   **সাইন সূত্র:** $\frac{a}{\sin A} = \frac{b}{\sin B} = \frac{c}{\sin C} = 2R$
*   **কোসাইন সূত্র:** $\cos A = \frac{b^2 + c^2 - a^2}{2bc}$

### 🔹 প্রক্ষেপণ ও ট্যানজেন্ট সূত্র
*   **প্রক্ষেপণ:** $a = b \cos C + c \cos B$
*   **নেপিয়ারের সাদৃশ্য:** $\tan\left(\frac{B-C}{2}\right) = \frac{b-c}{b+c} \cot\frac{A}{2}$

### 🔹 অর্ধকোণ সূত্র
*   $\sin\frac{A}{2} = \sqrt{\frac{(s-b)(s-c)}{bc}}$
*   $\cos\frac{A}{2} = \sqrt{\frac{s(s-a)}{bc}}$
*   $\tan\frac{A}{2} = \sqrt{\frac{(s-b)(s-c)}{s(s-a)}}$

## 📏 ৫. ত্রিভুজের ক্ষেত্রফল ($\Delta$)

| পদ্ধতি | সূত্র |
| :--- | :--- |
| **সাধারণ** | $\Delta = \frac{1}{2}bc \sin A$ |
| **হেরনের সূত্র** | $\Delta = \sqrt{s(s-a)(s-b)(s-c)}$ |
| **পরিবৃত্তের ব্যাসার্ধ** | $\Delta = \frac{abc}{4R}$ |
| **অন্তবৃত্তের ব্যাসার্ধ** | $\Delta = rs$ |

> 💡 **সম্পর্ক:** $r = 4R \sin\frac{A}{2} \sin\frac{B}{2} \sin\frac{C}{2}$

## 🧩 ৬. শর্তাধীন অভেদ ($A+B+C=\pi$)

*   $\sin(A + B) = \sin C$
*   $\cos(A + B) = -\cos C$
*   $\tan A + \tan B + \tan C = \tan A \tan B \tan C$
*   $\sin 2A + \sin 2B + \sin 2C = 4 \sin A \sin B \sin C$

> 🧠 **Toper's Memory Hack:** 
> 1. বাহু ও কোণের সমস্যায় **সাইন বা কোসাইন সূত্র** ব্যবহার করো। $a = 2R\sin A$ রূপান্তরটি সবচেয়ে কার্যকর।
> 2. $A+B+C=\pi$ হলে ট্যানজেন্টের যোগফল সরাসরি তাদের গুণফলের সমান হয়।
