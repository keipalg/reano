# Image Recolouring

## Setup

Since React Native Skia doesn't support Expo Go, you need to run the app on a simulator or a physical device. You can do this with the following command:
`npx expo run:ios`

But before that, make sure to install the dependencies and set up the environment variables as needed.

Go to `apps/client` and run:
```bash
node node_modules/@shopify/react-native-skia/scripts/install-skia.mjs
```
This will install the Skia library and link it to your project.

Then, navigate to the `ios` directory and install the CocoaPods dependencies:

```bash
cd ios && pod install && cd ..
```

---

## Client-Side Architecture

### Overview

The recolouring feature lets users pick a room photo, preview a colour overlay on detected walls or floors, and request an AI-enhanced version of the image. It spans three client-side files and communicates with two server endpoints.

```
recolouring.tsx          ← screen: orchestrates state and user interactions
  ├── RecolouringCanvas  ← component: renders the photo + colour mask overlay
  ├── recolouringApi.ts  ← API layer: HTTP calls to the server
  └── recolouringStore   ← Zustand store: persists image URI, selected area and colour
```

---

### Screen — `app/recolouring.tsx`

The entry point for the feature. Uses React Query mutations to call the server and local `useState` for ephemeral UI state.

**State**

| Source | Key | Type | Purpose |
|---|---|---|---|
| Zustand store | `imageUri` | `string \| null` | URI of the picked image (displayed in canvas) |
| Zustand store | `activeArea` | `"wall" \| "floor"` | Which segment mask is active |
| Zustand store | `selectedColor` | `string` | Chosen hex colour |
| `useState` | `localFileUri` | `string \| null` | The raw `file://` URI kept for `enhanceImage` upload |
| `useState` | `enhancedImageUrl` | `string \| null` | Signed S3 URL of the AI-generated result |

**Why two URI states?**
`imageUri` (Zustand) is used by `RecolouringCanvas` and persists across navigations. `localFileUri` (local state) is the raw `file://` path needed to upload the image to the server for enhancement — it does not need to survive navigation.

**Mutations**

| Mutation | Trigger | Input | On success |
|---|---|---|---|
| `masksMutation` | Image picked | `base64: string` | Wall/floor mask base64 available via `.data.masks` |
| `colorsMutation` | Image picked | `base64: string` | Colour swatches populated via `.data.colors` |
| `enhanceMutation` | "Enhance Image" tapped | `localFileUri`, `selectedColor`, `activeArea` | Sets `enhancedImageUrl` |

**Image picking flow**

`expo-image-picker` is called with `base64: true`, which forces iOS to transcode HEIC photos to JPEG and return both:
- `asset.uri` — the `file://` path, used to display the image in the canvas and upload to enhance
- `asset.base64` — the raw base64 string, used to call `generateMasks` and `suggestColors` (sent as a `data:image/jpeg;base64,...` URI string to the server rather than as a file upload, which avoids React Native blob limitations)

---

### Canvas Component — `src/components/RecolouringCanvas.tsx`

Renders the original photo with a semi-transparent colour overlay on the detected area.

**Props**

| Prop | Type | Description |
|---|---|---|
| `imageUri` | `string` | `file://` URI of the original photo |
| `maskUrl` | `string \| null` | Base64-encoded PNG of the segmentation mask (white = selected area, black = background) |
| `color` | `string` | Hex colour to apply to the mask area (e.g. `"#C4D4E8"`) |
| `width` | `number` | Render width in pixels |
| `height` | `number` | Render height in pixels |

**Rendering approach**

Two layers are stacked inside a `<View>`:

1. **React Native `<Image>`** — renders the original photo using the `file://` URI. Skia's `useImage` cannot load `file://` URIs reliably, so the standard RN image component is used here.

2. **Skia `<Canvas opaque={false}>`** — sits on top using `absoluteFill`. `opaque={false}` makes the Skia surface transparent so the photo beneath shows through. Inside the canvas, the mask is drawn as a `<SkiaImage>` with a `<ColorMatrix>` child.

**Why `opaque={false}` matters**

