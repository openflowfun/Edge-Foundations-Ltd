# Edge Foundations website

Website (and, next, the `/admin` job system) for Edge Foundations Ltd, Christchurch.
Built by openflow. Preview build; ownership transfers to Edge Foundations on sign-off.

## Stack
- **Vite** static site, vanilla JS
- **GSAP + ScrollTrigger** and **Lenis** for scroll and text animation
- **Three.js** for the 3D slab pour in the hero (`src/hero3d.js`)
- **Cloudflare Pages** for production hosting, with a Pages Function at `functions/api/enquiry.js`
- **Resend** for enquiry emails (plans attached)
- **GitHub Pages** for the client preview (`.github/workflows/pages.yml`). The enquiry form can't send on GitHub Pages and shows Josh's phone and email instead.

## Edit content
All copy for services, land categories and the work gallery is in `src/content.js`.
Web-sized photos and video live in `public/media/` (made with ffmpeg). Originals from the Facebook page are in `media/source/`.

## Develop
```
npm install
npm run dev
npm run build
```

## Production (Cloudflare Pages)
- Build command `npm run build`, output `dist`
- Environment variables: `RESEND_API_KEY` (secret), `ENQUIRY_TO`, `ENQUIRY_FROM` (a sender on a domain verified in Resend, e.g. `website@edgefoundations.co.nz`)

## Next
`/admin`: installable (Add to Home Screen) job system on the same site. Cloudflare D1 + R2, Cloudflare Access login.
