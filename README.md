# RedKube

Mobile-first product discovery and enquiries. The brand site has no checkout or customer accounts. The API and administration UI share a single origin.

## Run locally

Use Node 24 and npm. Run commands in the project root.

```sh
npm install
cp .env.example .env
npm run seed
npm run dev
```

Open http://localhost:3000. If using a different origin, set CLIENT_URL and ADMIN_ORIGIN accordingly, including the scheme and port without a trailing slash. Use the same hostname in the browser. The Cloud preview in this workspace is already running. The local runner uses bcryptjs and sharp. Both are preinstalled in this workspace. No database or media account is needed for local mode. Development data is in .local.json and .uploads. Keep these private. Local uploads may be served to any visitor who knows the URL.

### Initialize one owner

Stop the local service before initialization. In Bash enter the following in a private terminal. Use a unique password of 14–72 bytes. Run once per database.

```sh
read -rp 'Owner username  ' ADMIN_USERNAME
read -rsp 'Owner password  ' ADMIN_PASSWORD
echo
export ADMIN_USERNAME ADMIN_PASSWORD
npm run admin
unset ADMIN_USERNAME ADMIN_PASSWORD
npm start
```

Use /admin on the API host. The CLI stores a bcrypt hash. No default password or open registration is provided. Restart the API after running a CLI command because each process reads its working set on startup. Signed sessions expire after four hours. Logout clears the browser cookie. Rotate JWT_SECRET to invalidate all issued sessions. Login throttling is in memory. Use one server instance and verify your proxy trust settings before launch.

## Editing content

* Create categories and publish them. A category appears after it has a published product. Featured categories populate the home page. Use ascending display order.
* Add products with unique lowercase URL slugs. Enter rupees to two decimal places. The server stores integer paise. For ranges use minimum and maximum. Set unit to sheet, piece, sq ft or any other label. Omit unit when unnecessary. Enter variants as separate lines.
* The first image is the cover. Choose an existing image URL from the input suggestions or upload JPEG, PNG or WebP under 6 MB and 24 megapixels. Use HTTPS for hosted images. Set meaningful alternative text. The media library blocks removal of referenced assets. Upload a new asset and change references before deleting the old one.
* Edit showcase entries independently of catalogue products. Front and back textures should be portrait sheets with a 1:2 ratio. Edge stripe textures should show the ply layers. Use HTTPS with anonymous CORS access. Model dimensions control the illustration only.
* Homepage Editor manages hero copy, two images, selling points (one per line), enquiries and visibility. About Us manages the brand intro. Upload Instagram images manually and enter post URLs. Contact & Location manages links and hours. Enter a full international WhatsApp number with country code.
* Settings logo accepts a full replacement wordmark. The supplied default cube uses the text wordmark beside it.

## Project map and builds

* client/src/main.js, products.js and style.css render the responsive public routes with native modules, HTML templates, CSS, the History API and fetch. admin.js loads only on the admin route.
* viewer.js handles visibility, interaction and fallback. The Vite release imports fiber.js with React, React Three Fiber and Three.js. The local runner uses gl.js with WebGL2 and a CSS 3D fallback. No catalogue route loads the 3D code.
* client/src/data.js defines seed records and the shared editor field list. client/public contains the optimized images, illustrative surface maps and icon.
* server/main.js handles HTTP, admin authorization, signed HS256 JWT cookies, origin checks, upload processing and API routing. Production uses Express and Helmet. server/store.js defines schemas, validation, seeding and persistence. server/build.js packages the client and generates a starter sitemap.
* npm run build invokes Vite. npm start serves client/dist if present. npm run build:local produces a separate unbundled local-mode build in the same folder for offline testing. Run npm run build again before release. npm run dev always uses source modules.
* npm run lint checks JS syntax. npm test runs isolated server integration tests. Run npx playwright install chromium and npm run test:browser with a seeded development server running. Alternatively set CHROMIUM_PATH to an installed Chromium. Do not run the browser suite against a customized production catalogue.

The package registry returned HTTP 502 during implementation. No lockfile was generated. Run npm install, review the resolved dependencies and commit the resulting lockfile before deployment. The public shell and CMS use browser modules in place of the requested React Router, Tailwind, Query, Axios, Motion and component library stack. The upload handler accepts raw images and uses Sharp instead of multipart middleware. Validation uses explicit field checks and Zod for record input in MongoDB mode. React is scoped to the release viewer. This keeps the locally testable version runnable with the available packages.

