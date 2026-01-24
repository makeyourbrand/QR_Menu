# Image Cropper Feature

## Overview

Pan-and-zoom image cropper for menu item photos in the Menu Management section.

## How It Works

1. **Select Image**: Click the upload area in Add/Edit Item dialogs
2. **Crop**: Drag to pan, use slider to zoom (1x-3x)
3. **Apply**: Click "Apply" to crop and preview, then save the item

## Technical Details

| Component    | Details                           |
| ------------ | --------------------------------- |
| Library      | `react-easy-crop` (~10KB gzipped) |
| Output       | JPEG, 800x600px, 90% quality      |
| Aspect Ratio | 4:3 (optimized for food photos)   |

## Files Modified

- `client/src/components/ui/image-cropper.tsx` - Reusable cropper component
- `client/src/pages/menu-management.tsx` - Integration in Add/Edit dialogs

## Usage

```tsx
import { ImageCropper } from "@/components/ui/image-cropper";

<ImageCropper
  image={imageUrl}
  open={showCropper}
  onClose={() => setShowCropper(false)}
  onCropComplete={(blob) => handleCroppedImage(blob)}
  aspect={4 / 3}
/>;
```