Skia renders into its own native surface. The RN style prop `backgroundColor: "transparent"` does not control the Skia surface's clear colour — only the `opaque` prop does. Without it the canvas draws over the photo with an opaque white background.

**Colour matrix**

The mask PNG is white-on-black (white pixels = the selected wall/floor area, black = everything else). A single 4×5 colour matrix transforms it in one pass:

```
[ r, 0, 0, 0, 0 ]   R_out = r × R_in
[ g, 0, 0, 0, 0 ]   G_out = g × R_in
[ b, 0, 0, 0, 0 ]   B_out = b × R_in
[ 1, 0, 0, 0, 0 ]   A_out = R_in      (white → opaque, black → transparent)
```

Where `r`, `g`, `b` are the chosen colour's channels normalised to 0–1. White mask pixels become the chosen colour at full opacity; black pixels become fully transparent, revealing the photo beneath. `opacity={0.7}` on `<SkiaImage>` softens the overlay so the original texture remains visible.

The matrix is a **direct child** of `<SkiaImage>`, not wrapped in `<Paint>`. In Skia v2's scene graph, `<ColorMatrix>` must be a direct child of the drawing node to be applied before the draw call. A `<Paint>` wrapper causes it to be treated as a standalone paint declaration and the filter is never applied to the image.

---

### API Layer — `src/api/recolouringApi.ts`

All three functions use the shared `apiClient` (axios instance) configured with the server's base URL from `EXPO_PUBLIC_API_URL`.

#### `generateMasks(imageBase64: string)`

- **Sends:** `POST /api/recolouring/generate-masks`
- **Body:** `FormData` with field `imageUrl = "data:image/jpeg;base64,<base64>"`
- **Receives:** `{ masks: { wall: string | null, floor: string | null } }` — each value is a base64-encoded PNG string of the segmentation mask

The image is sent as a `data:` URI string (not a file upload) because React Native's Hermes engine does not support constructing blobs from `ArrayBuffer`, and `fetch("data:...").blob()` produces a zero-byte blob. Sending the raw string directly bypasses this limitation entirely.

#### `suggestColors(imageBase64: string)`

- **Sends:** `POST /api/recolouring/suggest-colors`
- **Body:** `FormData` with field `imageUrl = "data:image/jpeg;base64,<base64>"`
- **Receives:** `{ colors: string[] }` — array of 5 hex colour strings suggested by GPT-4o based on the room's existing decor

#### `enhanceImage(imageUri: string, colorHex: string, area: MaskArea)`

- **Sends:** `POST /api/recolouring/enhance-image`
- **Body:** `FormData` with fields:
  - `file` — the image, sent using React Native's file object format `{ uri, type, name }` (not a blob; this is the standard RN pattern for multipart file upload)
  - `colorHex` — the target hex colour (e.g. `"#C4D4E8"`)
  - `area` — `"wall"` or `"floor"`
- **Receives:** `{ tempPath: string, url: string }` — `url` is a signed S3 URL valid for 1 hour used to display the AI-generated result; `tempPath` is the S3 key for the temp file, passed later to the save endpoint if the user chooses to keep it

---

### Store — `src/store/recolouringStore.ts`

Zustand store that persists the three pieces of state that need to survive component unmounts (e.g. navigating away and back):

| Field | Default | Description |
|---|---|---|
| `imageUri` | `null` | URI of the current room photo |
| `activeArea` | `"wall"` | The segment area currently selected |
| `selectedColor` | `"#FFFFFF"` | The currently selected hex colour |

---

### Dependencies

| Package | Used for |
|---|---|
| `@shopify/react-native-skia` v2 | Transparent canvas overlay, `ColorMatrix` colour filter, `useImage` for base64 PNG mask loading |
| `expo-image-picker` | Photo library access with HEIC→JPEG transcoding and base64 output |
| `@tanstack/react-query` | Async mutation state management (loading, error, data) for all three server calls |
| `zustand` | Lightweight global state for image URI, area, and colour selection |
| `axios` (via `apiClient`) | HTTP client for server communication |