## Deploy on Vercel and Render

Use the repository root on both platforms. Pick Node 24. All example hostnames below must be replaced with the actual domains assigned to your project. Use HTTPS origins without trailing slashes.

1. Import the GitHub repository in Vercel. Choose **Other** and leave the root at the repository root. The included vercel.json sets the build to `npm run build`, publishes `client/dist` and rewrites deep links. Note your stable production domain. A first build without the API settings will only display the fallback site.
2. Create a Render Web Service from the same repository using render.yaml as a Blueprint or configure it manually. Build with `npm install --include=dev && npm run build`, start with `npm start`, and set health check path `/api/health`. Render supplies PORT. The backend also builds the admin UI to keep login and API cookies on the same origin.
3. Create a MongoDB Atlas cluster and a database user with read/write access to the redkube database. Allow the Render service's outbound IP ranges in Atlas Network Access. Use the Drivers URI with the database name before the question mark and percent-encode special characters in credentials. Obtain the Cloudinary cloud name, API key and API secret from the Cloudinary console.
4. Set the following **Render** variables. Replace all placeholders. The Blueprint generates JWT_SECRET automatically. For manual setup use `openssl rand -hex 32`. Keep this secret stable. Do not set VITE_ADMIN_URL on Render.

```dotenv
NODE_ENV=production
NODE_VERSION=24
CLIENT_URL=https://your-project.vercel.app
ADMIN_ORIGIN=https://your-service.onrender.com
MONGODB_URI=mongodb+srv://USER:PASSWORD@CLUSTER/redkube?retryWrites=true&w=majority
JWT_SECRET=REPLACE_WITH_GENERATED_SECRET
CLOUDINARY_CLOUD_NAME=REPLACE
CLOUDINARY_API_KEY=REPLACE
CLOUDINARY_API_SECRET=REPLACE
VITE_API_URL=/api
ADMIN_USERNAME=REPLACE_WITH_OWNER_LOGIN
ADMIN_PASSWORD=REPLACE_WITH_UNIQUE_RANDOM_PASSWORD
```

5. Set these **Vercel** production environment variables and redeploy. Never expose database, Cloudinary, JWT or admin credentials in Vercel frontend variables. Only the exact CLIENT_URL is authorized by CORS. If you change domains, update both platforms and redeploy.

```dotenv
VITE_SITE_URL=https://your-project.vercel.app
VITE_API_URL=https://your-service.onrender.com/api
VITE_ADMIN_URL=https://your-service.onrender.com/admin
```

6. **Initialization is automatic.** On first startup the API seeds the default content and creates an owner only if the admin collection is empty. Use at least 14 characters and at most 72 UTF-8 bytes for the password. Save the login in a password manager. Check `/api/health` and `/api/products` on Render. Sign in at the Render `/admin` URL, then delete ADMIN_USERNAME and ADMIN_PASSWORD from Render and restart. Test login again. Changing these variables does not reset an existing owner's password. No CLI commands are required on Render.
7. Open the Vercel homepage, a product deep link and /admin. Verify the redirect to Render and test image uploads, grade switching, changes to a draft and persistence after a restart. The backend caches the small catalogue in one server process. Multiple replicas require synchronization.

Free plans may sleep, pause inactive databases or limit storage, transformations, bandwidth and build time. Check current provider terms. Cold starts show the static homepage while the API loads.

## Content and QA status

The supplied references were visible in chat without separate editable asset files. The cube and tilted letter mark were reconstructed. Room and product photography are generated illustrations. The four seed products use the supplied grade names and a common illustrative product image. Grade maps and geometry are approximations. Replace with approved brand files and product photos. Manage all three phone numbers under Contact & Location. Call buttons use the first available number. Email, hours, address, WhatsApp, map, Instagram location and curated posts are empty. No prices, warranties or certifications were inferred. Product metadata is client-rendered. The generated sitemap contains initial product slugs only. Refresh it when publishing new slugs.

The local build, syntax checks, API integration, browser viewport sweeps and manual scripted sign-in, media and product editing checks ran in Chromium. Local testing measured about 481 KB of initial resource transfers on a 390px viewport before loading the model. No Lighthouse score or production Web Vitals were measured. Vite release bundling, the React Three Fiber path, hosted HTTPS authentication, Atlas, Cloudinary and Render still require verification. The workspace preview uses the local implementation.
