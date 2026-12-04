# Qobilov Izzatillo — Portfolio

3D animatsiyali shaxsiy portfolio sayti (UZ / RU / EN).

## Ishga tushirish
`ishga_tushirish.bat` ni ikki marta bosing yoki:

```
python -m http.server 5510
```

So'ng http://localhost:5510 ni oching. `index.html` ni to'g'ridan-to'g'ri (file://) ochib bo'lmaydi, chunki brauzer ES modullarni bloklaydi.

## Tuzilish
- `index.html` — bosh sahifa (hero, men haqimda, ko'nikmalar, loyihalar, aloqa)
- `project.html?id=<id>` — har bir loyiha uchun wiki sahifa
- `js/data.js` — **barcha matnlar, kontaktlar va loyihalar** (shu yerni tahrirlang)
- `js/scene.js` — Three.js 3D sahna (xrom-titan shar, neon halqalar, bloom)
- `js/ui.js` — animatsiyalar (GSAP, ScrollTrigger, Lenis), kursor, til
- `css/style.css`, `css/wiki.css` — dizayn

## Yangi loyiha qo'shish
`js/data.js` dagi `PROJECTS` ro'yxatiga yangi obyekt qo'shing (`id`, `title`, `cat: "platform" | "sim"`, `color`, `stack`, matnlar uch tilda). Bosh sahifa va wiki sahifa avtomatik yaratiladi.

## Internetga joylash
Papka statik sayt, shuning uchun GitHub Pages, Netlify, Vercel yoki Cloudflare Pages'ga shundayligicha yuklanadi.
